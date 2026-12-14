#!/usr/bin/env bash
# SU-1 (run sheet E0.1; matrix "SU-1: hashes every file under src/ except src/tests/"): compares each
# deployed file (Kudu / SCM VFS of the function app, as E2E-READINESS-STEPS-2026-11-25.md step 6e)
# with `git show <commit>:<file>`, by SHA-256. Read-only: one `az rest --method get` per file.
# Usage (repo root; az outside the agent sandbox): bash scripts/sandbox/su1-hash.sh <commit>
# Prints EQUAL / DIFFERENT / READ FAILED per file, then the counts. Exit 1 unless every file is EQUAL.
# If every file is READ FAILED, readiness step 6e says: try once with --resource https://management.azure.com/
# (SU1_AZ_RESOURCE=https://management.azure.com/ bash scripts/sandbox/su1-hash.sh <commit>), then stop and ask.
set -euo pipefail

if [ "$#" -ne 1 ] || ! git rev-parse --verify --quiet "$1^{commit}" >/dev/null; then
  echo "Usage: bash scripts/sandbox/su1-hash.sh <commit>   (a commit that exists in this repo)" >&2
  exit 1
fi
COMMIT="$1"
APP_SCM="https://centralreachserverless.scm.azurewebsites.net/api/vfs/site/wwwroot"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
equal=0; different=0; failed=0

while IFS= read -r f; do
  resource_args=()
  if [ -n "${SU1_AZ_RESOURCE:-}" ]; then resource_args=(--resource "$SU1_AZ_RESOURCE"); fi
  if az rest --method get --url "$APP_SCM/$f" "${resource_args[@]+"${resource_args[@]}"}" --output-file "$tmp/remote" >/dev/null 2>&1; then
    remote="$(shasum -a 256 < "$tmp/remote" | cut -d' ' -f1)"
    commit="$(git show "$COMMIT:$f" | shasum -a 256 | cut -d' ' -f1)"
    if [ "$remote" = "$commit" ]; then echo "EQUAL       $f"; equal=$((equal + 1))
    else echo "DIFFERENT   $f"; different=$((different + 1)); fi
  else
    echo "READ FAILED $f"; failed=$((failed + 1))
  fi
done < <(git ls-tree -r --name-only "$COMMIT" -- src | grep -v '^src/tests/')

echo
echo "SU-1 $COMMIT: EQUAL $equal, DIFFERENT $different, READ FAILED $failed"
[ "$different" -eq 0 ] && [ "$failed" -eq 0 ]
