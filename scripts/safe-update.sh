#!/usr/bin/env bash
set -euo pipefail

BRANCH="$(git branch --show-current)"
if [[ "$BRANCH" != "main" ]]; then
  echo "STOP: This helper only updates the main branch. Current branch: $BRANCH"
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "STOP: Working tree is not clean. Commit or safely stash your work first."
  git status --short
  exit 1
fi

git fetch origin
LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/main)"

if [[ "$LOCAL" == "$REMOTE" ]]; then
  echo "Already up to date."
  exit 0
fi

BASE="$(git merge-base HEAD origin/main)"
if [[ "$BASE" != "$LOCAL" ]]; then
  echo "STOP: Local branch is not a simple ancestor of origin/main."
  echo "Review divergence manually; no changes applied."
  exit 1
fi

echo
echo "Incoming commits:"
git --no-pager log --oneline --decorate HEAD..origin/main
echo
echo "Incoming change summary:"
git --no-pager diff --stat HEAD..origin/main
echo
read -r -p "Create backup and fast-forward main to origin/main? Type UPDATE to confirm: " ANSWER
if [[ "$ANSWER" != "UPDATE" ]]; then
  echo "Cancelled. No update applied."
  exit 0
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR="${EBOBRA_BACKUP_DIR:-$HOME/ebobra-backups}"
mkdir -p "$BACKUP_DIR"
BUNDLE="$BACKUP_DIR/ebobra-bot-main-$STAMP.bundle"

git bundle create "$BUNDLE" --all
git bundle verify "$BUNDLE"
echo "Backup created and verified: $BUNDLE"

git merge --ff-only origin/main
echo "Fast-forward update applied."

echo
echo "Run the project checks before deployment."
echo "If checks fail, stop here; do not deploy. Use the verified bundle and recorded prior commit for a reviewed rollback."
