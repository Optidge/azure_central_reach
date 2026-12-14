# CentralReach Care Coordinator metadata field (2026-11-25)

Status: NOT FETCHED. No CentralReach call was made (0 calls).

The auto-mode classifier refused the read-only script because it loads the five CR_ settings from local.settings.json at run time ("Unauthorized Access"), the same refusal recorded in the memory file centralreach-api-from-sandbox.md. No workaround was tried.

Known in the repo: CARE_COORDINATOR 138851 (client side, src/constants/centralReach.mjs line 153). No employee-side Care Coordinator ID is known.

Script ready (read-only: 1 token POST, 1 GET /contacts/metadata-configuration; prints only id, name, type, entity of fields whose name contains "coordinator", plus the highest field IDs so the new one can be told apart):
/private/tmp/claude-501/-Users-zeke--claude-spares-spare-qMhavo/625b6607-8e3f-49cb-9137-496068c0794f/scratchpad/cr-meta-config.mjs

Run from the repo root:
NODE_USE_ENV_PROXY=1 node /private/tmp/claude-501/-Users-zeke--claude-spares-spare-qMhavo/625b6607-8e3f-49cb-9137-496068c0794f/scratchpad/cr-meta-config.mjs

If the config endpoint returns no usable list, fallback is GET /contacts/5338681/metadata (test employee) and /contacts/5384589/metadata (test client), filtered for "coordinator".
