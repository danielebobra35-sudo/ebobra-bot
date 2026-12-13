# Safe Update Policy

## Rules
1. Never update a dirty working tree.
2. Fetch first and review the incoming commits/diff.
3. Never force-push or force-reset as part of routine updating.
4. Create a verified backup before applying changes.
5. Apply only a fast-forward update to the intended branch.
6. Run project checks before deployment.
7. Deploy only after explicit owner approval.
8. Keep the previous release and a tested rollback procedure.
9. Never back up or publish secrets, live user data, or credentials into Git.
10. A successful Git pull is not proof that the application works.

## Guarded update helper
Run `bash scripts/safe-update.sh` from a local clone. It fetches and displays the pending changes, then asks before creating a Git bundle backup and fast-forwarding. It refuses to proceed when the worktree is dirty or the branch is not main.

## Rollback
The script records a Git bundle backup before updating. To roll back, first stop the service, preserve any new user data separately, inspect the bundle with `git bundle list-heads BACKUP.bundle`, then restore the prior commit deliberately. Do not blindly reset a live production database or overwrite user data.

## Release procedure
Test in staging, verify health checks and logs, obtain owner approval, deploy, smoke-test, and retain the previous release until the new version is confirmed stable.
