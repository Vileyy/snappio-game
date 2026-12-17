---
name: Claim Task
description: Claim a SNAPPIO roadmap task with /claim-task — push wip claim to main, create a feature branch, implement with strict quality/tests, confirm briefly, push, wait CI, merge to main, delete branch, mark done and push main.
---

# Claim Task (`/claim-task`)

Own one roadmap task end-to-end: claim it on `main` (so other agents/devs see WIP), build it
on a feature branch with strict quality gates, confirm briefly with the user, then push,
wait for CI, merge to `main`, delete the feature branch, mark the task `done`, and push `main`.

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
- Read the relevant implementation/tests before changing code. Keep the engine pure and
  follow all repository rules in `AGENTS.md` (no unneeded deps, data-driven content,
  defensive persistence, EN + VI strings for UI copy, no RN in `src/game/engine`).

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
   `GIT_EDITOR=true git rebase --continue` if a rebase pauses.

## 2. Feature branch and implementation

1. Create the feature branch off the fresh `main`:
   ```bash
   git fetch origin
   git checkout -b feature/TODO-NNN-<short-slug> origin/main
   ```
   `<short-slug>` is lowercase kebab-case derived from the task title (≤ 5 words), so the
   branch always contains the task id + task name.
2. Implement strictly what the task's Context and Acceptance criteria require. No scope
   creep, no placeholder code, no debug leftovers.
3. Prefer maintained standard libraries and existing project helpers/design tokens. Add a
   dependency only when justified; for Expo/RN native packages use `bunx expo install <pkg>`
   in line with `AGENTS.md`. Never hand-edit generated `android/` files.
4. Performance and correctness matter: keep gameplay engine pure, avoid per-frame React
   re-renders, keep saved JSON backward-compatible through the defensive codec, and measure
   only what is needed.

## 3. Tests and quality gates (mandatory)

Add/adjust tests for every acceptance criterion and edge case, not just the happy path:

- **Unit tests** (`bun:test`) in the appropriate `__tests__` directory for pure logic,
  codec/migration, i18n strings, layout/level data and helper boundaries.
- **Coverage**: run `bun test --coverage` and check the changed modules are covered; use it
  to find untested branches. Do not install a coverage dependency unless truly needed.
- **Lint/typecheck**: `bun run typecheck` and `bun run lint` must pass with zero errors.
- **Roadmap checks**: `bun run todo check` and `bun run test:roadmap` when tasks/docs change.
- **Playwright/browser E2E**: use it when the project has Playwright configured or the
  change is on a web surface. This repo is an Android React Native app (no Playwright
  setup), so use the existing adb-driven E2E/stress scripts or emulator/device smoke for
  UI flows instead; do not add Playwright to an RN-only app just to tick a box.
- **Regression**: proactively run related tests and manually/script-check related flows
  (scoring, progression, audio/haptics settings, persistence, i18n, accessibility) so the
  change cannot break neighbouring features.
- Update docs affected by behaviour/UX/store copy (`GAME_DESIGN.md`, `README.md`,
  `TESTING.md`, `RELEASE_CHECKLIST.md`, `store/STORE_LISTING.md`, etc.).

## 4. Confirm briefly with the user, then push and merge

1. Before merging, reply to the user briefly in Vietnamese: what was implemented (by
   feature/file, not a diff dump), which tests/checks ran, and any residual gap/risk. Keep
   it short (a few bullets).
2. Push the feature branch:
   ```bash
   git fetch origin
   git rebase origin/main
   # re-run the gates after rebase
   git push -u origin feature/TODO-NNN-<short-slug>
   ```
3. Wait for CI/CD on the feature branch to finish and pass:
   - If `gh` is available: `gh run watch` / `gh pr checks`.
   - Otherwise query GitHub Actions via the API, e.g.
     `curl -s "https://api.github.com/repos/Vileyy/snappio-game/actions/runs?branch=feature/TODO-NNN-<short-slug>&per_page=1"`
     and inspect the run `status`/`conclusion` for the latest head commit.
   - CI runs on `push` to `main` and `feature/**` branches plus PRs to `main`. If it fails,
     fix on the feature branch, re-run the gates, push again, and wait for green.
   - If CI is unavailable or blocked, do not force a merge; report the blocker to the user.
4. Merge into `main` only after CI is green:
   - If `gh` is available, open the PR (or merge the existing one) with
     `gh pr create --fill && gh pr merge --merge --delete-branch`; otherwise merge locally:
     ```bash
     git checkout main
     git fetch origin
     git pull --ff-only origin main
     git merge --no-ff feature/TODO-NNN-<short-slug> \
       -m "merge: TODO-NNN <short title>"
     git push origin main
     ```
   - Resolve conflicts on the feature branch first if `main` moved; never force-push `main`.
   - Wait for the `main` CI run to pass as well.

## 5. Clean up and mark the task done

1. Delete the feature branch locally and remotely:
   ```bash
   git branch -d feature/TODO-NNN-<short-slug>
   git push origin --delete feature/TODO-NNN-<short-slug>
   ```
2. **Verify every acceptance criterion before closing.** Re-read `tasks/TODO-NNN.md` and
   check each `AC-n` against the merged code/tests/QA evidence. Only when an AC is fully
   met, change its checkbox from `- [ ]` to `- [x]` in `tasks/TODO-NNN.md`; never tick an
   AC that is partial, skipped, or unverified. If any AC cannot be met, stop before merge
   and report the gap to the user.
3. Update the task to done with the merge commit hash:
   ```bash
   bun run todo done TODO-NNN --commit <merge-or-PR-commit-hash>
   bun run todo check
   ```
   `TODO.md` is regenerated by the tooling; never hand-edit it.
4. Commit and push the `done` update (with the ticked AC checkboxes) to `main` following
   the push workflow (`git fetch origin` → rebase `origin/main` if needed → gates →
   `git push origin main`):
   ```bash
   git add tasks/TODO-NNN.md TODO.md
   git commit -m "chore(todo): mark TODO-NNN done"
   git push origin main
   ```
5. Update local `main` (`git fetch origin --prune && git pull --ff-only origin main`) and
   verify `git status` is clean.
6. Final reply to the user in Vietnamese: task id/title, merge commit, CI result, branch
   deleted, which ACs were verified/ticked, task marked done and pushed. Keep it concise.

## Failure handling

- If any gate/test fails, do not merge: fix, re-run, and report if blocked.
- Never commit secrets, keystores, or unrelated user changes.
- If `main` rejects the push (protected branch, non-fast-forward, permissions), stop and
  report the exact blocker instead of bypassing protections.
