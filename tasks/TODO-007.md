+++
id = "TODO-007"
title = "Add GitHub Actions CI for typecheck, lint, tests and roadmap check"
status = "done"
prio = "P6"
bucket = "Hardening"
area = "CI"
agent = "Vileyy"
commit = "fd8c05c"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-007 · Add GitHub Actions CI for typecheck, lint, tests and roadmap check

## Context

The repo has a GitHub remote (`Vileyy/snappio-game`) but no `.github/workflows`.
Quality gates (`typecheck`, `lint`, `bun test`, `bun run todo check`) are only run
manually. Monevo runs its roadmap tests and `todo check` in CI; Snappio should
have the same guard for pushes and pull requests to `main`.

## Acceptance criteria

- [x] **AC-1 —** `.github/workflows/ci.yml` runs on `pull_request` and `push` to
      `main`, installs Bun 1.4.x, runs `bun install --frozen-lockfile`, and needs no
      Android SDK, device or secrets.
- [x] **AC-2 —** CI steps run `bun run typecheck`, `bun run lint`, `bun test`
      (covers unit + roadmap tests) and `bun run todo check`; any failure fails the
      job.
- [x] **AC-3 —** Workflow YAML is valid (`actionlint` or YAML parse) and documented
      in `README.md`/`TESTING.md`.
- [x] **AC-4 —** A typical run stays fast (unit tests only, with Bun dependency
      caching) and passes on the current tree once committed.

## Notes

- `scripts/roadmap.test.mjs` uses `node:test` and is already discovered by
  `bun test`; `bun run test:roadmap` remains available as a standalone check.
- Do not add secrets or Android release signing to CI.
