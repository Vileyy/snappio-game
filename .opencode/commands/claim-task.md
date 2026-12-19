---
description: Claim a roadmap task, build it on a feature branch, test, open PR, wait CI, auto-merge and mark done
---

First read `AGENTS.md` end to end (mandatory), then load the `claim-task` skill with the
skill tool and follow it exactly end-to-end for:

$ARGUMENTS

Start by claiming the task and pushing the wip status to main; create the feature branch
(`feature/TODO-NNN-<slug>`), implement strictly per the task's acceptance criteria with
thorough tests and gates (format, typecheck, lint, test, todo check, audit), push the feature
branch, open a PR, wait for CI, auto-merge into `main`, delete the feature branch,
verify and tick the acceptance criteria, mark the task `done` and push `main`.
