#!/usr/bin/env bash
# One E2E check of E2E-RUN-SHEET-2026-11-25.md: three read-only reads in one paste (spec section 7).
#   1. HubSpot:      node scripts/sandbox/create-test-records.mjs --e2e-status <CHECK>
#   2. CentralReach: node scripts/sandbox/check-cr-record.mjs --e2e <CHECK>
# HubSpot runs first (spec 7 lists it second): it saves the workflow-set values HubSpot holds
# (staffing_status, case_status, active_cases_count) that the CentralReach compare needs (spec 5.2).
#   3. App Insights: the az command the HubSpot read prints (the generated e2e-runs.kql).
# Usage (repo root): NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-W
# Exit 0 all PASS; 1 a part FAILed; 2 az was refused (hand the printed command to Zeke).
# No eval, no secrets echoed: the scripts print only IDs, names, PASS / FAIL and test-record values.
set -euo pipefail

if [ "$#" -ne 1 ] || ! [[ "$1" =~ ^E[0-9]+-[A-Z0-9*-]+$ ]]; then
  echo "Usage: bash scripts/sandbox/e2e-check.sh <CHECK>   (for example E3-W, E9-*)" >&2
  exit 1
fi
CHECK="$1"
status=0

echo "=== 1/3 HubSpot: create-test-records.mjs --e2e-status $CHECK ==="
hubspot_out="$(mktemp)"
trap 'rm -f "$hubspot_out"' EXIT
node scripts/sandbox/create-test-records.mjs --e2e-status "$CHECK" | tee "$hubspot_out" || status=1

echo
echo "=== 2/3 CentralReach: check-cr-record.mjs --e2e $CHECK ==="
node scripts/sandbox/check-cr-record.mjs --e2e "$CHECK" || status=1

echo
echo "=== 3/3 App Insights ==="
# The --e2e-status output holds one "AZ: <command>" line per check with a KQL file. The command is
# rebuilt from its known parts (app ID, offset, file) and run directly, never through eval.
az_status=0
while IFS= read -r line; do
  file="$(printf '%s\n' "$line" | sed -n 's/.*--analytics-query @\([^ ]*\).*/\1/p')"
  offset="$(printf '%s\n' "$line" | sed -n 's/.*--offset \([0-9]*[hmd]\).*/\1/p')"
  app="$(printf '%s\n' "$line" | sed -n 's/.*--app \([0-9a-f-]*\).*/\1/p')"
  if [ -z "$file" ] || [ -z "$offset" ] || [ -z "$app" ] || [ ! -f "$file" ]; then
    echo "AZ: could not read the command line printed by --e2e-status." >&2
    status=1
    continue
  fi
  if ! az monitor app-insights query --app "$app" --offset "$offset" --analytics-query "@$file" -o json --query "tables[0].rows"; then
    echo "AZ REFUSED: hand this command to Zeke:"
    echo "az monitor app-insights query --app $app --offset $offset --analytics-query @$file -o json --query \"tables[0].rows\""
    az_status=2
  fi
done < <(grep '^AZ: ' "$hubspot_out" | sed 's/^AZ: //' || true)

if [ "$status" -ne 0 ]; then exit 1; fi
exit "$az_status"
