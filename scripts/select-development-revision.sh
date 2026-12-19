#!/usr/bin/env bash
set -euo pipefail
latest=$(gh api "repos/$REPOSITORY/git/ref/heads/main" --jq '.object.sha')
if [[ "$EVENT" == workflow_run ]]; then
  [[ "$VALIDATION_RESULT" == success && "$VALIDATION_EVENT" == push && "$VALIDATED_SHA" == "$latest" ]] || exit 0
fi
validated=$(gh api "repos/$REPOSITORY/actions/workflows/validate.yml/runs?head_sha=$latest&event=push&status=success" --jq '.total_count')
(( validated > 0 )) || exit 0
# A workflow can succeed with its deploy job skipped. Check the job itself.
runs=$(gh api "repos/$REPOSITORY/actions/workflows/deploy-development.yml/runs?head_sha=$latest&status=success" --jq '.workflow_runs[].id')
for run in $runs; do
  deployed=$(gh api "repos/$REPOSITORY/actions/runs/$run/jobs" --jq '[.jobs[] | select(.name == "deploy" and .conclusion == "success")] | length')
  if (( deployed > 0 )); then
    echo "Revision already deployed."
    exit 0
  fi
done
echo "sha=$latest" >> "$GITHUB_OUTPUT"
