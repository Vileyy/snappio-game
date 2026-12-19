---
trigger: always_on
---

<!-- agent-workflow:start -->
**Mandatory:** every agent working in this repo (OpenCode, Claude Code via `CLAUDE.md` →
`@AGENTS.md`, Gemini CLI via `GEMINI.md`, Cursor, Copilot, Windsurf, Cline, Codex, or any
other agent) must read this entire `AGENTS.md` (including this agent-workflow block) before
acting and must follow it. If a rule here conflicts with a habit or another file, this file
wins; if a request would break a rule, stop and tell the user.

### Required skills and tools (mandatory)

Do not start coding before reading this file and loading the relevant skill for the task:

- **All coding tasks:** `ponytail` (lazy senior dev mode — smallest complete change).
- **Self-review before push:** `ponytail-review`; repo audits use `ponytail-audit` / `ponytail-debt`.
- **Planning ambiguous/large changes:** `grill-with-docs` (creates glossary/ADRs) or `grill-me`
  for non-code work; record terms/decisions with `domain-modeling` (`GLOSSARY.md` + `docs/adr/`).
- **Module/interface design, seams, refactors:** `codebase-design`.
- **Any UI/UX work:** `ui-ux-pro-max` first (+ `design-system` / `ui-styling` when relevant).
- **Writing/fixing tests:** `test-driven-development`; debugging failures: `debugging-and-error-recovery`,
  `diagnosing-bugs` for hard bugs/performance regressions; external facts: `research`.
- **Trust boundaries, auth, input, secrets:** `security-and-hardening`.
- **High-stakes or ambiguous decisions:** `doubt-driven-development`.
- **Before push/merge:** `code-review-and-quality` + `code-review` (standards + spec axes),
  `pr` for PR bodies; performance work: `performance-optimization`.
- **Git history/branching:** `git-workflow-and-versioning`; docs/ADRs: `documentation-and-adrs`;
  editing skills/`AGENTS.md`: `writing-for-agents`.
- **Every non-trivial task:** `agentmemory` recall at start, save durable facts at decision/end.

If a required skill or tool is missing, tell the user the exact install command and continue
with the fallback rules written in this file — never silently skip it. This project's
`opencode.json` loads the Ponytail plugin, global skills live in `~/.agents/skills`, and the
agentmemory MCP server is configured globally.

## Automated task workflow

Every roadmap task runs end-to-end through the `/claim-task` skill: claim → feature branch →
implement + tests → gates → self-review → push → PR → CI green → merge to `main` →
verify and tick acceptance criteria → mark `done` → push `main`.

Work started outside `/claim-task` (ad-hoc fix, question, exploration) follows the same code
flow and security rules, but leaves changes **uncommitted** until the user explicitly asks to
commit or push.

### Branch policy

- **Never write code directly on `main`.** Code lands only through a feature branch
  and a merged PR (or local `--no-ff` merge when `gh` is unavailable).
- **The only direct commits allowed on `main`** are roadmap state commits
  (`chore(todo): claim …`, `chore(todo): mark … done`) with no app code.
- Feature branch name: `feature/TODO-NNN-<short-slug>` (lowercase kebab-case, ≤ 5 words),
  created off fresh `origin/main`.
- **Never force-push `main`** and never bypass branch protection
  (no `--admin`, no disabling required checks, no `--no-verify`).
  Use `--force-with-lease` only on your own feature branch after a rebase.
- Never rewrite history of shared branches; never delete or reset unrelated work.
- If the remote rejects a push or protection blocks the merge, **stop and report the exact
  blocker** — never work around it.

### Git push workflow

Before every push: `git fetch origin` → `git rebase origin/main` → re-run the gates →
`git push`. Resolve a `TODO.md` conflict by taking `main`'s copy and re-running
`bun run todo render` (it is generated). Use `GIT_EDITOR=true git rebase --continue` so the
rebase never hangs on an editor.

### PR, CI and merge

1. Push the feature branch and open a PR (`gh pr create --fill`) when `gh` is available.
2. Wait for CI on the branch; if any job fails, fix the root cause on the feature branch,
   re-run gates, push and wait again. Green CI is mandatory.
3. Merge only when CI is green: `gh pr merge --auto --merge --delete-branch` when the repo has
   auto-merge enabled (or wait with `gh pr checks --watch`, then merge). Without `gh`, merge
   locally with `--no-ff` after CI is green.
4. Never merge with failing checks, uncommitted work, or unrelated changes.
5. If CI is unavailable or blocked, stop and report — do not force a merge.

### Stop conditions (ask/report instead of guessing)

- Task is `done`/`obsolete`, or `wip` held by another agent (only `--steal` with explicit user
  confirmation).
- Unrelated uncommitted user work in the tree — never commit, reset, or stash it.
- Acceptance criteria ambiguous or contradicting the code — ask one question before coding.
- Gate/CI failure outside the task's scope, missing permissions, protected branch rejection.
- **High-risk change requires explicit user confirmation before merge**: destructive DB
  migration/backfill, auth/authorization or encryption changes, deploy/infra/CI secrets,
  dependency additions, public API breaking change, anything touching production data.
- Destructive or production-affecting action (deploy, DB migration/reset, deleting data,
  publishing a release) — requires explicit user request.

### Definition of done

A task is done only when all of these are true:

- Every acceptance criterion is implemented and ticked `- [x]` after verification on merged code.
- Tests cover each AC and edge cases; no skipped/focused tests left; changed modules covered.
- All gates pass with zero errors and warnings, plus `bun audit --audit-level=high` clean.
- Self-review done (diff read end to end, no secrets/debug leftovers/unrelated edits).
- PR merged to `main`, CI green on `main`, feature branch deleted.
- Task marked `done` with merge hash, `TODO.md` regenerated, pushed to `main`.
- Docs/store copy/config examples updated; user-facing report sent in Vietnamese.

## Ponytail mode

Coding tasks run in **Ponytail** (lazy senior dev) mode: the best code is the code never
written. Load the `ponytail` skill before implementing and follow it at the active level
(`lite`/`full`/`ultra`).

- Take the first option that fully works: skip unasked features/options/abstractions;
  reuse existing helpers/components/patterns; use the standard library/platform; keep
  values in the platform's shape; only then write the minimum code that works.
- **Never cut**: validation at trust boundaries, error handling that prevents data loss,
  security, accessibility, hardware calibration, or anything the user asked for.
- New non-trivial logic (branch, loop, parser, money, security, new script) leaves a small
  test or assert-based self-check. Know the limit? Mark it `shortcut: <limit>, <when to upgrade>`.
- Self-review uses `ponytail-review`; repo-wide cleanup uses `ponytail-audit`; shortcut
  ledger uses `ponytail-debt`; levels/help use `ponytail-help`.
- `/ponytail-task-to-pr` is manual-only (user invokes it by name): it waits for plan
  approval and never merges, so roadmap tasks still use `/claim-task` instead.

## Code flow and quality gates

1. Plan in 2–4 bullets (files + approach) before coding. One task = one vertical slice; no
   scope creep, no placeholder code, no debug leftovers.
2. Read the relevant source and tests before editing; verify graph/search results in source.
3. **Tests are mandatory.** Every acceptance criterion gets a test that fails before the
   change, plus edge cases (empty/error/limit/back-compat paths). Never skip or `.skip` a
   test to get green. Check coverage of changed modules (`bun test --coverage`). Unit tests
   stay deterministic and offline — no real network, clock, or external service dependencies.
4. **Gates must be clean including warnings** before reporting or merging:
   `bun run format:check`, `bun run typecheck`, `bun run lint`, `bun run test`,
   `bun run test:roadmap`, `bun run test:workflow`, `bun run todo check`,
   `bun audit --audit-level=high`.
5. **No suppressions.** Do not add `@ts-ignore`, `eslint-disable`, `any`, `--no-check` or
   relax compiler/lint config to silence a real error. Fix the root cause; if a suppression
   is truly unavoidable, use the narrowest form with a one-line reason.
6. **Reuse before building.** Use existing helpers, components, design tokens and patterns;
   prefer maintained standard libraries/platform features; hand-roll only when no maintained
   option fits. Add a dependency only with a concrete need — never for a few lines — and
   review its maintenance, license, bundle/install size, audit and lockfile impact.
7. **Performance.** Avoid needless work in hot paths (re-renders, allocations, queries, file
   reads, sync IO, O(n²) loops). Measure before optimizing and report before/after numbers
   when changing performance. Keep pure logic pure and testable.
8. **Errors and logs.** Handle expected failures explicitly; never swallow errors silently
   or leave `console.log`/debug output. User-facing error messages are clear; logs are
   structured enough to debug and contain no secrets or personal data.
9. **Accessibility and i18n.** Interactive controls have labels/roles, keyboard/touch targets
   and sufficient contrast; every user-facing string goes through the project's locale files
   (all shipped locales updated together), never hardcoded in one language.
10. **Small and obvious.** Prefer the shortest version that is still clear; delete dead code,
    unused props/state. If a diff grows with no user-visible benefit, shrink it.
11. **Comments** explain *why* in one short plain line (workaround, compliance gate, ordering);
    never restate a name, narrate the next line, or write multi-line JSDoc on plain fields.
12. **Docs follow behaviour.** Update affected docs/store copy/config examples in the same
    task, including `.env.example` for every new/changed variable.
13. **Formatting:** one style for the whole repo (root `.prettierrc` + `.editorconfig`);
    `bun run format` fixes, `bun run format:check` verifies.
14. **Commit messages:** Conventional Commits — `<type>(<scope>): <subject>`. Allowed types:
    `build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test`; scope lowercase; subject
    ≤ 100 chars, no trailing period, no Title Case. Enforced by `.githooks/commit-msg` and CI.
15. **Self-review before push.** Read `git diff origin/main...HEAD` end to end:
    no unrelated files, no secrets, no debug leftovers, no TODOs for this task, generated
    files regenerated, lockfile reviewed, tests meaningful. Fix before pushing.
16. Reports to the user are short, in Vietnamese, no tables or diff dumps: what changed (by
    file/screen), gates actually run, residual risk/leftovers.

## Domain-Driven Design (DDD)

Apply DDD pragmatically — enforce the dependency rule and domain integrity in every codebase;
add tactical patterns (aggregates, domain events, CQRS) only where domain complexity earns it.

- **Ubiquitous language:** use the same domain terms in task Context, code, tests, API docs
  and UI copy; one term per concept (no synonyms across layers). Record terms in
  `GLOSSARY.md` (or the project guide/docs) and architecture decisions in `docs/adr/NNNN-*.md`
  as described by `domain-modeling`; update them when a term/decision changes.
- **Bounded contexts:** a model belongs to one context; never reuse another context's
  entities/tables directly. Integrate via explicit contracts, DTOs, events or an
  anti-corruption layer.
- **Layers and dependency rule (always):**
  - `domain` — entities, value objects, aggregates, domain services/events, repository
    interfaces. Pure: no framework, ORM, HTTP, UI, filesystem or env imports.
  - `application` — use cases/commands/queries orchestrating transactions, authorization
    and domain objects; no business rules duplicated here.
  - `infrastructure` — persistence, external APIs, messaging; implements domain ports.
  - `presentation` — UI/controllers/HTTP handlers; validate input, map DTOs/view models,
    never contain domain rules.
  - Dependencies point inward only: presentation → application → domain; infrastructure
    implements domain interfaces (dependency inversion).
- **Domain integrity:** invariants live inside entities/value objects/aggregates and are
  enforced in constructors/factory methods; reject invalid state early; avoid anemic models
  with scattered rules in controllers/services. Value objects validate and are immutable.
- **Repositories and persistence:** one repository per aggregate root, returning domain
  objects/collections; never leak ORM models, query builders or SQL into domain/application.
  Transaction boundaries live in the use-case layer.
- **DTOs and mapping:** API/UI/DTO shapes are separate from domain entities; map explicitly
  at boundaries. Persisted/serialized data is versioned and parsed defensively.
- **Domain events/side effects:** cross-context or async side effects go through explicit
  events with idempotent handlers, not hidden calls inside entities.
- **Testing:** domain logic is unit-tested without DB/UI/network (invariants + edge cases);
  use cases tested with fake/in-memory repositories; adapters covered by integration tests.
- **Keep it small:** for small scripts/UI-only projects, skip boilerplate aggregates/events,
  but still separate domain logic from I/O and follow the inward dependency rule.

## Memory (agentmemory)

Persistent project memory is provided by the `agentmemory` MCP server (`recall`, `remember`,
`memory_smart_search`, `memory_save`, `memory_sessions`); see the `agentmemory-*` skills for
tools/rest/hooks/config.

- **At the start of a non-trivial task:** call `memory_recall` / `memory_smart_search` with
  the task context to load past decisions, fixes, gotchas and user preferences before asking
  the user to repeat anything. Verify recalled facts against the current source.
- **Save durable facts** with `memory_save` (type: pattern/preference/architecture/bug/workflow/fact,
  searchable concepts): decisions and their reasons, fixes/gotchas, conventions, user preferences.
  Concise reusable facts — never transcripts.
- **Never store secrets or sensitive data**: tokens, keys, passwords, personal data, customer
  data, production dumps. If a memory contains them, delete/forget it.
- **Project scope:** keep memories tied to this project/context; do not leak another project's
  internal details. Prefer updating an outdated fact over piling duplicates.
- For task handoffs/continuation use `memory_sessions` / session summaries, and respect the
  user's "forget this" requests using the memory delete tools after confirmation.
- If the server is down or a memory tool fails, continue without blocking and say so; do not
  invent recalled facts.

## UI/UX work

For any interface work (new page/screen/component, redesign, design system, chart, UX review),
load the `ui-ux-pro-max` skill first and follow it (design-system search → style/color/typography
→ stack guidance before writing UI code). Pair it with the project's existing design tokens,
components and patterns; never introduce a competing palette, font or spacing system.

- Enforce accessibility: text contrast ≥ 4.5:1, labels/roles on every control, visible focus,
  keyboard/touch targets ≥ 44px, reduced-motion support, no color-only meaning.
- Cover states: loading, empty, error, disabled, long text, small/large screens, and dark/light
  themes when the project supports them.
- Every user-facing string goes through the project's locale files (all shipped locales).
- `ui-ux-pro-max` scripts need Python 3 only (standard library, offline); never install system
  packages automatically — ask the user, or fall back to the skill's quick-reference guidance.
- Related installed skills: `design-system`, `ui-styling`, `design-taste-frontend`,
  `frontend-design`, `brand`, `banner-design`, `slides`.

## Security and production safety

- **Never commit or print secrets**: `.env*` (except `.env.example`), private keys, keystores,
  certificates, tokens, passwords, credentials files, production data dumps. Local secret
  files stay gitignored. `.env.example` documents variable names only, never real values.
- **Never bypass safety nets**: no `--no-verify`, no skipping hooks/CI, no disabling auth,
  TLS verification, CORS, CSP or lint/type rules to "make it pass".
- **Validate at trust boundaries**: user input, API payloads, file uploads, query params and
  saved/persisted data (defensive parsing, fallbacks) are validated; database queries are
  parameterized; errors never leak stack traces or secrets to clients/logs.
- **Least privilege**: CI tokens use `permissions: contents: read`; do not broaden scopes,
  commit credentials, or expose ports/buckets publicly without an explicit request. Secrets
  live in env/secret stores, validated at startup — no insecure fallback defaults in prod.
- **No production side effects from tests or agents**: tests use fixtures/temp dirs, never
  real customer data or live services. Deploy/migrate/reset/destructive commands only when
  the user explicitly asks.
- **Dependencies**: commit the lockfile, keep audit clean of high/critical advisories, and do
  not run blind upgrades. Record any accepted advisory with a comment.
- **Tenant/data isolation**: authorize every read/write by owner/tenant id; never trust an id
  coming from the client without checking ownership. Never log tokens, passwords, or PII.
- **Data and schema changes**: additive, backward-compatible migrations first (expand →
  deploy → contract); no destructive column/table drop or data rewrite without explicit
  user confirmation, backup plan and rollback notes. Never run `migrate dev` against prod.
- **Supply chain**: GitHub Actions pinned by major version, `pull_request_target` never
  combined with untrusted checkout, `bun install --frozen-lockfile` in CI, no secrets in
  workflow files or logs.
- **Secret scanning**: `.githooks/pre-commit` and CI run `scripts/check-secrets.mjs`; if a
  secret was ever committed, rotate it — deleting the file is not enough.

## Roadmap / TODO workflow (`tasks/`)

Ideas and known work are captured as roadmap files so nothing is forgotten and
anyone (human or agent) can pick up the next open item.

- **Source of truth:** one file per task — `tasks/TODO-NNN.md` (TOML frontmatter
  between `+++` fences + markdown body with `## Context` and
  `## Acceptance criteria`). See `tasks/README.md`.
- **Generated:** `TODO.md` — a dashboard grouped by status. **Never hand-edit it**;
  run `bun run todo render`.
- **Statuses:** `open · wip · done · obsolete`. Priorities `P9` (highest) … `P1`.
  Buckets: `Correctness · Hardening · Prevention · Security · Performance ·
  Architecture · Docs · Migration · Cleanup`.

```bash
bun run todo new --title "<idea>" --bucket Architecture --prio P5 --area "..."
bun run todo list                 # open items, highest priority first
bun run todo claim TODO-NNN       # status=wip, agent=$AGENT_ID (fallback: git user.name)
bun run todo claim TODO-NNN --steal --reason "..."
bun run todo done TODO-NNN --commit <hash>
bun run todo render               # regenerate TODO.md
bun run todo check                # gate: TODO.md fresh + frontmatter valid
bun run test:roadmap              # roadmap tooling tests
```

Rules:

- Capture immediately, **do not claim** on capture — `status = "open"`, `agent = ""`.
- One task per file, `id` always equals the filename; never reuse a number
  (mark abandoned work `obsolete` instead of deleting it).
- Claim before working; `done` only after the change is merged and every acceptance criterion
  is verified (tick `- [x]` only for verified items).
- Acceptance criteria are checkboxes `- [ ] **AC-1 —** …`; tick each only when the merged
  code/tests prove it. If an AC cannot be met, stop before merge and report.
- Slash commands / skills: `/create-task` (capture only, never commit or push) and
  `/claim-task` (own the task end-to-end).

## Installed agent skills

Use the relevant installed skill for the job: `ponytail` (smallest complete change),
`test-driven-development`, `security-and-hardening`, `code-review-and-quality`,
`doubt-driven-development` (high-stakes/adversarial check), `debugging-and-error-recovery`,
`git-workflow-and-versioning`, `observability-and-instrumentation`,
`performance-optimization`, `documentation-and-adrs`, `recall`/`remember` for decisions.
UI/UX tasks always start with `ui-ux-pro-max` (see the UI/UX work section). All coding tasks
run in `ponytail` mode (see the Ponytail mode section); `ponytail-review` backs self-review.
<!-- agent-workflow:end -->
