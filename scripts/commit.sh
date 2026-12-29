#!/usr/bin/env bash
# Commit regenerated data from CI and expose the resulting commit id.
set -euo pipefail
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -A data site
if ! git diff --cached --quiet; then
  git commit -q -m "$1"
  git pull -q --rebase -X theirs origin "$GITHUB_REF_NAME"
  git push -q origin "HEAD:$GITHUB_REF_NAME"
fi
[ -z "${GITHUB_OUTPUT:-}" ] || echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
