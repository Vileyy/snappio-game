---
description: Claim a roadmap task, build it on a feature branch, test, merge and mark done
---

Load the `claim-task` skill (`skill` tool id: `claim-task`) and follow it exactly end-to-end
for:

$ARGUMENTS

Start by claiming the task and pushing the wip status to `main`; create the feature branch
(`feature/TODO-NNN-<slug>`), implement strictly per the task's acceptance criteria with
thorough tests/lint/coverage, briefly confirm with the user, push the feature branch, wait
for CI, merge to `main`, delete the feature branch, mark the task `done` and push `main`.
