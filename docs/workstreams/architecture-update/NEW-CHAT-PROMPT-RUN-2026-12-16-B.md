# New chat: the one-day run, continued (2026-12-16, part B)

Read this file first, then `NEW-CHAT-PROMPT-RUN-2026-12-16.md` (roles, run notes, standing rules — still valid where this file doesn't override) and `ONE-DAY-RUN-PLAN-2026-12-16.md` (the run sheet, updated today). Then memory. You are the orchestrator (Opus 5.5 high).

Repo: /Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach, branch architecture-update. D = docs/workstreams/architecture-update. Nothing from today after "One-day run prep (12/16)" is committed (ask Zeke at the end of each part).

## State at 2026-12-16 21:12 UTC — PAUSED by Zeke

Zeke stepped away: "please pause after the run here. Run official W1 and W1b". **Do not start W2, the H0 resume or any later step until Zeke answers B3 and B4 (questions page) and says go.** Zeke 21:15Z: "We'll continue in this conversation until W2 and H0 are completed" — this same chat continues after a compaction; this file is the state for that (and for a new chat if one is needed later).

How to work (from today, memory has each rule):
- Orchestrate only; builders Opus (script changes), runners Haiku (run the command, stop on anything unexpected), readers Sonnet medium, judges Sonnet high. One builder edits create-test-records.mjs / e2e-plan.mjs at a time; build-matrix-v2-pages.mjs and ledger-results.json are a separate lane.
- After every step: `node scripts/sandbox/build-matrix-v2-pages.mjs`, then republish the Run Ledger (publish_files, slug 9db552c5-..., base = last version).
- Questions page shows only OPEN questions; remove each once answered (record the answer here / in the plan).
- A stopped --write create leaves earlier records: archive orphans yourself (sandbox), move the stopped set file aside, then resume with --only the keys not yet created.
- Commit is local only on Zeke's word; never push (handoff rule).

- **Poller:** on; read back false at 19:24:32Z (step ledger E5-POLLON2).
- **W1: done** (~20:56Z). 24 records, 88 PASS / 7 FAIL. The 7 FAILs (BL6 "set by INTEGRATION 61797839 = own source") are false: the payor workflow writes through the same app (D/sandbox-rounds/w1-bl6-diagnosis-2026-12-16.md). The check is now fixed (timing-based); the reader should record BL6 as value PASS from the W1 history.
  - NY-W: Guardian 270870561363, Case 69996994949, BCBA 69142448385, BCBA 2 69140816047, BT/RBT 1 69162020141, BT/RBT 2 69150092123
  - CO-W: 270850476186, 70014014118, 69147402156, 69173749115, 69173279105, 69152281494
  - NJ-W: 270855625786, 70015477580, 69150686502, 69172659874, 69145505121, 69162793858
  - NJ-B: 270869011240, 70006892054, 69152901470, 69165277308, 69143068965, 69143725908
- **W1b: PASS** (21:10:09Z and 21:11:30Z). All 7 BT/RBTs hold gender from Contact `gender_employee`.
- **H0: partial.** Stopped after 13 records on a HubSpot validation rule (capitalization of bcba_name). Created: CO-30, X01-4, X01-4b, X01-4c, X01-4d (each Guardian + Case), Q8-4b-T, DOB-B, DOB-T. Now fixed. Resume command (without PH-CO-B, pending B3):
  `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-handmade --only PH-NY-B,EM-BAD-B,DOB-U-B,R20-T,SIG-C-B,CR-400-B,CR-400-T,CR-400-B2,CR-400-T2,Q8-OPT-B,U2-3b-T,LV-32a,PH-NJ-B,G-5,LV-31-C,LV-31-T,WALK-C,SDI-PAU,SDI-PAU-BCBA,SDI-PAU-BT,SDI-DISQ,SDI-DISQ-BCBA,SDI-DISQ-BT,SDI-DIS,SDI-DIS-BCBA,SDI-DIS-BT,SDI-CL,SDI-CL-BCBA,SDI-CL-BT,SDI-2C-A,SDI-2C-B,SDI-2C-BCBA,SDI-2C-BT,INS-C2-T --write`
- **Next after Zeke's go:** W2 (E3-ENTER-W parts 1, 2) and the H0 resume (stagger a few seconds), then W3 (`CHK E3-W`), Z1, H1...
- **Tests:** 180/180. Archived orphans: Guardians 270840800258, 270731649111 (Zeke), probe Guardian 270866047380 and Cases 70012000044, 70019347755.

## Decisions made today (do not re-ask)

- Format-only value fixes OK without asking; meaning changes go to Zeke (memory).
- BCBA `phone_number` in `+1XXXXXXXXXX[ ext N]`; BCBA/BT display names end ` 1216` (unique); Case `total_hours_btrbt_12` calculated, not sent.
- Required fields per production forms are never tested blank (memory `required-fields-never-tested-blank`); 13 blank legs NOT RUN (plan section 11). All form-required fields are filled at create; every hand-made Case has a Guardian.
- Gender: Case `phi_gender` male/female; BCBA `gender_new` Male/Female; BT/RBT via Contact `gender_employee` male/female (W1b). BT-088 is a real gender_employee change; its unreadable half NOT RUN.
- CF-43: Contact workflow 1954352225 copies Guardian `other___hear_about_us_` to Case `referral_other` (new Contacts only); probe PASS (create 9 s, association 38 s, edit 33 s). C3 complete (Zeke: workflows catch updated fields; 1931927833 unchanged).
- E7-OWNER: refusal = UNIT-ONLY and carry on (FZ-1 = a), built in.
- R3: ignore flow 1925711000 error notifications.
- Sandbox records may be archived/deleted when needed (tell Zeke after). Zeke's "done"/"deleted" = no read-back.
- The pre-flight (definitions, required, unique, validation rules, push-part check) runs inside each --write command; no separate dry runs.
- Run Ledger artifact (slug 9db552c5-935a-4f61-855a-14bea5a4d341) is rebuilt (`node scripts/sandbox/build-matrix-v2-pages.mjs`) and republished after EVERY step; it has clickable HubSpot links per record. Last version 1797455505-702e.

## Open for Zeke (questions page https://claude.ai/artifact/Ky6bK8szeqVDNgTdsXF8Wu, slug 999997cb-367d-477f-b339-725c0f097d12, version 1797456095-4c3c; local file D/open-questions-w1-field-format-2026-12-16.html)

- **B3:** sandbox `ucaba_email_address` has an EMAIL validation rule; the malformed-UCA-email legs (PH-CO-B create INA-B1m, E4-PH leg 4 INA-B3c, E11-FORCED-LV18-MAL BCBA-102) can't be written. Options: UNIT-ONLY (recommended) / lift the rule in sandbox / valid email for PH-CO-B.
- **B4:** LV-38 History Log verdict changed to NOT PROVEN (shared app) — confirm.
- Finding to tell him: the workflow-made BT/RBT Contacts have blank first and last names (read 12/16; BCBA Contacts not checked).
