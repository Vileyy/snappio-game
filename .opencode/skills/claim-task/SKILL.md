---
name: Claim Task
description: Claim a snappio roadmap task with /claim-task — push wip claim to main, create a feature branch, implement with strict quality/tests/security gates, push, open a PR, wait CI, auto-merge to main, delete branch, verify/tick acceptance criteria, mark done and push main.
---

# Claim Task (`/claim-task`)

Own one roadmap task end-to-end: claim it on `main` (so other agents/devs see WIP), build it
on a feature branch with strict quality and security gates, push, open a PR, wait for CI,
auto-merge to `main`, delete the feature branch, tick verified acceptance criteria, mark the
task `done`, and push `main`. Run fully without waiting for user confirmation unless a
Stop condition below triggers.

Input: a task id such as `TODO-021` (from `$ARGUMENTS` or the user's message). If no id is
given, run `bun run todo list --status open` and ask which one (or take the user's named title).

## 0. Preconditions

- Read `AGENTS.md`, `tasks/TODO-NNN.md`, `tasks/README.md`, and `TODO.md`.
- Verify the task is `open` (or already `wip` by us). If it is `done`/`obsolete`, stop and
  report instead of reopening (only with explicit user `--force`).
- If it is `wip` held by another agent, stop and ask; use `--steal --reason "..."` only when
  the user explicitly confirms.
- Check `git status`: unrelated uncommitted user work must not be committed, reset, or lost.
  If the tree has unrelated changes, stop and ask before claiming.
- Read the relevant implementation/tests before changing code. Recall relevant memories
  (`memory_recall` / `memory_smart_search`) for this task/project. Follow all project rules in
  `AGENTS.md` (architecture/DDD, conventions, commands) and the Design/quality/security rules
  in its agent-workflow block.

## 1. Claim on `main` (push immediately)

1. Claim the task:
   ```bash
   bun run todo claim TODO-NNN
   ```
   This sets `status = "wip"` and records our agent id (`$AGENT_ID`, fallback `git user.name`).
2. Sync and push the claim to `main` so others see it immediately:
   ```bash
   bun run todo check
   git add tasks/TODO-NNN.md TODO.md
   git commit -m "chore(todo): claim TODO-NNN"
   git fetch origin
   git rebase origin/main
   bun run todo check
   git push origin main
   ```
   Follow the repo push rule: fetch → rebase `origin/main` → re-run gates → push; use
   `GIT_EDITOR=true git rebase --continue` if a rebase pauses. Resolve a `TODO.md` conflict
   by taking `main`'s copy and re-running `bun run todo render`.
   If direct push to `main` is rejected because the branch is protected, do NOT
   bypass it: create the feature branch from this local `main` (including the claim
   commit), continue, and land the claim with the feature PR; report that the wip claim was
   not pushed directly.

## 2. Feature branch and implementation

1. Create the feature branch off fresh `origin/main`:
   ```bash
   git fetch origin
   git checkout -b feature/TODO-NNN-<short-slug> origin/main
   ```
   `<short-slug>` is lowercase kebab-case from the task title (≤ 5 words).
2. Plan in 2–4 bullets (files + approach), then implement strictly what the Context and
   Acceptance criteria require. No scope creep, no placeholder code, no debug leftovers.
   For design-heavy or large tasks use `grill-with-docs` (with `domain-modeling`) to sharpen
   the plan and record glossary/ADR decisions; use `codebase-design` for module
   interfaces/seams/refactors, `diagnosing-bugs` for hard bugs or performance regressions,
   and `research` for external facts.
3. Reuse existing helpers/components/design tokens/patterns; prefer maintained standard
   libraries and project conventions. Keep domain logic pure and inside the domain layer,
   follow the dependency rule and ubiquitous language from AGENTS.md (DDD section), and
   never leak ORM/HTTP/UI types into domain code. Add a dependency only with a concrete need
   and review its audit/lockfile impact. Never hand-edit generated files or vendored output.
4. Performance and correctness matter: keep pure logic pure and tested, avoid needless work
   in hot paths (re-renders, allocations, IO, queries), and measure before optimizing.
5. For any UI/UX work, load the `ui-ux-pro-max` skill first, follow the project's design
   tokens/components and locale files, and verify accessibility, responsive layout and
   loading/empty/error states (see AGENTS.md · UI/UX work).

## 3. Tests, gates and security (mandatory)

Add/adjust tests for every acceptance criterion and edge case, not just the happy path:

- **Unit tests** in the project's test layout; cover error/empty/limit/back-compat paths.
- **Coverage**: run coverage on changed modules when the project supports it (e.g.
  `bun test --coverage`); use it to find untested branches. Do not install a coverage
  dependency unless truly needed.
- **Quality gates** (zero errors AND zero warnings):
  ```bash
  bun run format            # or format:check to verify
  bun run typecheck
  bun run lint
  bun run test
  bun run test:roadmap
  bun run test:workflow
  bun run todo check
  bun audit --audit-level=high
  ```
  Fix the root cause of failures; never skip tests or disable rules to get green. A gate
  broken by something unrelated to the ticket: report it, fix only with user agreement, and
  never as part of this ticket's diff.
- **Regression**: run related tests/flows around the changed code so neighbouring features
  cannot break.
- **Security**: never commit secrets/keys/keystores/env files/production data; validate
  inputs at trust boundaries; authorize by owner/tenant; no `--no-verify`, no bypassed hooks
  or CI, no broadened permissions.
- Update docs affected by behaviour/UX/config in the same task, including `.env.example`
  for any new variable.
- **Self-review** the full diff (`git diff origin/main...HEAD`) using the
  `ponytail-review` checklist and `code-review` (standards vs spec): no unrelated files, no
  secrets, no debug leftovers, no `@ts-ignore`/`eslint-disable` hacks, tests meaningful, no
  dead/unneeded code. If the task
  touches high-risk areas from the Stop conditions (destructive
  migration, auth/crypto, deploy/CI secrets, new dependency, breaking API), stop and ask
  the user before merging.

## 4. Push, PR, CI and merge

1. Push the feature branch:
   ```bash
   git fetch origin
   git rebase origin/main
   # re-run the gates after rebase
   git push -u origin feature/TODO-NNN-<short-slug>
   ```
2. Open a PR when `gh` is available:
   ```bash
   gh pr create --fill --base main
   ```
   If no PR exists and `gh` is unavailable, CI on `feature/**` still gates the merge.
3. Wait for CI on the feature branch to pass:
   - `gh pr checks --watch` (or `gh run watch`) when `gh` is available.
   - Otherwise query GitHub Actions (replace repo/branch) with the API and inspect the
     latest run `status`/`conclusion`.
   - If CI fails: fix on the feature branch, re-run the gates, push again, wait again.
   - If CI is unavailable or blocked: **do not merge**; stop and report the blocker.
4. Merge into `main` only after CI is green:
   - With `gh`: wait until all checks pass (`gh pr checks --watch`), then
     `gh pr merge --merge --delete-branch`. If the repo has auto-merge enabled you may run
     `gh pr merge --auto --merge --delete-branch`, but then you MUST poll until the PR is
     actually merged before continuing:
     `until [ "$(gh pr view --json state -q .state)" = "MERGED" ]; do sleep 15; done`.
     Never continue while the PR is still open.
   - Without `gh`: merge locally:
     ```bash
     git checkout main
     git fetch origin
     git pull --ff-only origin main
     git merge --no-ff feature/TODO-NNN-<short-slug> -m "merge: TODO-NNN <short title>"
     git push origin main
     ```
   - Resolve conflicts on the feature branch first if `main` moved; never force-push
     `main`, never use `--admin`, never bypass required checks/protections. If the
     push/merge is rejected, stop and report the exact blocker.
   - Wait for the `main` CI run to pass as well.

## 5. Clean up and mark the task done

1. Delete the feature branch locally and remotely:
   ```bash
   git branch -d feature/TODO-NNN-<short-slug>
   git push origin --delete feature/TODO-NNN-<short-slug>
   ```
2. **Verify every acceptance criterion before closing.** Re-read `tasks/TODO-NNN.md` and
   check each `AC-n` against the merged code/tests/QA evidence. Tick `- [ ]` → `- [x]` only
   when fully met; never tick a partial/skipped/unverified AC. If any AC cannot be met, stop
   before merge and report the gap.
3. Update the task to done with the merge/PR commit hash:
   ```bash
   bun run todo done TODO-NNN --commit <merge-or-PR-commit-hash>
   bun run todo check
   ```
   `TODO.md` is regenerated by the tooling; never hand-edit it.
4. Commit and push the `done` update (with ticked ACs) to `main` following the push
   workflow (fetch → rebase → gates → push):
   ```bash
   git add tasks/TODO-NNN.md TODO.md
   git commit -m "chore(todo): mark TODO-NNN done"
   git fetch origin
   git rebase origin/main
   bun run todo check
   git push origin main
   ```
   If the direct push is rejected by branch protection, push a small branch for this chore
   (`chore/TODO-NNN-done`), open a PR with `gh pr create --fill`, wait for CI, merge it, and
   report — never bypass protection.
5. Update local `main` (`git fetch origin --prune && git pull --ff-only origin main`)
   and verify `git status` is clean.
6. Save durable, non-secret facts from this task (decisions, gotchas, conventions) to
   agentmemory via `memory_save`; never store secrets/PII. Then report to the user in
   Vietnamese: task id/title, merge commit, CI result, branch deleted, which ACs were
   verified/ticked, task marked done and pushed. Keep it concise.

## Failure handling

- If any gate/test/audit fails, do not merge: fix, re-run, and report if blocked.
- Never commit secrets, keystores, or unrelated user changes.
- If `main` rejects the push (protected branch, non-fast-forward, permissions),
  stop and report the exact blocker instead of bypassing protections.
- If the task or code is ambiguous, ask one question instead of guessing.
