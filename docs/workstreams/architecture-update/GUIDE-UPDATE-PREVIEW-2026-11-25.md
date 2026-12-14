# Guide update preview, 2026-11-25 (Batches 1 to 4)

**WRITTEN 2026-11-25T16:41:41Z, revision `AHj4eMQ3KlsA3f-vzc3kxAr0EVLxMAjOwjP4N4SzYwfucnlnvWAUS4QoVUxQLNga2mbSoH1NF7UTPGq4nggzBTB27I0NsuZMzzsk-LDdLMs`.** All 146 inserts (132 requests) written and verified. Texts below are the final written wording (orchestrator rulings of 11/25 applied to the API-user note, the [G17] gating block, the poller note, B4-FAIL and X-24). The "Status: PREVIEW" line below is historical. Log: `GUIDE-UPDATE-WRITE-LOG-2026-11-25.md`.

**Status: PREVIEW. Nothing has been written to the Google Doc.** Insert-only. Doc: "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0", file ID `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`. Read with the Docs connector `read_doc` (read-only) and Drive `get_file_metadata`; no update, batchUpdate or Drive write was made. The drafts and their history are in `GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md` (section "2026-11-25 pass").

## Revision read

- **Revision ID:** `AHj4eMRPezFuAAC4e20nsGnogSdORej3tkyX6RHwJuU9tHx6rVqOKBnzzsccHRuoEd7F3bFyxU-LekcqPb9Pd0FZt_AsCwXigOu49rOqZqM`
- **Drive modified time:** 2026-11-24T15:58:28.859Z, by Zeke Swanson (etag `MjAyNi0xMS0yNFQxNTo1ODoyOC44NTla`). Read 2026-11-25.
- **Tabs:** Agent Context Index `t.yt4axx5fffdf`, CentralReach to HubSpot Integration `t.0`, Change Log `t.ovahx3vm3pat`, Change detection Architecture `t.yjiornmys9tz`, Lucid `t.wftjatg46oxx`, Github Repo & Azure `t.om42jctgpx3i` (2,402 paragraphs). The "Requirement verification" tab is gone (removed by Zeke on 11/20; not to be recreated).
- **Same revision as the draft's read of 11/24 18:34 UTC.** The doc has not changed since then, so every Batch 1 and Batch 2 index in the draft is still valid; each was re-checked against its anchor words on this read (all match).

## What the live doc holds from this week

- **Nothing dated 11/23, 11/24 or 11/25.** No paragraph contains "11/23", "11/24" or "11/25". The only edits this week (11/24, before 15:58 UTC) are two empty paragraphs: an empty heading "/" after section 4 and an empty line after the section 5 table. The draft already knew them.
- **Already in the doc, so not drafted again:** Zeke's 11/25 answer 23 ("Use the per-state label fields: ny_insurance_labels … NY is built.") is word for word the existing section 5 row "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna". Only the new fact (the payor workflow is on in the sandbox) is added (B4-PAYOR).
- **Drafted inserts already present in the doc:** none. Every sentence of every text (over 40 characters) was searched for in all tabs; no match, so nothing is dropped as a duplicate.

## Counts

| Batch | Inserts drafted | Kept | Corrected | Dropped | New | Inserts to send |
|---|---|---|---|---|---|---|
| 1 (decisions and corrections) | 46 | 40 | 6 | 0 | 0 | 46 |
| 2 (crosswalk, findings, index lines) | 34 | 33 | 1 | 0 | 0 | 34 |
| 3 (recency-audit corrections) | 51 | 40 | 8 | 3 | 0 | 48 |
| 4 (decisions of 11/24 and 11/25, new) | 0 | 0 | 0 | 0 | 18 (12 texts) | 18 |
| **Total** | 131 | 113 | 15 | 3 | 18 | **146 inserts in 132 requests** |

14 inserts share a position with another and are merged into one request each, in the stated order. 56,528 characters in all (UTF-16 units).

### Corrected (15 inserts, 9 texts) and why

| Insert(s) | What changed | Why |
|---|---|---|
| CALLOUT-1, CALLOUT-2 | Names Wednesday 11/25 and "11/25 — Zeke"; "a rule dated 11/23 to 11/25" | Batch 4 adds 11/25 notes |
| A (bullet 4) | The integration reads the four Care Coordinator properties (now including care_coordinator_email) on the Case and, from 11/25, the BCBA; the Case and BCBA sync workflows trigger on them. Bullets 1-3, 5-7 unchanged. **A was approved by Zeke on 11/24 ("Yes, all 7"); this bullet changes again.** | 11/25: the email is sent; the BCBA coordinator is mapped |
| X-15+45, X-15b | Dropped "status ready sends "First Last"" and "no coordinator email field, so no email is sent"; added "11/25 — Zeke: 138851 changes from a name to three lines … a blank part is skipped … written only when coordinator_export_status is ready". The no_owner / other-status rule stays "Proposed" | 11a "Change it", 11b "Yes, skip it", A "Yes" |
| X-43+16 | Dropped "CentralReach has no employee Care Coordinator field" and "the BCBA Care Coordinator is not sent until Danny or United Care create one"; now carries B4-CC (140495, three lines, ready only) | Field 140495 now exists; 11/25 answers |
| N-G02, B3-18 (B3-I) | Adds "(and, from 11/25, care_coordinator_email)" to the Case coordinator fields read | The Case email is now sent |
| B3-01 to B3-04 (B3-A) | Opens "11/25 — Zeke: no separate Contact workflow is built for the Guardian fields" instead of a finding | O-21 "1 yes" |
| B3-34 to B3-36 (B3-Q) | Rewritten as the [G19] pointer: "No payor tags in CentralReach for now" suspends [G07C]; the BCBA credential labels are a different group | Coordinator request; label-group check of 11/25 |

The "[needs Zeke: Contact workflow confirmation]" notes on X-33a/b, X-36a, N-8, B3-B, B3-C and B3-U are removed from the draft file (answered "1 yes"); their texts are unchanged.

### Dropped (3 inserts, 1 text)

- **B3-42, B3-43, B3-44 (B3-S)**, "only the NY Medicaid label (1107647) is sent from the credential labels; the other credential labels are not built and do not block go-live". Wrong after 11/25: Zeke confirmed the mapping to the "New Employee On-boarding" labels. B4-CRED goes at the same three places.

### New, Batch 4 (18 inserts, 12 texts)

| Text | Decision (Zeke, 2026-11-25 unless dated) | Where |
|---|---|---|
| B4-PROD | "Anything that needs to be moved over into production will be deployed from the HubSpot sandbox. Pause here…"; promote workflows on and event-triggered ("Yes, on purpose"); creates workflows being built by script ("Question 20 yes create this in the sandbox with a script please") | [G17], new bullet after A |
| B4-CC | BCBA Care Coordinator to Employee field 140495, three lines, blank part skipped, only when ready (11, "#11 … Separate each with a line", 11b, A) | Section 5 "Care Coordinator"; also inside corrected X-43+16 |
| B4-LINK | Case link to 138702 ("yes to all", item GT-138702) | [GER-CASE] "Client ID and link" |
| B4-HOMEAPT | BT/RBT home_apt as address line 2 ("3. keep") | [GER-BT] "Mailing Address and Phone"; section 6 "Mailing Address" |
| B4-ALG | Allergy texts sent as typed (O-69, "yes to all") | Both "Known Allergies" rows |
| B4-SVC | Service address line 1 as built for phase one (O-67) | Both service-address rows |
| B4-PHYS | Physician name as stored for phase one (O-68) | Both physician rows |
| B4-CRED | BCBA credential labels: group "New Employee On-boarding", full option-to-label mapping ("B. Confirmed", "map to the Aetna and Cigna labels", "… Group "New Employee On-boarding" (my table)") | [GER-BCBA] two label rows; section 8 "(no CR label)" row |
| B4-PAYOR | Payor-status workflow on in the sandbox (answer 23) | Section 5 credential row |
| B4-FAIL | Daily sweep does not skip error records ("13 No"); alert emails to Zeke (Optidge) "for now" (21; address left out of the doc by the orchestrator ruling of 11/25) | Architecture tab, "11/17 — Failures" |
| B4-LBLREAD | "Do a fresh read of the labels": labels read immediately before every label write, so staff-added labels are kept. No delay length and no claim that a no-cache read is proven | Architecture tab, "Checks that come before any start", after X-24 |
| B4-X7 | 11/24 decision 67 (update sends the CentralReach read back with only mapped fields changed; "Yes, build it") and 11/25 X-7 (an edit in the seconds between read and update is overwritten; accepted) | Same bullet, after B4-LBLREAD |

Unchanged on purpose: N-12 (contact form, code stays as built; the Admin-fallback sentence is recorded but not applied "for now", so it is not a guide rule) and N-19 (All Clients / All Employees / Clinical always sent; managed-label removal).

## Excluded (still unsettled or not a guide rule)

- The creates-workflow cutover-day boundary ("Keep cutover day itself as counting" reading not confirmed). B4-PROD says only "filtered on the cutover date".
- Question 22 (P-11, label removal by hand on test record 5385357).
- The 1 PM switch (P-10): no new rule; the doc's "The integration does not rebuild that schedule." stands. No drafted insert mentions the 1 PM switch or contradicts it. The BT 1 start-date property is not named anywhere.
- R-6 proof details: no delay length; no statement that a cache-bypassing read is proven (the screen-edit check is still to run).
- R-10 Admin-form fallback (stated, not applied "for now").
- "17 Yes, none" read as question 16 (AR-10-11), still unconfirmed.
- PT-42, PW-FILTER, PD1 (production questions not answered; deferred until the sandbox end-to-end test). Production alert receivers at cutover (P-11 other half).
- Whether to add the production-only `nj_insurance_labels` options Aetna and Cigna to the sandbox (open).
- Test and clean-up steps that are not guide rules: NL-g (test latitude/longitude), WD-RANGE (rewrite test External System IDs at clean-up), PT-32 (closed), the hand-set staffing_status test for P-10, the SSN guard review (O-74).

## Points to check before the write

1. **A bullets 3 and 7 say "created after the cutover date".** If Zeke confirms that the cutover day itself counts, the words should become "on or after the cutover date". Left as approved, because the boundary is excluded.
2. **X-24** ("CentralReach can take about 150 seconds to show a label change, so … the first retry waits at least that long", 11/23 — Zeke) sits right before B4-LBLREAD. Not a contradiction, but the 11/25 live test saw a plain read fresh 3 seconds after an API write; X-24 may need revisiting after the R-6 build.
3. The property columns of the doc's Care Coordinator rows still say hubspot_owner_id; insert-only cannot change them, so the notes say "This replaces the owner note above".
4. The build package's newest section records Zeke's "have it written as soon as it's ready" for this update. This preview was prepared under a no-write brief; the write is a separate step.

## Fields sent and their guide lines (the "only fields in the guide" rule)

Checked against `guide-to-code-trace-2026-11-24.md` section 4 (every CentralReach target the code writes) plus the builds specified on 11/25 (140495, the 138851 three lines, the credential labels; not built yet, so this checks the specified build, not running code).

| Sent | Guide line |
|---|---|
| Employee field 140495 Care Coordinator (BCBA) | B4-CC, X-43+16 (new) |
| Client field 138851, three lines with the email | X-15+45, X-15b (corrected) |
| Client field 138702 HubSpot Link to Case Record | B4-LINK (new) |
| BT/RBT address line 2 from home_apt | B4-HOMEAPT (new) |
| Contact form "RBT CO" | N-12 |
| Labels All Clients, All Employees, Clinical; removal of managed labels | N-19, B3-N/O/P |
| Removal of retired staffing labels | B3-O, B3-P |
| Label Salaried 1132653 | X-43b, X-43+16 |
| Labels Aetna 1107649, Cigna 1107650, Carelon 1132654, CO Medicaid 1107651 (BCBA) | B4-CRED; existing 11/09 note in section 8 |
| Unmapped CentralReach keys sent back unchanged on an update | B4-X7 (new) |

**No field is left without a guide line** once these inserts are written. Today, before the write, 138702, the BT/RBT address line 2, 140495, the credential labels and the three base labels have no line in the live doc.

## Write mechanics

- **One revision-guarded batch is possible:** 132 `insertText` requests across three tabs (`t.yt4axx5fffdf` 7, `t.0` 118, `t.yjiornmys9tz` 7), `writeControl.requiredRevisionId` = the revision above, highest index first within each tab, no two requests at one index, `tabId` on every location. The body is at the end of this file.
- Immediately before sending: re-read the doc. If the revision differs, recompute every index from the anchor words (the scripts used are in the session scratchpad: `build.py`, `texts4.py`), and do not send the body below.
- Styles: each insert takes the style of the character before it, as the draft describes (GER cells italic grey, section 3 to 6 notes cells their own size, A and B4-PROD plain bullets in the [G17] list). No style, bullet or link requests are needed. X-21b fills the empty paragraph after the SCURRENT table.
- After the write: re-read; check that each text sits at its anchor, that [G17] shows eight new bullets after "Sandbox testing (Zeke, set up 11/17)" (A's seven plus B4-PROD), and that the callout is in both places.


## Every insert, in document order

Each entry: tab, the heading it sits under (and the table row, for a table cell), the words it follows, and the exact text. A leading space or line break is part of the text. Where two or more inserts share one position they are listed in order and sent as one `insertText` request, so their order cannot flip. "Index" is the position in the revision read; it is a cross-check, and the anchor words are the authority.

### Tab: Agent Context Index (`t.yt4axx5fffdf`), 7 inserts

**1. CALLOUT-1** · index 306  
Under heading: "Agent Context Index".  
Follows: "…from that marker through the next heading at the same or a higher level."

- `CALLOUT-1` (Batch 1, corrected 11/25; starts with a space)

```text
 11/24 — Note: decisions made on Monday 11/23, Tuesday 11/24 and Wednesday 11/25 are added to this document as dated notes. "11/23 — Zeke", "11/24 — Zeke" or "11/25 — Zeke" marks a rule in his recorded words; "Decided (Zeke approved the recommendation)" marks a rule he approved as recommended, and "Decided (applied from Zeke's 11/24 rulings)" one that follows from his rulings, both in the team's wording; "Finding (read 11/23)" or "Finding (read 11/24)" marks what a read-only check of HubSpot, CentralReach or the code found that day; "Proposed, for Zeke to confirm" marks a proposal he has not confirmed. Unless a note says it is already in place, a rule dated 11/23 to 11/25 that changes what the integration sends ships with the next deploy: the sandbox first, then production once its HubSpot properties exist. The full record, with his words quoted, is in the repository: docs/workstreams/architecture-update/BUILD-PACKAGE-DRAFT-2026-11-23.md and BUILD-PLAN.md section 4 (decision 39 onward). Where this document and those files differ, the repository files win until this document is updated.
```

**2. IDX-L32** · index 1090  
Under heading: "Start by question".  
Follows: "…the temporary External System ID; [G17] has the current rules, including the record gate."

- `IDX-L32` (Batch 2, kept as drafted; starts with a space)

```text
 See [GBR] for Requirements 1 and 2.
```

**3. X-38** · index 2300  
Under heading: "How to use dated evidence".  
Follows: "…apply the latest explicit decision for that item and cite its date and section."

- `X-38` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Zeke: check the production portal first for fields and live example records (read-only), then CentralReach, and the sandbox last.
```

**4. IDX-G17** · index 4093  
Under heading: "Tab 1 · Guide and field maps".  
Follows: "…ID, which replaces the Workday ID hold for now, and the 11/18 build rules."

- `IDX-G17` (Batch 2, kept as drafted; starts with a space)

```text
 11/23: production gating (two checkboxes, centralreach_creates_only and centralreach_updates_only; existing records are Phase II) is in [G17].
```

**5. IDX-L58** · index 4288  
Under heading: "Tab 1 · Guide and field maps".  
Follows: "…authorization, Cleanup exclusions, linked BT/RBT handling, clinical fields, and scopes. See C14 and C14B–C14E."

- `IDX-L58` (Batch 2, kept as drafted; starts with a space)

```text
 11/19: see [G19].
```

**6. IDX-GER** · index 4564  
Under heading: "Tab 1 · Guide and field maps".  
Follows: "…conventions. Prefer dated updates when they resolve a question shown in an older table."

- `IDX-GER` (Batch 2, kept as drafted; starts with a line break; each line becomes its own paragraph)

```text

[GBR] Business rules · Requirement 1 (initial creation) and Requirement 2 (ongoing updates), with the four Case Cleanup-stage exclusions.
[GER] Entity requirements · Field and label mappings by entity, the CentralReach required create fields and the sandbox rows. Test these first in sandbox 52311591.
[GER-REQ] CentralReach required create fields · What CentralReach needs to create a client or an employee and what happens when a field is blank.
[GER-CASE] Case / CentralReach Client requirements · Case field, label, staffing and exclusion rows, with the sandbox row.
[GER-BCBA] BCBA / CentralReach Employee requirements · BCBA fields, labels, Grad Permit associations and the sandbox row.
[GER-BT] BT/RBT / CentralReach Employee requirements · BT/RBT fields, role and state labels and the sandbox row.
[GER-CONTACT] Contact requirements for linked records · Guardian routing and what a Contact change does.
```

**7. IDX-SCURRENT** · index 8445  
Under heading: "Tab 1 · Sandbox workflows".  
Follows: "…a shared webhook. See SREG for inventory and SBOUND for limits of the evidence."

- `IDX-SCURRENT` (Batch 2, kept as drafted; starts with a line break; each line becomes its own paragraph)

```text

[SCURRENT] Current sandbox configuration and ID crosswalk · Sandbox 52311591 object types and association IDs against production 50317927.
```

### Tab: CentralReach to HubSpot Integration (`t.0`), 130 inserts

**8. CALLOUT-2** · index 677  
Under heading: "(top of tab)".  
Follows: "…for section routing. The linked workbook is the input for the API field map."

- `CALLOUT-2` (Batch 1, corrected 11/25; starts with a space)

```text
 11/24 — Note: decisions made on Monday 11/23, Tuesday 11/24 and Wednesday 11/25 are added to this document as dated notes. "11/23 — Zeke", "11/24 — Zeke" or "11/25 — Zeke" marks a rule in his recorded words; "Decided (Zeke approved the recommendation)" marks a rule he approved as recommended, and "Decided (applied from Zeke's 11/24 rulings)" one that follows from his rulings, both in the team's wording; "Finding (read 11/23)" or "Finding (read 11/24)" marks what a read-only check of HubSpot, CentralReach or the code found that day; "Proposed, for Zeke to confirm" marks a proposal he has not confirmed. Unless a note says it is already in place, a rule dated 11/23 to 11/25 that changes what the integration sends ships with the next deploy: the sandbox first, then production once its HubSpot properties exist. The full record, with his words quoted, is in the repository: docs/workstreams/architecture-update/BUILD-PACKAGE-DRAFT-2026-11-23.md and BUILD-PLAN.md section 4 (decision 39 onward). Where this document and those files differ, the repository files win until this document is updated.
```

**9. B3-16** · index 2482  
Under heading: "11/20 — Sandbox test record requirements (Zeke)".  
Follows: "…= the round's state. CentralReach shows this client as Zeke Swanson Azure Test #N."

- `B3-16` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): phone_number__second_ is not used. It does not exist in HubSpot production, and the integration no longer reads or sends it (BUILD-PLAN decision 36, 11/20). Leave it out of test Cases.
```

**10. B3-12** · index 3402  
Under heading: "11/20 — Sandbox test record requirements (Zeke)".  
Follows: "…location and state_home. CentralReach shows this employee as Zeke Swanson BCBA Azure Test #N."

- `B3-12` (Batch 3, kept as drafted; starts with a space)

```text
 11/21 — Zeke: the BCBA primary email is the BCBA record's own email property; ucaba_email_address is no longer read. 11/23 — Zeke: the personal email is personal_email. This replaces the field names above.
```

**11. X-25b** · index 3735  
Under heading: "11/20 — Sandbox test record requirements (Zeke)".  
Follows: "…with one Workday ID: both get the same AZTEST-N value, for that test only."

- `X-25b` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the Workday test values are any 7 digits (for example 4465360), not AZTEST values, which the format check would reject.
```

**12. X-31** · index 4116  
Under heading: "11/20 — Sandbox test record requirements (Zeke)".  
Follows: "…a create is rejected for the name, drop the # and note it here."

- `X-31` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Note: the repo copy (SANDBOX-TEST-PLAN.md) changed on 11/23 and 11/24 and now wins where they differ: names end in "RN" (HubSpot refused "#"); phones keep the digits but the input form changes by round; phone_number__second_ is not used; home_apt is Apt NA / NB / NC; the BCBA primary email is email (not ucaba_email_address), the personal email is personal_email, and the date of birth is date_of_birth as text; Workday test values are any 7 digits.
```

**13. X-26** · index 6389  
Under heading: "11/19 — Updates from United Care".  
Follows: "…Employee, one state label, same rule as CO Employee, NJ Employee, and NY Employee."

- `X-26` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**14. B3-17** · index 9115  
Under heading: "11/18 — Updates from Danny".  
Follows: "…example a stage, should be used. Nothing changes until Sara answers and Zeke decides."

- `B3-17` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the create signal stays Entered in CentralReach = Yes (BUILD-PLAN decision 8, 11/18), kept in one place in the code; the production creates workflow also triggers on Entered = Yes (see [G17]).
```

**15. B3-31** · index 10325  
Under heading: "11/18 — Updates from Danny".  
Follows: "…or remove a label, Zeke decides whether the row is sent add-only or held."

- `B3-31` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it.
```

**16. X-39a** · index 13852  
Under heading: "11/17 — Updates from Danny and Zeke".  
Follows: "…blocked is retired. Code today still writes blocked and noop until this is built."

- `X-39a` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): built; the "code today" note above is history.
```

**17. X-29** · index 16220  
Under heading: "11/17 — Updates from Danny and Zeke".  
Follows: "…the CR client read; to be checked before linked Case updates are turned on."

- `X-29` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/23): after the CR API user was connected, 487 of 489 Case Client IDs resolve (2 are wrong values). Finding (read 11/24): the client read returns the External System ID when CentralReach holds one and leaves it out when blank. This updates the 11/18 findings above.
```

**18. B** · index 18476  
Under heading: "11/17 — Updates from Danny and Zeke".  
Follows: "…update until United Care confirms each one. The production checkbox is chosen at go-live."

- `B` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: chosen: two checkboxes, centralreach_creates_only and centralreach_updates_only, read directly by the integration; see the 11/23 production gating notes below.
```

**19. A + B4-PROD-1** · index 19486  
Under heading: "11/17 — Updates from Danny and Zeke".  
Follows: "…sandbox testing is a production CR record and is one of these test records."

- `A` (Batch 1, corrected 11/25; starts with a line break; each line becomes its own paragraph)

```text

11/23 — Zeke: production gating. The sandbox does not change: everything is gated with the sandbox test property sandbox_test_field, with segments 1463, 1464 and 1465 as above. In production, each workflow that sends a webhook to Azure is gated by two segments per object (Case, BCBA and BT/RBT): "CentralReach creates only" for creates and "CentralReach updates only" for updates. A record that is in neither segment is not created or updated in CR until United Care confirms the outstanding items.
11/23 — Zeke: the production gate is two checkboxes with the same internal names on the Case, the BCBA and the BT/RBT: centralreach_creates_only ("CentralReach creates only") and centralreach_updates_only ("CentralReach updates only"). Each segment is only "its checkbox is true". The integration reads the two checkboxes itself on every path (webhook, Contact changes, the hourly poller, the daily sweep and retries): a record with no CR ID in HubSpot is created only when centralreach_creates_only is true, and a record with a CR ID in HubSpot is updated only when centralreach_updates_only is true. A record with both blank gets no CR call on any path. The creates gate property is centralreach_creates_only and the updates gate property is centralreach_updates_only; in production the integration requires these exact two names, and with any other names every run fails and alerts. No workflow copies a segment into another property, and sync_to_centralreach is not used. The two checkboxes also exist in the sandbox (created 11/23) for testing; the sandbox gate stays sandbox_test_field.
11/24 — Zeke: how a record enters a segment. A HubSpot workflow ticks centralreach_creates_only only on records created after the cutover date with Entered = Yes and no CR ID. It is never ticked on a person who is already in CR: with a blank CR ID in HubSpot that makes a duplicate, and a Case has no name check at all. After the integration creates the record and writes its CR ID to HubSpot, a second HubSpot workflow ticks centralreach_updates_only, so the new record receives later updates. It fires only when the integration wrote the CR ID (the CR ID changes to known, centralreach_creates_only is true and the CentralReach link property is known). It does not fire when staff type a CR ID by hand; those records go to the existing-records review. Nothing unticks a checkbox automatically; a person unticks it to stop a record.
11/23 — Zeke: new production properties. Zeke creates these in production before the deploy that reads them: the two gate checkboxes above on the Case, the BCBA and the BT/RBT; the Care Coordinator properties care_coordinator_first_name, care_coordinator_last_name, care_coordinator_email and coordinator_export_status on the Case and the BCBA; and referral_other ("Referral - Other") on the Case, with the same internal names as the sandbox. Before each deploy, a read-only check confirms each property by internal name; if a mapped property is missing, the production deploy waits until it exists, and if a gate checkbox is missing, every run fails and alerts. The integration reads the four Care Coordinator properties on the Case and (from 11/25) on the BCBA, and the Case's referral_other: built now and proven in the sandbox first, and in production once each property exists in production and its change is deployed. The production Case and BCBA sync workflows trigger on those properties, not on the record owner.
11/23 — Zeke: existing records are a separate phase. HubSpot records that are already in CentralReach stay out of both segments at cutover (both checkboxes blank): no create and no update. Before any existing record goes into either segment, the team reviews HubSpot against CentralReach on the required properties and lists the mismatches for United Care to confirm. This review happens after sandbox testing is complete. Only then are the reviewed records ticked into "CentralReach updates only", batch by batch. Records linked to CentralReach by email or name only need their employee_id / Client ID written first; ticking centralreach_creates_only on them makes a duplicate.
11/24 — Zeke: production is pushed in two phases. Phase I creates records only: the integration creates in CentralReach only HubSpot records that are new in CentralReach. Phase II reviews the existing HubSpot records against the existing CentralReach records, so that the existing CentralReach records reflect HubSpot; any discrepancy found between HubSpot and CentralReach is a Phase II production build. Every property, workflow, list and report that exists in the sandbox but not in production is deployed from the sandbox to production. A record the integration creates in Phase I still receives later updates through the second workflow above; only records that already existed in CentralReach wait for Phase II.
11/24 — Decided (Zeke approved the recommendation): the creates workflow triggers on Entered = Yes, with "created after the cutover date" as a filter, so a new record whose Entered becomes Yes later is still picked up. New records created after the cutover need no further hold.
```

- `B4-PROD-1` (Batch 4, new; starts with a line break; each line becomes its own paragraph)

```text

11/25 — Zeke: "Anything that needs to be moved over into production will be deployed from the HubSpot sandbox. Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed." State in the sandbox on 11/25: the three workflows that tick centralreach_updates_only after a create ("CR promote after create - Case / BCBA / BT/RBT") are on and event-triggered, by Zeke's choice; the three creates workflows (one each for the Case, the BCBA and the BT/RBT: Entered = Yes, no CentralReach ID, filtered on the cutover date; each ticks centralreach_creates_only) are being built in the sandbox by a script Zeke runs.
```

**20. X-39b** · index 20366  
Under heading: "11/17 — Updates from Danny and Zeke".  
Follows: "…may change after United Care answers. The build plan is docs/workstreams/architecture-update/BUILD-PLAN.md in the repo."

- `X-39b` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the temporary External System ID, the three status values and the ID mismatch stop are now built, and a blank Workday ID creates with the temporary ID; the "not built yet" and "code today" notes above are history.
```

**21. B3-32** · index 22208  
Under heading: "11/14 — Updates from Danny".  
Follows: "…reads property definitions or pipelines. Source: Change Log tab, “11/14 — Updates from Danny”."

- `B3-32` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it.
```

**22. N-19** · index 26662  
Under heading: "Entity requirements".  
Follows: "…[SCURRENT] for sandbox-specific IDs and workflow checks. W1–W6 document the older 50850427 workflow configuration."

- `N-19` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): removal rule for labels. Every label the integration maps is managed: it is on the CentralReach client or employee only while its HubSpot source says so, and the integration removes it when the source no longer does. Labels the integration does not map, including labels staff add by hand in CentralReach, are kept. The base labels All Clients, All Employees and Clinical are always sent. Already in place.
```

**23. N-12** · index 27522  
Under heading: "CentralReach required create fields"; table row "Employee · ContactForm", end of the notes cell.  
Follows: "Covered. Sent on every employee create."

- `N-12` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): CentralReach has no Colorado Behavior Technician form, so a BT/RBT whose Work State(s) include Colorado and not New York is created with the form "RBT CO", whether a BT or an RBT. Every other BT/RBT, New Jersey included (no New Jersey form exists), is created with "Behavior Technician NY"; every BCBA with "Admin". The form is set on the create only; the labels still follow the role-by-state rule. Already in place.
```

**24. X-39c + B3-49** · index 28394  
Under heading: "CentralReach required create fields"; table row "Employee · ExternalSystemId", end of the notes cell.  
Follows: "…External System ID, and a person can change the ID on the CR profile."

- `X-39c` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): built; the "code today" note above is history.
```

- `B3-49` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above.
```

**25. X-39d** · index 28616  
Under heading: "CentralReach required create fields"; table row "Employee · FirstName", end of the notes cell.  
Follows: "…in the employee mapping slice. A record with a blank name is not sent."

- `X-39d` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): built; the "code today" note above is history.
```

**26. X-39e** · index 28875  
Under heading: "CentralReach required create fields"; table row "Employee · LastName", end of the notes cell.  
Follows: "…last name and CR rejects the create. This changes in the employee mapping slice."

- `X-39e` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): built; the "code today" note above is history.
```

**27. X-35a + X-39f** · index 29439  
Under heading: "CentralReach required create fields"; table row "Employee · PrimaryEmail", end of the notes cell.  
Follows: "…CR already holds; whether CR accepts a changed email by API is not tested."

- `X-35a` (Batch 1, kept as drafted; starts with a space)

```text
 11/21 — Zeke: the BCBA primary email is the BCBA's email property, not ucaba_email_address. On an update the HubSpot email is sent when it is filled; a blank sends back the email CentralReach holds. This replaces the BCBA source and the update note above. A malformed email ends the run as error (the reason names the property, never the value); the status blocked is retired.
```

- `X-39f` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/24): built; the "code today" note above is history.
```

**28. X-05/07/06** · index 29911  
Under heading: "CentralReach required create fields"; table row "Employee · DateOfBirth", end of the notes cell.  
Follows: "…has no date_of_birth property yet; Zeke will create it as the same property sync."

- `X-05/07/06` (Batch 1, kept as drafted; starts with a space)

```text
 11/21 — Zeke: the BCBA date_of_birth is a single-line text field in production, not a property sync (this replaces "the same property sync" above); the integration converts the text to a date. 11/23 — Zeke: the integration reads date_of_birth, not dob. 11/24 — Zeke: while it is blank, the integration sends the placeholder 01/01/2000 on a create; how United Care wants the field filled is pending their answer. Finding (read 11/24): it is blank on all 375 production BCBAs, so every BCBA create sends the placeholder. 11/23 — Decided (Zeke approved the recommendation): the BT/RBT date_of_birth is text in production; the integration converts forms such as 2/20/1992 to a date. 11/24 — Zeke: Phase I only creates records that are new in CentralReach, so these records always carry the placeholder until United Care clarifies how they handle the date. 11/24 — Decided (Zeke approved the recommendation): on an update of a BCBA or a BT/RBT whose date_of_birth is blank in HubSpot, the integration sends back the date CentralReach holds, never the placeholder; if CentralReach's answer has no date of birth field at all, the read counts as failed: nothing is sent and nothing changes in CentralReach.
```

**29. X-23** · index 30466  
Under heading: "CentralReach required create fields"; table row "Client · DateOfBirth", end of the notes cell.  
Follows: "…when it is blank, CR rejects the create. No placeholder is used for clients."

- `X-23` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Decided (Zeke approved the recommendation): on a client update, a core field that is blank in HubSpot never clears CentralReach: the integration reads the client first and sends back the value CentralReach holds. A read that is missing one of the eleven core fields stops the update (no change in CentralReach). Finding (read 11/24): on a create, a blank phi_date_of_birth is checked first: the run ends as error and no create is sent.
```

**30. X-03a + B4-LINK-1** · index 31280  
Under heading: "Case / CentralReach Client requirements"; table row "Client ID and link · CR → HS", end of the notes cell.  
Follows: "…CR Client ID to client_id_number. The link property is on the integration's write list."

- `X-03a` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The "promote after create" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on.
```

- `B4-LINK-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: keep sending the HubSpot Case link: the URL of the HubSpot Case record goes to the CentralReach Client metadata field HubSpot Link to Case Record (138702), as an employee's link goes to 138703. Already in place.
```

**31. X-12a+34** · index 32160  
Under heading: "Case / CentralReach Client requirements"; table row "Mailing Address", end of the notes cell.  
Follows: "Use the Case address. phone is the Parent/Guardian sync property created in production 11/09."

- `X-12a+34` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the state sent to CentralReach (client state and line 2 of the service address) is stateregion; when it is blank or not a state, the Case location is used instead (an unreadable stateregion is logged as a warning by property name, not an error). For Other Location, service__stateregion_2 comes first. 11/21 — Zeke: on the Case, the BCBA and the BT/RBT, any other filled phone, email, state or gender that cannot be converted ends the run as error (the reason names the property, never the value) and nothing is sent. Phones are sent as the 10 digits CentralReach stores; any US form is accepted and an extension is dropped.
```

**32. X-15+45** · index 32318  
Under heading: "Case / CentralReach Client requirements"; table row "Care Coordinator", end of the notes cell.  
Follows: "Resolve name and email using GET /crm/v3/owners/{id}. Production crm.objects.owners.read addition pending in the guide."

- `X-15+45` (Batch 1, corrected 11/25; starts with a space)

```text
 11/23 — Zeke: the Case Care Coordinator (138851) is read from the workflow fields care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status, set by HubSpot workflows; the owners API, crm.objects.owners.read and care_coordinator_name (read since 11/20) are no longer used for it. This replaces the owners API note above. 11/24 — Zeke: the Care Coordinator field (138851) is not omitted; it is built now and proven in the sandbox before production, where testing must confirm the field is populated. 11/24 — Proposed, for Zeke to confirm: no_owner sends no value (a value the integration wrote earlier is cleared); any status other than ready or no_owner leaves the CentralReach value unchanged and logs a warning. 11/24 — Zeke: the two coordinator workflows, like every property, workflow, list and report that exists only in the sandbox, are deployed from the sandbox to production. 11/24 — Proposed, for Zeke to confirm: before the first production sync, every coordinator has an active Team Member record and every in-scope Case is enrolled once, so coordinator_export_status is ready. 11/25 — Zeke: the Case Care Coordinator (138851) changes from a name to three lines: care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when coordinator_export_status is ready.
```

**33. E** · index 32779  
Under heading: "Case / CentralReach Client requirements"; table row "Supervising BCBA", end of the notes cell.  
Follows: "…outgoing BCBA's active status when no removal date is set. See Staffing association read."

- `E` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Supervising BCBA (131308) suffix. Each BCBA name is sent as "<First> <Last> BCBA LBA": always " BCBA LBA", whatever licence the BCBA holds. Several BCBAs are joined by ", ". When no BCBA is associated in a supervising role, the typed ongoing_central_reach_provider_supplier is sent with " BCBA LBA" added, unless the typed text already contains BCBA or LBA as a word; a blank supplier sends nothing.
```

**34. X-19a** · index 33029  
Under heading: "Case / CentralReach Client requirements"; table row "Grad Permit Holder", end of the notes cell.  
Follows: "…136052 exists. How the marker is carried on the Case or automated remains pending."

- `X-19a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; no other property is read, and the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as "<First> <Last> Grad Permit Holder", and Supervising BCBA (131308) is the BCBA(s) on the holder's Grad Permit Supervisor link (151) with " BCBA LBA"; with no 151 link, 131308 is not sent and a warning is logged. The holder's own name is never sent to 131308. 11/24 — Decided (Zeke approved the recommendation): when a Case has two Supervising BCBAs and only one is a Grad Permit holder, both 136052 and 131308 are left out (CentralReach keeps its values) and a warning is logged.
```

**35. B3-22** · index 33229  
Under heading: "Case / CentralReach Client requirements"; table row "Primary BT names", end of the notes cell.  
Follows: "…and 144, respectively. Outgoing BT 1/2 (131/166) remain active until the removal date passes."

- `B3-22` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. This replaces the removal-date note above.
```

**36. X-20** · index 33800  
Under heading: "Case / CentralReach Client requirements"; table row "Staffing association read", end of the notes cell.  
Follows: "…BCBA. SUB BCBA 234 coverage with On Leave BCBA 236 remains open for CR."

- `X-20` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288), Outgoing Supervising BCBA (135). On Leave BCBA (236) is never sent. This settles the open points above.
```

**37. N-Q12** · index 34066  
Under heading: "Case / CentralReach Client requirements"; table row "Staffing change signals", end of the notes cell.  
Follows: "…changes and re-read associations for roles. current_primary_bt workflow or custom-code handling is under consideration."

- `N-Q12` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): the item 10 roles, SUB BCBA (234), Outgoing SUB BCBA (288), Outgoing Supervising BCBA (135) and Outgoing BT 1 / 2 (131 / 166), have no change signal of their own: they are not among the five properties above. A change to one of them reaches CentralReach with the Case's next sync from another change, or at the daily sweep, so up to about 24 hours later. Accepted for go-live.
```

**38. X-44** · index 34305  
Under heading: "Case / CentralReach Client requirements"; table row "Work Schedule #1 and #2", end of the notes cell.  
Follows: "Use the corresponding Location #2 variant when the BT works there."

- `X-44` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: no code for the Location #2 schedules for now. Finding (read 11/23): both properties are empty on every production Case.
```

**39. X-17a** · index 34454  
Under heading: "Case / CentralReach Client requirements"; table row "Client Availability", end of the notes cell.  
Follows: "Send the availability text and total weekly hours."

- `X-17a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: send only the availability text, as CentralReach holds it; the weekly hours (client_service_hours_total) are not appended. This replaces the note above.
```

**40. X-32+42** · index 34708  
Under heading: "Case / CentralReach Client requirements"; table row "Total Assigned Hours (97153)", end of the notes cell.  
Follows: "…the calculated total and per-BT hours as applicable. Exclude older totals total_hours_bt_12_work_schedule and total_hours_btrbt_12."

- `X-32+42` (Batch 1, kept as drafted; starts with a space)

```text
 11/21 — Zeke: Total Assigned Hours is the sum of hours_bt_work_schedule_1 and bt_rbt_2_work_schedule, added by the integration (a blank counts as 0). total_hours_bt1bt2_work_schedule is not used (its formula gives 2 on every Case). This replaces the note above. 11/23 — Zeke: use a HubSpot total when there is one, otherwise add the two hours. Finding (read 11/23): no change was needed: the only usable total, total_hours_btrbt_12, is a formula of the same two hours and equals the sum wherever it is filled. 11/23 — Zeke: "if these are marked required on the doc then they need to be created and mapped." 11/24 — Proposed, for Zeke to confirm: the per-BT hours are not sent as separate fields, because this document does not mark them required and CentralReach has no target field for them.
```

**41. N-7** · index 35152  
Under heading: "Case / CentralReach Client requirements"; table row "Auth Period", end of the notes cell.  
Follows: "…Dates read as YYYY-MM-DD and are written at midnight UTC. Exclude upcoming-auth _f fields."

- `N-7` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): kept as built: the Auth Period goes to a CentralReach text field as "MM/DD/YYYY - MM/DD/YYYY", the form CentralReach holds, not as a midnight-UTC date. This replaces "written at midnight UTC" above.
```

**42. C + B4-SVC-1** · index 35492  
Under heading: "Case / CentralReach Client requirements"; table row "Service Location Address and Address 2", end of the notes cell.  
Follows: "…the service address components. More Than One Location can use service_address__other as Address 2."

- `C` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Child's House and Other Location are both built from the structured address parts in CentralReach's format: <street> <apt>, a line break, then <City> <ST> <ZIP>. full_home_address is not read: its format can't be converted reliably. A blank street sends nothing. More Than One Location uses the home parts, as Child's House does. 11/24 — Decided (Zeke approved the recommendation): a street that already holds a whole one-line address is split into the two lines only when a state comes before the ZIP at its end; the separate city, state and ZIP are then not added. Any other street is used as typed, with the separate parts on line 2. Address 2 (service_address__other, More Than One Location only) is treated as blank when it holds nothing but commas and one state, for example ",  , New York ": nothing is sent, and an Address 2 the integration wrote earlier is cleared. Any other Address 2 is sent as stored.
```

- `B4-SVC-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: for phase one, line 1 is sent as built; clean-up rules for the street text of existing records are set in the phase two review.
```

**43. X-09a + B4-ALG-1** · index 35619  
Under heading: "Case / CentralReach Client requirements"; table row "Known Allergies", end of the notes cell.  
Follows: "Stored values: Confirmed (Yes) and Denial (No). Include the explanation."

- `X-09a` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: Denial sends "None"; Confirmed with an explanation sends the explanation alone; Confirmed with no explanation, or with one such as "NA", "N/A" or "none", sends "Yes".
```

- `B4-ALG-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: an explanation such as "Not sure", "unknown" or "NKA" is sent as typed; any clean-up is decided in the phase two review.
```

**44. X-18a** · index 36208  
Under heading: "Case / CentralReach Client requirements"; table row "Severity and parent notes", end of the notes cell.  
Follows: "Map Severity Level (Level 1, 2, 3) and Important information - Parent."

- `X-18a` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: the digit only ("Level 2" sends "2"). A stored value with no digit is sent as stored.
```

**45. X-10 + B4-PHYS-1** · index 36913  
Under heading: "Case / CentralReach Client requirements"; table row "Referring Physician, Credentials and NPI", end of the notes cell.  
Follows: "…or commercial physician/NPI pair by insurance type. Map Referring Physician Medicaid ID from referring_provider_medicaid_id."

- `X-10` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: sent in CentralReach's form: the name, one space, then the NPI, with no comma (a trailing comma on the name is dropped). Name only or NPI only is sent alone.
```

- `B4-PHYS-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: for phase one the physician name is sent as stored, so a suffix such as ", MD" stays; any clean-up is decided in the phase two review.
```

**46. X-08a** · index 37373  
Under heading: "Case / CentralReach Client requirements"; table row "Policyholder and Referral Source", end of the notes cell.  
Follows: "Policyholder DOB is sensitive. Read referral_source from HubSpot."

- `X-08a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: send referral_source as stored, Bassy-Americare included. When it is Other, send the Case's referral_other ("Referral - Other", a sync of the Contact's other___hear_about_us_) instead. 11/23 — Decided (Zeke approved the recommendation): if that is blank, send "Other". 11/24 — Decided (applied from Zeke's 11/24 rulings): built now and proven in the sandbox before production; referral_other is deployed from the sandbox to production.
```

**47. B3-25** · index 38273  
Under heading: "Case / CentralReach Client requirements"; table row "Label · Active / Inactive", end of the notes cell.  
Follows: "…status change. Nothing is sent to CR for case_status until the test is run."

- `B3-25` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept.
```

**48. B3-29** · index 39516  
Under heading: "Case / CentralReach Client requirements"; table row "Labels · Staffing", end of the notes cell.  
Follows: "…in section 7. The staffing label row is built after the CentralReach label test."

- `B3-29` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so the add-only hold is lifted and the replace and remove rules above apply as written (BUILD-PLAN decisions 13 and 14). Only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]); a retired staffing label is removed if the record holds it.
```

**49. B3-34** · index 40287  
Under heading: "Case / CentralReach Client requirements"; table row "Labels · Funding source", end of the notes cell.  
Follows: "…option Medicaid FFS - NY stores Medicaid FFS. Use location to resolve the state."

- `B3-34` (Batch 3, corrected 11/25; starts with a space)

```text
 Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records "No payor tags in CentralReach for now", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see "Label targets · Credentialing" in the BCBA requirements.
```

**50. B3-35** · index 40696  
Under heading: "Case / CentralReach Client requirements"; table row "Labels · Carelon, Anthem BCBS and UHC", end of the notes cell.  
Follows: "…→ Anthem BCBS (1052620). UHC → UHC (1052534). Both discrete options exist in production."

- `B3-35` (Batch 3, corrected 11/25; starts with a space)

```text
 Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records "No payor tags in CentralReach for now", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see "Label targets · Credentialing" in the BCBA requirements.
```

**51. B3-36** · index 40880  
Under heading: "Case / CentralReach Client requirements"; table row "Unmapped funding labels", end of the notes cell.  
Follows: "…in CO, and Other. The guide lists no CR target labels for these combinations."

- `B3-36` (Batch 3, corrected 11/25; starts with a space)

```text
 Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records "No payor tags in CentralReach for now", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see "Label targets · Credentialing" in the BCBA requirements.
```

**52. X-42** · index 41918  
Under heading: "Case / CentralReach Client requirements"; table row "Field and API exclusions", end of the notes cell.  
Follows: "…Omit insurance_id_4 from sandbox requests until its property reference and Client mapping are resolved."

- `X-42` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: "if these are marked required on the doc then they need to be created and mapped." 11/24 — Proposed, for Zeke to confirm: the per-BT hours as separate fields, insurance_id_3 and insurance_id_4, and a physician pair for an Unsure or blank insurance type are not mapped, because this document does not mark them required and CentralReach has no target field for them.
```

**53. X-36a** · index 42841  
Under heading: "Case / CentralReach Client requirements"; table row "Production workflows · To create", end of the notes cell.  
Follows: "…50850427. Zeke is currently creating workflows in sandbox 52311591. Use [SCURRENT] for that account."

- `X-36a` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep. 11/24 — Finding (read 11/24): because a Guardian edit reaches the integration through the Case, the production Case workflow's trigger list must hold guardian_first_name, guardian_last_name, email, phone and location; Zeke keeps the trigger lists in HubSpot.
```

**54. D** · index 43201  
Under heading: "Case / CentralReach Client requirements"; table row "Production follow-up · Pending", end of the notes cell.  
Follows: "…the source property’s internal name. This workflow is separate from the service_address__other Client mapping."

- `D` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: no copy workflow is needed. The integration reads the structured service address fields directly and never reads if_services_will_be_in_more_than_one_location__list_the_other_address.
```

**55. X-03b** · index 44927  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Employee ID and link · CR → HS", end of the notes cell.  
Follows: "…Employee ID is the CR contactId. Write it to employee_id in sandbox and production."

- `X-03b` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The "promote after create" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on.
```

**56. B3-50** · index 45859  
Under heading: "BCBA / CentralReach Employee requirements"; table row "External System ID · HS → CR", end of the notes cell.  
Follows: "…and staff replace it with the Workday ID on the CR profile. See [G17]."

- `B3-50` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above.
```

**57. X-35b** · index 46414  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Primary Email", end of the notes cell.  
Follows: "Use the BCBA work email."

- `X-35b` (Batch 1, kept as drafted; starts with a space)

```text
 11/21 — Zeke: the BCBA primary email is the BCBA's email property, not ucaba_email_address. On an update the HubSpot email is sent when it is filled; a blank sends back the email CentralReach holds. This replaces the BCBA source and the update note above. A malformed email ends the run as error (the reason names the property, never the value); the status blocked is retired.
```

**58. X-33a** · index 46586  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Personal Email", end of the notes cell.  
Follows: "…the linked Contact. The planned BCBA personal-email sync property is still pending creation confirmation."

- `X-33a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the BCBA Personal Email (138069) is read from the BCBA record's own personal_email, not from the linked Contact (already in place). 11/21 — Zeke: Contact changes reach Cases only. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the BCBA personal email is the BCBA's own personal_email, so no separate Contact workflow is needed. 11/23 — Zeke: the BT/RBT personal email is left out until the field is confirmed with Danny and United Care.
```

**59. X-43+16** · index 47138  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Salaried and Care Coordinator", end of the notes cell.  
Follows: "…work_status. Resolve the owner through GET /crm/v3/owners/{id}. Production crm.objects.owners.read addition pending in the guide."

- `X-43+16` (Batch 1, corrected 11/25; starts with a space)

```text
 11/23 — Zeke: Salaried is a CentralReach label. work_status = Salaried sends the employee label Salaried (1132653), already in place. 11/25 — Zeke: the BCBA Care Coordinator is sent to the CentralReach Employee metadata field Care Coordinator (140495) as three lines: the BCBA record's care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when the BCBA's coordinator_export_status is ready, as on the Case. hubspot_owner_id, the owners API and crm.objects.owners.read are not used. This replaces the owner note above.
```

**60. B3-37** · index 47411  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Labels · State and BCBA header", end of the notes cell.  
Follows: "…the BCBA header label to every BCBA. Skip New Mexico and Virginia for now."

- `B3-37` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**61. B4-CRED-1** · index 48215  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Labels · Credentialed insurers", end of the notes cell.  
Follows: "…Cigna-NY, Carelon-NY. Guide lists Aetna-CO, Cigna-CO, Carelon-CO and the NJ values MCD-NJ and Horizon-NJ."

- `B4-CRED-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group "New Employee On-boarding", not the client "Funding Source" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above.
```

**62. B4-CRED-2** · index 48713  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Label targets · Credentialing", end of the notes cell.  
Follows: "…options map to the stateless labels. MCD-NJ and Horizon-NJ have no documented CR target."

- `B4-CRED-2` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group "New Employee On-boarding", not the client "Funding Source" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above.
```

**63. B3-26** · index 49171  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Label · Billing Hold", end of the notes cell.  
Follows: "…as written; if not, the previous label stays until staff remove it in CentralReach."

- `B3-26` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept.
```

**64. X-36b + B3-14** · index 50444  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Production workflows · To create", end of the notes cell.  
Follows: "…50850427. Use [SCURRENT] for the BCBA object type and association IDs in sandbox 52311591."

- `X-36b` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep.
```

- `B3-14` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): a Contact change queues only the linked Cases (11/21 — Zeke). A Contact-synced field on a BCBA or BT/RBT record reaches CentralReach through that employee's own workflow, the employee poller or the daily sweep. Whether a change to such a field fires the employee workflow is still to be proven in sandbox testing. The BCBA personal email is the BCBA's own personal_email, not read from the Contact.
```

**65. B3-07** · index 50912  
Under heading: "BCBA / CentralReach Employee requirements"; table row "Sandbox requirements", end of the notes cell.  
Follows: "…Permit and other mapped labels, and propagation of personal-email changes from the linked Contact."

- `B3-07` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above.
```

**66. X-03c** · index 51865  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "Employee ID and link · CR → HS", end of the notes cell.  
Follows: "…Employee ID is the CR contactId. Write it to employee_id in sandbox and production."

- `X-03c` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The "promote after create" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on.
```

**67. B3-51** · index 52959  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "External System ID · HS → CR", end of the notes cell.  
Follows: "…and staff replace it with the Workday ID on the CR profile. See [G17]."

- `B3-51` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above.
```

**68. B4-HOMEAPT-1** · index 53707  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "Mailing Address and Phone", end of the notes cell.  
Follows: "Read the existing Contact mirrors. employee_phone is the staff phone field already in use."

- `B4-HOMEAPT-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: keep sending home_apt as the CentralReach address line 2, as built (Zeke's reference: the spreadsheet "United Care ABA - Client Metadata Flow - HubSpot to Central Reach").
```

**69. B3-38** · index 54292  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "Labels · State", end of the notes cell.  
Follows: "…one employee-state label per eligible Work State. Skip New Mexico and Virginia for now."

- `B3-38` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**70. B3-45** · index 54622  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "Labels · Role by state", end of the notes cell.  
Follows: "…NJ. Apply the role label for each eligible Work State. bt_to_rbt_path has no effect."

- `B3-45` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): Colorado is included in the role labels above. A BT/RBT whose bt_rbt_type is blank, or holds any value other than BT or RBT (production also has BT to RBT), has no role label added or removed; a role label the person already holds in CentralReach is left alone (BUILD-PLAN decisions 16 and 35, 11/20).
```

**71. X-36c + B3-15** · index 55867  
Under heading: "BT/RBT / CentralReach Employee requirements"; table row "Production workflows · To create", end of the notes cell.  
Follows: "…50850427. Use [SCURRENT] for the BT/RBT object type and association IDs in sandbox 52311591."

- `X-36c` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep.
```

- `B3-15` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): a Contact change queues only the linked Cases (11/21 — Zeke). A Contact-synced field on a BCBA or BT/RBT record reaches CentralReach through that employee's own workflow, the employee poller or the daily sweep. Whether a change to such a field fires the employee workflow is still to be proven in sandbox testing. The BCBA personal email is the BCBA's own personal_email, not read from the Contact.
```

**72. N-8** · index 56858  
Under heading: "Contact requirements for linked records"; table row "Guardian routing", end of the notes cell.  
Follows: "…the single Guardian Contact associated to the Case. Route changes to the linked Case."

- `N-8` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): accepted as built: a Contact change queues every Case associated with the Contact, whatever the association type or contact_category; each Case is gated and reads its own Guardian sync properties. Finding (read 11/24): no Contact value is sent to CentralReach, and a Guardian edit reaches it through the Case: the Guardian first name, last name, email and phone are Case property-sync fields (11/09), and the Case workflow, the hourly poller or the daily sweep sends the change. A separate Contact workflow is not needed for the Guardian fields.
```

**73. B3-05** · index 57127  
Under heading: "Contact requirements for linked records"; table row "Guardian fields", end of the notes cell.  
Follows: "…Ensure changes to the associated Guardian Contact reach the eligible linked Case, including phone."

- `B3-05` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): met through the Case property-sync fields. A change to the Guardian Contact changes the Case's guardian_first_name, guardian_last_name, email or phone, and the Case workflow, the hourly poller or the daily sweep sends it to CentralReach. The Case workflow's trigger list must hold all four and location; Zeke keeps the trigger lists in HubSpot.
```

**74. X-33b** · index 57322  
Under heading: "Contact requirements for linked records"; table row "BCBA personal email", end of the notes cell.  
Follows: "…for BCBA Employee personal email. The BCBA personal-email sync property is planned, creation unconfirmed."

- `X-33b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the BCBA Personal Email (138069) is read from the BCBA record's own personal_email, not from the linked Contact (already in place). 11/21 — Zeke: Contact changes reach Cases only. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the BCBA personal email is the BCBA's own personal_email, so no separate Contact workflow is needed. 11/23 — Zeke: the BT/RBT personal email is left out until the field is confirmed with Danny and United Care.
```

**75. B3-01** · index 58164  
Under heading: "Contact requirements for linked records"; table row "Production workflow · To create", end of the notes cell.  
Follows: "…verified. The six-workflow evidence is from 50850427. Current sandbox workflow work is in 52311591."

- `B3-01` (Batch 3, corrected 11/25; starts with a space)

```text
 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide.
```

**76. B3-06** · index 58593  
Under heading: "Contact requirements for linked records"; table row "Sandbox requirements", end of the notes cell.  
Follows: "…reach the linked BCBA Employee. Apply the same linked-record eligibility and exclusions as above."

- `B3-06` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): test a Guardian change by editing the Guardian Contact and checking the Case: the Case's synced Guardian property changes, and the Case workflow, the poller or the sweep sends it (record which one did). A BCBA's personal email is the BCBA's own personal_email, so no Contact email change is read for a BCBA.
```

**77. N-G02** · index 61999  
Under heading: "2. API rules that will save you debugging time".  
Follows: "…an owner ID. Resolve it to a name and email with GET /crm/v3/owners/{id} ."

- `N-G02` (Batch 2, corrected 11/25; starts with a space)

```text
 11/23 — Zeke: replaced for the Case Care Coordinator (138851): the integration reads care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status (and, from 11/25, care_coordinator_email), set by HubSpot workflows, and no longer reads hubspot_owner_id or the owners API for it. See the Care Coordinator rows in the Case requirements and in section 3.
```

**78. X-12b** · index 65195  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Mailing Address", end of the notes cell.  
Follows: "…is now the Case property sync field phone, read from the Parent/Guardian Contact (production)."

- `X-12b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the state sent to CentralReach (client state and line 2 of the service address) is stateregion; when it is blank or not a state, the Case location is used instead (an unreadable stateregion is logged as a warning by property name, not an error). For Other Location, service__stateregion_2 comes first.
```

**79. X-15b** · index 65363  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Care coordinator", end of the notes cell.  
Follows: "…the owners API. 11/14 — Danny: requires crm.objects.owners.read; Danny is adding it to prod."

- `X-15b` (Batch 1, corrected 11/25; starts with a space)

```text
 11/23 — Zeke: the Case Care Coordinator (138851) is read from the workflow fields care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status, set by HubSpot workflows; the owners API, crm.objects.owners.read and care_coordinator_name (read since 11/20) are no longer used for it. This replaces the owners API note above. 11/24 — Zeke: the Care Coordinator field (138851) is not omitted; it is built now and proven in the sandbox before production, where testing must confirm the field is populated. 11/24 — Proposed, for Zeke to confirm: no_owner sends no value (a value the integration wrote earlier is cleared); any status other than ready or no_owner leaves the CentralReach value unchanged and logs a warning. 11/25 — Zeke: the Case Care Coordinator (138851) changes from a name to three lines: care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when coordinator_export_status is ready.
```

**80. E2** · index 65795  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Supervising BCBA", end of the notes cell.  
Follows: "…link to the BCBA record, so match it to the CR provider by name."

- `E2` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Supervising BCBA (131308) suffix. Each BCBA name is sent as "<First> <Last> BCBA LBA": always " BCBA LBA", whatever licence the BCBA holds. Several BCBAs are joined by ", ". When no BCBA is associated in a supervising role, the typed ongoing_central_reach_provider_supplier is sent with " BCBA LBA" added, unless the typed text already contains BCBA or LBA as a word; a blank supplier sends nothing.
```

**81. B3-21** · index 66173  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Grad Permit Holder", end of the notes cell.  
Follows: "…automatic Grad Permit marker on the case; we will tell you where it lands."

- `B3-21` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as "<First> <Last> Grad Permit Holder". See "Grad Permit Holder" in the Case requirements. This replaces the typed-supplier comparison above.
```

**82. X-17b** · index 66786  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Client Availability", end of the notes cell.  
Follows: "finalized_client_service_hours_post_assessment (text) + client_service_hours_total (weekly hours, number)."

- `X-17b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: send only the availability text, as CentralReach holds it; the weekly hours (client_service_hours_total) are not appended. This replaces the note above.
```

**83. X-32b** · index 67105  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Total Assigned Hours (97153)", end of the notes cell.  
Follows: "…exist (total_hours_bt_12_work_schedule 59 cases, total_hours_btrbt_12 20 cases); ignore them. Per-BT hours: hours_bt_work_schedule_1 and hours_bt_work_schedule_2."

- `X-32b` (Batch 1, kept as drafted; starts with a space)

```text
 11/21 — Zeke: Total Assigned Hours is the sum of hours_bt_work_schedule_1 and bt_rbt_2_work_schedule, added by the integration (a blank counts as 0). total_hours_bt1bt2_work_schedule is not used (its formula gives 2 on every Case). This replaces the note above. 11/23 — Zeke: use a HubSpot total when there is one, otherwise add the two hours. Finding (read 11/23): no change was needed: the only usable total, total_hours_btrbt_12, is a formula of the same two hours and equals the sum wherever it is filled.
```

**84. C2 + B4-SVC-2** · index 67942  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Service Location Address", end of the notes cell.  
Follows: "…More Than One Location). Home: full_home_address. Other: service__street_address, service__apt, service__city, service__postal_code (combined in service_address__other)."

- `C2` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Child's House and Other Location are both built from the structured address parts in CentralReach's format: <street> <apt>, a line break, then <City> <ST> <ZIP>. full_home_address is not read: its format can't be converted reliably. A blank street sends nothing. More Than One Location uses the home parts, as Child's House does. 11/24 — Decided (Zeke approved the recommendation): a street that already holds a whole one-line address is split into the two lines only when a state comes before the ZIP at its end; the separate city, state and ZIP are then not added. Any other street is used as typed, with the separate parts on line 2.
```

- `B4-SVC-2` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: for phase one, line 1 is sent as built; clean-up rules for the street text of existing records are set in the phase two review.
```

**85. X-14** · index 68039  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Service Location Address 2", end of the notes cell.  
Follows: "service_address__other (Location #2-Other)."

- `X-14` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): Address 2 is treated as blank when service_address__other holds nothing but commas and one state, for example ",  , New York ": nothing is sent, and an Address 2 the integration wrote earlier is cleared. Any other value is sent as stored (More Than One Location only).
```

**86. X-09b + B4-ALG-2** · index 68128  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Known Allergies", end of the notes cell.  
Follows: "allergies (Yes/No) + allergies__yes__explain."

- `X-09b` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: Denial sends "None"; Confirmed with an explanation sends the explanation alone; Confirmed with no explanation, or with one such as "NA", "N/A" or "none", sends "Yes".
```

- `B4-ALG-2` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: an explanation such as "Not sure", "unknown" or "NKA" is sent as typed; any clean-up is decided in the phase two review.
```

**87. X-18b** · index 69143  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Severity Level", end of the notes cell.  
Follows: "severity_level_clinical (Level 1, 2, 3)."

- `X-18b` (Batch 1, kept as drafted; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: the digit only ("Level 2" sends "2"). A stored value with no digit is sent as stored.
```

**88. B3-24 + B4-PHYS-2** · index 69659  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Referring Physician, Credentials and NPI", end of the notes cell.  
Follows: "Medicaid: physician_name + npi_number. Commercial: physician_name__commercial + npi_number__commercial. Pick by insurance type."

- `B3-24` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: sent in CentralReach's form: the name, one space, then the NPI, with no comma (a trailing comma on the name is dropped). Name only or NPI only is sent alone. The Medicaid or commercial pair is chosen by n1_what_type_of_insurance.
```

- `B4-PHYS-2` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: for phase one the physician name is sent as stored, so a suffix such as ", MD" stays; any clean-up is decided in the phase two review.
```

**89. X-08b** · index 70592  
Under heading: "3. Client (CentralReach) to Case (HubSpot)"; table row "Referral Source", end of the notes cell.  
Follows: "referral_source (read-only in HubSpot, fine to read)."

- `X-08b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: send referral_source as stored, Bassy-Americare included. When it is Other, send the Case's referral_other ("Referral - Other", a sync of the Contact's other___hear_about_us_) instead. 11/23 — Decided (Zeke approved the recommendation): if that is blank, send "Other". 11/24 — Decided (applied from Zeke's 11/24 rulings): built now and proven in the sandbox before production; referral_other is deployed from the sandbox to production.
```

**90. B3-19** · index 71917  
Under heading: "4. Staffing: read associations, not fields"; table row "Supervising BCBA", end of the notes cell.  
Follows: "…cases. A BCBA marked Outgoing with no removal date is still active (Sara's rule)."

- `B3-19` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Zeke: no date logic; the association label is the signal. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288) and Outgoing Supervising BCBA (135), with " BCBA LBA" added. The typed supplier is sent only when none of these is on the Case, and a blank typed supplier sends nothing. On Leave BCBA (236) is never sent. This replaces the typed-supplier and "still active" notes above.
```

**91. X-21a** · index 72157  
Under heading: "4. Staffing: read associations, not fields"; table row "SUB BCBA", end of the notes cell.  
Follows: "…Supervising BCBA on leave (On Leave BCBA = 236). Does CR need the substitute?"

- `X-21a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Outgoing SUB BCBA is Case → BCBA 288 in production (paired 289); its removal shows the On Leave BCBA is back. 11/24 — Zeke: CentralReach gets the substitute: with no Supervising BCBA (82) on the Case, the SUB BCBA is sent as Supervising BCBA (131308); see "Staffing association read" in the Case requirements.
```

**92. B3-20** · index 72227  
Under heading: "4. Staffing: read associations, not fields"; table row "Outgoing Supervising BCBA", end of the notes cell.  
Follows: "Leaving; not the active BCBA."

- `B3-20` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Zeke: no date logic; the association label is the signal. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288) and Outgoing Supervising BCBA (135), with " BCBA LBA" added. The typed supplier is sent only when none of these is on the Case, and a blank typed supplier sends nothing. On Leave BCBA (236) is never sent. This replaces the typed-supplier and "still active" notes above.
```

**93. B3-23** · index 72593  
Under heading: "4. Staffing: read associations, not fields"; table row "Outgoing BT 1 / Outgoing BT 2", end of the notes cell.  
Follows: "Leaving. Still active until a removal date passes."

- `B3-23` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. This replaces the removal-date note above.
```

**94. B3-13** · index 74257  
Under heading: "5. BCBA"; table row "Primary Email (Work Email)", end of the notes cell.  
Follows: "Sara confirmed (Oct 22): ucaba_email_address "UCABA Email Address" (104 filled). No new field."

- `B3-13` (Batch 3, kept as drafted; starts with a space)

```text
 11/21 — Zeke: the BCBA primary email is the BCBA record's own email property; ucaba_email_address is no longer read. 11/23 — Zeke: the personal email is personal_email. This replaces the field names above.
```

**95. B4-PAYOR-1** · index 74859  
Under heading: "5. BCBA"; table row "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna", end of the notes cell.  
Follows: "…the three TBD rows and the "not built for NY" note: NY is built."

- `B4-PAYOR-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" is turned on in the sandbox to test. The label each option sends is in the BCBA requirements, row "Label targets · Credentialing".
```

**96. B3-08** · index 75073  
Under heading: "5. BCBA"; table row "Personal Email", end of the notes cell.  
Follows: "email on the BCBA's Contact (BCBA to Contact association 17)."

- `B3-08` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above.
```

**97. X-43b** · index 75153  
Under heading: "5. BCBA"; table row "Salaried", end of the notes cell.  
Follows: "work_status "Hourly or Salary?" = Salaried."

- `X-43b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: Salaried is a CentralReach label. work_status = Salaried sends the employee label Salaried (1132653), already in place.
```

**98. B4-CC-1** · index 75326  
Under heading: "5. BCBA"; table row "Care Coordinator", end of the notes cell.  
Follows: "…the owners API. 11/14 — Danny: requires crm.objects.owners.read; Danny is adding it to prod."

- `B4-CC-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the BCBA Care Coordinator is sent to the CentralReach Employee metadata field Care Coordinator (140495) as three lines: the BCBA record's care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when the BCBA's coordinator_export_status is ready, as on the Case. hubspot_owner_id, the owners API and crm.objects.owners.read are not used. This replaces the owner note above.
```

**99. B4-HOMEAPT-2** · index 76766  
Under heading: "6. BT/RBT"; table row "Mailing Address", end of the notes cell.  
Follows: "street_home, location_city, state_home, postal_code_home, employee_phone. Read-only mirrors of the Contact."

- `B4-HOMEAPT-2` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: keep sending home_apt as the CentralReach address line 2, as built (Zeke's reference: the spreadsheet "United Care ABA - Client Metadata Flow - HubSpot to Central Reach").
```

**100. B3-47** · index 77331  
Under heading: "6. BT/RBT"; table row "Active Staffed", end of the notes cell.  
Follows: "…Case Load employee field created; the integration will fill it from active_cases_count (display only)."

- `B3-47` (Batch 3, kept as drafted; starts with a space)

```text
 11/16 — Zeke: the CentralReach employee field is Active Case Count, metadata ID 147882. Finding (read 11/24): the display-only mapping from active_cases_count is built and sent.
```

**101. X-30b** · index 78776  
Under heading: "7. Client dashboard labels (HubSpot to CR)".  
Follows: "…CentralReach label test, not before. Until then nothing is sent to CR for staffing_status."

- `X-30b` (Batch 1, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold was lifted on 11/20: Active / Inactive, the three staffing labels of [G19] and Billing Hold removal are built and sent (already in place).
```

**102. B3-27** · index 79242  
Under heading: "7. Client dashboard labels (HubSpot to CR)"; table row "Active / Inactive", end of the notes cell.  
Follows: "…status change. Nothing is sent to CR for case_status until the test is run."

- `B3-27` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept.
```

**103. B3-30** · index 81337  
Under heading: "7. Client dashboard labels (HubSpot to CR)"; table row "Staffing-status labels — Danny 11/06", end of the notes cell.  
Follows: "…or remove a label, Zeke decides whether the row is sent add-only or held."

- `B3-30` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so the add-only hold is lifted and the replace and remove rules above apply as written (BUILD-PLAN decisions 13 and 14). Only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]); a retired staffing label is removed if the record holds it.
```

**104. B3-39** · index 88980  
Under heading: "8. BCBA dashboard labels"; table row "CO / NY / NJ Employee", end of the notes cell.  
Follows: "…— TO CONFIRM IN PROD TESTING”: New Mexico / Virginia — skip for now."

- `B3-39` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**105. B4-CRED-3** · index 89886  
Under heading: "8. BCBA dashboard labels"; table row "(no CR label)", end of the notes cell.  
Follows: "…1107647, CO 1107651 (both under Billing Hold Medicaid affiliation). No NJ or state-specific labels."

- `B4-CRED-3` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group "New Employee On-boarding", not the client "Funding Source" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above.
```

**106. B3-28** · index 90282  
Under heading: "8. BCBA dashboard labels"; table row "Billing Hold Medicaid affiliation", end of the notes cell.  
Follows: "…as written; if not, the previous label stays until staff remove it in CentralReach."

- `B3-28` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept.
```

**107. B3-40** · index 90601  
Under heading: "9. BT dashboard labels"; table row "CO / NY / NJ Employee", end of the notes cell.  
Follows: "…— TO CONFIRM IN PROD TESTING”: New Mexico / Virginia — skip for now."

- `B3-40` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**108. X-19b** · index 93180  
Under heading: "Optidge will do".  
Follows: "…has label GRAD Student- LBA NY 1092164 and metadata field Grad Permit Holder 136052."

- `X-19b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; no other property is read, and the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as "<First> <Last> Grad Permit Holder", and Supervising BCBA (131308) is the BCBA(s) on the holder's Grad Permit Supervisor link (151) with " BCBA LBA"; with no 151 link, 131308 is not sent and a warning is logged. The holder's own name is never sent to 131308. 11/24 — Decided (Zeke approved the recommendation): when a Case has two Supervising BCBAs and only one is a Grad Permit holder, both 136052 and 131308 are left out (CentralReach keeps its values) and a warning is logged.
```

**109. B3-33** · index 95128  
Under heading: "Still open with United Care".  
Follows: "…or remove a label, Zeke decides whether the row is sent add-only or held."

- `B3-33` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it.
```

**110. B3-41** · index 95787  
Under heading: "Still open with United Care".  
Follows: "…for now, per the feedback continuation under “10/29 — TO CONFIRM IN PROD TESTING”."

- `B3-41` (Batch 3, kept as drafted; starts with a space)

```text
 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning).
```

**111. X-25a** · index 96852  
Under heading: "Still open with United Care".  
Follows: "…56693572653 and BCBA 45942219038. A format check in the integration is pending this answer."

- `X-25a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the integration checks that a filled workday_id is exactly 7 digits; any other value ends the run as error with no CentralReach call. Pending final confirmation of the format by United Care. Finding (read 11/23): 645 of 650 production values are 7 digits; the other 5 end as error until fixed. 11/24 — Zeke: he fixes the 5 malformed production values and gets Sara's final word.
```

**112. X-40** · index 97484  
Under heading: "Still open with United Care".  
Follows: "…or decide a solution. A read-only check on 11/17 found neither person in CR."

- `X-40` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/23): 1034820 is one CentralReach employee (4499766); the existing record was kept. 2002628 is still not found.
```

**113. X-04** · index 98397  
Under heading: "Still open with United Care".  
Follows: "…for United Care's confirmation, and check at go-live which employees are already in CR."

- `X-04` (Batch 2, kept as drafted; starts with a space)

```text
 Finding (read 11/23): after the CR API user was connected, of the Entered in CentralReach = Yes employees, 210 BT/RBT and 99 BCBA are found by Workday ID (they end waiting, no create), and 181 BT/RBT and 11 BCBA are in CR only by email or name. Those 192 would be created a second time if their creates box were ticked; their employee_id is written first, in Phase II.
```

**114. B3-48** · index 102208  
Under heading: "For you to confirm".  
Follows: "…CR metadata ID and the mapping are still to be added to the integration."

- `B3-48` (Batch 3, kept as drafted; starts with a space)

```text
 11/16 — Zeke: the CentralReach employee field is Active Case Count, metadata ID 147882. Finding (read 11/24): the display-only mapping from active_cases_count is built and sent.
```

**115. B3-18** · index 103448  
Under heading: "For you to confirm".  
Follows: "…client secret used for webhook signature verification have been updated for active sandbox 52311591."

- `B3-18` (Batch 3, corrected 11/25; starts with a space)

```text
 11/23 — Zeke: the Case Care Coordinator (138851) is read from care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status (and, from 11/25, care_coordinator_email), so crm.objects.owners.read is not needed for the Case.
```

**116. B3-09** · index 104910  
Under heading: "Dated feedback follow-ups".  
Follows: "…source internal name is unspecified; current_primary_bt workflow/custom-code handling remains a consideration, not confirmed implementation."

- `B3-09` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above.
```

**117. B3-02** · index 105173  
Under heading: "Dated feedback follow-ups".  
Follows: "…of the triggers. These are requests, not a statement that the workflow is implemented."

- `B3-02` (Batch 3, corrected 11/25; starts with a space)

```text
 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide.
```

**118. X-41a** · index 106493  
Under heading: "11. What we can set up for you".  
Follows: "…Treat it as a one-way latch: if someone unticks the box later, keep syncing."

- `X-41a` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: in production the two gate checkboxes are checked before this rule: a record with no CR ID needs centralreach_creates_only, a record with a CR ID needs centralreach_updates_only. Unticking centralreach_updates_only stops updates even when this rule is met, so in production this rule no longer holds on its own. See the 11/23 production gating notes in [G17].
```

**119. B3-03** · index 107270  
Under heading: "11. What we can set up for you".  
Follows: "…live on Contacts, so watch Contact changes for contacts linked to a gated record."

- `B3-03` (Batch 3, corrected 11/25; starts with a space)

```text
 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide.
```

**120. B3-04** · index 111669  
Under heading: "10/28 DANNY’S Feedback!    Design: looks right. Using the CR ID for ongoing updates also solves the backfill gap (the 74 cases that already have a CR Client ID will sync without the box). A few notes:".  
Follows: "Add a 4th ongoing workflow for Contacts (guardian name/email, BCBA personal email)."

- `B3-04` (Batch 3, corrected 11/25; starts with a space)

```text
 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide.
```

**121. B3-10** · index 113576  
Under heading: "10/29  - Diff Review Pending Leave For Now -  Final confirm"; table row "BCBA", end of the notes cell.  
Follows: "…personal email.” This is a planned sync-property addition; the note does not confirm completion."

- `B3-10` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above.
```

**122. X-13** · index 114308  
Under heading: "10/29  - Diff Review Pending Leave For Now -  Final confirm"; table row "Alternate service address — Case", end of the notes cell.  
Follows: "…field’s internal name is not specified. The destination spelling was confirmed in sandbox 52311591."

- `X-13` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: not needed; see the Case requirements row "Production follow-up · Pending".
```

**123. B3-11** · index 114650  
Under heading: "10/29  - Diff Review Pending Leave For Now -  Final confirm".  
Follows: "…clearest production checklist is: BCBA personal email, staff phone sync, and the alternate-service-address workflow."

- `B3-11` (Batch 3, kept as drafted; starts with a space)

```text
 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above.
```

**124. X-21b** · index 120542  
Under heading: "Current sandbox configuration and ID crosswalk".  
Follows: ""

- `X-21b` (Batch 1, kept as drafted; no leading space)

```text
11/23 — Zeke: Case → BCBA · Outgoing SUB BCBA: production 288 (paired 289), sandbox 221 (paired 220).
```

**125. B3-46** · index 123423  
Under heading: "W1 — Sandbox – CentralReach – Case Ongoing Refresh".  
Follows: "…changes when an existing CentralReach Client ID is present. 13 properties; 26 event groups."

- `B3-46` (Batch 3, kept as drafted; starts with a space)

```text
 Finding (read 11/24): W1 is a historical snapshot of 50850427. The production Case workflow's trigger list is kept by Zeke in HubSpot (11/23) and must hold the four Guardian properties, guardian_first_name, guardian_last_name, email and phone, and location, which W1 does not. See the Case requirements row "Production workflows · To create".
```

### Tab: Change detection Architecture (`t.yjiornmys9tz`), 9 inserts

**126. X-41b** · index 4989  
Under heading: "Latest decisions and boundaries".  
Follows: "…stage, active-status, or original-gate restriction. ID availability is not proof of complete prior sync."

- `X-41b` (Batch 1, kept as drafted; starts with a space)

```text
 11/23 — Zeke: in production the two gate checkboxes are checked before this rule: a record with no CR ID needs centralreach_creates_only, a record with a CR ID needs centralreach_updates_only. Unticking centralreach_updates_only stops updates even when this rule is met, so in production this rule no longer holds on its own. See the 11/23 production gating notes in [G17].
```

**127. X-27** · index 6177  
Under heading: "Latest decisions and boundaries".  
Follows: "…1 hour and 4 hours, then dead-letter; a record with no change writes nothing."

- `X-27` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: CentralReach API tier is Core: 150,000 calls a month, $0.003 a call over. Sandbox testing writes to the same CentralReach, so it uses the same allowance. Open items: measure the real monthly cost and keep the code under the cap, before existing records are added; and check whether HubSpot's webhooks journal reduces calls. Before cutover: a daily CentralReach call count with an alert, and one retry (not five) for daily-sweep runs.
```

**128. B4-FAIL-1** · index 6380  
Under heading: "Latest decisions and boundaries".  
Follows: "…dead-letter queue is not empty. A second view lists records with last_sync_status = waiting."

- `B4-FAIL-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: the daily sweep does not skip records in error; a record in error stays in the sweep. The dead-letter and poller-failure alert emails go to Zeke (Optidge), for now.
```

**129. X-30a** · index 6713  
Under heading: "Latest decisions and boundaries".  
Follows: "…are not met until a CentralReach test shows whether a label can be removed."

- `X-30a` (Batch 1, kept as drafted; starts with a space)

```text
 Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold was lifted on 11/20: Active / Inactive, the three staffing labels of [G19] and Billing Hold removal are built and sent (already in place).
```

**130. X-24 + B4-LBLREAD-1 + B4-X7-1** · index 7602  
Under heading: "Latest decisions and boundaries".  
Follows: "…no HubSpot record is linked to is not linked and shows waiting. See [G17]."

- `X-24` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: CentralReach can take a while to show a label change. Current retry behaviour of the build (not a requirement): after an unconfirmed label POST, the first retry waits about 150 seconds.
```

- `B4-LBLREAD-1` (Batch 4, new; starts with a space)

```text
 11/25 — Zeke: "Do a fresh read of the labels." The integration reads the contact's labels immediately before every label write, so labels staff add by hand in CentralReach are kept.
```

- `B4-X7-1` (Batch 4, new; starts with a space)

```text
 11/24 — Decided (Zeke approved the recommendation): before every client and employee update, the integration reads the CentralReach record and sends it back whole with only the mapped fields changed, so CentralReach does not blank the fields the integration does not send. 11/25 — Zeke: accepted: a CentralReach edit made in the few seconds between that read and the update is overwritten.
```

**131. X-37** · index 8282  
Under heading: "Latest decisions and boundaries".  
Follows: "…full build, final sandbox test plan, deploy while the app is stopped, sandbox testing."

- `X-37` (Batch 2, kept as drafted; starts with a space)

```text
 11/24 — Zeke: the poller runs every 5 minutes during sandbox testing (set by the poller's schedule setting) and is turned on for the end-to-end tests once the changes are deployed. At cutover the setting is removed, so production polls hourly.
```

**132. X-28** · index 8643  
Under heading: "Latest decisions and boundaries".  
Follows: "…a person can change the ID on the CR profile although the API cannot."

- `X-28` (Batch 2, kept as drafted; starts with a space)

```text
 11/23 — Zeke: the CentralReach API acts as one user, one production employee record, now connected to clients and employees (a 404 on a contact can mean the API user is not connected to it). Cutover tasks: auto-connect from that employee record to all new clients, and a dedicated API user (owner Danny).
```

## Request body (one revision-guarded batch, highest index first per tab)

132 `insertText` requests. Generated from the texts above by script, not retyped. Re-read the doc immediately before sending; if the revision is not `AHj4eMRPezFu…`, recompute every index from the anchors above and do not send this body.

```json
{
 "requests": [
  {
   "insertText": {
    "location": {
     "index": 8445,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": "\n[SCURRENT] Current sandbox configuration and ID crosswalk · Sandbox 52311591 object types and association IDs against production 50317927."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 4564,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": "\n[GBR] Business rules · Requirement 1 (initial creation) and Requirement 2 (ongoing updates), with the four Case Cleanup-stage exclusions.\n[GER] Entity requirements · Field and label mappings by entity, the CentralReach required create fields and the sandbox rows. Test these first in sandbox 52311591.\n[GER-REQ] CentralReach required create fields · What CentralReach needs to create a client or an employee and what happens when a field is blank.\n[GER-CASE] Case / CentralReach Client requirements · Case field, label, staffing and exclusion rows, with the sandbox row.\n[GER-BCBA] BCBA / CentralReach Employee requirements · BCBA fields, labels, Grad Permit associations and the sandbox row.\n[GER-BT] BT/RBT / CentralReach Employee requirements · BT/RBT fields, role and state labels and the sandbox row.\n[GER-CONTACT] Contact requirements for linked records · Guardian routing and what a Contact change does."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 4288,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": " 11/19: see [G19]."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 4093,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": " 11/23: production gating (two checkboxes, centralreach_creates_only and centralreach_updates_only; existing records are Phase II) is in [G17]."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 2300,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": " 11/24 — Zeke: check the production portal first for fields and live example records (read-only), then CentralReach, and the sandbox last."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 1090,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": " See [GBR] for Requirements 1 and 2."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 306,
     "tabId": "t.yt4axx5fffdf"
    },
    "text": " 11/24 — Note: decisions made on Monday 11/23, Tuesday 11/24 and Wednesday 11/25 are added to this document as dated notes. \"11/23 — Zeke\", \"11/24 — Zeke\" or \"11/25 — Zeke\" marks a rule in his recorded words; \"Decided (Zeke approved the recommendation)\" marks a rule he approved as recommended, and \"Decided (applied from Zeke's 11/24 rulings)\" one that follows from his rulings, both in the team's wording; \"Finding (read 11/23)\" or \"Finding (read 11/24)\" marks what a read-only check of HubSpot, CentralReach or the code found that day; \"Proposed, for Zeke to confirm\" marks a proposal he has not confirmed. Unless a note says it is already in place, a rule dated 11/23 to 11/25 that changes what the integration sends ships with the next deploy: the sandbox first, then production once its HubSpot properties exist. The full record, with his words quoted, is in the repository: docs/workstreams/architecture-update/BUILD-PACKAGE-DRAFT-2026-11-23.md and BUILD-PLAN.md section 4 (decision 39 onward). Where this document and those files differ, the repository files win until this document is updated."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 123423,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): W1 is a historical snapshot of 50850427. The production Case workflow's trigger list is kept by Zeke in HubSpot (11/23) and must hold the four Guardian properties, guardian_first_name, guardian_last_name, email and phone, and location, which W1 does not. See the Case requirements row \"Production workflows · To create\"."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 120542,
     "tabId": "t.0"
    },
    "text": "11/23 — Zeke: Case → BCBA · Outgoing SUB BCBA: production 288 (paired 289), sandbox 221 (paired 220)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 114650,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 114308,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: not needed; see the Case requirements row \"Production follow-up · Pending\"."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 113576,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 111669,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 107270,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 106493,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: in production the two gate checkboxes are checked before this rule: a record with no CR ID needs centralreach_creates_only, a record with a CR ID needs centralreach_updates_only. Unticking centralreach_updates_only stops updates even when this rule is met, so in production this rule no longer holds on its own. See the 11/23 production gating notes in [G17]."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 105173,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 104910,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 103448,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the Case Care Coordinator (138851) is read from care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status (and, from 11/25, care_coordinator_email), so crm.objects.owners.read is not needed for the Case."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 102208,
     "tabId": "t.0"
    },
    "text": " 11/16 — Zeke: the CentralReach employee field is Active Case Count, metadata ID 147882. Finding (read 11/24): the display-only mapping from active_cases_count is built and sent."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 98397,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/23): after the CR API user was connected, of the Entered in CentralReach = Yes employees, 210 BT/RBT and 99 BCBA are found by Workday ID (they end waiting, no create), and 181 BT/RBT and 11 BCBA are in CR only by email or name. Those 192 would be created a second time if their creates box were ticked; their employee_id is written first, in Phase II."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 97484,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/23): 1034820 is one CentralReach employee (4499766); the existing record was kept. 2002628 is still not found."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 96852,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the integration checks that a filled workday_id is exactly 7 digits; any other value ends the run as error with no CentralReach call. Pending final confirmation of the format by United Care. Finding (read 11/23): 645 of 650 production values are 7 digits; the other 5 end as error until fixed. 11/24 — Zeke: he fixes the 5 malformed production values and gets Sara's final word."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 95787,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 95128,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 93180,
     "tabId": "t.0"
    },
    "text": " 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; no other property is read, and the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as \"<First> <Last> Grad Permit Holder\", and Supervising BCBA (131308) is the BCBA(s) on the holder's Grad Permit Supervisor link (151) with \" BCBA LBA\"; with no 151 link, 131308 is not sent and a warning is logged. The holder's own name is never sent to 131308. 11/24 — Decided (Zeke approved the recommendation): when a Case has two Supervising BCBAs and only one is a Grad Permit holder, both 136052 and 131308 are left out (CentralReach keeps its values) and a warning is logged."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 90601,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 90282,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 89886,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group \"New Employee On-boarding\", not the client \"Funding Source\" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 88980,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 81337,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so the add-only hold is lifted and the replace and remove rules above apply as written (BUILD-PLAN decisions 13 and 14). Only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]); a retired staffing label is removed if the record holds it."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 79242,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 78776,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold was lifted on 11/20: Active / Inactive, the three staffing labels of [G19] and Billing Hold removal are built and sent (already in place)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 77331,
     "tabId": "t.0"
    },
    "text": " 11/16 — Zeke: the CentralReach employee field is Active Case Count, metadata ID 147882. Finding (read 11/24): the display-only mapping from active_cases_count is built and sent."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 76766,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: keep sending home_apt as the CentralReach address line 2, as built (Zeke's reference: the spreadsheet \"United Care ABA - Client Metadata Flow - HubSpot to Central Reach\")."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 75326,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: the BCBA Care Coordinator is sent to the CentralReach Employee metadata field Care Coordinator (140495) as three lines: the BCBA record's care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when the BCBA's coordinator_export_status is ready, as on the Case. hubspot_owner_id, the owners API and crm.objects.owners.read are not used. This replaces the owner note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 75153,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Salaried is a CentralReach label. work_status = Salaried sends the employee label Salaried (1132653), already in place."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 75073,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 74859,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: the workflow \"BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)\" is turned on in the sandbox to test. The label each option sends is in the BCBA requirements, row \"Label targets · Credentialing\"."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 74257,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: the BCBA primary email is the BCBA record's own email property; ucaba_email_address is no longer read. 11/23 — Zeke: the personal email is personal_email. This replaces the field names above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 72593,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. This replaces the removal-date note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 72227,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: no date logic; the association label is the signal. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288) and Outgoing Supervising BCBA (135), with \" BCBA LBA\" added. The typed supplier is sent only when none of these is on the Case, and a blank typed supplier sends nothing. On Leave BCBA (236) is never sent. This replaces the typed-supplier and \"still active\" notes above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 72157,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Outgoing SUB BCBA is Case → BCBA 288 in production (paired 289); its removal shows the On Leave BCBA is back. 11/24 — Zeke: CentralReach gets the substitute: with no Supervising BCBA (82) on the Case, the SUB BCBA is sent as Supervising BCBA (131308); see \"Staffing association read\" in the Case requirements."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 71917,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: no date logic; the association label is the signal. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288) and Outgoing Supervising BCBA (135), with \" BCBA LBA\" added. The typed supplier is sent only when none of these is on the Case, and a blank typed supplier sends nothing. On Leave BCBA (236) is never sent. This replaces the typed-supplier and \"still active\" notes above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 70592,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: send referral_source as stored, Bassy-Americare included. When it is Other, send the Case's referral_other (\"Referral - Other\", a sync of the Contact's other___hear_about_us_) instead. 11/23 — Decided (Zeke approved the recommendation): if that is blank, send \"Other\". 11/24 — Decided (applied from Zeke's 11/24 rulings): built now and proven in the sandbox before production; referral_other is deployed from the sandbox to production."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 69659,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: sent in CentralReach's form: the name, one space, then the NPI, with no comma (a trailing comma on the name is dropped). Name only or NPI only is sent alone. The Medicaid or commercial pair is chosen by n1_what_type_of_insurance. 11/25 — Zeke: for phase one the physician name is sent as stored, so a suffix such as \", MD\" stays; any clean-up is decided in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 69143,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: the digit only (\"Level 2\" sends \"2\"). A stored value with no digit is sent as stored."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 68128,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: Denial sends \"None\"; Confirmed with an explanation sends the explanation alone; Confirmed with no explanation, or with one such as \"NA\", \"N/A\" or \"none\", sends \"Yes\". 11/25 — Zeke: an explanation such as \"Not sure\", \"unknown\" or \"NKA\" is sent as typed; any clean-up is decided in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 68039,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): Address 2 is treated as blank when service_address__other holds nothing but commas and one state, for example \",  , New York \": nothing is sent, and an Address 2 the integration wrote earlier is cleared. Any other value is sent as stored (More Than One Location only)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 67942,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Child's House and Other Location are both built from the structured address parts in CentralReach's format: <street> <apt>, a line break, then <City> <ST> <ZIP>. full_home_address is not read: its format can't be converted reliably. A blank street sends nothing. More Than One Location uses the home parts, as Child's House does. 11/24 — Decided (Zeke approved the recommendation): a street that already holds a whole one-line address is split into the two lines only when a state comes before the ZIP at its end; the separate city, state and ZIP are then not added. Any other street is used as typed, with the separate parts on line 2. 11/25 — Zeke: for phase one, line 1 is sent as built; clean-up rules for the street text of existing records are set in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 67105,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: Total Assigned Hours is the sum of hours_bt_work_schedule_1 and bt_rbt_2_work_schedule, added by the integration (a blank counts as 0). total_hours_bt1bt2_work_schedule is not used (its formula gives 2 on every Case). This replaces the note above. 11/23 — Zeke: use a HubSpot total when there is one, otherwise add the two hours. Finding (read 11/23): no change was needed: the only usable total, total_hours_btrbt_12, is a formula of the same two hours and equals the sum wherever it is filled."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 66786,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: send only the availability text, as CentralReach holds it; the weekly hours (client_service_hours_total) are not appended. This replaces the note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 66173,
     "tabId": "t.0"
    },
    "text": " 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as \"<First> <Last> Grad Permit Holder\". See \"Grad Permit Holder\" in the Case requirements. This replaces the typed-supplier comparison above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 65795,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Supervising BCBA (131308) suffix. Each BCBA name is sent as \"<First> <Last> BCBA LBA\": always \" BCBA LBA\", whatever licence the BCBA holds. Several BCBAs are joined by \", \". When no BCBA is associated in a supervising role, the typed ongoing_central_reach_provider_supplier is sent with \" BCBA LBA\" added, unless the typed text already contains BCBA or LBA as a word; a blank supplier sends nothing."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 65363,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the Case Care Coordinator (138851) is read from the workflow fields care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status, set by HubSpot workflows; the owners API, crm.objects.owners.read and care_coordinator_name (read since 11/20) are no longer used for it. This replaces the owners API note above. 11/24 — Zeke: the Care Coordinator field (138851) is not omitted; it is built now and proven in the sandbox before production, where testing must confirm the field is populated. 11/24 — Proposed, for Zeke to confirm: no_owner sends no value (a value the integration wrote earlier is cleared); any status other than ready or no_owner leaves the CentralReach value unchanged and logs a warning. 11/25 — Zeke: the Case Care Coordinator (138851) changes from a name to three lines: care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when coordinator_export_status is ready."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 65195,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the state sent to CentralReach (client state and line 2 of the service address) is stateregion; when it is blank or not a state, the Case location is used instead (an unreadable stateregion is logged as a warning by property name, not an error). For Other Location, service__stateregion_2 comes first."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 61999,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: replaced for the Case Care Coordinator (138851): the integration reads care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status (and, from 11/25, care_coordinator_email), set by HubSpot workflows, and no longer reads hubspot_owner_id or the owners API for it. See the Care Coordinator rows in the Case requirements and in section 3."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 58593,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): test a Guardian change by editing the Guardian Contact and checking the Case: the Case's synced Guardian property changes, and the Case workflow, the poller or the sweep sends it (record which one did). A BCBA's personal email is the BCBA's own personal_email, so no Contact email change is read for a BCBA."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 58164,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 57322,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the BCBA Personal Email (138069) is read from the BCBA record's own personal_email, not from the linked Contact (already in place). 11/21 — Zeke: Contact changes reach Cases only. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the BCBA personal email is the BCBA's own personal_email, so no separate Contact workflow is needed. 11/23 — Zeke: the BT/RBT personal email is left out until the field is confirmed with Danny and United Care."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 57127,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): met through the Case property-sync fields. A change to the Guardian Contact changes the Case's guardian_first_name, guardian_last_name, email or phone, and the Case workflow, the hourly poller or the daily sweep sends it to CentralReach. The Case workflow's trigger list must hold all four and location; Zeke keeps the trigger lists in HubSpot."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 56858,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): accepted as built: a Contact change queues every Case associated with the Contact, whatever the association type or contact_category; each Case is gated and reads its own Guardian sync properties. Finding (read 11/24): no Contact value is sent to CentralReach, and a Guardian edit reaches it through the Case: the Guardian first name, last name, email and phone are Case property-sync fields (11/09), and the Case workflow, the hourly poller or the daily sweep sends the change. A separate Contact workflow is not needed for the Guardian fields."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 55867,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep. 11/24 — Finding (read 11/24): a Contact change queues only the linked Cases (11/21 — Zeke). A Contact-synced field on a BCBA or BT/RBT record reaches CentralReach through that employee's own workflow, the employee poller or the daily sweep. Whether a change to such a field fires the employee workflow is still to be proven in sandbox testing. The BCBA personal email is the BCBA's own personal_email, not read from the Contact."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 54622,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): Colorado is included in the role labels above. A BT/RBT whose bt_rbt_type is blank, or holds any value other than BT or RBT (production also has BT to RBT), has no role label added or removed; a role label the person already holds in CentralReach is left alone (BUILD-PLAN decisions 16 and 35, 11/20)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 54292,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 53707,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: keep sending home_apt as the CentralReach address line 2, as built (Zeke's reference: the spreadsheet \"United Care ABA - Client Metadata Flow - HubSpot to Central Reach\")."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 52959,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 51865,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The \"promote after create\" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 50912,
     "tabId": "t.0"
    },
    "text": " 11/24 — Finding (read 11/24): the BCBA personal email (CentralReach 138069) is read from the BCBA record's own personal_email (11/23 — Zeke), not from the linked Contact. Association 17 is not read for it and no personal-email sync property is needed. This replaces the Contact read above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 50444,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep. 11/24 — Finding (read 11/24): a Contact change queues only the linked Cases (11/21 — Zeke). A Contact-synced field on a BCBA or BT/RBT record reaches CentralReach through that employee's own workflow, the employee poller or the daily sweep. Whether a change to such a field fires the employee workflow is still to be proven in sandbox testing. The BCBA personal email is the BCBA's own personal_email, not read from the Contact."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 49171,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 48713,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group \"New Employee On-boarding\", not the client \"Funding Source\" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 48215,
     "tabId": "t.0"
    },
    "text": " 11/25 — Zeke: the BCBA credential labels are the stateless labels in the CentralReach label group \"New Employee On-boarding\", not the client \"Funding Source\" labels. They come from ny_insurance_labels, nj_insurance_labels and co_insurance_labels; credentialed_insurances__ny is not used. Aetna-NY, Aetna-CO and the New Jersey option Aetna send Aetna (1107649). Cigna-NY, Cigna-CO and the New Jersey option Cigna send Cigna (1107650). Carelon-NY and Carelon-CO send Carelon (1132654). MCD FFS-NY sends NY Medicaid (1107647, already in place). MCD-CO sends CO Medicaid (1107651). MCD-NJ and Horizon-NJ send no label. The New Jersey options Aetna and Cigna exist in production only. This answers the open mapping questions above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 47411,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee exist in CentralReach but are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 47138,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Salaried is a CentralReach label. work_status = Salaried sends the employee label Salaried (1132653), already in place. 11/25 — Zeke: the BCBA Care Coordinator is sent to the CentralReach Employee metadata field Care Coordinator (140495) as three lines: the BCBA record's care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when the BCBA's coordinator_export_status is ready, as on the Case. hubspot_owner_id, the owners API and crm.objects.owners.read are not used. This replaces the owner note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 46586,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the BCBA Personal Email (138069) is read from the BCBA record's own personal_email, not from the linked Contact (already in place). 11/21 — Zeke: Contact changes reach Cases only. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the BCBA personal email is the BCBA's own personal_email, so no separate Contact workflow is needed. 11/23 — Zeke: the BT/RBT personal email is left out until the field is confirmed with Danny and United Care."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 46414,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: the BCBA primary email is the BCBA's email property, not ucaba_email_address. On an update the HubSpot email is sent when it is filled; a blank sends back the email CentralReach holds. This replaces the BCBA source and the update note above. A malformed email ends the run as error (the reason names the property, never the value); the status blocked is retired."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 45859,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 44927,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The \"promote after create\" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 43201,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: no copy workflow is needed. The integration reads the structured service address fields directly and never reads if_services_will_be_in_more_than_one_location__list_the_other_address."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 42841,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the re-enrollment triggers are set up in each sandbox workflow and maintained in HubSpot; the integration no longer checks them. A mapped property that is not a trigger is still caught by the poller and the daily sweep. 11/24 — Finding (read 11/24): because a Guardian edit reaches the integration through the Case, the production Case workflow's trigger list must hold guardian_first_name, guardian_last_name, email, phone and location; Zeke keeps the trigger lists in HubSpot."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 41918,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: \"if these are marked required on the doc then they need to be created and mapped.\" 11/24 — Proposed, for Zeke to confirm: the per-BT hours as separate fields, insurance_id_3 and insurance_id_4, and a physician pair for an Unsure or blank insurance type are not mapped, because this document does not mark them required and CentralReach has no target field for them."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 40880,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records \"No payor tags in CentralReach for now\", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see \"Label targets · Credentialing\" in the BCBA requirements."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 40696,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records \"No payor tags in CentralReach for now\", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see \"Label targets · Credentialing\" in the BCBA requirements."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 40287,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the client funding-source labels in this row are not sent. [G19] (11/20) records \"No payor tags in CentralReach for now\", which suspends [G07C], and the integration sends none. The BCBA credential labels are a different CentralReach label group; see \"Label targets · Credentialing\" in the BCBA requirements."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 39516,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so the add-only hold is lifted and the replace and remove rules above apply as written (BUILD-PLAN decisions 13 and 14). Only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]); a retired staffing label is removed if the record holds it."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 38273,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold is lifted (BUILD-PLAN decisions 13 and 14): the rule above applies as written, including removal. A label the integration does not map is kept."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 37373,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: send referral_source as stored, Bassy-Americare included. When it is Other, send the Case's referral_other (\"Referral - Other\", a sync of the Contact's other___hear_about_us_) instead. 11/23 — Decided (Zeke approved the recommendation): if that is blank, send \"Other\". 11/24 — Decided (applied from Zeke's 11/24 rulings): built now and proven in the sandbox before production; referral_other is deployed from the sandbox to production."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 36913,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: sent in CentralReach's form: the name, one space, then the NPI, with no comma (a trailing comma on the name is dropped). Name only or NPI only is sent alone. 11/25 — Zeke: for phase one the physician name is sent as stored, so a suffix such as \", MD\" stays; any clean-up is decided in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 36208,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: the digit only (\"Level 2\" sends \"2\"). A stored value with no digit is sent as stored."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 35619,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): sent in CentralReach's form, confirmed against the records: Denial sends \"None\"; Confirmed with an explanation sends the explanation alone; Confirmed with no explanation, or with one such as \"NA\", \"N/A\" or \"none\", sends \"Yes\". 11/25 — Zeke: an explanation such as \"Not sure\", \"unknown\" or \"NKA\" is sent as typed; any clean-up is decided in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 35492,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Child's House and Other Location are both built from the structured address parts in CentralReach's format: <street> <apt>, a line break, then <City> <ST> <ZIP>. full_home_address is not read: its format can't be converted reliably. A blank street sends nothing. More Than One Location uses the home parts, as Child's House does. 11/24 — Decided (Zeke approved the recommendation): a street that already holds a whole one-line address is split into the two lines only when a state comes before the ZIP at its end; the separate city, state and ZIP are then not added. Any other street is used as typed, with the separate parts on line 2. Address 2 (service_address__other, More Than One Location only) is treated as blank when it holds nothing but commas and one state, for example \",  , New York \": nothing is sent, and an Address 2 the integration wrote earlier is cleared. Any other Address 2 is sent as stored. 11/25 — Zeke: for phase one, line 1 is sent as built; clean-up rules for the street text of existing records are set in the phase two review."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 35152,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): kept as built: the Auth Period goes to a CentralReach text field as \"MM/DD/YYYY - MM/DD/YYYY\", the form CentralReach holds, not as a midnight-UTC date. This replaces \"written at midnight UTC\" above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 34708,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: Total Assigned Hours is the sum of hours_bt_work_schedule_1 and bt_rbt_2_work_schedule, added by the integration (a blank counts as 0). total_hours_bt1bt2_work_schedule is not used (its formula gives 2 on every Case). This replaces the note above. 11/23 — Zeke: use a HubSpot total when there is one, otherwise add the two hours. Finding (read 11/23): no change was needed: the only usable total, total_hours_btrbt_12, is a formula of the same two hours and equals the sum wherever it is filled. 11/23 — Zeke: \"if these are marked required on the doc then they need to be created and mapped.\" 11/24 — Proposed, for Zeke to confirm: the per-BT hours are not sent as separate fields, because this document does not mark them required and CentralReach has no target field for them."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 34454,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: send only the availability text, as CentralReach holds it; the weekly hours (client_service_hours_total) are not appended. This replaces the note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 34305,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: no code for the Location #2 schedules for now. Finding (read 11/23): both properties are empty on every production Case."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 34066,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): the item 10 roles, SUB BCBA (234), Outgoing SUB BCBA (288), Outgoing Supervising BCBA (135) and Outgoing BT 1 / 2 (131 / 166), have no change signal of their own: they are not among the five properties above. A change to one of them reaches CentralReach with the Case's next sync from another change, or at the daily sweep, so up to about 24 hours later. Accepted for go-live."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 33800,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. Supervising BCBA (131308) uses the first of Supervising BCBA (82), SUB BCBA (234), Outgoing SUB BCBA (288), Outgoing Supervising BCBA (135). On Leave BCBA (236) is never sent. This settles the open points above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 33229,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: no date logic; the association label is the signal. Outgoing BT 1 (131) and Outgoing BT 2 (166) are sent with Primary BT 1 / 2 in BT #1 / BT #2 Name while the label is on the Case. This replaces the removal-date note above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 33029,
     "tabId": "t.0"
    },
    "text": " 11/23 — Decided (Zeke approved the recommendation): a Case's Supervising BCBA (82) is a Grad Permit holder when that BCBA's lba_licensure__ny is Grad Permit; no other property is read, and the typed supplier is not compared. 11/23 — Zeke: for a holder, Grad Permit Holder (136052) is sent as \"<First> <Last> Grad Permit Holder\", and Supervising BCBA (131308) is the BCBA(s) on the holder's Grad Permit Supervisor link (151) with \" BCBA LBA\"; with no 151 link, 131308 is not sent and a warning is logged. The holder's own name is never sent to 131308. 11/24 — Decided (Zeke approved the recommendation): when a Case has two Supervising BCBAs and only one is a Grad Permit holder, both 136052 and 131308 are left out (CentralReach keeps its values) and a warning is logged."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 32779,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: Supervising BCBA (131308) suffix. Each BCBA name is sent as \"<First> <Last> BCBA LBA\": always \" BCBA LBA\", whatever licence the BCBA holds. Several BCBAs are joined by \", \". When no BCBA is associated in a supervising role, the typed ongoing_central_reach_provider_supplier is sent with \" BCBA LBA\" added, unless the typed text already contains BCBA or LBA as a word; a blank supplier sends nothing."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 32318,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the Case Care Coordinator (138851) is read from the workflow fields care_coordinator_first_name, care_coordinator_last_name and coordinator_export_status, set by HubSpot workflows; the owners API, crm.objects.owners.read and care_coordinator_name (read since 11/20) are no longer used for it. This replaces the owners API note above. 11/24 — Zeke: the Care Coordinator field (138851) is not omitted; it is built now and proven in the sandbox before production, where testing must confirm the field is populated. 11/24 — Proposed, for Zeke to confirm: no_owner sends no value (a value the integration wrote earlier is cleared); any status other than ready or no_owner leaves the CentralReach value unchanged and logs a warning. 11/24 — Zeke: the two coordinator workflows, like every property, workflow, list and report that exists only in the sandbox, are deployed from the sandbox to production. 11/24 — Proposed, for Zeke to confirm: before the first production sync, every coordinator has an active Team Member record and every in-scope Case is enrolled once, so coordinator_export_status is ready. 11/25 — Zeke: the Case Care Coordinator (138851) changes from a name to three lines: care_coordinator_first_name, care_coordinator_last_name and care_coordinator_email, each on its own line; a blank part is skipped, with no empty line. It is written only when coordinator_export_status is ready."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 32160,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the state sent to CentralReach (client state and line 2 of the service address) is stateregion; when it is blank or not a state, the Case location is used instead (an unreadable stateregion is logged as a warning by property name, not an error). For Other Location, service__stateregion_2 comes first. 11/21 — Zeke: on the Case, the BCBA and the BT/RBT, any other filled phone, email, state or gender that cannot be converted ends the run as error (the reason names the property, never the value) and nothing is sent. Phones are sent as the 10 digits CentralReach stores; any US form is accepted and an extension is dropped."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 31280,
     "tabId": "t.0"
    },
    "text": " 11/24 — Zeke: at cutover, a read-only production check of the CentralReach link property's history confirms that only the integration fills it. The \"promote after create\" workflow relies on that; if anything else fills it, the workflow needs another marker before it is turned on. 11/25 — Zeke: keep sending the HubSpot Case link: the URL of the HubSpot Case record goes to the CentralReach Client metadata field HubSpot Link to Case Record (138702), as an employee's link goes to 138703. Already in place."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 30466,
     "tabId": "t.0"
    },
    "text": " 11/23 — Decided (Zeke approved the recommendation): on a client update, a core field that is blank in HubSpot never clears CentralReach: the integration reads the client first and sends back the value CentralReach holds. A read that is missing one of the eleven core fields stops the update (no change in CentralReach). Finding (read 11/24): on a create, a blank phi_date_of_birth is checked first: the run ends as error and no create is sent."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 29911,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: the BCBA date_of_birth is a single-line text field in production, not a property sync (this replaces \"the same property sync\" above); the integration converts the text to a date. 11/23 — Zeke: the integration reads date_of_birth, not dob. 11/24 — Zeke: while it is blank, the integration sends the placeholder 01/01/2000 on a create; how United Care wants the field filled is pending their answer. Finding (read 11/24): it is blank on all 375 production BCBAs, so every BCBA create sends the placeholder. 11/23 — Decided (Zeke approved the recommendation): the BT/RBT date_of_birth is text in production; the integration converts forms such as 2/20/1992 to a date. 11/24 — Zeke: Phase I only creates records that are new in CentralReach, so these records always carry the placeholder until United Care clarifies how they handle the date. 11/24 — Decided (Zeke approved the recommendation): on an update of a BCBA or a BT/RBT whose date_of_birth is blank in HubSpot, the integration sends back the date CentralReach holds, never the placeholder; if CentralReach's answer has no date of birth field at all, the read counts as failed: nothing is sent and nothing changes in CentralReach."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 29439,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: the BCBA primary email is the BCBA's email property, not ucaba_email_address. On an update the HubSpot email is sent when it is filled; a blank sends back the email CentralReach holds. This replaces the BCBA source and the update note above. A malformed email ends the run as error (the reason names the property, never the value); the status blocked is retired. Finding (read 11/24): built; the \"code today\" note above is history."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 28875,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): built; the \"code today\" note above is history."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 28616,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): built; the \"code today\" note above is history."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 28394,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): built; the \"code today\" note above is history. 11/23 — Zeke: a filled workday_id must be exactly 7 digits; any other value ends the run as error with no CentralReach call, pending final confirmation of the format by United Care. A blank workday_id is created with the HubSpot record ID as a temporary External System ID. This replaces the hold above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 27522,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): CentralReach has no Colorado Behavior Technician form, so a BT/RBT whose Work State(s) include Colorado and not New York is created with the form \"RBT CO\", whether a BT or an RBT. Every other BT/RBT, New Jersey included (no New Jersey form exists), is created with \"Behavior Technician NY\"; every BCBA with \"Admin\". The form is set on the create only; the labels still follow the role-by-state rule. Already in place."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 26662,
     "tabId": "t.0"
    },
    "text": " 11/24 — Decided (Zeke approved the recommendation): removal rule for labels. Every label the integration maps is managed: it is on the CentralReach client or employee only while its HubSpot source says so, and the integration removes it when the source no longer does. Labels the integration does not map, including labels staff add by hand in CentralReach, are kept. The base labels All Clients, All Employees and Clinical are always sent. Already in place."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 22208,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 20366,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the temporary External System ID, the three status values and the ID mismatch stop are now built, and a blank Workday ID creates with the temporary ID; the \"not built yet\" and \"code today\" notes above are history."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 19486,
     "tabId": "t.0"
    },
    "text": "\n11/23 — Zeke: production gating. The sandbox does not change: everything is gated with the sandbox test property sandbox_test_field, with segments 1463, 1464 and 1465 as above. In production, each workflow that sends a webhook to Azure is gated by two segments per object (Case, BCBA and BT/RBT): \"CentralReach creates only\" for creates and \"CentralReach updates only\" for updates. A record that is in neither segment is not created or updated in CR until United Care confirms the outstanding items.\n11/23 — Zeke: the production gate is two checkboxes with the same internal names on the Case, the BCBA and the BT/RBT: centralreach_creates_only (\"CentralReach creates only\") and centralreach_updates_only (\"CentralReach updates only\"). Each segment is only \"its checkbox is true\". The integration reads the two checkboxes itself on every path (webhook, Contact changes, the hourly poller, the daily sweep and retries): a record with no CR ID in HubSpot is created only when centralreach_creates_only is true, and a record with a CR ID in HubSpot is updated only when centralreach_updates_only is true. A record with both blank gets no CR call on any path. The creates gate property is centralreach_creates_only and the updates gate property is centralreach_updates_only; in production the integration requires these exact two names, and with any other names every run fails and alerts. No workflow copies a segment into another property, and sync_to_centralreach is not used. The two checkboxes also exist in the sandbox (created 11/23) for testing; the sandbox gate stays sandbox_test_field.\n11/24 — Zeke: how a record enters a segment. A HubSpot workflow ticks centralreach_creates_only only on records created after the cutover date with Entered = Yes and no CR ID. It is never ticked on a person who is already in CR: with a blank CR ID in HubSpot that makes a duplicate, and a Case has no name check at all. After the integration creates the record and writes its CR ID to HubSpot, a second HubSpot workflow ticks centralreach_updates_only, so the new record receives later updates. It fires only when the integration wrote the CR ID (the CR ID changes to known, centralreach_creates_only is true and the CentralReach link property is known). It does not fire when staff type a CR ID by hand; those records go to the existing-records review. Nothing unticks a checkbox automatically; a person unticks it to stop a record.\n11/23 — Zeke: new production properties. Zeke creates these in production before the deploy that reads them: the two gate checkboxes above on the Case, the BCBA and the BT/RBT; the Care Coordinator properties care_coordinator_first_name, care_coordinator_last_name, care_coordinator_email and coordinator_export_status on the Case and the BCBA; and referral_other (\"Referral - Other\") on the Case, with the same internal names as the sandbox. Before each deploy, a read-only check confirms each property by internal name; if a mapped property is missing, the production deploy waits until it exists, and if a gate checkbox is missing, every run fails and alerts. The integration reads the four Care Coordinator properties on the Case and (from 11/25) on the BCBA, and the Case's referral_other: built now and proven in the sandbox first, and in production once each property exists in production and its change is deployed. The production Case and BCBA sync workflows trigger on those properties, not on the record owner.\n11/23 — Zeke: existing records are a separate phase. HubSpot records that are already in CentralReach stay out of both segments at cutover (both checkboxes blank): no create and no update. Before any existing record goes into either segment, the team reviews HubSpot against CentralReach on the required properties and lists the mismatches for United Care to confirm. This review happens after sandbox testing is complete. Only then are the reviewed records ticked into \"CentralReach updates only\", batch by batch. Records linked to CentralReach by email or name only need their employee_id / Client ID written first; ticking centralreach_creates_only on them makes a duplicate.\n11/24 — Zeke: production is pushed in two phases. Phase I creates records only: the integration creates in CentralReach only HubSpot records that are new in CentralReach. Phase II reviews the existing HubSpot records against the existing CentralReach records, so that the existing CentralReach records reflect HubSpot; any discrepancy found between HubSpot and CentralReach is a Phase II production build. Every property, workflow, list and report that exists in the sandbox but not in production is deployed from the sandbox to production. A record the integration creates in Phase I still receives later updates through the second workflow above; only records that already existed in CentralReach wait for Phase II.\n11/24 — Decided (Zeke approved the recommendation): the creates workflow triggers on Entered = Yes, with \"created after the cutover date\" as a filter, so a new record whose Entered becomes Yes later is still picked up. New records created after the cutover need no further hold.\n11/25 — Zeke: \"Anything that needs to be moved over into production will be deployed from the HubSpot sandbox. Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed.\" State in the sandbox on 11/25: the three workflows that tick centralreach_updates_only after a create (\"CR promote after create - Case / BCBA / BT/RBT\") are on and event-triggered, by Zeke's choice; the three creates workflows (one each for the Case, the BCBA and the BT/RBT: Entered = Yes, no CentralReach ID, filtered on the cutover date; each ticks centralreach_creates_only) are being built in the sandbox by a script Zeke runs."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 18476,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: chosen: two checkboxes, centralreach_creates_only and centralreach_updates_only, read directly by the integration; see the 11/23 production gating notes below."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 16220,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/23): after the CR API user was connected, 487 of 489 Case Client IDs resolve (2 are wrong values). Finding (read 11/24): the client read returns the External System ID when CentralReach holds one and leaves it out when blank. This updates the 11/18 findings above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 13852,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): built; the \"code today\" note above is history."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 10325,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): only three staffing labels are sent: 97151 Services, Staffed 97153 and X 97153 (see [G19]). Their IDs are used in the label code and sent, not held as constants (BUILD-PLAN decisions 13 and 15, 11/20); a retired staffing label is removed if the record holds it."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 9115,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): the create signal stays Entered in CentralReach = Yes (BUILD-PLAN decision 8, 11/18), kept in one place in the code; the production creates workflow also triggers on Entered = Yes (see [G17])."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 6389,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: NM Employee and VA Employee are not sent yet; they are added to the label code when the client begins work in those states. Until then a New Mexico or Virginia Work State gets no state label (logged as a warning)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 4116,
     "tabId": "t.0"
    },
    "text": " 11/24 — Note: the repo copy (SANDBOX-TEST-PLAN.md) changed on 11/23 and 11/24 and now wins where they differ: names end in \"RN\" (HubSpot refused \"#\"); phones keep the digits but the input form changes by round; phone_number__second_ is not used; home_apt is Apt NA / NB / NC; the BCBA primary email is email (not ucaba_email_address), the personal email is personal_email, and the date of birth is date_of_birth as text; Workday test values are any 7 digits."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 3735,
     "tabId": "t.0"
    },
    "text": " 11/23 — Zeke: the Workday test values are any 7 digits (for example 4465360), not AZTEST values, which the format check would reject."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 3402,
     "tabId": "t.0"
    },
    "text": " 11/21 — Zeke: the BCBA primary email is the BCBA record's own email property; ucaba_email_address is no longer read. 11/23 — Zeke: the personal email is personal_email. This replaces the field names above."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 2482,
     "tabId": "t.0"
    },
    "text": " Finding (read 11/24): phone_number__second_ is not used. It does not exist in HubSpot production, and the integration no longer reads or sends it (BUILD-PLAN decision 36, 11/20). Leave it out of test Cases."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 677,
     "tabId": "t.0"
    },
    "text": " 11/24 — Note: decisions made on Monday 11/23, Tuesday 11/24 and Wednesday 11/25 are added to this document as dated notes. \"11/23 — Zeke\", \"11/24 — Zeke\" or \"11/25 — Zeke\" marks a rule in his recorded words; \"Decided (Zeke approved the recommendation)\" marks a rule he approved as recommended, and \"Decided (applied from Zeke's 11/24 rulings)\" one that follows from his rulings, both in the team's wording; \"Finding (read 11/23)\" or \"Finding (read 11/24)\" marks what a read-only check of HubSpot, CentralReach or the code found that day; \"Proposed, for Zeke to confirm\" marks a proposal he has not confirmed. Unless a note says it is already in place, a rule dated 11/23 to 11/25 that changes what the integration sends ships with the next deploy: the sandbox first, then production once its HubSpot properties exist. The full record, with his words quoted, is in the repository: docs/workstreams/architecture-update/BUILD-PACKAGE-DRAFT-2026-11-23.md and BUILD-PLAN.md section 4 (decision 39 onward). Where this document and those files differ, the repository files win until this document is updated."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 8643,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/23 — Zeke: the CentralReach API acts as one user, one production employee record, now connected to clients and employees (a 404 on a contact can mean the API user is not connected to it). Cutover tasks: auto-connect from that employee record to all new clients, and a dedicated API user (owner Danny)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 8282,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/24 — Zeke: the poller runs every 5 minutes during sandbox testing (set by the poller's schedule setting) and is turned on for the end-to-end tests once the changes are deployed. At cutover the setting is removed, so production polls hourly."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 7602,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/23 — Zeke: CentralReach can take a while to show a label change. Current retry behaviour of the build (not a requirement): after an unconfirmed label POST, the first retry waits about 150 seconds. 11/25 — Zeke: \"Do a fresh read of the labels.\" The integration reads the contact's labels immediately before every label write, so labels staff add by hand in CentralReach are kept. 11/24 — Decided (Zeke approved the recommendation): before every client and employee update, the integration reads the CentralReach record and sends it back whole with only the mapped fields changed, so CentralReach does not blank the fields the integration does not send. 11/25 — Zeke: accepted: a CentralReach edit made in the few seconds between that read and the update is overwritten."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 6713,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " Finding (read 11/24): the CentralReach label test of 11/20 showed that a label POST replaces the whole set, so a label is removed by leaving it out. The hold was lifted on 11/20: Active / Inactive, the three staffing labels of [G19] and Billing Hold removal are built and sent (already in place)."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 6380,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/25 — Zeke: the daily sweep does not skip records in error; a record in error stays in the sweep. The dead-letter and poller-failure alert emails go to Zeke (Optidge), for now."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 6177,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/23 — Zeke: CentralReach API tier is Core: 150,000 calls a month, $0.003 a call over. Sandbox testing writes to the same CentralReach, so it uses the same allowance. Open items: measure the real monthly cost and keep the code under the cap, before existing records are added; and check whether HubSpot's webhooks journal reduces calls. Before cutover: a daily CentralReach call count with an alert, and one retry (not five) for daily-sweep runs."
   }
  },
  {
   "insertText": {
    "location": {
     "index": 4989,
     "tabId": "t.yjiornmys9tz"
    },
    "text": " 11/23 — Zeke: in production the two gate checkboxes are checked before this rule: a record with no CR ID needs centralreach_creates_only, a record with a CR ID needs centralreach_updates_only. Unticking centralreach_updates_only stops updates even when this rule is met, so in production this rule no longer holds on its own. See the 11/23 production gating notes in [G17]."
   }
  }
 ],
 "writeControl": {
  "requiredRevisionId": "AHj4eMRPezFuAAC4e20nsGnogSdORej3tkyX6RHwJuU9tHx6rVqOKBnzzsccHRuoEd7F3bFyxU-LekcqPb9Pd0FZt_AsCwXigOu49rOqZqM"
 }
}
```
