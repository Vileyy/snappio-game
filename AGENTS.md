# SNAPPIO — Engineering Guide

SNAPPIO is an Android-first casual tidy-up puzzle built with **Expo SDK 58 +
React Native 0.88 + TypeScript**. The board is flat 2D item art with drag & snap.
Package manager is **Bun**
only. The game is offline-first, has no backend, no ads and no analytics.

## Commands (Bun only — never npm / npx / yarn / pnpm)

```bash
bun install                     # install dependencies
bunx expo install <pkg>         # add an SDK-compatible native package (never bun add for Expo modules)
bun run start                   # Metro dev server
bun run android                 # dev build on connected Android device/emulator
bun run typecheck               # tsc --noEmit (must pass)
bun run lint                    # expo lint (must pass)
bun test                        # unit tests (bun:test, pure logic + model checks)
bunx expo prebuild -p android   # (re)generate android/ from app.json — never hand-edit android/
bun run android:release         # local release build + install on device/emulator
```

Native folders (`android/`, `ios/`) are Continuous Native Generation output. Change
native behaviour in `app.json` / config plugins, then re-run `expo prebuild`.

## Repository layout

```
src/
  app/                    Expo Router routes (index = home, levels, settings, game/[id])
  components/common/      Design-system primitives (buttons, stars, modal, slider, confetti…)
  features/gameplay/      FlatBoard (2D drag & snap), pause + completion modals
  game/
    constants.ts          progress/settings versions, total level count, storage keys
    engine/               PURE gameplay logic (session, scoring, hints, progression) — no RN
    levels/               Data-driven level definitions, themes, deterministic layout generator
    interaction/          Pointer → NDC, ray/plane math
    objects/              Model pack parser/loader + model builder + ResourcePool
    objects/              item-assets.ts (PNG requires) + item-ids.ts (pure keys)
  services/
    audio/                audioManager (expo-audio): music, SFX, lifecycle, settings
    persistence/          pure codec (defensive parse) + AsyncStorage adapter
    haptics.ts            expo-haptics wrapper respecting the setting
  stores/                 Zustand stores (progress, settings) — persisted on change
  types/game.ts           Shared data types
scripts/
  generate-audio.py       Synthesizes original music + SFX (stdlib + ffmpeg)
  generate-icons.py       Generates original brand icons (Pillow)
  generate-store-assets.py Builds Play listing graphics from real screenshots
  e2e-smoke.ts / stress-fast.ts  adb-driven release E2E + stress tests
.opencode/
  commands/               Slash commands: /create-task, /claim-task
  skills/                 create-task, claim-task workflow skills (loaded by the commands)
```

## Architecture rules

- **Engine stays pure.** Placement validation, state transitions, hints, scoring and
  progression live in `src/game/engine/*` and are unit tested without React. Never
  import React Native or Expo there.
- **React never re-renders per drag frame.** `FlatBoard` drags use `Animated` values in
  a `PanResponder`; React state only changes on discrete events (snap, reject, pause,
  completion).
- **Data-driven content.** New levels = new entries in `src/game/levels/levels.ts`.
  New items = drop a CC0 PNG in `assets/items/`, add it to `item-ids.ts` and
  `item-assets.ts`, then reference the id in a level. No screen code changes.
- **Board budget.** The board is plain Views + Images (one node per item/slot); keep
  it that way — no SVG/canvas/physics engines for 8 items.
- **Audio is centralized.** Only `audioManager` touches expo-audio. It reads settings,
  is muted/paused on background and never throws into gameplay.
- **Persistence is defensive.** All saved JSON goes through `codec.ts` (pure, tested):
  corrupt data, wrong versions, NaN and impossible unlock gaps fall back safely.
- **Use standard libraries before building custom UI.** Prefer maintained React Native / Expo /
  community packages for standard controls (e.g. `@react-native-community/slider` behind
  `VolumeSlider`) and install them with `bunx expo install <pkg>`; hand-roll only when no
  maintained option fits.
- **Design tokens** live in `src/constants/theme.ts`. Use `AppText`, `PrimaryButton`
  and shared components instead of ad-hoc styles.
- **React Compiler is intentionally disabled** (`app.json` experiments). The game uses
  imperative refs/Animated patterns that conflict with compiler assumptions.
  `eslint.config.js` documents the corresponding relaxed compiler-lint rules.

## Android-only MVP rules

- Do not build or configure iOS releases. Keep code portable but Android is the target.
- Do not add backend, ads, analytics or extra native dependencies without a concrete need.
- Do not ship placeholder audio/art: audio is synthesized by `scripts/generate-audio.py`
  (original), icons by `scripts/generate-icons.py`, item art is Kenney "Generic
  Items" (CC0) copied into `assets/items` (see `CREDITS.md`).
- Do not commit keystores or passwords. Local release tests use the generated debug
  signing config; see `RELEASE_CHECKLIST.md` for Play signing steps.
- Complete tasks leave changes **uncommitted** unless the user asks to commit/push, or
  the work is running through the `/claim-task` workflow (see Roadmap workflow below).

## Expo SDK 58 specifics (verified, not from memory)

- `expo-audio`: `createAudioPlayer(source)` + `player.play()/pause()/seekTo()/remove()`;
  `setAudioModeAsync({ playsInSilentMode, shouldPlayInBackground: false, interruptionMode, allowsRecording })`.
  The config plugin disables background playback and microphone/RECORD_AUDIO.
- `StyleSheet.absoluteFillObject` was removed from RN 0.88 types — use explicit
  absolute position objects or `StyleSheet.absoluteFill`.
- `expo-status-bar` no longer accepts `translucent`/`backgroundColor`; edge-to-edge is
  the default, so always respect `useSafeAreaInsets()` for HUD/menus.
- `expo prebuild` defaults: compileSdk/targetSdk 36, Gradle 9.4.1, AGP/Kotlin from the
  Expo template; release builds enable R8 minify and PNG crunching.
- ESLint must stay on `eslint@^9` (v10 breaks `eslint-plugin-react` inside
  `eslint-config-expo@58`).
- `bunfig.toml` sets `[install] peer = false`: Expo packages declare optional peers
  (Reanimated, Worklets, Gesture Handler, react-dom…), and leaving them out keeps their
  native libraries out of the APK. If a future feature genuinely needs one, add it as a
  normal dependency in `package.json` and re-run `expo prebuild`.

## New AAB build + release notes flow

When the user asks to build a new AAB ("build 1 bản AAB mới"), do the whole flow and
reply with the release notes ready to copy into Play Console:

1. **Bump version** (always `versionCode` and `versionName` together): `app.json`
   (`expo.version`, `android.versionCode`), `APP_VERSION` in `src/app/settings.tsx`,
   the `Release notes — vX.Y.Z` key in `src/game/__tests__/content-consistency.test.ts`,
   and version references in `store/STORE_LISTING.md` + `RELEASE_CHECKLIST.md`.
2. **Write release notes** (EN under `<en-US>`, VI under `<vi-VN>`) in
   `store/STORE_LISTING.md` under `## Release notes — vX.Y.Z`, summarizing only
   user-visible changes since the last release.
3. Run `bunx expo prebuild -p android --clean --no-install`, then the gates:
   `bun run typecheck`, `bun run lint`, `bun test`, `bun run todo check`.
4. Build the signed Play bundle with `~/SNAPPIO-upload/build-signed-aab.sh` (it exports
   the four `SNAPPIO_UPLOAD_*` vars from `~/SNAPPIO-upload/credentials.txt` +
   `snappio-upload.keystore` and runs `./gradlew bundleRelease`).
5. Verify `jarsigner -verify`, `zipalign -c -P 16 4`, `keytool -printcert -jarfile`
   (upload cert `CN=SNAPPIO Upload`) and the version in the bundle; copy to
   `~/SNAPPIO-upload/snappio-<version>-upload-vi.aab`, record size / SHA-256 in
   `RELEASE_CHECKLIST.md` §4, and `open -R` the AAB.
6. Reply with the exact EN + VI release-notes block for the user to paste into Play
   Console, commit and push `main` (push workflow above).

Current release built this way: **versionCode 5 / versionName 1.0.4**.

## Roadmap / TODO workflow (`tasks/`)

Ideas and known work are captured as roadmap files so nothing is forgotten and
anyone (human or agent) can pick up the next open item. Same model as Monevo.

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
bun run test:roadmap              # roadmap tooling tests (also picked up by bun test)
```

### Slash commands (OpenCode)

- **`/create-task <idea>`** — loads `.opencode/skills/create-task/SKILL.md`:
  capture the task (`bun run todo new`), fill `## Context` + `## Acceptance criteria`,
  render/check the roadmap, **never commit or push**, then reply with a short Vietnamese
  summary (title + content). Leave files uncommitted for review.
- **`/claim-task TODO-NNN`** — loads `.opencode/skills/claim-task/SKILL.md`:
  1. `bun run todo claim TODO-NNN`, commit the wip claim and **push `main`** immediately
     so other devs/agents see it is claimed by our agent id.
  2. Create `feature/TODO-NNN-<short-slug>` off `origin/main`.
  3. Implement strictly per acceptance criteria; prefer maintained libraries/existing
     helpers, optimize code/perf, add unit tests + coverage (`bun test --coverage`), run
     `typecheck` / `lint` / tests / `todo check`, and proactively regression-test related
     flows. Use Playwright when a web surface/Playwright exists; for this RN app use
     bun tests + adb/emulator smoke.
  4. Confirm briefly in Vietnamese what is done + test results/gaps, then push the feature
     branch, wait for CI on the branch (`feature/**` is CI-enabled), fix failures until
     green.
  5. Merge into `main` (PR via `gh` when available, otherwise local `--no-ff` merge), wait
     for `main` CI, delete the feature branch locally + remotely, update local `main`.
  6. Verify every acceptance criterion against the merged code/tests; tick `- [x]` in
     `tasks/TODO-NNN.md` only for ACs fully met (never tick partial/unverified ones; stop
     and report if any AC cannot be met). Then `bun run todo done TODO-NNN --commit
     <merge-hash>`, commit the done update + ticked ACs and push `main` so others know the
     task is finished. Final concise Vietnamese report.

Rules:

- **Capture immediately** whenever you find a bug, gap or new idea during work:
  run `bun run todo new`, fill `## Context` and `## Acceptance criteria`, and leave
  `status = "open"` — **do not claim** on capture.
- One task per file, `id` always equals the filename; never reuse a number (mark
  abandoned work `obsolete` instead of deleting it).
- Claim before working; `done` only after the change is committed/merged.
- Acceptance criteria are checkboxes (`- [ ] **AC-1 —** ...`). Before marking a task
  `done`, verify each one against code/tests/QA and tick `- [x]` only for fully met items.
- After creating one or more `tasks/TODO-NNN.md` files, summarize what was captured
  in chat (id, title, priority, bucket, gist of acceptance criteria) and stop — leave
  the roadmap files **uncommitted** until the user asks to commit/push or runs `/claim-task`.
- Every push follows the repo push workflow: `git fetch origin` → `git rebase origin/main`
  → re-run gates → `git push` (never push a branch behind `origin/main`; use
  `--force-with-lease` only on a rewritten feature branch, never on `main`).

## Docs

`README.md` (run/build) · `ARCHITECTURE.md` · `GAME_DESIGN.md` · `PERFORMANCE.md` ·
`ASSET_GUIDE.md` · `AUDIO_GUIDE.md` · `TESTING.md` · `RELEASE_CHECKLIST.md` ·
`TODO.md` (generated roadmap) · `tasks/` (task source files).

<!-- agent-workflow:start -->
**Mandatory:** every agent working in this repo must read this entire `AGENTS.md` (including
this agent-workflow block) before acting and must follow it. If a rule here conflicts with a
habit or another file, this file wins; if a request would break a rule, stop and tell the user.

### Required skills and tools (mandatory)

Do not start coding before reading this file and loading the relevant skill for the task:

- **All coding tasks:** `ponytail` (lazy senior dev mode — smallest complete change).
- **Self-review before push:** `ponytail-review`; repo audits use `ponytail-audit` / `ponytail-debt`.
- **Any UI/UX work:** `ui-ux-pro-max` first (+ `design-system` / `ui-styling` when relevant).
- **Writing/fixing tests:** `test-driven-development`; debugging failures: `debugging-and-error-recovery`.
- **Trust boundaries, auth, input, secrets:** `security-and-hardening`.
- **High-stakes or ambiguous decisions:** `doubt-driven-development`.
- **Before push/merge:** `code-review-and-quality`; performance work: `performance-optimization`.
- **Git history/branching:** `git-workflow-and-versioning`; docs/ADRs: `documentation-and-adrs`.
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
  and UI copy; one term per concept (no synonyms across layers). Record terms in the project
  guide or docs.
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
