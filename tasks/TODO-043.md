+++
id = "TODO-043"
title = "Sync TESTING.md test inventory and counts with current suite"
status = "wip"
prio = "P4"
bucket = "Docs"
area = "TESTING.md"
agent = "Vileyy"
commit = "WIP"
created = "2026-12-22"
updated = "2026-12-24"
+++
# TODO-043 · Sync TESTING.md test inventory and counts with current suite

## Context

`TESTING.md` still states "132 tests across 17 files" and lists an outdated
unit-test table, while the current suite (`bun test`) has grown well past
that with new files such as tolerance, endless, weekly, daily-goals,
achievements, unlockables, medals and others (latest run: 265 tests across 29
files). The project docs require docs to follow behaviour, so the test
inventory, per-file descriptions and repeated counts need one accurate pass.

## Acceptance criteria

- [ ] **AC-1 —** Update `TESTING.md` section 2 header, table rows (one per
      current `bun test` file, including roadmap/workflow/plugin tests as
      applicable), descriptions and the quoted "current result" block so every
      count matches the latest `bun test` output exactly.
- [ ] **AC-2 —** Sweep the rest of `TESTING.md` for stale test counts, file
      totals, commands/coverage claims or missing test areas; fix them while
      keeping clearly dated historical device-QA notes intact (marking any
      historical numbers as historical).
- [ ] **AC-3 —** Cross-check against `bun test`, `bun run test:roadmap`,
      `bun run test:workflow`, `bun test --coverage` where documented, and the
      README/gates list; every command written in the updated sections is
      copy-paste runnable and passes.
- [ ] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`, `bun audit --audit-level=high`);
      no app/runtime code changes in this docs-only task.

## Notes

- Docs-only scope: `TESTING.md` (plus a README line only if it quotes stale
  test counts). Do not change test behaviour to match docs.
- If practical, add a small lightweight script/check that compares the
  documented suite totals with `bun test` output so this does not drift again;
  otherwise keep the numbers easy to locate and state the manual update point.
