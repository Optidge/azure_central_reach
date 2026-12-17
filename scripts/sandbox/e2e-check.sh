#!/usr/bin/env bash
# One E2E check of E2E-RUN-SHEET-2026-11-25.md: the read-only reads in one paste (spec section 7).
#   1. HubSpot:      node scripts/sandbox/create-test-records.mjs --e2e-status <CHECK>
#   2. CentralReach: node scripts/sandbox/check-cr-record.mjs --e2e <CHECK>
# HubSpot runs first (spec 7 lists it second): it saves the workflow-set values HubSpot holds
# (staffing_status, case_status, active_cases_count) that the CentralReach compare needs (spec 5.2).
#   3. App Insights: run rule 2 (12/15): Zeke reads it himself. No az call from the run: the HubSpot read
#      writes a paste-ready KQL file (fixed time window) and this script prints its path for him.
# Run rule 1 (12/15; settle.mjs, run sheet "Run rules (2026-12-15)"): run this right after the push, whose last stage
# update has had its 5-minute pause. While a part FAILs (a field or label not settled yet), both reads are made again
# every SETTLE_RECHECK_MS, up to SETTLE_MAX_MS after the stage update; not settled then = FAIL with the time.
# Usage (repo root): NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-W
# Exit 0 all PASS (settled); 1 a part still FAILs at the cap.
# No eval, no secrets echoed: the scripts print only IDs, names, PASS / FAIL and test-record values.
set -euo pipefail

if [ "$#" -ne 1 ] || ! [[ "$1" =~ ^E[0-9]+-[A-Z0-9*-]+$ ]]; then
  echo "Usage: bash scripts/sandbox/e2e-check.sh <CHECK>   (for example E3-W, E9-*)" >&2
  exit 1
fi
CHECK="$1"

# The settle constants live in settle.mjs only (seconds here).
read -r FIRST_S RECHECK_S MAX_S < <(node --input-type=module -e \
  'import * as S from "./scripts/sandbox/settle.mjs"; console.log(S.SETTLE_FIRST_WAIT_MS / 1000, S.SETTLE_RECHECK_MS / 1000, S.SETTLE_MAX_MS / 1000);')
# An explicit template under $TMPDIR: macOS `mktemp` with no template ignores TMPDIR (it uses the per-user
# /var/folders dir), which the Claude sandbox refuses; TMPDIR is the sandbox-writable temp dir there.
hubspot_out="$(mktemp "${TMPDIR:-/tmp}/e2e-check.XXXXXX")"
trap 'rm -f "$hubspot_out"' EXIT
start_utc="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
waited_s="$FIRST_S"

while :; do
  status=0
  echo "=== Read at minute $((waited_s / 60)) after the stage update (run rule 1); started $start_utc ==="
  echo "=== 1/3 HubSpot: create-test-records.mjs --e2e-status $CHECK ==="
  node scripts/sandbox/create-test-records.mjs --e2e-status "$CHECK" | tee "$hubspot_out" || status=1

  echo
  echo "=== 2/3 CentralReach: check-cr-record.mjs --e2e $CHECK ==="
  node scripts/sandbox/check-cr-record.mjs --e2e "$CHECK" || status=1

  if [ "$status" -eq 0 ]; then
    echo "SETTLED $CHECK at minute $((waited_s / 60))"
    break
  fi
  if [ $((waited_s + RECHECK_S)) -gt "$MAX_S" ]; then
    echo "FAIL NOT SETTLED $CHECK at minute $((waited_s / 60)) (run rule 1 cap: $((MAX_S / 60)) min)"
    break
  fi
  echo "NOT SETTLED $CHECK at minute $((waited_s / 60)): reading again in $((RECHECK_S / 60)) min"
  sleep "$RECHECK_S"
  waited_s=$((waited_s + RECHECK_S))
done

echo
echo "=== 3/3 App Insights (run rule 2: Zeke pastes the KQL into Application Insights > Logs; no az from the run) ==="
echo "CHECK $CHECK: UTC start $start_utc, end $(date -u +%Y-%m-%dT%H:%M:%SZ)"
grep -E '^KQL for Application Insights' "$hubspot_out" || echo "No KQL for $CHECK (the check has no kql entry in e2e-plan.mjs)."
exit "$status"
