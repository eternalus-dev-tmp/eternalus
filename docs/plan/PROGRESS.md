---
title: Progress log
description: The archive of progress entries from 2026-09-30, kept as written; new entries go one file each in docs/plan/progress/ since 2026-11-19.
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-20
tags: [plan, progress, log]
related:
  [
    'docs/plan/progress/README.md',
    'docs/plan/README.md',
    'docs/agents/running-agents.md',
    'docs/agents/checklists.md',
  ]
---

# Progress log

## Purpose

**Archive.** Since 2026-11-19 (DEC-277) new entries go one file each in
[progress/](progress/README.md), so that two sessions never edit the same file. This file holds
the earlier entries exactly as written. The cut-over is the merge (owner, 2026-11-20):
entries that a branch wrote before it merged a `phase/3-sprint-3-work` that has DEC-277 stay
here; every entry after that merge is a file in `progress/`.
Read the newest files in `progress/` first; read this archive for earlier history. Sprint metrics
measured before 2026-11-19 are recorded here with the machine they were measured on.

## Format rules (for the entries in this file)

These rules applied to the entries below. The current rules are in [progress/README.md](progress/README.md).

- **Append-only, newest at the bottom.** Never rewrite, reorder or delete an earlier entry; to
  correct one, append a new entry that says what was wrong. The only allowed edit to an old
  entry is fixing a broken link.
- **One entry per work session or PR**, under a level-3 heading of exactly this shape:
  `### YYYY-MM-DD — <phase/sprint> — <branch> — <who or agent>`. `<phase/sprint>` is
  `Phase N / sprint N.M` (or `Phase N / sprints N.M–N.K`); `<branch>` is the git branch the
  work is on; `<who or agent>` is a GitHub handle for a human, or `<handle> + <tool>` for an
  agent session (for example `sholtzman + Claude Code`, `abc + Codex`).
- **Three bullets, always in this order:**
  - `What was done:` the tasks ticked (name them as in the phase doc), files or features
    touched, decisions made or asked for (INBOX ids), metrics measured with the machine
    (CPU, RAM, browser and version) when a sprint metric is involved.
  - `Checks run:` the verbatim command and its result line, for example `npm run check` →
    `All checks passed (format, lint, typecheck, knip, coverage, build, docs)` or
    `npm run test:soak` → `18,000 ticks, 0 violations, 41 s`. Quote failures verbatim too; a
    failing check is not hidden ([AGENTS.md](../../AGENTS.md)).
  - `Next step:` the next task, PR or decision, with who owns it.
- Keep an entry under 15 lines; link to the PR, commit or INBOX item rather than repeating it.
- Meeting minutes (walkthroughs, retrospectives) are entries too: `<phase/sprint>` is the
  sprint that scheduled the meeting and the bullets list attendees, decisions and actions.
- Never log secrets, tokens or personal data; the file is committed.
- Agents append; they never commit or push the file unless asked (`AGENTS.md`).

## Example entry

The example below is fenced so it is not read as a real entry.

```markdown
### 2026-10-14 — Phase 1 / sprint 1.1 — feat/core-seeded-random — sholtzman + Claude Code

- What was done: `SeededRandom` (sfc32) and the deterministic math wrappers with known-answer
  tests; `StateHasher` (FNV-1a) with equal/changed-state tests; ESLint ban on `Math.sin/cos`
  outside `core/utils/`. Asked INBOX DEC-06 (world scale) to be answered before 1.3 starts.
- Checks run: `npm run check` → `All checks passed (format, lint, typecheck, knip, coverage, build, docs)`;
  coverage core 83% / client 55%.
- Next step: open the PR into `phase/1-simulation-kernel-and-world`; reviewer: the map owner.
  Then `Vec2` and geometry helpers (sprint 1.1, next checkbox).
```

## Entries

### 2026-09-30 — Phase 0 / sprints 0.1–0.4 — docs/phase-0-foundation — sholtzman + Claude Code

- What was done: the Phase 0 documentation foundation written on `docs/phase-0-foundation`:
  the `docs/` tree of the writer brief (plan with phases 0–6, backlog and this log;
  architecture 01–17; reference game-design 00–12, suggestions and the source transcription;
  requirements 01–06 and the source transcription; research reports and works cited; process,
  agents, decisions ADR 0003–0009, changelog), the root instruction files (`AGENTS.md`,
  `CLAUDE.md`, `GEMINI.md`), the harness scaffold and `INBOX.md` with decisions DEC-01–DEC-10.
  See [phase-0-documentation-and-harness.md](phase-0-documentation-and-harness.md) and the
  changelog entry [2026-09-30-phase-0-foundation.md](../changelog/2026-09-30-phase-0-foundation.md).
- Checks run (authoring sandbox, Node 22 with `engine-strict=false`; CI repeats on Node 24 ×
  3 OSes): `npm run format:check` → "All matched files use Prettier code style!";
  `npm run lint` → clean (zero warnings); `npm run typecheck` → clean; `npm run knip` → clean
  (run with `KNIP_DISABLE_RAW_TRANSFER=1` because the sandbox could not allocate oxc's raw
  buffer — environment limit, not a finding); `npm run test:coverage` → core 1/1, client 1/1
  passed, thresholds met; `npm run build` → built; `npm run docs:check` → "Checked 86 Markdown
  files under docs/. Documentation check passed." Hook scripts exercised by hand per
  `docs/agents/tool-setup.md` §6 (post-edit exit 0, stop-check exit 0, session-start exit 0).
- Next step: push `docs/phase-0-foundation`, open the PR to `main` with reviewer
  SamarjitBhogal, hold the team walkthrough (sprint 0.5, week 1) and answer the INBOX decisions
  DEC-01–DEC-10; owner: sholtzman.

### 2026-10-02 — Phase 1 / sprint 1.2 — copilot/implement-entity-modules — claudiodh + Copilot Coding Agent

- What was done: added foundational `packages/core/src/entities/*.js` modules (`Entity`, `Unit`, `Legend`, `Mob`, `EntityRegistry`, `EntityFactory`) plus focused `.test.js` coverage for abstract construction, family contracts, lifecycle order, component helpers, registry/factory behavior and unknown kind/cause errors; updated `packages/core/vitest.config.ts` so core discovers `.test.js` and includes `.js` sources in coverage; kept `packages/core/src/index.ts` unchanged (no public API export yet).
- Checks run: `npm run test -w @eternalus/core` → `Test Files 5 passed (5), Tests 13 passed (13)`; `npm run check:quick` → passed (`typecheck` + `lint`); `npm run check` → passed (`format:check`, `lint`, `typecheck`, `knip`, `test:coverage`, `build`, `docs:check`).
- Next step: wire concrete entity kinds and content definitions into the registry as Sprint 1.2 entity implementation continues; owner: sim lane.

### 2026-10-03 — Phase 0 follow-up / INBOX batch 1 — docs/inbox-decisions-2026-10-03 — sholtzman + Claude (Cowork)

- What was done: recorded the owner's INBOX answers (DEC-01…DEC-10, 32 discrepancies) in
  `docs/reference/game-design/13-owner-decisions-log.md`; re-cut the plan to four two-week
  sprints ending at the 2026-11-27 presentation (`docs/plan/README.md` §0); extended
  `SessionPhase` with the character-select / pre-launch / match-loading flow; renamed Assault →
  Warrior across the docs; wrote the Sprint 1 session prompts
  (`docs/agents/prompts/2026-10-03-ultracode-sessions.md`); opened DEC-11…DEC-13 in `INBOX.md`.
- Checks run: `npm run format:check`, `npm run docs:check` (see the commit for the verbatim
  lines); CI repeats `npm run check` on the PR.
- Next step: push the branch, PR into `main`; create `phase/1-simulation-kernel-and-world`;
  start sessions B and D (then A, F, E, G; C after B; H in week 2) per the prompts file; close
  `copilot/implement-entity-modules` with the review-R text; answer DEC-11…DEC-13.

### 2026-10-05 — Phase 1 / sprint 1.3 (session A) — feat/map-generator — sholtzman + Claude Code

- What was done: audited the merged `feat/map`/`feat/map-view` code
  (`docs/reviews/2026-10-05-map-code-audit.md`). Replaced the hand-traced `MAP_1` with a pure,
  deterministic `MapGenerator` + `MapBuilder` (strongholds, lanes, towers on `t` bands, wall
  ring with a gate per lane and turrets, camps by depth per DISC-42, capture points with the
  Cathedral on the middle lane, a symmetric rift with a bridge gap per lane, seeded obstacles),
  the `teams/` module, the `map-1` preset (fractions of the world, lane profile, rift width
  profile) and the `WorldMap` walkability grid. Client: `Renderer` port + `Canvas2dRenderer`,
  `RecordingRenderer`, glyph-based map and minimap drawing. An independent reviewer agent
  checked the branch against the base-commit architecture. Its findings F1–F18 (sealed gates at
  7+ lanes, leaky walls, an asymmetric default map and others) were fixed and recorded in audit
  §6. Architecture 02 and 06 (§10), the core and client `AGENTS.md`, sprint 1.3 checkboxes,
  INBOX (DEC-14–DEC-16, requests to session B) and the PR description
  (`docs/changelog/pr-feat-map-generator.md`) were updated.
- Checks run (worktree `.worktrees/map-generator`, Node 24.21.0): `npm run check` → exit 0.
  "All matched files use Prettier code style!"; lint clean; typecheck clean; knip clean apart
  from the existing configuration hint "@eternalus/core apps/client knip.json Remove from
  ignoreDependencies"; core "Test Files 8 passed (8) / Tests 91 passed (91)", coverage
  statements 97.92 %, branches 86.26 %; client "Test Files 7 passed (7) / Tests 36 passed (36)",
  statements 80.78 %, branches 74.35 %; "✓ built"; "Checked 93 Markdown files under docs/.
  Documentation check passed."
- Next step: push `phase/1-simulation-kernel-and-world` (from `main`) and `feat/map-generator`,
  open the PR into the phase branch with reviewer Aryan Walanj. The owner answers DEC-14–DEC-16.
  Once session B lands `config/`, swap the local `MapConfig`/`DEFAULT_MAP_CONFIG` for
  `GameConfig` (owner: sholtzman).

### 2026-10-05 — Phase 1 / sprint 1.3 (session A, re-review) — feat/map-generator — sholtzman + Claude Code

- What was done: the reviewer's second pass found that at aspect ratios other than 16:9, lanes
  could run back through their own wall ring (N1). Lanes now leave each gate straight through
  a 20-unit apron and only bend eastwards. The validator rejects lanes that run west or through
  walls, turrets or Strongholds. Seeds are limited to 0…2³²−1 and lane profiles are validated.
  Corrected overstated wording (world size, the B1 argument, which DEC-14 items were judged
  better) in the audit §6, INBOX DEC-14/15, arch 06 §10 and the PR description. The golden map
  hash changed on purpose (lane apron).
- Checks run: `npm run check` → exit 0. "All matched files use Prettier code style!"; lint,
  typecheck clean; knip clean apart from the existing configuration hint; core "Test Files 8
  passed (8) / Tests 96 passed (96)", statements 97.84 %, branches 87.03 %; client "Test Files
  7 passed (7) / Tests 36 passed (36)", statements 80.78 %, branches 74.35 %; "✓ built";
  "Checked 93 Markdown files under docs/. Documentation check passed."
- Next step: unchanged from the entry above (push both branches, open the PR with reviewer
  Aryan Walanj; the owner answers DEC-14–DEC-16).
- Follow-up (same day): the reviewer's targeted N1 check confirmed the fix (all probed worlds
  generate, lanes never touch a wall, turret or Stronghold, every lane connects). Its two nits
  were fixed: `wallRing.laneApron` is now validated (the rule had not been applied; the new test
  fails without it), and a test title no longer claims "any world size". `npm run check` → exit
  0; core "Tests 97 passed (97)", client "Tests 36 passed (36)"; "Documentation check passed."

### 2026-10-05 — Phase 1 / sprint 1.2 — refactor/implement-entity-modules — SamarjitBhogal + Claude Code

- What was done: ported `packages/core/src/entities/*.js` one-to-one to TypeScript (`Entity`, `Unit`, `Legend`, `Mob`, `EntityRegistry`, `EntityFactory`, plus `Entity.types.ts` and `EntityRegistry.types.ts`) with `.test.ts` ports of every JS test and a few added cases; deleted the JS files; reverted `packages/core/vitest.config.ts` to `.ts`-only globs. Added `npm run check:no-js` (`scripts/checks/no-js.mjs`): fails on any tracked/staged `.js`/`.jsx`/`.mjs`/`.cjs` except `eslint.config.js` and `scripts/**/*.mjs`; it runs in `check:quick` (git hooks), `check` and CI. Documented in `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `docs/process/guardrails.md`.
- Checks run: `npm run check` → exit 0 (format, no-js, lint, typecheck, knip, core tests 20/20 at 100% coverage, client 27/27, build, docs 87 files passed). Guard self-tested: staging `packages/core/src/x.js` makes `check:no-js` exit 1.
- Next step: wire concrete entity kinds and content definitions into the registry; owner: sim lane.

### 2026-10-05 — Phase 1 / sprint 1.2 — refactor/implement-entity-modules — SamarjitBhogal + Claude Code

- What was done: addressed the PR #4 review on entity ids. `EntityFactory.create(kind, definitionId, spawnContext)` no longer takes an id; the factory assigns `entity-<n>` from a per-factory counter (`EntityFactory.constants.ts`), so ids are unique per match and deterministic for replays (no `Math.random`). Added a test for sequential, per-factory ids.
- Checks run: `npm run check` → exit 0 (core 21/21 tests, 100% coverage).
- Next step: wire concrete entity kinds and content definitions into the registry; owner: sim lane.

### 2026-10-06 — Phase 1 / sprint 1.3 (session A, docs) — feat/map-generator — sholtzman + Claude Code

- What was done: the owner signed off DEC-14 (the four map-generator refinements the critic
  judged better than architecture 06); recorded in the decisions log and INBOX. A first
  automated doc sweep corroded the docs (target designs replaced by interim code, tuning values
  copied into architecture 06) and was reverted before commit. Redone surgically: architecture 06
  §2–§6 now carry DEC-14 as design text and §10 lists only interim items; 32 other living docs got
  minimal corrections (contract type names, superseded design, stale "no code yet" claims), each
  checked by an independent reviewer against OG-12 (`chore/pre-pr-gate`). No record was edited.
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 97 passed (97)", client "Tests 36 passed (36)"; "✓ built"; "Documentation check passed."
- Next step: the human pushes `feat/map-generator`; run the new pre-PR gate's ponytail step on
  PR #8; merge `main` (now with PR #9) into the phase branch and resolve any conflict.
- Follow-up (same day): pre-PR gate run on this branch. Ponytail review of the code diff: one cut
  applied (single keep-out zone), one reverted as longer, two kept for the architecture and the
  brief; `npm run check` → exit 0 (core 97/97, client 36/36). Gate results in the PR description.

### 2026-10-06 — Process / pre-PR gate — chore/pre-pr-gate — sholtzman + Claude Code

- What was done: owner decision to add a pre-PR gate after the Definition of done (independent
  architecture critic, ponytail pass, `npm run check` re-run, then the PR) — ADR 0010, `AGENTS.md`
  "Before opening a PR" and "Ponytail", CONTRIBUTING §8, checklists §1/§4, PR template, git
  workflow, guardrails table, harness doc, `verify`/`pr-review` skills. Ponytail runs at `lite`,
  injected into the main session and coding subagents only (`.claude/settings.json` env; matcher
  pipe-tested). Documentation longevity rule OG-12 and ADR 0011 after a doc sweep corroded
  architecture docs. Every changed doc was reviewed independently against OG-12.
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 7 passed (7)", client "Tests 27 passed (27)"; "✓ built"; "Documentation check passed."
- Next step: the human pushes `chore/pre-pr-gate` and opens it into `main` after PR #5; in the
  first new session, confirm ponytail starts at `lite` (per-project mode flag).

### 2026-10-06 — Phase 1 / sprint 1 setup — phase/1-simulation-kernel-and-world — sholtzman + Claude Code

- What was done: brought the phase branch up to date for the Sprint 1 sessions by merging
  `origin/main` (`4cff2a7`), `origin/docs/inbox-decisions-2026-10-03` (`3fab2df`) and
  `origin/chore/pre-pr-gate` (`bdf2e37`). Conflicts: this log (every entry kept, oldest first) and
  `docs/process/guardrails.md` (`last-reviewed` → 2026-10-06; all 22 table rows kept). The agent's
  own `git fetch` failed on keychain auth; merged refs from the human's 18:15 fetch.
- Checks run: `npm ci` → ok; `npm run docs:index` → "Documentation check passed." (no changes);
  `npm run check` → exit 0: Prettier clean, lint/typecheck/knip clean, core "Tests 37 passed
  (37)" at 100%, client "Tests 27 passed (27)", "✓ built", "Documentation check passed."
- Next step: the human pushes the phase branch; start the Sprint 1 sessions per
  `docs/agents/prompts/2026-10-03-ultracode-sessions.md`.

### 2026-10-06 — Phase 1 / sprint 1 session D — feat/session-shell-home — sholtzman + Claude Code

- What was done: client session shell per prompt §3 D. `bridge/`: §2.3 events and types,
  `TypedEventBus` + `eventBus`/`emitIntent`, the seven slices, `useAppSelector`,
  `connectBusToStore`. `game/`: `SessionClock` port + adapters + contract suite;
  `SessionController` (architecture 13 §2 table, one state per phase, 60 s / 10 s countdowns,
  `select-timeout`, same-setup rematch, `IllegalSessionTransition`), seeded team draw, 10 + 10
  rosters with the player as Rover, `data-team` theming, placeholder catalogue. `ui/`: `App.tsx`
  routing, home menu, About/Loadout/Profile/Results shells, §2.4 tokens. Client coverage → 55.
  Session F's settings intents added at its request. Gate: critic ×2 (code findings fixed),
  ponytail 2 cuts applied / 1 rejected; details in `docs/changelog/pr-feat-session-shell-home.md`.
- Checks run: `npm run check` → exit 0 (verbatim tail in the PR description).
- Next step: Sam pushes and opens the PR; E/G swap their `App.tsx` lines; after F merges, wire
  `SettingsScreen` and `SettingsController`; Sam answers the `useAppDispatch` INBOX item.

### 2026-10-06 — Phase 1 / sprint 1.1 — feat/sim-kernel — sholtzman + Claude Code

- What was done: first deliverable of session B: `packages/core/src/config/` with
  `GameConfig.types.ts` (integration contract §2.2, plus `map.navCellSize` as the nav grid's
  config home requested by session A), `createDefaultGameConfig(overrides)` (deep merge, frozen)
  and `validateGameConfig(unknown)` throwing `ConfigValidationError` with the field path. The map
  rules are session A's `validateMapConfig` rules, so A can delete its stand-ins. **Sam: this
  commit is ready to merge into the phase branch early to unblock session A.**
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; core
  "Tests 78 passed (78)" at 100% coverage; client "Tests 27 passed (27)"; "✓ built in 235ms";
  "Documentation check passed."
- Next step: session B continues with `utils/`, `state/`, `commands/`, `diagnostics/` and
  `Simulation` on the same branch.

### 2026-10-06 — Phase 1 / sprint 1.1 — feat/sim-kernel — sholtzman + Claude Code

- What was done: session B's simulation kernel in `packages/core`: `utils/` (`SeededRandom`
  sfc32 + `Rng` port, `deterministicMath`, `vec2`, `fnv1a`, `RingBuffer`, `IdGenerator`),
  `state/` (`GameState`, `EntityStore`, `GameEvents` with the 03 §4 catalogue, snapshots,
  `StateHasher`), `commands/` (union, queue, handler registry; dev-spawn honours the caps),
  `diagnostics/` (`Logger` port, replay harness, golden fixture), `Simulation` +
  `SystemPipeline`; core coverage threshold 80 → 85. Ticked six sprint 1.1 items; SeededRandom
  (lint ban), Vec2 (mutating variants), replay (15 §7 format) and Logger (`DiagnosticEvent`)
  stay open. Asked in `INBOX.md`: two better-than-design sign-offs, session A's swap, the lint
  ban, design-doc deltas. PR body: `docs/changelog/pr-feat-sim-kernel.md`.
- Checks run: sprint metric: 10 seeds × 3,000 ticks, identical hashes every 100 ticks, twice,
  in 367–377 ms (Apple M4 Pro, 24 GB, Node 24.21.0, Vitest 5.0.2). `npm run check` → `EXIT=0`:
  "All matched files use Prettier code style!"; core "Tests 197 passed (197)" at 100%; client
  "Tests 27 passed (27)"; "✓ built in 69ms"; "Documentation check passed." Pre-PR gate: critic
  NO BLOCKERS after three passes; ponytail cut two test-only getters (−14 lines).
- Next step: Sam pushes `feat/sim-kernel` and opens the PR into the phase branch; session A
  swaps its stand-ins after the merge; session C starts on the merged kernel.

### 2026-10-07 — Phase 1 / sprint 1.1 — feat/sim-kernel — sholtzman + Claude Code

- What was done: follow-ups on PR #13 after the owner's sign-off (DEC-15…DEC-18, decisions log):
  determinism lint with ADR 0012 and an `exp` wrapper; in-place `Vec2` forms; `DiagnosticEvent`
  types and typed log records; 03 §10's initial-hordes cap rule; the kernel design folded into
  architecture 01, 02, 03, 10, 15 and 17 with "Implementation status" sections in 03 and 15;
  replay fixture format in 15 §7; session C's follow-ups in `INBOX.md` and its prompt. All ten
  sprint 1.1 items ticked. Correction: the 2026-10-06 entry above had its "Checks run" line
  completed in place (it first pointed at the PR body) before the branch was pushed; this log is
  append-only, so that edit is recorded here.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 204 passed (204)" at 100%; client "Tests 27 passed (27)"; "✓ built in 70ms";
  "Documentation check passed." Sprint metric: 10 seeds × 3,000 ticks, identical hashes, in
  356–360 ms (Apple M4 Pro, 24 GB, Node 24.21.0). Pre-PR gate on the follow-ups: critic pass 4
  found one blocker (stale PR body and PROGRESS), fixed; ponytail found nothing to cut.
- Next step: Sam pushes the follow-ups to PR #13 and updates its description; session A swaps
  its stand-ins after the merge; session C starts from its `INBOX.md` request.

### 2026-10-07 — Phase 1 / sprint 1 integration — feat/map-generator, chore/pre-pr-gate, docs/inbox-decisions-2026-10-03 — sholtzman + Claude Code

- What was done: resolved the merge conflicts of PR #5 (`docs/inbox-decisions-2026-10-03` →
  `main`), PR #10 (`chore/pre-pr-gate` → `main`) and PR #8 (`feat/map-generator` →
  `phase/1-simulation-kernel-and-world`) with merge commits, no rebase and no force. This log
  keeps every entry from both sides verbatim, oldest first; `guardrails.md` takes 2026-10-06 and
  `main`'s updated pre-commit row. In #8, `components/TeamMembership.ts` now takes `Team` from
  `teams/teams.types.ts` (#8 moved the team type out of `maps.types.ts`), and
  `packages/core/AGENTS.md` lists the folders that exist after the merge.
- Checks run: `npm run check` → `EXIT=0` on each merged branch: #5 and #10 core "Tests 37 passed
  (37)", client "Tests 27 passed (27)"; #8 core "Tests 127 passed (127)", client "Tests 36 passed
  (36)"; "Documentation check passed." on all three.
- Next step: Sam pushes the three branches, merges #5 then #10 into `main` (merge commits) and #8
  into the phase branch; `feat/sim-kernel` (#13) re-syncs with the phase branch after #8.

### 2026-10-07 — Phase 1 / sprint 1.1 — feat/sim-kernel — sholtzman + Claude Code

- What was done: re-synced PR #13 with the phase branch after PR #8 (the map generator) merged.
  Kernel files use `Team` from `teams/teams.types.ts`; `index.ts` exports both APIs with
  `MapConfig` only from `config/` and without the deleted `MAP_1`; `polarPoint` and one wall-ring
  test call `utils/deterministicMath.ts` so #8's code passes the determinism lint (ADR 0012); both
  sides' doc edits kept (01, 02, 03, 10, 15, 17, core `AGENTS.md`, decisions log, `INBOX.md`), 03
  §12 and 06 §10 updated for what the merge resolved. Correction to the 2026-10-07 entries above:
  session B's decisions recorded there as DEC-15…DEC-18 are DEC-17…DEC-20, because #8's open
  INBOX items already use DEC-15 and DEC-16.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 295 passed (295)" (statements 98.78%, branches 91.48%, functions 99.1%, lines 98.69%);
  client "Tests 36 passed (36)"; "✓ built in 79ms"; "Documentation check passed."
- Next step: Sam pushes `feat/sim-kernel`; PR #13 then merges into the phase branch.

### 2026-10-07 — Phase 1 / sprint 1.2 — feat/entity-collider-and-concrete-kinds — claudiodh + Claude Code

- What was done: entity foundation of sprint 1.2 (SCRUM-16), all as classes, keeping main's
  `Entity`/`Unit`/`Legend`/`Mob` contract that `feat/sim-kernel` builds on. New family bases
  `Structure`, `Zone`, `Obstacle`, `Projectile` on a runtime-checked `SpawnContextReader`;
  `UnitComponentInstaller`; `Collider`, `Vision`, layered shields on `Health`; the characters
  `Warrior`/`Sentinel`/`Magus` with traits from `01-classes`; `LightMob` + the training dummy only
  (other mobs: SCRUM-59). One `EntityModule` per family installed by `DefaultEntityRegistry`;
  frozen `ContentCatalogue`s, rule-based `ContentValidator`, ESLint core module rings.
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (core "Tests
  227 passed (227)", client "Tests 36 passed (36)", "✓ built", "Documentation check passed.");
  a trial merge with `feat/sim-kernel` conflicts only in `index.ts`, `index.test.ts` and this log.
- Next step: pre-PR gate, then review. Session B (#13) adds `MovementSystem`, `DeathSystem`,
  `InvariantSystem`; owner: sim lane.

### 2026-10-07 — Phase 1 / sprint 1.2 — feat/entity-systems — claudiodh + Claude Code

- What was done: session B's handoff to session C (`INBOX.md`), stacked on `feat/sim-kernel` and
  the entity foundation. `Simulation` takes `SimulationOptions` and builds `DefaultSystemPipeline`
  (`MovementSystem`, `DeathSystem`, `InvariantSystem`); `EntityFactory` uses `IdGenerator` and a
  `DefinitionSource`; `MoveHandler`/`StopHandler`; `InvariantRunner` + `DebugConfig` with
  `no-removal-without-cause`, `health-within-bounds`, `finite-transforms`, each with a test that
  triggers it; `GameState.recentCommands`, `LogRecord.context`; `StateHasher` fields for shields,
  heading, collider and vision (recorded replay checkpoints unchanged); `ShieldBar` shared.
  Player scenarios now also play through the `Simulation`.
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (core "Tests
  449 passed (449)", client "Tests 36 passed (36)", "✓ built", "Documentation check passed.").
- Next step: Sam decides the `dev-remove-entity` deferral (INBOX); `ObjectPool`, the remaining
  sprint 1.2 invariants and the pre-PR gate; owner: claudiodh.

### 2026-10-07 — Phase 1 / sprints 1.4–1.5 — feat/engine-loop-match — claudiodh + Claude Code

- What was done: session H's first pieces (SCRUM-154), stacked on `feat/entity-systems`.
  `GameLoop` + `FrameScheduler` port (`RafFrameScheduler`, `FakeFrameScheduler`); entity views
  (`DefaultEntityView`, `LegendView`), `ViewRegistry`/`DefaultViewRegistry`, `EntityLayer`;
  `Camera` follow, zoom, culling and world↔screen; `Match` composition root with the player's
  Warrior at the Light stronghold and an `IntentSource` port; `useMatch` replaces `useMapCanvas`;
  `SinkLogger`, `ConsoleSink`, `RingBufferSink`. Minimap untouched (SCRUM-151, Aryan); keyboard
  left to session F. 08 §11 records the interim differences. After the pre-PR critic: cleanup
  is proven by tests, unknown kinds are logged once, and the GameLoop and Logger sinks plan items
  stay open (the Clock is session D's; the overlay cannot read the ring buffer yet).
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (core "Tests
  449 passed (449)", client "Tests 83 passed (83)", "✓ built", "Documentation check passed.").
- Next step: pre-PR gate, then the PR (after #14 and #17); input session F for WASD; owner:
  claudiodh.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: preserved all original map anchors and lanes; enlarged the preview to 12,800 ×
  7,200; added snowy/lava capture fortresses, cathedral village, twelve neutral camp clearings,
  deterministic scenery and an explorable cathedral interior through focused OOP builders.
  Added aspect-correct zoom/pan, minimap navigation and viewport-bound regression tests;
  updated the governing map docs. No dependencies, commits or pushes.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 41/41,
  client 32/32; core coverage 100%; client lines 64.25%; build passed);
  `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser check → `PASS: cathedral entry/exit, wheel zoom, drag pan, minimap navigation, desktop and narrow-screen rendering.`
  Initial lint/unused-export findings were fixed without changing guardrails.
- Next step: map owner reviews the visual direction; future simulation work connects doorway
  collision, capture logic and neutral camp enemies to the existing presentation anchors.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: enlarged both home strongholds and the cathedral exterior; expanded the
  cathedral interior to 1,800 × 2,200 with library, sacristy, vestry, reliquary, chapels and
  garden cloisters. Replaced broad biome bands with layered snow pockets and curved lava
  rivers with four bridges; added mountain borders, inland hills, lakes, varied trees and
  boulders. Replaced the square city grid with winding streets and housing clusters; removed
  the top-left title. Preserved original objectives, anchors and lane geometry. Added an
  additive interior-entry footprint to MapDefinition. No dependencies, commits or pushes.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 33/33; core lines 100%, branches 98.02%; client lines 64.55%; production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser result: `PASS: title removed, cathedral entry/exit, wheel zoom, desktop and narrow-screen rendering.`
  Initial sandbox-only Vitest cache errors were resolved by running checks outside the sandbox.
- Next step: map owner reviews the updated environment. Mountain collision, player movement,
  capture behaviour and neutral enemies remain future simulation work.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: replaced repeated mountain peak icons with connected curved ridgelines,
  blended slope shading, foothills and erosion grooves; softened inland hills. Cathedral
  entry now starts at 1.65× zoom while leaving restores the world overview. Added regression
  assertions for continuous full-edge mountain coverage, interior camera size and panning.
  Updated the governing map documentation. No dependencies, commits or pushes.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 33/33; coverage thresholds and production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser result: `PASS: mountain overview and enlarged interior render; cathedral entry works.`
- Next step: map owner reviews the smoother mountain presentation and closer cathedral view.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: replaced the ribbon mountain border with a field of overlapping rock masses
  varying in width, height, summit position and facets, including snow on taller peaks.
  Preserved landmark visibility by drawing mountains before fortified objectives. Rebuilt
  the cathedral interior as a circular rotunda with radial room entrances and a clear central
  capture court; added a neutral presentation capture anchor at (900, 1100). Kept the closer
  interior camera. Added tests for mountain size variation and edge coverage, circular floor
  geometry, capture-anchor position and furniture clearance. Updated governing map docs.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 33/33; coverage thresholds and production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser results: `PASS: mountain field and circular capture hall render; cathedral entry works.`
  `PASS: final radial room entrances render and cathedral exit restores overview.`
- Next step: map owner reviews the mountain field and circular interior. Capture rules and
  mountain collision remain future simulation work. Changes remain uncommitted.

### 2026-10-08 — Phase 1 / sprint 1.5 — feat/player-input — claudiodh + Claude Code

- What was done: WASD movement in the browser (SCRUM-158, SCRUM-217), stacked on
  `feat/engine-loop-match`. `bridge/Binding.types.ts` (`INPUT_ACTIONS`, `InputChord`, `Binding`);
  `game/input/keybindings.ts` with every default and the `wasd`/`arrows` presets;
  `InputDevice` port and `KeyboardDevice`; `InputMapper` (bindings → actions → `InputIntent`);
  `DeviceIntentSource` replaces `IdleIntentSource` in `useMatch`, with focus-loss release.
  09 §11 records the interim differences; a player scenario walks the Warrior with W.
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (core "Tests
  449 passed (449)", client "Tests 111 passed (111)", "✓ built", "Documentation check passed.").
- Next step: core `PlayerController` for the `intent` command (INBOX, Sam's TODO); `MouseDevice`;
  pre-PR gate; owner: claudiodh.

### 2026-10-08 — Phase 1 / sprint 1.5 — feat/player-input (mouse) — claudiodh + Claude Code

- What was done: `MouseDevice` (buttons bitmask with side buttons, pointer on the canvas, pointer
  capture, `contextmenu`/`auxclick`/non-primary presses cancelled); the shared
  `describeInputDevice` contract suite for both devices (09 §9); `InputMapper` matches mouse
  chords by `chordKey` and aims through a `Projection` port that `Match` implements with its
  camera; `useMatch` attaches the mouse to the canvas. 09 §11 and 08 §11 updated; the
  `KeyboardDevice` / `MouseDevice` box is ticked.
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (core "Tests
  449 passed (449)", client "Tests 127 passed (127)", "✓ built", "Documentation check passed.").
- Next step: core `PlayerController` consumes `aim` and `triggered` (INBOX); pre-PR gate on the
  mouse commits; owner: claudiodh.

### 2026-10-08 — Phase 1 / sprint 1.2 — feat/entity-collider-and-concrete-kinds — claudiodh + Claude Code

- What was done: the PR #14 review (Sam, 2026-10-08). Registry back to
  `createDefaultEntityRegistry()` (DEC-21); content rules get the catalogue, are listed in
  `content/defaultContentRules.ts` and run once from `loadDefaultContent()`, which also converts
  speeds authored per second to per tick (DEC-22); `EntityFactory` resolves definitions by id,
  checks their kind once and takes ids from `IdGenerator`, `dev-spawn` rejects
  `unknown-definition`, and `Simulation` spawns a Warrior; `Unit` installs the unit components;
  `StateHasher` hashes shields, colliders and vision; `ShieldBar` shared with `GameEvents`;
  shields in creation order; `EntityDefinitionBase`; `deepFreeze` in `utils/`; ring lint, ADR
  0013 and the AGENTS section removed (DEC-24). DEC-21…24 logged; proposals in `INBOX.md`.
- Checks run (Node 22, `npm_config_engine_strict=false`): `npm run check` → exit 0 (see the PR).
- Next step: Sam re-reviews #14; then merge it into #17, #18 and #19; owner: claudiodh.

### 2026-10-08 — Phase 1 / sprint 1 session D — feat/session-shell-home — sholtzman + Claude Code

- What was done: resolved PR #12's merge conflicts by merging `origin/phase/1-simulation-kernel-and-world`
  (`b0e9dea`, after PRs #13 and #15) into `feat/session-shell-home`; merge commit, no rebase and no
  force. Conflicts were docs only: this log (every entry from both sides kept verbatim, oldest
  first; 12 base + 1 + 4 = 17 entries) and `docs/README.md` (regenerated with `npm run docs:index`;
  the changelog table lists both `pr-feat-session-shell-home.md` and `pr-feat-sim-kernel.md`).
  `INBOX.md` and the phase-1 plan auto-merged; no code changes were needed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 295 passed (295)" (statements 98.78%, branches 91.48%);
  client "Tests 197 passed (197)" (statements 90.13%, branches 88.23%); "✓ built in 94ms";
  "Documentation check passed."
- Next step: review and merge PR #12. Follow-up: core now exports `SeededRandom`, so the client's
  `LcgRng` stand-in can be swapped at the `createRng` line in `main.tsx` (its own task).

### 2026-10-08 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects (merge of phase/1) — SamarjitBhogal + Claude Code

- What was done: merged `phase/1-simulation-kernel-and-world` into the PR branch and ported the
  map work onto the config-driven `MapGenerator`. `MapSceneryBuilder` (core export) dresses any
  generated map from sketch-space content stretched to the world size; camps, forts and
  strongholds anchor on generated features. `CathedralInteriorBuilder` (core export) builds the
  interior and its entry footprint from the generated cathedral. `Match` keeps the following
  camera and adds the restored `MapExplorer` free view (drag pan, wheel zoom, overview, cathedral
  interior); `GameCanvas` has the PR's toolbar and legend again. Removed the static `MAP_1`,
  `MapLayout`'s ×8 scale and the hand-placed camps (the generator places camps).
- Checks run: `npm run check` → exit 0 (core `Test Files 78 passed (78)`, `Tests 449 passed
(449)`, lines 99.16%; client `Test Files 58 passed (58)`, `Tests 301 passed (301)`, lines
  89.98%; build passed; `Checked 98 Markdown files under docs/. Documentation check passed.`).
  Pre-PR critic: BLOCKED (V1–V5, see the PR); ponytail: 6 cuts, −51 lines, output identical.
- Next step: owner reviews the merge; per-frame scenery cost is left as is for now.

### 2026-10-08 — Phase 3 prototype (sprint 3.3 subset) — feat/minion-follow-prototype — SamarjitBhogal + Claude Code

- What was done: prototype for the demo, stacked on `feat/player-input` (#19 → #18 → #17 → #14) and synced
  with the phase branch after PR #12, and again after #14, #17, #18 and #19 merged (merge commits;
  `MobView` now registered in `createDefaultViewRegistry()`).
  Minions escort the player's Legend: `ai/Controller.types.ts`, `ai/AiSystem.ts` (runs first,
  queues decisions for the next tick), `ai/FollowLeaderController.ts` (walk to the nearest allied
  Legend, keep space from it and from other followers), `components/Brain.ts` (installed by `Unit`
  when a definition names a `controller`), `EntityStore.positionOf/teamOf/controllerOf` for `ai/`,
  `content/mobs/lightMinion.ts`, `content/ai/followLeaderProfile.ts`; `Match` spawns six
  minions around the player; `views/MobView.ts` draws mobs on a dark outline (the default view
  painted them in the team colour, invisible on their own Stronghold). Checked in headless Chrome:
  the escort shows, trails the player while it walks and settles around it. Prototype decision, to be replaced by Phase 3's `MinionController`,
  `SpawnSystem` and `Perception`: recorded as PROTO-01 in `INBOX.md`; no design doc changed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 456 passed (456)" (statements 99.03%, branches 93.46%); client "Tests 291 passed (291)"
  (statements 92.51%, branches 93.35%); "✓ built in 152ms"; "Documentation check passed." (Node
  24.21.0, Linux). Pre-PR gate not run yet.
- Next step: rehearse the demo; after #14–#19 merge, open the PR into the phase branch through the
  pre-PR gate, or drop the branch when Phase 3 lands.

### 2026-10-08 — Phase 3 prototype (sprint 3.3 subset) — feat/minion-follow-prototype (pre-PR gate) — SamarjitBhogal + Claude Code

- What was done: ran the pre-PR gate (ADR 0010) on the prototype. Critic pass 1 found one blocker
  (the Match default-view warning test had lost its exact assertion; restored with an `obstacle`
  through test-injected content) and several should-fix items, all fixed: `AiSystem` asks each
  entity on a cadence (`decideEveryTicks: 5`, architecture 11 §6, staggered by store position) and
  throws on an unregistered controller; the follower sends `stop` only while it is steering
  (`EntityStore.isSteering`); deterministic `distance`/`length` instead of `Math.hypot`; the light
  minion cites `balancing.md` and states its speed and mass departures; PROTO-01 now asks the
  owner to confirm them and where `AiSystem` belongs. Ponytail: one cut (−2 lines). Correction to
  the entry above: it is dated 2026-10-09 but the work was done on 2026-10-08; this log is
  append-only, so the date is corrected here.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 459 passed (459)" (statements 99.03%, branches 93.55%); client "Tests 292 passed (292)"
  (statements 92.61%, branches 93.35%); "✓ built in 162ms"; "Documentation check passed." (Node
  24.21.0, Linux). Critic pass 2: NO BLOCKERS. Headless Chrome: the escort trails the player and
  settles around it.
- Next step: Samarjit commits and pushes the rework, then opens the PR into the phase branch with
  `docs/changelog/pr-feat-minion-follow-prototype.md` as its description.

### 2026-10-08 — Phase 3 prototype (sprint 3.3 subset) — feat/minion-follow-prototype (markers) — SamarjitBhogal + Claude Code

- What was done: marked every piece of the escort prototype as temporary with
  `PROTOTYPE(PROTO-01) TEMPORARY` plus what replaces it (18 markers, 16 files; comments only): the
  follow controller, its profile and tests, the light-minion definition and its catalogue line,
  the escort spawn and its tests in `Match`, and the interim `AiSystem`, `Brain`, `EntityStore`
  read helpers, `Unit` brain attach, `Simulation` controller list and `DefaultSystemPipeline`
  `decide` parameter. The convention is explained in PROTO-01 (`INBOX.md`) and the PR #23
  description doc, with a proposal to add it to `AGENTS.md` once the owner approves.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 459 passed (459)"; client "Tests 292 passed (292)"; "✓ built in 165ms"; "Documentation
  check passed." (Node 24.21.0, Linux).
- Next step: update the PR #23 description on GitHub from the doc; reviewers check the markers.

### 2026-10-08 — Process / tooling — chore/lint-ignore-worktrees — sholtzman + Claude Code

- What was done: DEC-16, accepted by the owner in chat. `eslint.config.js` adds `.worktrees/` and
  `.claude/worktrees/` to `globalIgnores`. Before, `eslint --debug .` from the main checkout
  linted 727 files under `.worktrees/` besides the main tree's 174. A probe file with a lint error
  under `.worktrees/` is now reported as ignored, and the same file outside it is still linted.
  Recorded in the decisions log (batch 2026-10-08), moved to Done in `INBOX.md`, and noted in
  `docs/agents/running-agents.md` §3.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 295 passed (295)"; client "Tests 36 passed (36)";
  "✓ built in 237ms"; "Documentation check passed."
- Next step: the human reviews and commits; the PR into the phase branch touches
  `eslint.config.js` line 24 only, away from PR #14's module-ring hunk (line 78 on).

### 2026-10-08 — Process / tooling — chore/lint-ignore-worktrees — sholtzman + Claude Code

- What was done: pre-PR gate on DEC-16. The critic found no blockers and one major: a change to
  `eslint.config.js` needs an ADR (`docs/agents/checklists.md`, `guardrails.md` §4). The owner
  chose to add one: ADR 0014, a "Lint scope" row in the guardrails table, and ADR 0014 named in
  the DEC-16 row and the config comment. Ponytail: "Lean already. Ship." Correction to the entry
  above: its next step ("the human reviews and commits") was overtaken, because the owner asked
  for the commit and the PR in the same session.
- Checks run: see the PR description for the verbatim `npm run check` output after the ADR.
- Next step: review and merge the PR into the phase branch. Whichever of it and PR #14 merges
  second keeps both `PROGRESS.md` entries (#14's first).

### 2026-10-09 — Process / tooling — chore/lint-ignore-worktrees — sholtzman + Claude Code

- What was done: re-synced PR #20 with the phase branch twice: after PR #12, and after PRs #14,
  #17, #18 and #19. Merge commits only. Conflicts kept both sides, newest first: `INBOX.md`
  (session D's open item; the PR #14 and DEC-16 Done entries), this log, and the decisions log's
  two 2026-10-08 batches. ADR 0014 is still free on every remote branch (0013 is reserved by
  DEC-24, 0015 by `feat/settings-keybindings`).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 442 passed (442)"; client "Tests 289 passed (289)"; "✓ built in 218ms"; "Documentation
  check passed."
- Next step: the human pushes; PR #20 (approved) merges into the phase branch.

### 2026-10-09 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects (merge of phase/1) — sholtzman + Claude Code

- What was done: re-synced PR #22 with the phase branch after PR #20 merged. Merge commit only.
  The one conflict was this log; every entry from both sides was kept, oldest first: 32 entries
  (24 shared, 5 from this branch, 3 from the phase branch).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 449 passed (449)"; client "Tests 301 passed (301)"; "✓ built in 225ms"; "Documentation
  check passed."
- Next step: the human pushes; PR #22 (approved) merges, then PRs #23 and #24 re-sync.

### 2026-10-09 — Phase 1 / plan audit — feat/minion-follow-prototype — SamarjitBhogal + Claude Code

- What was done: audited the Phase 1 plan against the local working tree (open PRs not counted)
  and ticked six items whose code and tests are in place: `DeathSystem` with `RemovalCause`, the
  `map-1` preset, `GameLoop` + `FrameScheduler`, `MinimapView`, the logger sinks and the coverage
  ratchet (core 85, client 55). Still open: `SpatialHash`, `CollisionSystem`, `ObjectPool`, the
  unique-id and live-reference invariants, the `WorldMap` cost grid and its wiring into
  `Simulation`, the renderer's three layers and `getContext` lint rule, `TerrainView`, the bridge
  clock publish, `PlayerController`, collision for the placeholder Legend, `PerfOverlay`,
  `DeveloperMenu` and `npm run bench`. None of the open PRs (#22, #23, #24) adds `SpatialHash`,
  collision or `WorldMap` wiring, which Phase 3 minions need. Docs only.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 459 passed (459)"; client "Tests 292 passed (292)"; "✓ built in 230ms"; "Documentation
  check passed." Also restored a blank line in this log that the `c563c01` conflict resolution
  dropped (Prettier failed on it at HEAD).
- Next step: pick up `SpatialHash` and `CollisionSystem` v1 (sprint 1.3) before more minion work.

### 2026-10-09 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects (merge of phase/1) — SamarjitBhogal + Claude Code

- What was done: re-synced PR #22 with the phase branch (minion-follow prototype, plan audit).
  Conflicts in `Match.ts`, `Match.constants.ts` and this log; both sides kept in each
  (`DEFAULT_ASPECT` and the free-view helpers next to `PROTOTYPE_ESCORT` and `spawnEscort`).
  Merge left uncommitted.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 304 passed (304)"; "✓ built in 176ms"; "Documentation
  check passed."
- Next step: the human commits the merge and pushes; PR #22 merges.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: replaced rectangular stronghold compounds with round fortified walls and
  large palaces occupying their enclosures. Added faction-themed enterable royal throne halls
  with raised thrones, marble floors, ceremonial carpets, columns, banners and banquet tables.
  Added a visible, clickable north cathedral entrance and matching interior door. Preserved
  original landmark anchors and all other scenery. Added optional named interior-location
  metadata to MapDefinition; generalized preview entry/exit and the named leave control.
  Added regression coverage for round footprints, both throne-room entries, outside-wall
  rejection, interior bounds, return-to-world navigation and cathedral north entry.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 35/35; coverage thresholds, production build and documentation checks passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser result: `PASS: both throne rooms enter and exit; cathedral north entrance opens its interior.`
  Initial sandbox-only Vitest cache errors were resolved by running the full gate outside
  the sandbox. No guardrails were changed; no dependencies, commits or pushes.
- Next step: map owner reviews the round strongholds and royal interiors. Player-driven
  doorway traversal and collision remain future simulation work.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: replaced separate interior maps with same-world building cutaways. Clicking
  the cathedral or a palace toggles its roof independently without moving the camera or
  changing maps. Furnished interiors now fit the cathedral's nave/transept/apse and each oval
  palace footprint. Kept walls and entrance steps visible; suppressed the covered objective
  marker during cutaways while retaining its original data. Shared roof visibility with the
  minimap and added a restore-roofs overview control. Replaced old interior-location API
  fields with building footprints and per-decoration visibility metadata; removed obsolete
  standalone interior builders and updated governing docs and regression tests.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 36/36; coverage thresholds and production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser results: `PASS: roofs toggle in the same world, second click restores identical canvas, multiple roofs open, zoom works.`
  `PASS: final cutaways and restore-all control render correctly.`
  Initial test-assertion lint finding was corrected without changing guardrails.
- Next step: map owner reviews same-world cutaways; future player occupancy can drive the
  roof visibility state. No dependencies, commits or pushes.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: preserved stronghold perimeter walls and cathedral buttresses during roof
  cutaways; added visible nave, transept and curved apse wall sections with entrance gaps.
  Added six partitioned rooms to each palace beside its throne corridor: council, library,
  kitchen, bedchamber, armory and dining, with room-specific furniture and open doorways.
  Added cathedral stained-glass windows, candles, chapel benches/partitions, lectern and book,
  altar inlay and sacristy storage while keeping the central capture court clear. Added
  assertions for room partitions/doorways, permanent wall rendering and footprint containment;
  updated governing map docs. Same-world roof toggles remain intact.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 42/42,
  client 36/36; coverage thresholds and production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
  Browser result: `PASS: detailed cathedral and partitioned palace render as same-world cutaways; zoom and pan work.`
- Next step: map owner reviews the detailed structures. Occupancy-driven roof visibility,
  movement and collision remain future simulation work. No dependencies, commits or pushes.

### 2026-10-07 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: derived three permanent stone gate passages per stronghold from the existing
  lane crossings, connecting palace floors through the oval perimeter walls. Reoriented both
  furnished palace interiors toward the opposing team, preserving their oval footprints and
  side rooms; extended each throne carpet to its middle entrance. Removed the former single
  decorative doorway and added regression assertions for gate crossings, roof-independent
  visibility, carpet alignment and existing interior containment. Updated governing map docs.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0 (core 43/43,
  client 36/36; formatting, lint, typecheck, knip, coverage and production build passed).
  Verbatim docs result: `Checked 87 Markdown files under docs/. Documentation check passed.`
- Next step: map owner reviews entrances and ceremonial aisles in the preview. Movement and
  gate collision remain future simulation work. No dependencies, commits or pushes.

### 2026-10-10 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: resolved all 18 unmerged paths by integrating same-world cathedral and palace
  roof cutaways with the generated map, live player/escort simulation, renderer port and camera
  controls. Kept oval stronghold walls, three lane entrances, furnished side rooms and throne
  carpets. Presentation follows generated feature IDs and positions without scaling simulation
  geometry or adding hand-placed gameplay camps. Retained the incoming legacy cathedral builder
  API and its tests, while the active Match uses one world scene. Preserved all progress entries
  from both sides; updated map docs, deterministic math calls and integration regression tests.
  Staged conflict resolutions and related fixes; no commit, push or new merge operation.
- Checks run: `npm run check:quick` → exit 0; `npm run check` → exit 0. Formatting,
  no-JS, lint, typecheck, knip, coverage and build passed; core 472/472, client 307/307.
  Verbatim tail: `Checked 100 Markdown files under docs/. Documentation check passed.`
  Both `git diff --check` and `git diff --cached --check` passed; Git reports no unmerged paths.
  Initial formatting and deterministic-math lint findings were fixed without changing guardrails.
- Next step: human reviews and commits the pending merge. Building collision and automatic
  occupancy-driven roof visibility remain future work.

### 2026-10-10 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: refined map presentation for the existing player camera without changing
  camera tracking, zoom, simulation geometry or gameplay. Added clipped, deterministic
  material detail for slate roofs, masonry floors and walls, carpet, grass, foliage, water
  and worn roads. Added layered lane verges and narrower stronghold roof trims and banners.
  Building artwork replaces oversized main-view feature glyphs; minimap markers remain.
  Added polygon culling, cached material batches and static scenery caches with roof/view/resize
  invalidation. Live entities render separately. Updated governing map and engine documents.
- Checks run: `npm run check:quick` passed; `npm run check` passed (exit 0): format,
  no-JS, lint, typecheck, knip, coverage, production build and documentation. Core 472/472,
  client 314/314. Verbatim tail: `Checked 100 Markdown files under docs/. Documentation check passed.`
  Browser inspection covered the close-view roof and interior, roof toggle and movement.
  An unchanged view measured 16.7 ms/frame in isolated headless Chrome; this is not a
  moving-camera performance guarantee. Initial lint findings were corrected without weakening
  guardrails. `git diff --check` passed. Changes remain uncommitted.
- Next step: human reviews the map at player zoom and provides the next visual requirement;
  moving-camera performance remains worth profiling separately from cached stationary views.

### 2026-10-13 — Phase 1 / sprint 1.3 — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: replaced the client placeholder seed with a fresh browser-generated unsigned
  seed per match, shared by map generation and simulation. Seeded off-path corridor camps and
  corner camps while retaining mirrored definitions, counts, depth-based weights, strongholds,
  cathedral, capture crossings and lane structures. Seeded forest tree/boulder positions, lake
  positions, village houses and mountain forms. Reflected movable scenery polygons west/east,
  including streets and border mountains, with identical materials and sizes. Kept existing
  camera and map artwork. Lake placement omits a template when its clearance search is exhausted.
  Updated map documentation and the intentionally changed map golden hash (camp draws now
  precede obstacle draws). Preserved all earlier uncommitted presentation changes.
- Checks run: `npm run check:quick` passed; focused generation/scenery regression tests 64/64
  passed; `npm run check` passed (exit 0): formatting, no-JS, lint, typecheck, knip,
  coverage, production build and docs. Core 478/478, client 315/315. Verbatim tail:
  `Checked 100 Markdown files under docs/. Documentation check passed.` New tests cover
  different-seed variation, same-seed reproduction, exact polygon reflection across multiple
  seeds and fresh seed requests. Initial type errors and lake-placement/mountain-ID regression
  failures were fixed without weakening checks. `git diff --check` passed.
- Next step: human reviews newly generated matches and supplies the next map requirement.
  Decorative scenery still has no gameplay collision. No commit or push performed.

### 2026-10-09 — Phase 1 / demo fix — fix/disable-select-timeout — sholtzman + Claude Code

- What was done: the demo plays on the game canvas behind the `character-select` placeholder,
  which has no way to pick a class yet, so the 60 s select countdown cancelled every demo match
  back to the menu (`select-timeout`). `CharacterSelectState` takes `isTimeoutEnabled` (default
  on, the design's behaviour) and skips the countdown when it is off;
  `createDefaultSessionStates({ isSelectTimeoutEnabled })` passes it through, and `main.tsx`
  turns it off with a `TODO(sam)` to turn it back on once character select can pick a class.
  New test: with the timeout off, character select survives 10 × the countdown and confirming
  still goes to `pre-launch` (it failed with the guard removed). In the demo, character select
  now has no exit (the placeholder screen offers none); reload to return to the menu. Not
  checked in a browser. Pre-PR critic: ready for PR; its TSDoc and test nits applied.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 305 passed (305)"; "✓ built in 89ms"; "Documentation
  check passed."
- Next step: review and merge the PR into the phase branch before the demo; turn the timeout
  back on when the character select screen lands.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings — sholtzman + Claude Code

- What was done: keybindings as data (`keybindings.ts`, presets `wasd`/`arrows`, `rebind` with
  swap/replace, resets), `BindingResolver`, `InputMapper` → core `InputIntent` through a
  `Projection` port, `KeyboardDevice`/`MouseDevice`/`FakeInputDevice` with the `InputDevice`
  contract; the `PersistenceController` facade (settings only) over `StorageAdapter` and
  `MemoryStorageAdapter` with its contract, `SettingsDtoV1` validation and quarantine;
  `settingsSlice` body; `SettingsController` in `game/settings/` (owner sign-off DEC-27 after the
  critic rated it better than the design); `KeyGlyph`, `Prompt`, `SettingsScreen` (tabs,
  press-to-bind incl. mouse side buttons, conflict dialog, resets, audio/video/accessibility) and
  `PauseOverlay`; `main.tsx`/`App.tsx` wiring after merging D's PR #12. Owner decisions
  DEC-25…DEC-29: agents push task branches and open PRs (ADR 0013, accepted; `.claude/settings.json`
  tightened after the critic), F's input layer is canonical over PR #19 (INBOX handover), snapshot
  shape and conflict-free edits folded into 09 and 13. Fixed a memory-adapter bug (overlapping
  transactions committed stale copies; the ordering test failed before the fix). Design docs 02,
  09, 13, 14 updated with one "Implementation status" note each; sprint 1.5 boxes for keybindings
  data and keyboard/mouse devices ticked. Pre-PR gate: critic passes 1–3 (not ready → ready →
  ready), ponytail cuts 1 and 3 applied (−9 lines), cut 2 reverted for a build warning.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 295 passed (295)" (lines 98.69%); client "Tests 345
  passed (345)" (statements 90.97%, branches 85.75%, lines 91.13%); "✓ built in 88ms";
  "Documentation check passed."
- Next step: push `feat/settings-keybindings` and open its PR into the phase branch (description
  in `docs/changelog/pr-feat-settings-keybindings.md`); PR #19 adapts to F's input layer after
  F merges; G mounts `<PauseOverlay />` in `MatchScreen`.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings — sholtzman + Claude Code

- What was done: merged `origin/phase/1-simulation-kernel-and-world` again after PRs #14, #17,
  #18 and #19 landed (`a82e098`). PR #19 had added its own input layer at the same paths; per
  DEC-26 the 15 add/add conflicts take this branch's side, #19's `DeviceIntentSource` now builds
  this branch's snapshot (`Set` of button numbers, no `keyLabels`), and #19's `fakePointerEvent.ts`
  (unused after the merge; knip) is removed; #19's `Match`/`useMatch`/`DeviceIntentSource` tests
  pass unchanged. The critic's merge review found #19's "forget the pointer off the canvas"
  behaviour lost; restored in `0782f39` with a test that failed before. INBOX and the decisions log keep both sides. Correction to the entry above: the
  push ADR is **0015**, not 0013 (DEC-24 reserves 0013 for session C's core lint); renamed with
  every reference on this branch.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; lint,
  typecheck and knip clean; core "Tests 442 passed (442)" (lines 98.92%); client "Tests 398
  passed (398)" (statements 91.39%, lines 91.58%); "✓ built in 92ms"; "Documentation check
  passed."
- Next step: push and open the PR; the `Match` owner wires live bindings and the pause toggle
  (INBOX); G mounts `<PauseOverlay />`.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings (merge of phase/1) — sholtzman + Claude Code

- What was done: re-synced PR #24 with the phase branch after PRs #20, #22 and #23 merged. Two
  conflicts, both docs: this log (every entry from both sides kept, the phase branch's first,
  then this branch's two session F entries) and `docs/README.md` (regenerated with
  `npm run docs:index`; ADRs 0014 and 0015 and both changelog rows listed). No code file was
  changed on both sides. Merge left uncommitted.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 413 passed (413)"; "✓ built in 150ms"; "Documentation
  check passed."
- Next step: the human commits the merge and pushes; PR #24 merges.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings (PR #24 review) — sholtzman + Claude Code

- What was done: addressed SamarjitBhogal's review (changes requested), approved by sholtzman in
  chat for whatever is in line with or better than the architecture. (1) Quarantine-on-read is
  the shared `repositories/readOrQuarantine.ts` (14 §8, DEC-31); its record is typed as
  `QuarantineRecordDtoV1` (§7), `DtoCheck<T>` moved to `dto/DtoCheck.types.ts`, and the warn
  callback type is `WarnReporter`. (2) `chordKey` moved to `bridge/chordKey.ts` (DEC-30, better
  than the design: 13 §1 had it in `game/input/`); `selectChordOwner` and the settings screen use
  it instead of restating `device:code`. Docs 02, 13 and 14 updated. Deferred, as the review
  suggests: shared DTO helpers until S2's second DTO. New `readOrQuarantine.test.ts` with a
  validator that knows nothing about settings.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 415 passed (415)"; "✓ built in 116ms"; "Documentation
  check passed."
- Next step: independent critic on the review diff, then push; the human merges.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings (review critic, merge of phase/1) — sholtzman + Claude Code

- What was done: critic pass 5 on the review round (base `4892adc`): ready to merge, no
  blockers. Its should-fix items were applied before committing: `WarnReporter` moved out of the
  controller's companion file into `repositories/readOrQuarantine.types.ts`; `readOrQuarantine`
  takes three parameters (`tx, { store, key, validate }, report`, CONTRIBUTING §4) and 14 §8's
  sketch matches; the PR description has a review-round section and DEC-27…DEC-31. Nits applied:
  DEC-31 called better than the design in INBOX, 13 §6.1 wording, the deferred DTO helpers
  tracked in 14 §14, the resolved `chordKey` nit kept and marked. Then merged
  `origin/phase/1-simulation-kernel-and-world` again for PR #25 (the select-timeout toggle in
  `main.tsx`, which auto-merged); the one conflict was this log, both sides kept, the phase
  branch's entry first. Merge left uncommitted.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 105ms"; "Documentation
  check passed."
- Next step: critic re-check of the follow-ups and the merge, then push; the human merges. If
  PR #26 (preselect the Warrior) merges first, `main.tsx` needs one more re-sync.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings (review critic pass 6) — sholtzman + Claude Code

- What was done: critic pass 6 on the review commits and merge `97fb72a`: ready to merge, no
  blockers, every pass-5 item resolved, each commit builds on its own. Applied its should-fix
  items: the `readOrQuarantine` valid-path test asserts the exact result and that the record
  stays in its store (it failed with `return raw` substituted), and the PR description records
  critic passes 5 and 6, the ponytail note and the final check. Nits: test count noted, one
  INBOX line rewrapped.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 97ms"; "Documentation
  check passed."
- Next step: push and update the PR #24 description on GitHub; the human merges. If PR #26
  merges first, re-sync `main.tsx`.

### 2026-10-09 — Phase 1 / demo fix — fix/preselect-warrior — sholtzman + Claude Code

- What was done: replaced PR #25's approach, at sholtzman's request. #25 turned the
  character-select timeout off; now the timeout is back to the design's behaviour and character
  select starts with the Warrior selected (`PLACEHOLDER_PRESELECTED_CLASS_ID` in
  `game/content/placeholderSetup.ts`, `TODO(sam)`), so the 60 s countdown leads into
  `pre-launch` and the match instead of cancelling. `CharacterSelectState` takes
  `preselectedClassId` (selected on entry through the normal `select-class` path, so it is
  checked against the catalogue); `createDefaultSessionStates({ preselectedClassId })` passes it
  through. #25's isTimeoutEnabled option and its test are removed with the behaviour; the new
  test fails with the preselect removed. Not checked in a browser.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 305 passed (305)"; "✓ built in 95ms"; "Documentation
  check passed."
- Next step: review and merge before the demo; remove the preselect when the character select
  screen lands.

### 2026-10-09 — Phase 1 / Sprint 1 audit — chore/sprint-1-audit — sholtzman + Claude Code

- What was done: started the Sprint 1 audit backlog (`docs/reviews/2026-10-09-sprint-1-audit.md`),
  the house for the fixes the owner chose to make after the 2026-10-10 presentation.
  - PR #22 and #23 merged before their reviews finished. Independent critics then reviewed each
    merge against the docs at its first parent. #22: 3 blockers, 8 majors. #23: 1 process
    blocker, 3 majors. Both verdicts were request changes.
  - PR #24's findings come from its own six critic passes.
  - The backlog also lists the stand-ins whose trigger has fired, and the owner decisions the
    reviews surfaced (A22-3, A23-1, A23-17…A23-20).
  - Nothing outside `docs/` is changed on this branch yet.
- Checks run: `npm run check` (see the commit); the two post-merge critics each ran it in a fresh
  clone with `EXIT=0`.
- Next step: the owner rules on A22-3 and A23-1 (both block phase 1 → `main`), then the backlog is
  fixed on this branch after the presentation.

### 2026-10-09 — Phase 1 / Sprint 1 audit — chore/sprint-1-audit — sholtzman + Claude Code

- What was done: the full Sprint 1 audit.
  - Recorded the owner's rulings DEC-32 (PR #22 scenery) and DEC-33 (PROTO-01 is demo-only).
  - Merged the phase tip (`26ae27e`) into this branch.
  - Six independent critics audited the merged code by area: kernel, entities and content, map,
    client engine, client shell, and docs and process. Each finding was spot-checked against the
    code before it went into `docs/reviews/2026-10-09-sprint-1-audit.md`.
  - The backlog holds 2 blockers, 22 majors, 82 minors and 46 nits, plus the owner decisions.
  - Overlapping findings are merged (AC-1 into AS-1; `Math.hypot`, injected content and the id
    counter into AK-3, AK-5 and AK-6).
  - AD-26 corrects an earlier line of the audit by appending, not editing.
- Checks run: baseline `npm run check` at `26ae27e` → `EXIT=0`: "All matched files use Prettier
  code style!"; core "Tests 466 passed (466)"; client "Tests 305 passed (305)"; "✓ built in
  270ms"; "Documentation check passed." This branch changes only `docs/` and `INBOX.md`.
- Next step: the owner answers the "Proposed design changes" items. The fixes then land on this
  branch, starting with the summary's "fix first" list. Merge PR #24, then fold its follow-ups
  (A24-*, AC-19) in.

### 2026-10-09 — Phase 1 / sprint 1 session F — feat/settings-keybindings (merge of phase/1 after #26) — sholtzman + Claude Code

- What was done: merged the phase branch into PR #24 after PR #26 merged, on top of session F's
  eight unpushed commits (the review-round fixes, DEC-30/DEC-31, critic passes 5 and 6). The one
  conflict was this log; every entry from both sides was kept, 46 in all.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 97ms"; "Documentation
  check passed."
- Next step: the human pushes; Samarjit re-reviews (his changes were requested before the
  review-round commits); PR #24 merges.

### 2026-10-10 — Sprint 2 planning / new requirements — docs/sprint-2-requirements-and-planning — sholtzman + Claude Code

- What was done:
  - Committed the owner's INBOX answers and the instructor's two new Sprint 3 requirements
    verbatim (`8d0d308`): Duel multiplayer (DEC-36) and server scalability (DEC-37).
  - Three research agents wrote the netcode report, the server-scalability and matchmaking report
    and an impact map (`5194e58`).
  - Planners recorded DEC-11/12/13/15 and DEC-34…DEC-37 in the decisions log, moved answered
    INBOX parts to Done, updated the reference docs, and wrote a Legend team brief (`045ecc3`).
  - They also wrote proposed ADR 0016 (server-authoritative Duel) and ADR 0017 (balanced
    asymmetric camps), `docs/plan/multiplayer-and-scalability-plan.md` (a proposed Sprint 2–4
    re-cut and 52 owner questions) and FR-113…FR-118 and NFR-034 (`3923124`).
  - The research index and works cited were updated (`d121df1`).
  - Two independent critics reviewed the branch. Architecture: request changes, no blockers.
    Fidelity: needs fixes. Two fixers applied every finding.
  - The owner's chat clarifications are recorded under DEC-11: the new abilities and the
    Sunder–Sanctuary combo are MVP, they are on top of each class's original kit, and a loadout
    picks 3 abilities and 1 ultimate from the class pool.
  - No existing architecture doc, ADR or AGENTS file was edited; both new ADRs are proposed.
- Checks run: `npm run check` (see the commit); `npm run docs:check` → "Documentation check
  passed."; Prettier clean.
- Next step: the owner pushes the branch, and the PR goes into the phase branch for the team.
  The owner then answers the INBOX items and plan §9, and accepts or changes ADR 0016/0017
  and the re-cut.

### 2026-10-13 — Phase 1 / sprint 1.5 — feat/buildings-and-map-objects — Gurshaan + Codex — verification blocked

- What was done: added a temporary controlled-player sprite preview using both user-supplied
  knight sheets, copied unchanged after the user confirmed ownership/project-use permission.
  ResourceController and an injectable ImageLoader load and cache manifest images; source and
  permission are recorded with the assets. LegendView requests sheet crops through Renderer;
  Canvas2dRenderer anchors, crops and horizontally mirrors images, retaining the marker until
  loading succeeds. SpritePreviewController uses mapped actions and tick time: WASD selects
  idle/walk, 1–4 preview rows, Z switches sheets, E restores automatic playback. Unsupported
  rows clamp to the smaller sheet's final row. No combat effects, simulation or camera changes.
  Added an on-screen control legend and updated engine/resource implementation-status notes.
- Checks run: client coverage suite 329/329 passed; production build, typecheck, knip and
  docs:check passed. Browser inspection verified transparent idle, attack-row playback and
  switching to the opaque gray-background sheet. New tests cover frame timing, facing, row
  selection, smaller-sheet bounds, image loading/cache retry, input edges, renderer crop/flip,
  and fallback markers. A floating-point expectation and the existing gadget-slot trigger
  contract were corrected in tests; no assertions or guardrails were weakened.
  `npm run check:quick` failed only in the existing nested GameTest2 project: verbatim tail
  `✖ 95 problems (95 errors, 0 warnings)`.
  `npm run check` failed at formatting, exclusively in GameTest2: verbatim tail
  `[warn] Code style issues found in 54 files. Run Prettier with --write to fix.`
  The unrelated nested Git project and repository guardrails were left untouched. Full task
  verification is blocked, so the task is not declared done. `git diff --check` passed.
- Next step: human resolves how the nested GameTest2 project belongs in the repository checks;
  then rerun the full gate. Temporary grid-row metadata can later be replaced with authored
  frame anchors and directional sequences. Changes are uncommitted; local preview runs on 5173.

### 2026-10-13 — Phase 1 / maintenance — feat/buildings-and-map-objects — Gurshaan + Codex — pull

- What was done: ran the requested `git pull --no-rebase --no-commit --no-autostash` against
  the current branch's configured origin upstream. Fetch updated remote-tracking references;
  pull reported `Already up to date.` No integration, merge commit or conflict resolution was
  needed. Preserved all local sprite changes, untracked assets and the nested GameTest2 project.
- Checks run: pull exit 0; `git ls-files --unmerged` returned no entries; `git diff --check`
  passed. Branch is one commit ahead and zero behind its upstream. `npm run check` failed at
  formatting on the same pre-existing GameTest2 files. Verbatim tail:
  `[warn] Code style issues found in 54 files. Run Prettier with --write to fix.`
  Repository validation remains blocked; no unrelated files or guardrails were changed.
- Next step: human reviews local sprite work; resolve the separate GameTest2 quality-gate
  blocker before repository verification can pass. No commit or push performed.

### 2026-10-13 — Phase 1 / sprint 1.5 — feat/buildings-and-map-objects — Gurshaan + Codex — sprite timing/crops

- What was done: replaced uniform four-tick playback with per-row timing, retaining a faster
  walk while ability frames last 10–12 ticks. Replaced equal-height row division with explicit
  pixel boundaries for both sheets and integer inset crop margins. Preserved crop aspect ratio
  when drawing the controlled Legend. Updated engine implementation-status notes. Browser
  inspection exposed next-row wings under the initial uniform crop; the authored row boundaries
  removed that observed fragment from the attack preview.
- Checks run: targeted SpritePreviewController and LegendView tests 12/12 passed, including
  exact frame-duration boundaries, loop completion, next-row exclusion and source aspect ratio.
  Typecheck passed. `npm run check:quick` remains blocked by the existing GameTest2 lint errors
  (95 errors). `npm run check` failed at formatting only in GameTest2; verbatim tail:
  `[warn] Code style issues found in 54 files. Run Prettier with --write to fix.`
  `git diff --check` passed. Full repository verification remains blocked; no guardrails or
  unrelated GameTest2 files were altered. Changes remain uncommitted.
- Next step: human tests all preview rows and resolves the existing GameTest2 gate blocker;
  exact per-frame anchors and additional in-between art remain future sprite authoring work.

### 2026-10-16 — Phase 1 / sprint 1.5 — feat/buildings-and-map-objects — Gurshaan + Codex — paladin replacement

- What was done: removed both former knight atlases and SpritePreviewController, its metadata
  and its obsolete preview tests. Added the supplied Angelic Paladin atlas with an imagegen
  backdrop-cleanup derivative stored in client assets. Replaced grid-row playback with a new
  PaladinAnimationController, individual atlas crops, source-pixel foot pivots, timed idle/run
  loops and one-shot slash, thrust, ranged and ascension sequences. Attacks return to locomotion.
  Preview bindings are WASD, 1 slash, 2 thrust, 3 aimed ranged, 4 ascend, E automatic/reset;
  sheet switching is removed. The ranged cast releases one visual bolt after windup, traveling
  96 world units analytically with a locked direction, gold trail and terminal impact. Added
  an ascension aura, pixel-crisp sprite sampling, optional rotation/opacity/glow in Renderer,
  and gold control-label styling. Existing ResourceController loading and generic rendering
  infrastructure support the replacement; no old asset or controller references remain in src.
  Updated engine/resource implementation-status notes. No simulation damage or collision added.
- Checks run: targeted controller/effect/render/resource/input tests 41/41 passed; full client
  coverage suite 333/333 passed. Typecheck, production build, knip and docs:check passed.
  Browser inspection verified a transparent paladin, aimed traveling bolt and ascension aura;
  decoded alpha samples confirmed empty atlas space is transparent. Production bundles only
  the replacement paladin atlas. `git diff --check` passed. Initial non-null assertions and an
  unused type export were fixed without relaxing guardrails.
  `npm run check:quick` fails only in the existing nested GameTest2 project, verbatim tail:
  `✖ 95 problems (95 errors, 0 warnings)`.
  `npm run check` fails at formatting only in GameTest2, verbatim tail:
  `[warn] Code style issues found in 54 files. Run Prettier with --write to fix.`
  Full repository verification remains blocked, so the task is not declared fully done.
- Next step: human tests the new preview and resolves the existing nested-project check
  blocker before the full gate can pass. Gameplay abilities/projectile collision remain future
  simulation work. Changes are uncommitted; historical progress entries remain intact.

### 2026-10-20 — Phase 1 / sprint 1.5 — feat/buildings-and-map-objects — Gurshaan + Codex — PR #30 revisions

- What was done: removed the entire temporary sprite implementation, atlases, resource loaders,
  renderer extensions, animation tests and controls, restoring those files to the branch's
  pre-sprite implementation. Historical progress entries remain append-only. Pulled the current
  upstream (Already up to date), then merged origin/phase/1-simulation-kernel-and-world with
  explicit owner authorization, without committing. Resolved conflicts in this log and reference
  05 by preserving both histories, then reapplied the review fixes from the retained backup
  stash named codex-pr30-review-fixes-before-phase-merge. No unmerged index entries remain.
- Review fixes: B1 and S3 fit oval palace decoration inside generated rings using layout.wallRing
  in absolute world units. Removed fixed-angle decorative towers; generated turrets remain the
  towers. Passages use generated team/gate positions. Scenery near generated ring footprints
  draws beneath features. B3/S1 renamed the presentation class to MapPresentationBuilder and
  separated MapPresentation/MapBuilding from the unchanged MapDefinition contract; removed dead
  fields and shared anchors, floor radii and door geometry in content. B4 preserves minimap
  glyphs regardless of roof state. B5 repaired UTF-8 punctuation. B7 removes the unused separate
  cathedral interior API and its obsolete tests/settings. S2 fixes the toolbar after a second
  click closes the last roof, with a pointer-event regression test. S4 moves new-builder colours
  to MAP_PALETTE. S5 sets building membership and visibility during construction, retaining
  shadows and permanent walls. S6 moves builder assertions beside their implementations and
  removes copied scenery tests. S7 makes the mutable roof set private. Applied the small naming,
  redundant getter, import order, small ellipse and function-size nits without redesigning
  cameras or gameplay. B2 restores the earlier interior paragraph and preserves the old table,
  with dated approved-design amendments, DEC-36 integration intent and INBOX tracking.
- Checks on the resolved merge: full coverage passes, core 478/478 and client 429/429; typecheck,
  production build, knip and docs validation pass. Verbatim documentation result:
  Checked 109 Markdown files under docs/.
  Documentation check passed.
  Browser inspection before phase integration verified marker-based characters, the exposed
  generated stronghold ring and same-world cathedral cutaway. After integration, all suites
  and the build were rerun. An overlap-check performance regression was fixed with conservative
  polygon bounds instead of raising timeouts; no assertions, coverage or guardrails weakened.
  npm run check:quick fails only on the existing unrelated GameTest2 project:
  ✖ 95 problems (95 errors, 0 warnings)
  npm run check fails at formatting only in that project:
  [warn] Code style issues found in 54 files. Run Prettier with --write to fix.
  Both staged and unstaged git diff --check checks pass. GameTest2 was not changed.
- Next: resolve the unrelated nested-project check failures, then hand the resolved branch to
  Claude Code for B6/ADR 0010's architecture critic, Ponytail review/cuts and final full check.
  The PR description still needs that actual gate evidence and the renamed/removed core API
  notice; use a conforming squash title such as feat(core): add same-world building cutaways.
  The phase merge and fixes are deliberately uncommitted and unpushed, with the backup stash
  retained. Full repository verification and the release gate remain incomplete.

### 2026-10-20 — Phase 1 / verification — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: verified the user's removal of the nested GameTest2 directory. Its tracked
  gitlink deletion remains unstaged; no other Git changes, commit or push were made in this
  follow-up. The previously resolved phase merge is still pending its merge commit.
- Checks: npm run check passed in full, exit 0: format, no-JS, lint, typecheck, knip, coverage,
  production build and documentation validation. Core 478/478 and client 429/429 tests pass.
  Verbatim final output:
  Checked 109 Markdown files under docs/.
  Documentation check passed.
  The first sandboxed attempt passed static checks but failed because Vitest workers could not
  access sandbox temporary module files (ENOENT). The complete check was rerun outside that
  sandbox and passed without code or guardrail changes.
- Next: include the tracked GameTest2 deletion when preparing the merge commit. The team's
  ADR 0010 review gate and PR description evidence remain pending; no release-gate approval
  is implied by the passing automated checks.

### 2026-10-10 — Phase 1 / S2 — feat/legend-aether — Claudio + Claude Code

- What was done: added the `Aether` component (MP pool: `max`/`current`, `canAfford`, `spend`,
  `restore`, `fraction`, `isEmpty`) in `packages/core/src/components/Aether.ts` with its test.
  `Legend.installComponents` now installs `Aether(definition.baseAether)` on every Legend (mobs and
  structures get none); `LegendDefinition` gains `baseAether`, with TUNE placeholders in the Warrior
  (200), Sentinel (250) and Magus (500) content. `StateHasher` hashes aether, appended only when
  present so non-legend entities hash unchanged. `Magus.test` asserts the pool; the `Match` test
  fixture's warrior definition gains `baseAether`. Sub-classes were left out: they are post-MVP
  (D11, `01-classes-and-subclasses.md`). Aether regen is a Phase 4 system, not added. Aether tuning
  values raised for the owner in `INBOX.md`. Not checked in a browser.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 472 passed (472)"; client "Tests 416 passed (416)"; "✓ built in 105ms"; "Documentation
  check passed."
- Next step: pre-PR gate (critic + ponytail-review), then open the PR (rebased onto
  `phase/2-sprint-2-work`); owner confirms the aether pool sizes; abilities and regen
  that spend aether land in Phase 4.

### 2026-10-14 — Phase 2 sprint 2 / minion system design — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done:
  - Analysed driving minions with an external model over a WebSocket. Decision: the minion system
    stays scripted and deterministic in core. A model becomes, at most, a later writer of the goal
    seam and would need an ADR.
  - Ran an interactive design session and wrote `docs/architecture/18-minion-system.md`. It is the
    owning doc for spawning, hordes, minion and guard behaviour, the goal seam for hordes and bot
    Legends, and horde redirection. The work is split into phases M1 to M5 with named blockers:
    the damage pipeline (sprint 2.2) and structures (sprint 2.1), both built by other developers.
  - Doc 04 §7 and doc 11 §4.3–4.4 now point to doc 18. The architecture index and the docs
    index were updated.
- Checks run: `npm run docs:check` → "Documentation check passed."; `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the owner answers doc 18 §13 (worst lane, unit cap, gate holding, M5 order, M4
  triggers). The Phase 3 plan's sprints 3.1–3.4 and 3.7 are then re-cut to M1–M5, and M1 starts.

### 2026-10-15 — Phase 2 sprint 2 / minion system design, round 2 — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done:
  - A second interactive session settled doc 18's open points. Confirmed: partial spawns at the
    unit cap (MS-10), holding at gates that are not breakable yet (MS-12) and strength scaling
    in M5 (MS-16).
  - Added MS-18…MS-22:
    - `TUNE` placeholder stats for medium and heavy mobs.
    - Separation within a team only, so enemy hordes pass through each other in M1.
    - Bots spread across lanes at setup.
    - `Survive` outranks goals, and a goal clears itself when it can no longer apply.
    - No gameplay redirection of hordes in the MVP.
  - The worst-lane rule (MS-9) stays open for the owner. By the human's choice, the Phase 3
    plan is not re-cut.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the owner answers MS-9; run the pre-PR gate (architecture-reviewer critic) on the
  doc changes before opening a PR.

### 2026-10-15 — Phase 2 sprint 2 / minion doc entity legend — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done: added an entity legend to the top of `docs/architecture/18-minion-system.md`.
  It lists the entity types the system implements (light, medium and heavy lane minions, tower
  guards, bot laners, the enemy Rover, and the Horde composite). It also lists what is out of
  scope; bosses, camps, turrets and the human Legend are explicitly excluded.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: unchanged; the owner answers MS-9, then the pre-PR critic runs.

### 2026-10-15 — Phase 2 sprint 2 / minion doc MS-9 settled — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done: the human settled MS-9. The worst lane for the Stronghold's scheduled heavy
  horde (DISC-10) is a weighted mix of towers lost and enemy pressure.
  - Doc 18 §3.3 now defines both terms (0 to 1), `TUNE` weights in content, ties to the lowest
    lane index, and a fallback lane when every lane scores 0.
  - In M1 only pressure counts; M2 adds the towers term.
  - §13 now has no open questions. The boss reward wave's `LaneAssessment` stays out of scope.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: run the pre-PR gate (architecture-reviewer critic) on the doc changes before a PR.

### 2026-10-15 — Phase 2 sprint 2 / minion plan critic rework — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done:
  - The pre-PR critic (architecture-reviewer, base `d125cad`) returned BLOCKERS. By the human's
    choice, the whole doc moved from `docs/architecture/18-minion-system.md` to
    `docs/plan/minion-system-plan.md`. The architecture index changes were reverted, and the
    phase table and interim stand-ins now sit in a plan doc.
  - Blocker fixes:
    - The goal types moved to `state/`, removing the state→ai import and the cycle.
    - DISC-21 is read correctly: a lost SpawnerTower shrinks the Stronghold's guards.
    - Each M5 item keeps its own MVP status.
    - MS-19 is limited to steering; collision still separates enemies (the human's choice).
  - Other fixes: `structure-destroyed`, `spawn-suppressed`, `GameConfig.limits.maxUnitsPerTeam`,
    `MapDefinition.lanes[i].path` (reversed for Dark), and the doc 03 event flow (`SpawnSystem`
    emits `horde-spawned`; `HordeSystem` handles `entity-removed` and `team-changed`). Also the
    mob `hordeId` back-pointer, `GuardPlan.leashRadius`, the 12 §2 opening hordes, and
    `content/ai/` instead of a new folder.
  - Docs 04, 07, 11, 15 and 17 now point to the plan. Doc 04's movement catalogue names
    `LaneFollowMovementStrategy`, and doc 07's horde sizes name `GameConfig.match.hordeSizes`.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the critic re-checks; commit and push if it reports no blockers.

### 2026-10-15 — Phase 2 sprint 2 / minion docs split — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done:
  - The critic re-check left one blocker (N1): the target design sat in `docs/plan/`. By the
    human's choice, the doc is split. The design (decisions, spawning, hordes, movement, minion
    and guard behaviour, the goal seam, redirection, tests) is now
    `docs/architecture/18-minion-system.md`, with its `paths:`.
  - The build phases M1–M5 and the interim stand-ins stay in `docs/plan/minion-system-plan.md`,
    which links to doc 18.
  - Docs 04, 07, 11, 15 and 17 point to doc 18, and doc 18 is back in the architecture index.
  - Also fixed:
    - N2: `horde-spawned` is emitted after the deferred `spawn-requested` is fulfilled (07 §6).
    - N3: the check result is filled in.
    - N4: doc 11's description wording.
    - N5: goals use `MapLane.index`; the horde record keeps `MapLane.id`.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the critic re-checks; commit and push if it reports no blockers.

### 2026-10-15 — Minion system M1 (marching) — feat/minion-m1-marching (stacked on docs/minion-system-design, uncommitted) — SamarjitBhogal + Claude Code

- What was done (minion plan M1; the human's choices: brains deferred to M2, spawn at the map's
  tower and Stronghold positions, client wired):
  - **Prototype escort deleted (DEC-35):** `FollowLeaderController`, `AiSystem`,
    `Controller.types`, the `Brain` component, the follow-leader profile, the `EntityStore`
    PROTO helpers, and `Match.spawnEscort` with `PROTOTYPE_ESCORT` in the client.
  - **Content:** `light-minion` is now the real light lane minion (balancing.md anchors, no
    controller). New `medium-minion` and `heavy-minion` (`TUNE` placeholders, MS-18), with
    `MediumMob` and `HeavyMob` classes and registry lines. Also `content/ai/` (horde steering,
    worst-lane weights) and `content/structures/spawnWaves.ts` (DISC-10).
  - **State:** `HordeStore`, `LaneRoutes` and the map on `GameState`; hordes are in the state
    hash, appended only once a horde has existed.
  - **Systems:** `HordeSystem` (records, membership, leader promotion, dissolve, waypoint
    progress), `SpatialHash` (`physics/`), `LaneFollowMovementStrategy` with `PathingSystem`,
    `SpawnSystem` (opening hordes, tower and Stronghold waves, unit cap with the new
    `spawn-suppressed` event), and `worstLane` (enemy pressure; the towers-lost term is 0 until
    M2).
  - **Config:** `GameConfig.match.fallbackWorstLane`, with validation.
  - **API:** `SimulationOptions.map` (an API change); the client passes the map.
  - **Design fix found by the scenario test:** a leader that reacted to separation was pushed
    off its lane by its own followers and the horde never stopped. The leader now ignores
    neighbours (doc 18 §5.1).
  - **Docs:** doc 18 implementation status; plan M1/M2 rows (brains moved to M2) and
    stand-ins; doc 03 gains the `spawn-suppressed` event.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 485 passed (485)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: review, commit on the human's request, then the pre-PR gate; M2 waits on sprints
  2.1 and 2.2.

### 2026-10-16 — Phase 2 / Sprint 1 audit — chore/sprint-1-audit (merge of phase/2 for PR #28) — sholtzman + Claude Code

- What was done: merged `phase/2-sprint-2-work` (`d125cad`, PR #27 on top of #24 and #26) into
  this branch so PR #28 can merge into phase 2. Four doc conflicts, every entry from both sides
  kept:
  - This log: the two audit entries, then phase 2's two entries, by date.
  - The decisions log: the DEC-32/DEC-33 batch goes between phase 2's 2026-10-10 batch and its
    PR #24 batch, newest first.
  - `docs/README.md`: regenerated with `npm run docs:index`.
  - `INBOX.md`: phase 2 had already replaced PROTO-01 with a "still open" item that cites DEC-33
    and DEC-35. That item is kept, and this branch's DEC-33 note on the old item is dropped
    (DEC-33 itself is in the decisions log). The note's audit ids A23-17 and A23-18 move into the
    new item's questions (3) and (2).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 117ms"; "Documentation
  check passed."
- Next step: retarget PR #28 to `phase/2-sprint-2-work` and merge it.

### 2026-10-16 — Phase 2 / layered architecture diagram — docs/phase-2-architecture-diagram — sholtzman + Claude Code

- What was done: added `docs/plan/phase-2-architecture.md` with a Figure-4.6-style layered model of
  the whole architecture at Phase 2 exit (cumulative P0–P2 plus Track B S1–S2). The figure is
  `phase-2-architecture.drawio` (editable source) exported to `phase-2-architecture.svg`; the doc
  also carries a Mermaid view of the same bands with the allowed-import arrows, a "Not shown" list,
  drawing choices for every doc conflict, and an implementation-status note. Docs were read as on
  `origin/phase/2-sprint-2-work`. A research agent built the cited inventory, a drafter drew it,
  and an independent critic (`architecture-reviewer`, its own checklist from the docs) reviewed
  three rounds: 0/8/14, 0/1/7, then approve (blockers/should-fix/nits). One optional nit is left:
  the "Sentinel sprint-through rule" could read "sprint-through rule (definition flag)"
  (phase-2:127-129). Added a Related link in the Phase 2 doc and regenerated the docs index.
- Pre-PR gate: critic approved (above); `/ponytail-review` gave 3 findings, 2 applied (the copied
  02 §2 may-import lists and one provenance line, -26 lines), 1 kept (a single `.drawio.svg`
  instead of `.drawio` + `.svg`: the plain `.drawio` stays diffable and opens directly).
- Checks run: `npm run check` (after ponytail) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 99ms";
  "Documentation check passed."
- Next step: the owner names a reviewer on the PR into `phase/2-sprint-2-work` and reviews the
  figure.

### 2026-10-16 — Phase 2 / sprint 2.2 — feat/combat-damage-pipeline — Claudio + Claude Code

- What was done: added `combat/DamagePipeline`, the one way damage reaches `Health` (05 §9).
  Anything with `Health` is hit the same way (Legends, mobs, bosses, structures, destructible
  obstacles); a target without `Health` is never damaged. Shields drain before health, every
  landed hit emits `damage-applied` with its `DamageSource`, and the lethal hit alone emits
  `entity-died` with the killer. A missing, health-less or already-dead target returns a reason
  instead of throwing. `DamageResult` lives in `combat/DamageSource.types.ts`; `DamageSource`
  stays in `state/GameEvents.types.ts` (now exported) because `state/` may not import `combat/`
  (02). No modifier steps yet (statuses, structure multipliers, damage types, breakability).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 469 passed (469)"; client "Tests 416
  passed (416)"; "✓ built in 98ms"; "Documentation check passed."
- Second commit (same branch): `DamageStep` list run before `Health`
  (`combat/defaultDamageSteps.ts`, first step `FriendlyFireStep`, pending the owner's sign-off in
  `INBOX.md`); `Combat` component (installed when a unit definition has an `attack`; Warrior,
  Sentinel and Magus get TUNE melee placeholders, interval authored in seconds and loaded as
  ticks); `AttackStrategy` + `MeleeAttackStrategy` + `defaultStrategyRegistry.ts` in
  `entities/strategies/` with a `DamageDealer` port; `CombatSystem` between movement and death;
  `AttackTargetHandler` through new `EntityStore.isAlive`/`setAttackTarget` facades; reject reasons
  `cannot-attack`/`invalid-target`; `StateHasher` hashes `Combat` once it has changed. Docs 02, 03,
  04, 05, 17 (new recipe R13a) and the Phase 2 plan updated. Pre-PR gate: critic request-changes
  (2 blockers: handler imported components; strategies in `combat/`) → fixed, plus its
  should-fixes (split tests, pipeline-order and hash tests, docs, INBOX); ponytail-review: 2 line
  cuts applied (redundant self-target check, unused `null` in `setAttackTarget`), no structural
  change. Final `npm run check` → `EXIT=0`: core "Tests 487 passed (487)"; client "Tests 416
  passed (416)"; "✓ built in 91ms"; "Documentation check passed."
- Next step: killer causes in `DeathSystem` and the unexplained-death invariant, status effects,
  ranged attacks (SCRUM-169), damage types with the first resistance.

### 2026-10-16 — Phase 2 / sprint 2.2 — feat/combat-damage-pipeline (killer tracking) — Claudio + Claude Code

- What was done: `GameState` records this tick's killers from `entity-died` (`killerOf`, cleared by
  `advanceTick`, like the announced removals). `DeathSystem` puts the killer on each `died`
  `entity-removed` (new optional `killer` field, 03 §2). New `NoDeathWithoutKillerInvariant`
  (`no-death-without-killer`, error, tick; 15 §3) flags a `died` removal with no killer this tick,
  i.e. a lethal hit that skipped `DamagePipeline`; registered in `DefaultInvariantRunner`. The
  pipeline-order test now kills through the pipeline (the invariant caught the old direct
  `applyDamage`). Kept the cause `died` plus the killer per 03 §2 instead of the plan's new
  `RemovalCause` members. Docs 03, 05, 15 and the Phase 2 plan updated.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 492 passed (492)"; client "Tests 416 passed
  (416)"; "✓ built in 89ms"; "Documentation check passed."
- Next step: pre-PR gate on this commit (critic + ponytail), then push to PR #34; status effects,
  ranged attacks (SCRUM-169), damage types.

### 2026-10-16 — Phase 2 / sprint 2.2 — feat/combat-damage-pipeline (review fixes) — Claudio + Claude Code

- What was done: rebased on `phase/2-sprint-2-work` (PR #28 merged; only PROGRESS conflicted,
  both sides kept). Fixed two findings from the owner's review of #35 whose precedent is here:
  `Combat` no longer imports `EntityId` from `state/` (plain `string`, 02 §2: `components/` may not
  import `state/`); `DefaultSystemPipeline` builds the one `DamagePipeline` and injects it into
  `CombatSystem` (no default `new` inside the system). Doc 05 §9 status updated.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 492 passed (492)"; client "Tests 416 passed
  (416)"; "✓ built in 93ms"; "Documentation check passed."
- Next step: same fixes carried into #35 with the rest of the owner's review.

### 2026-10-16 — Phase 2 / sprint 2.2 — feat/status-effects — Claudio + Claude Code

- What was done (SCRUM-228, branch from `feat/combat-damage-pipeline`, PR #34): status effects
  (05 §8). Content: `content/status-effects/` with the MVP set `bleed`, `concussion`, `stun`,
  `blind`, `enraged`, `crushed` (numbers from more-abilities §7 and balancing.md, times in
  seconds) and `STATUS_EFFECTS`; `loadStatusEffects(tickRate)` converts them to ticks once. `components/StatusEffects` (every unit gets one; no component =
  immune) keeps pooled `StatusEffectRuntime` instances and caches one multiplier per stat and the
  flags; `StatusEffectRuntime.reapply` is the one stacking switch (`refresh`, `intensity`).
  `combat/StatusEffectApplier` lands a status by id and emits `status-applied`; `StatusTickEffect`
  strategies (`PeriodicDamageEffect`, `MaxHealthDamageEffect`, `defaultStatusTickEffects.ts`) run
  periodic ticks through `DamagePipeline` (`kind: 'status'`, credited to the applier);
  `StatusModifierStep` (after friendly fire) makes blinded weapon hits miss and applies
  `damageDealt`/`damageTaken`. `StatusEffectSystem` (before movement) ticks and expires
  (`status-expired`). `MovementSystem` and `CombatSystem` read `moveSpeed`/`cannot-move` and
  `attackSpeed`/`cannot-attack` (`Movement.advance(speedScale)`, `Combat.beginAttack(tick,
attackSpeed)`). `StateHasher` hashes active statuses. Docs 02, 05, 17 (R9) and the Phase 2 plan
  updated; numbers and rules to confirm in `INBOX.md`.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 514 passed (514)"; client "Tests 416 passed
  (416)"; "✓ built in 94ms"; "Documentation check passed."
- Pre-PR gate: critic request-changes (blocker: Prettier on this file; bug: reapplying reset the
  periodic rhythm, so a bleed reapplied every 0.7 s never ticked; times converted at load instead
  of per instance; per-entity closures in the system; attack-speed and `status-applied` tests) →
  all fixed (`periodAnchorTick`, `loadStatusEffects`, applier by id), plus tests. `npm run check` →
  `EXIT=0`: core "Tests 519 passed (519)"; client "Tests 416 passed (416)"; "✓ built in 97ms";
  "Documentation check passed."
- Ponytail-review: 3 cuts applied (dropped the unread `appliedTick`, definition as a constructor
  parameter instead of a nullable getter, a tautological test line). Critic re-check: approve, no
  blockers. Final `npm run check` → `EXIT=0`: core "Tests 519 passed (519)"; client "Tests 416
  passed (416)"; "✓ built in 101ms"; "Documentation check passed."
- Next step: PR to `phase/2-sprint-2-work` (after #34); the owner answers the INBOX item.

### 2026-10-16 — Phase 2 / sprint 2.2 — feat/status-effects (owner review) — Claudio + Claude Code

- What was done: rebased on #34 (itself rebased on phase 2). Applied the owner's review of #35:
  modifiers multiply (`op: 'mul'`, value once per stack; the 0 clamp and the `attackSpeed === 0`
  guard are gone); ids in `components/` are plain strings; one `DamagePipeline` shared with
  `StatusEffectSystem`; blind resolved in `CombatSystem` (new `attack-missed` event, 03);
  `periodAnchorTick` hashed; authored (`AuthoredStatusEffect`, seconds) and loaded
  (`StatusEffectDefinition`, ticks) types split, `loadStatusEffects(tickRate, structuresPerLane)`
  resolves `enraged`'s cap from config and validates at load; `utils/TickRate` is the one
  seconds-to-ticks formula (also used by `loadDefaultContent`); `periodic.effects` shaped like
  `AbilityEffectSpec` (`damage` with `amount` or `fractionOfMax`, one `DamageStatusTick`, marked
  `ponytail:` as interim); `StatusEffects.remove` + `StatusEffectApplier.remove`;
  `StatusStacksWithinMaxInvariant` registered; sibling tests for the runtime (table-driven),
  applier, step, tick, registry, invariant and `TickRate`. Docs: 02 and 17 reverted to the
  design except the forced `StatusEffectRuntime` move; interim state in the 05 §8 status note; 03
  `attack-missed` row; plan (FR-029 deferred); INBOX rewritten.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 534 passed (534)"; client "Tests 416 passed
  (416)"; "✓ built in 97ms"; "Documentation check passed."
- Critic: request-changes (item 18 wiring deferred, item 11 unrecorded, loader no longer caught
  0 or negative seconds) → fixed: `DefaultSystemPipeline(invariants, state, decide)` (the same
  signature as #31) loads the statuses for the match's config and builds the one
  `StatusEffectApplier`, which now also expires (`StatusEffectSystem` calls it), so every status
  event comes from one class; the loader validates authored seconds, whole `maxStacks` and
  positive tick amounts; merge order #34 → #35 → #31 goes in the PR reply. `npm run check` →
  `EXIT=0`: core "Tests 534 passed (534)"; client "Tests 416 passed (416)"; "✓ built in 94ms";
  "Documentation check passed."
- Ponytail-review: no cuts (`op: 'mul'` keeps the design's shape). Critic re-check: approve, no
  blockers. Next step: push, reply to the owner on #35 (merge order #34 → #35 → #31).

### 2026-10-16 — S2 / SCRUM-426 — feat/legend-aether (progression) — Claudio + Claude Code

- What was done: `Progression` component (XP total, level along a content curve, cap) installed on
  every Legend; `content/progression/` with `LEVEL_CURVES` (`legend`: 100 + 50·(L−1), cap 10),
  `XP_SOURCES` (Legend kill 150 + 25 × victim level; mob kill 20 / 45 / 120 by kind) and per-class
  `levelScaling` (+8% base health, +10 aether per level), all `TUNE` from `balancing.md`;
  `KnownLevelCurveRule`; `ProgressionSystem` (subscribes to `entity-died` through the state it
  gets from `DefaultSystemPipeline`, awards in its own pass, raises `Health`/`Aether` max, emits
  `level-up`); `Health.baseMax` + `raiseMax`, `Aether.raiseMax`; `StateHasher` hashes progression
  once XP is earned. Aether pools now follow `balancing.md` (100 / 80 / 140) instead of invented
  placeholders; INBOX item updated. Kills only feed it once `DamagePipeline` (PR #34) emits
  `entity-died`. Docs 04, 05 and the Phase 4 plan updated.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 488 passed (488)"; client "Tests 416 passed
  (416)"; "✓ built in 92ms"; "Documentation check passed."
- Pre-PR gate: critic request-changes, 1 blocker (a level-up revived a killer that died the same
  tick: `Health.raiseMax` now never heals the dead) → fixed with tests; should-fixes done
  (`ProgressionLevelInvariant` `progression-level`, pipeline wiring test); nits done (rule uses
  `Object.hasOwn`, 04 table row, 05 `paths`, damage-before-progression comment, INBOX lists the
  progression numbers). Ponytail-review after.
- Next step: push to PR #31; shared/assist XP and potency scaling later.

### 2026-10-16 — Phase 2 / sprint 2.2 — docs/status-effect-rulings — sholtzman + Claude Code

- What was done: the owner's rulings on PR #35's status-effect questions, as a new 2026-10-16
  batch of the decisions log:
  - DEC-40: modifiers multiply, per stack and across statuses (05 §8 `op: 'mul'`).
  - DEC-41: `StatusEffectApplier` and the cache recomputed on change are accepted as design;
    whether the approval covers `09a48a6`'s wider applier is open.
  - DEC-42: stun defaults to 2 s and wobbles aim. Blind's aim wobble makes basic attacks and
    aimed projectiles veer off and usually miss (a miss is not guaranteed), with a white
    vignette that fades over 2–3 s.
  - DEC-38 and DEC-39 are taken elsewhere (skins; the Phase 1 waiver in PR #16). DEC-42's open
    questions are a new `INBOX.md` item.
  - Posted on PR #35: a strict-audit review (request changes, 22:55Z) and the rulings comment
    (01:53Z). The rulings comment was posted without re-fetching the PR. The author's `09a48a6`
    (reply at 23:32Z) had already applied review items 1 and 4, so the comment's instructions on
    those are stale, and the guaranteed miss now lives in `CombatSystem`, not
    `StatusModifierStep`. A correcting comment awaits the owner. The pre-PR critic found this.
    The other fidelity and accuracy fixes it requested are applied to the rows above.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "✓ built in 91ms"; "Documentation
  check passed."
- Next step: PR #35 applies DEC-41's doc updates and DEC-42, and marks questions (1)–(4) of its
  INBOX item `Decision:`; (5) stays open. The owner answers the DEC-42 item.

### 2026-10-17 — Phase 2 sprint 2 / minion docs, PR #33 review — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done (both reviews of PR #33 answered, in an interactive session with the author):
  - Owner decisions from sholtzman's review logged as DEC-38 to DEC-42 (formation, advancing from
    the spawn point, every lane mob spawns in a horde, dev spawns are hordes, Phase 3 scope kept)
    and written into doc 18 (MS-23 to MS-25, §3.2, §3.5, §4, §5).
  - The author's choices: the worst lane is one `LaneAssessment` in `state/` over the game doc's
    terms, with a worked example (MS-9, still open for the owner's sign-off); `fallbackWorstLane`
    is dropped (ties go to the middle lane). The goal seam and horde redirection move to
    `backlog-post-mvp.md`; M4 is now flow fields only. `stop` clears the attack target (MS-26).
    Controllers own target selection (MS-27; `AggroPriorityTargetingStrategy` leaves 04 §4).
    Separation follows 10 §9, with the formation slot added to its priority list.
  - Mechanical: the M-numbers moved from doc 18 to the plan (ADR 0011 rule 4); `legendsPerLane`
    lane assignment without the Rover; `spawn-suppressed` is a `TeamState` counter; ids in string
    order; one lane identifier (`MapLane.id`); `progress` in world units; lane objectives in the
    `WorldMap` structures index; `GuardWithinLeashInvariant` in 15 §3; the PROTO-01 inventory and
    a "no marker remains" done-when; the traceability table maps FR-037/FR-038 to doc 18; the
    Phase 3 plan points to the minion plan and says `structure-destroyed`.
  - Open questions listed in doc 18 §12 and `INBOX.md`: MS-9 weights, horde size and cadence
    (M7, not picked), PROTO-01 part 2.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the critic and ponytail gate on the updated branch; reply to the review comments;
  commit and push when the human asks.

### 2026-10-17 — Phase 2 sprint 2 / minion docs, pre-PR gate — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done:
  - Critic (`architecture-reviewer`) on `d125cad..aa36023`: one blocker (doc 18's pipeline order
    contradicted 10 §9) and minor findings, all fixed: membership pruning timing and the horde
    invariant accepting `removedThisTick`; sizes name FR-037/`hordeSizes`; the middle-lane
    tie-break is an owner question; `lane-objective` ranks last in the 11 §4.3 list; the guard
    leash is measured from the structure in 18 §7 and 15; import paths of `LaneAssessment`, the
    strategy and `match/` callers; 03 §4 listeners, 07 §6 fulfilment and 12 §7 lane id updated;
    interim text out of the doc 18 body; nits. Left open: naming the guard kinds (owner content).
  - Ponytail cuts: doc 18's "Post-MVP extensions" and "Naming" sections and the boss wave's own
    weights removed; open questions are now §10.
  - Critic re-check: approve, no blockers.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the owner answers doc 18 §10 (MS-9 sign-off, horde size and cadence, PROTO-01 part 2); then M1F.

### 2026-10-17 — Phase 2 sprint 2 / merge of phase 2 — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done: merged `origin/phase/2-sprint-2-work` (`8751fff`, PR #28's Sprint 1 audit) into
  this branch. One conflict, in this log: both sides' entries kept, by date (the 2026-10-16 audit
  merge entry sits between this branch's 2026-10-15 and 2026-10-17 entries). `INBOX.md`, the
  decisions log and `docs/README.md` merged cleanly; the incoming DEC-32/DEC-33 do not clash with
  this branch's DEC-38 to DEC-42.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: push the branch so PR #33 shows the merge.

### 2026-10-17 — Minion system M1 refresh — feat/minion-m1-marching (merged docs/minion-system-design, uncommitted) — SamarjitBhogal + Claude Code

- What was done: fast-forwarded this branch to `docs/minion-system-design` (the PR #33 review
  rework), popped the M1 WIP stash (doc conflicts resolved in favour of the reviewed design) and
  brought the code in line with the new doc 18:
  - **Formation (DEC-38):** `content/mobs/formations/ranks.ts`; `PathingSystem` lays out the slots
    around each horde's anchor and `LaneFollowMovementStrategy` steers every mob, leader included,
    to its slot with separation from all neighbours (10 §9). The old leader-follow steering and
    `followDistance` are gone.
  - **Anchor (18 §4):** `progress` is world units from the horde's own gate; `HordeSystem` advances
    it at `marchSpeedFactor` of the slowest member's speed and no longer creates records.
  - **Spawning (DEC-39, DEC-40):** `SpawnSystem` creates members and record in one step, then emits
    the events; the anchor starts at the lane point nearest the spawn point. The unit cap counts
    into `GameState.teams` (`unitsRequested`, `unitsSuppressed`), hashed; the `spawn-suppressed`
    event is removed.
  - **Worst lane (18 §3.3):** `state/LaneAssessment.ts` (`assessLanes`) with the three terms
    (structure terms constant until M2), ties to the middle lane; `systems/worstLane`,
    `WORST_LANE_WEIGHTS` and `GameConfig.match.fallbackWorstLane` are removed.
  - **Order and ids:** pipeline `hordes → movement → pathing → spawn → death → invariants`, pinned
    by a test through the new `SystemPipeline.names`; horde members sort in string order.
  - **Docs:** doc 18 implementation status; plan M1/M2 rows (brains moved to M2) and stand-ins.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 486 passed (486)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: review; commit on the human's request; then the pre-PR gate.

### 2026-10-17 — Minion system M1, pre-PR gate — feat/minion-m1-marching — SamarjitBhogal + Claude Code

- What was done (critic on `e814637..508eea0`, the human's choices on four items):
  - **Blocker fixed:** `LaneFollowMovementStrategy` implements the 04 §4 `MovementStrategy`
    contract (`desiredVelocity(self, ctx): Vec2`, stateless, writes `ctx.out`), selected by the new
    `UnitDefinition.movementStrategy` through `entities/strategies/defaultStrategyRegistry.ts`
    (the shape PR #34 uses, `movement` as its key). `Movement.strategyId` carries the choice from
    spawn. `SpatialHash.forEachNear` became `collectNear` into a caller buffer, and `entities/`
    reaches it through a structural port, not an import of `physics/`.
  - **Deferred removal (03 §4):** `HordeSystem` queues `entity-removed` / `team-changed` ids and
    drops them at the start of its pass.
  - **Minor fixes:** helpers and types out of class files (`utils/compareById`,
    `HordeStore.types`, `LaneRoutes.types`, `SpawnSystem.types`/`.constants`, `PathingSystem.types`);
    the opening wave is content (`OPENING_WAVE`) and spawns read the kind from the definition
    through an injected `SpawnPlan`; a type guard instead of a team cast; `weightClass` in the
    hash; a formation overlap scenario test; doc 18 paths and §3.3 wording, 04 §4 selector name,
    03 and 10 implementation status, plan stand-ins (insert-ordered `SpatialHash`, linear
    separation, no hordes in the snapshot); placeholder stats cite the plan instead of MS-18.
  - **Ponytail:** `spawnHorde` takes the routes instead of checking them again.
  - **INBOX:** the first heavy horde's start (60 s or 240 s), and the `hordeOf` store lookup
    instead of a `hordeId` field, raised as better than the design.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 490 passed (490)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: critic re-check, then open the M1 PR stacked on PR #33.

### 2026-10-17 — Phase 2 sprint 2 / minion docs, DEC renumber — docs/minion-system-design — SamarjitBhogal + Claude Code

- What was done: the owner rulings from the PR #33 review, logged earlier as DEC-38 to DEC-42,
  are renumbered DEC-43 to DEC-47. DEC-38 (Legend skins), DEC-39 (the Phase 1 waiver) and DEC-40
  to DEC-42 (PR #36's status rulings) were already taken. Changed in the decisions log, doc 18
  (MS-23 to MS-25) and the Phase 3 plan; the earlier entries in this log keep the old numbers as
  written.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 466 passed (466)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: merge into `feat/minion-m1-marching`.

### 2026-10-17 — Minion system M2a (brains and perception) — feat/minion-m2a-brains-perception (off feat/minion-m1-marching) — SamarjitBhogal + Claude Code

- What was done:
  - **PR split:** the rest of the minion work is cut into pull requests M2a, M4, M2b, M2c, M3,
    M5a and M5b, with their blockers (minion plan §2; stand-ins are now §3).
  - **DEC renumber:** the PR #33 owner rulings became DEC-43 to DEC-47 on PR #33 and were merged
    into M1 (PR #38) before branching.
  - **Neighbour index:** `SpatialHash` is now 10 §5's counting-sort grid with an exact, ascending
    `queryCircle`; `physics/SpaceIndex` is `state.space` (the `SpaceQuery` port in `state/`),
    rebuilt by the new `SpaceSystem` after `MovementSystem`; `PathingSystem` and the steering
    strategy read it instead of their own grid.
  - **Perception** (`ai/perception/`): `unitsWithin` and `nearest`, filtered by hostility, kind
    and liveness through the re-added `EntityStore.teamOf` / `isAlive` (PR #34's signatures).
  - **Brains and AI:** `content/ai/cadence.ts` (11 §6), the `ControllerId` union in content
    types, a `ControllerBinding` component from `UnitDefinition.controller` / `aiProfile`,
    `state.ai` (`AiState`: brains with their own RNG stream, the deferred queue; hashed), the
    `Controller` contract, an empty controller registry, and `AiSystem` (stagger by id hash,
    budget with deferral) composed first by `Simulation`.
  - **`HordeMembershipConsistentInvariant`** (15 §3), against the store lookup.
  - **`dev-spawn-mobs`** (13 §4, 18 §3.5, DEC-46): its handler resolves the origin (structure,
    `{ lane, t }`, point) to a lane and queues a `HordeRequest` on `state.hordeRequests`;
    `SpawnSystem` fulfils queued requests and scheduled waves through one shape, clipped to the cap.
  - **Docs:** 03 §3 union and status, 10 §12, a new 11 §10 implementation status, 18 status, plan
    §2 table and §3 stand-ins; INBOX question on how a controller writes its memory back.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 507 passed (507)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: review; commit on the human's request; the pre-PR gate; M4 can start in parallel.

### 2026-10-17 — Minion system M2a, pre-PR gate — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `62e8a61..d13bbfa`) approved with
  should-fixes, all applied: `Perception` returns ids in string order and breaks `nearest` ties
  toward the lower id (11 §3, §5), with a test across `entity-9` / `entity-10`; a `StateHasher`
  test covers every brain field and the deferred queue, and an `AiSystem` determinism test
  compares the ask order and the hash of two runs; `SpatialHash.queryCircle` sorts in place
  (no allocation per query); the weight classes have one source (`state/Horde.constants.ts`);
  an unregistered controller fails at `Simulation` construction for shipped content and at
  attach time otherwise; nits (pipeline TSDoc, `PathingSystem.test` no longer imports
  `SpaceSystem`, new `SpaceIndex` and `ControllerBinding` tests, the cadence test checks the
  ticks actually used). Ponytail: the redundant `queryCircle` guard is gone and `nearest` walks
  the query's indexes.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 514 passed (514)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: open the draft PR to `phase/2-sprint-2-work`; M4 is in progress in its worktree.

### 2026-10-17 — Minion system M4 (flow fields) — feat/minion-m4-flow-fields — SamarjitBhogal + Claude Code

- What was done:
  - **Fields:** `map/FlowField` (one lane and team: corridor mask, `Uint16Array` integration,
    `Int8Array` direction, bilinear `directionAt`, `isLineClear`), `map/FlowFieldBuilder` (Dijkstra
    flood fill from the lane's enemy end, octile costs, no corner cutting, an indexed heap, a cell
    budget per call, its own buffers swapped in on completion) and `map/LaneFlowFields` (2 ×
    `numLanes` fields, `markDirty(cells)`, `rebuildDirty(cellBudget)`). The corridor is the band
    around the lane plus the ground inside the team's wall ring out to the gate (18 §3.2). Ties
    break by a team preference order mirrored for Dark, so each lane's two fields are exact mirror
    images; blocked corridor cells beside open ground point back to it (the wall-avoidance stand-in).
  - **Steering:** `LaneFollowMovementStrategy` follows the field while the next `blockedLookAhead`
    (new `HORDE_STEERING` content) of the line to its slot is blocked, through an optional
    `MovementContext.flow` port; `PathingSystem` takes the fields (optional) and rebuilds dirty
    ones each tick; `DefaultSystemPipeline` builds the `WorldMap` and the fields from the map.
  - **Config:** `map.flowFieldCorridorHalfWidth` and `map.flowFieldCellBudget` (`TUNE`), validated;
    the WANDER_SEED_7 replay fixture gains both fields (its hashes are unchanged).
  - **Tests:** field counts, reach and downhill directions, mirror symmetry for 3 and 5 lanes; a
    gate change re-routed within `ceil(cells / budget)` ticks with the old field serving; the
    strategy's switch; hordes routed around a block; every opening horde reaches its enemy end for
    3 and 5 lanes (under 1% of samples on unwalkable ground, about 8% without the fields); hash
    stability on the 5-lane map.
  - **Docs:** doc 18 status, 10 §12, 06 §10, 03 §10 table; plan §2 stand-ins (the polyline-only row
    removed; no dirty trigger and no wall-avoidance term added).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 512 passed (512)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: review; commit on the human's request; then the pre-PR gate (critic, ponytail).

### 2026-10-17 — Minion system M4, pre-PR gate — feat/minion-m4-flow-fields — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `62e8a61..4bf6e7b`) approved; its minor
  findings are fixed: `PathingSystem` builds one movement context per tick and sets each horde's
  `flow` on it (`MovementContext.flow` is now `FlowQuery | null`), the saddle fallback in
  `FlowField.directionAt` computes its cell inline (no allocation on the hot path), and the
  rebuild test asserts the exact queue size after a repeated `markDirty`. `ponytail:` notes now
  name the whole-grid reset in `FlowFieldBuilder.begin`, the `UNREACHED` cost ceiling and the
  wall-pointing stand-in. Not done: the optional DRY helper for the blocking rule.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 512 passed (512)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: draft PR to `phase/2-sprint-2-work`; merge after #33 and #38, then resolve the
  overlap with M2a (#39).

### 2026-10-22 — Phase 2 / sprint 2.2 — feat/status-effects (DEC-40 to DEC-42) — Claudio + Claude Code

- What: applied the owner's rulings on PR #35. DEC-42: `blind` has no hard miss (the
  `attacks-miss` flag, the `CombatSystem` miss branch and the `attack-missed` event are gone;
  blind is content with no flags until the aim wobble lands); `stun` defaults to 2 s (`TUNE`,
  DEC-42). DEC-41: design text updated as asked: 05 §3 and §8 (the applier is the one way in, the
  component recomputes on change; whether the applier's `remove` / `expire` are covered stays
  open, as DEC-41 says), 03 §4 (`status-applied` emitted by `StatusEffectApplier`;
  `attack-missed` row removed), 17 R9 (`reapply`, apply through the
  applier). INBOX item marked `Decision:` (DEC-40 to DEC-42; the open DEC-42 questions are PR #36's
  item). Follow-ups, not built: blind/stun aim wobble (seeded RNG), the client white vignette.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 534 passed (534)"; client "Tests 416 passed
  (416)"; "✓ built in 100ms"; "Documentation check passed."
- Critic: approve, two nits fixed (the applier's remove/expire kept out of the design text as
  DEC-41's open question; a reflowed sentence). Ponytail-review: lean (the delta only deletes).
  Next step: push and reply on #35; merge order stays #34 → #35 → #31.

### 2026-10-22 — Phase 2 / SCRUM-426 — feat/legend-aether (owner review, PR #31) — Claudio + Claude Code

- What: synced with `feat/status-effects` by a plain merge (no force; #34 → #35 → #31 order),
  then applied Sam's review. Content injected: level curves are a catalogue
  (`levelCurveCatalogue.ts`, `loadLevelCurves` shape-checks cap and steps at load), passed to
  `ProgressionSystem`, `KnownLevelCurveRule` and the invariant runner; `Simulation({ levelCurves })`
  can replace them. `Progression` keeps `curveId` (D2 reverted to the design); `Health.baseMax`
  removed (D3 reverted: the raise uses the definition's `baseHealth`). Mob XP is
  `MobDefinition.xpValue` (light minion 20, training dummy 0, O8); `XP_SOURCES` keeps only the
  Legend kill, re-priced 150 + 5 × victim level for cap 50. O3/O4: `raiseMax` raises only the cap;
  the system heals and refills by the raise only while alive. O5: self and ally kills pay nothing
  (teams compared; one check covers both). Every award emits `xp-gained` from one private method;
  `LevelMatchesXpInvariant` (`level-matches-xp`, 15 §3 name) replaces `ProgressionLevelInvariant`
  with the four rules. `KindSet` (`LEGEND_KINDS`, `MOB_KINDS`) keys rules on kind without casts.
  `StateHasher` appends progression at the end, ungated. `Aether.fraction`/`isEmpty` removed (no
  caller). 04 §3 design rows reverted (O2); 04 bullet rewritten; 05 progression note moved into
  one "Implementation status" section (ADR 0011 rule 4). INBOX: income estimate for the cap-50
  curve. TODO(claudiodh) where a dead Legend's award is dropped (respawn, FR-051).
- Tests shown red by breaking the code: O5 (team check removed), O3 heal and O4 no-heal (guard
  removed / inverted), O8 and mob XP (xpValue replaced), `xp-gained` (emit skipped), pipeline
  order (Death before Progression; Combat after Progression), hash rows (each `fields.push`
  removed), curve shape (each check removed), `KnownLevelCurveRule` (injected `has` forced true;
  keyed on field instead of kind), `PositiveAetherRule` (keyed on field), `LevelScalingRule`
  (filter removed), `raiseMax` cap only (heal added back), Legend `curveId` (wrong id). The
  no-attacker guard's break is a type error (`Award.killerId` is an `EntityId`), not a test.
- Gate: ponytail-review: no cuts (the invariant's level recompute is independent on purpose).
  Critic: request-changes, no code blockers; 4 should-fix → fixed red-first: the invariant runner
  takes the curves (no content default in `diagnostics/`); `loadDefaultContent(tickRate, curves)`
  validates Legends against the injected curves; `GameState.xpAwardsThisTick()` records every
  award of the tick, so the 512-event ring buffer can't hide one; rule 4 tested for self and ally
  awards apart (each condition's removal now fails its own test). Nits taken: the definition
  lookup hoisted out of the level loop; INBOX notes the cap-10 boss levels. Nits left: an ally
  award by a recipient already removed this tick is not flagged (the event has no recipient team,
  Sam's payload); the kind lists are not checked for exhaustiveness. The PR body carries the
  O1–O8 list, the D-table and the break-per-test table.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 585 passed (585)"; client "Tests 416 passed
  (416)"; "Documentation check passed."
- Next step: Sam re-reviews #31 after #34 and #35; Samarjit's medium/heavy minions need `xpValue`
  (45 / 120) whichever merges second.

### 2026-10-22 — Phase 4 (early, O7) / sprint 4.4 — feat/weapons — Claudio + Claude Code

- What: first weapon slice (SCRUM-183 / SCRUM-287, 05 §10). `content/weapons/`
  (`WeaponDefinition`, empty `WEAPONS` catalogue, `loadWeapons` with seconds→ticks via `TickRate`
  and validation at load); `LegendDefinition.defaultLoadout.primaryWeaponId` +
  `KnownWeaponRule`; `EntityFactory` and `Simulation({ weapons })` inject the weapon source;
  `Legend.basicAttack` builds `Combat` from the weapon (`Combat.weaponId`); `MeleeAttackStrategy`
  names the weapon in the `DamageSource` (mobs name their own definition). No weapon numbers
  shipped: owner questions in INBOX. Answers Sam's Discord ask (dealer = entity + weapon; damage
  changes with the weapon on the same class).
- Tests shown red by breaking the code: interval conversion, no attacks, each non-positive
  field, kebab id, `uniqueTo` outside `allowedClasses` (loader checks removed); unknown weapon
  (`KnownWeaponRule` forced true); rule listing (rule unregistered); `Combat.weaponId` (default
  changed); Legend equips / throws without a source (override bypassed); factory forwarding
  (spread removed); `Simulation` wiring (weapon source not passed); weapon and mob source names
  (`definitionId` reverted / replaced).
- Gate: ponytail-review 1 cut (reuse `KEBAB_CASE`). Critic: request-changes, 1 blocker (a double
  cast in `SpawnContextReader.weapons`) → replaced by a type guard; 1 should-fix (a weapon with no
  attacks left a Legend without `Combat`) → `Legend` now throws; both red first. Nits kept: the
  factory test's `as FactoryEntity` copies the existing pattern; `WeaponSource` / `loadWeapons`
  stay off `src/index.ts` until the client needs them.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 557 passed (557)"; client "Tests 416 passed
  (416)"; "✓ built in 94ms"; "Documentation check passed."
- Next step: the owner's answers in INBOX (weapon numbers, default weapons), then the shipped
  weapons; open the PR to `phase/2-sprint-2-work` once #34 and #35 are merged.

### 2026-10-24 — Phase 2 / sprint 2.2 — docs/status-effect-rulings (merge of phase 2) — sholtzman + Claude Code

- What was done: merged `origin/phase/2-sprint-2-work` (`00fee93`, PRs #33, #35 and #31) into
  this branch to clear PR #36's conflict. Two conflicts, both sides kept: the decisions log holds
  both 2026-10-16 batches, PR #33's DEC-43 to DEC-47 above this branch's DEC-40 to DEC-42 (newest
  numbers first), with `last-reviewed` at the later 2026-10-17; this log keeps phase 2's entries
  and appends this branch's. `INBOX.md` merged cleanly. Against the phase branch the merge only
  adds this branch's lines. It also gives the DEC-40 to DEC-42 references already on the phase
  branch (05, 03, 17, `stun.ts`, `blind.ts`, tests) the log rows they cite.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 200ms"; "Documentation
  check passed."
- Next step: quick `/pr-review`, then merge PR #36 into `phase/2-sprint-2-work`.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, foundation — feat/hud-and-character-select — sholtzman + Claude Code

- What was done: the foundation for the owner's three Figma frames (Pre-Game Class Selection
  62:125 with its alternate 62:70, Pre-Game Sub-Class Selection 58:271, HUD Draft 62:231), built
  by gated agent packages from the master plan (decisions DEC-48…DEC-55):
  - Core: Legionnaire as the warrior display name, the display-only Legend family (Catalyst,
    Oracle, Necromancer; Velite, Centurion, Praetorian; Colossus, Juggernaut) with mirrored Magus
    Legend names per team, map-feature display names and `loadDisplayContent()`.
  - Assets: the owner's Figma art exported on a scratch page (originals verified unchanged),
    lossless WebP renditions, Cinzel (OFL) and Phosphor (MIT) with licences, behind a minimal
    `data/resources` `ResourceController` and `AssetManifest` (asset groups boot, selection,
    selection-primary, selection-alternate, match).
  - Bridge and content: HUD and catalogue contracts, events, slices, selectors, the core-backed
    display catalogue (placeholder catalogue retired), the `effectsRenderer` and `contrastMode`
    data switches, tokens (Figma-exact set and an accessibility-minimums set) and strings.
  - Lifecycle (audit AS-1): `SessionController` owns the `Match` (DEC-50). The world is prepared
    in `match-loading`; the `Match` is created only when the match viewport attaches and is
    destroyed on leaving `match`. Nothing builds a map, Simulation, game loop or rAF before
    `match` (the game loop no longer runs during class selection). `MatchBridge` publishes what
    the simulation has; the minimap draws in the HUD ring through `Renderer.clipToEllipse`.
  - Screens are not built yet: `App.tsx` still shows `PlaceholderScreen` (WP-F F2 registers the
    real screens after the selection and HUD packages).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 487 passed (487)"; client "Tests 735 passed (735)", statements 96% (base 89.19%);
  "✓ built in 155ms"; "Documentation check passed."
- Next step: the selection screens (WP-SEL-SHARED, WP-LEGEND, WP-CLASS) and the HUD (WP-HUD) in
  parallel local sub-branches with the pixel audit against the Figma, then WP-F F2 integration
  and the final audit.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the match screen and HUD of Figma 62:231 (package WP-HUD), not yet registered in
  `App.tsx` (WP-F F2 does that):
  - `ui/screens/MatchScreen`: the viewport under a HUD section (`--hud-u` = one Figma px, nine
    regions in the Figma's paint order) and the pause overlay beside both; the viewport and the
    HUD are `inert` while an overlay is open. `PauseOverlay` autofocuses Resume, focuses the
    dialog for the settings view and returns focus to the element the pause key captured.
  - `ui/hud/`: segmented health, aether, ultimate and weapon bars, the level badge (XP ring =
    XP within the level, emblem from the class kit, total level), the ability and gadget slots
    with the owner's slot meanings (OD-9: gold glow = ready, red fill from the bottom = remaining
    cooldown, a key glyph on every slot), charge boxes, structure strips bound by identity,
    objectives with an allegiance flag, the clock, the crystal and the minimap ring. A `null`
    value draws the "no data yet" hatch and is an image named "No data yet".
  - Bridge selectors `selectHudKit`, `selectHudSlotView`, `selectStructureStrip`,
    `selectObjectives`, `selectMatchClockText`; `HudSide`; the Figma fixture's slots follow OD-9.
- Checks run: `npm run check` → `EXIT=0` (quoted in the WP-HUD report); pixel audit of the
  `hud-draft` harness scenario against `hud.figma.png`: 64 match, 44 identical, 4 masked, 27
  differ (Cinzel text rasterisation, the 15 px numerals 1 px high, sub-pixel edges of the charge
  boxes and the XP ring).
- Next step: the orchestrator's gate and the HUD-vs-Figma critic; WP-F F2 registers
  `MatchScreen` in `App.tsx`.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD fix round 1 — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the named leaves `ui/hud/HealthBar` and `ui/hud/AetherBar` (OD-19(b): each one
  line over `ResourceBar`, passing `className` through), each with a server-render test (Figma
  value 1850 / 4700, "—" and the "No data yet" image before the first publish, no shield
  overlay); `MatchScreen` renders them instead of `ResourceBar` directly (the aether placement
  class is unchanged).
- Checks run: `npm run check` → `EXIT=0` (client 159 files, 860 tests; core 85 files, 487 tests).
- Next step: the orchestrator's gate re-check; the T-HUD-20 objective-letter fallback waits for
  the orchestrator's decision; the visual audit loop on `hud-draft`.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD visual fix round 1 — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the two fixable defects of the WP-HUD raster audit, round 1.
  - `ResourceBar.module.css`: the health and aether numeral box sits 1 `--hud-u` below the
    Figma's top 2 through a named, commented local knob (`--value-baseline-nudge: 1`). Chrome
    rounds Cinzel 15's ascent and descent and puts the baseline about 0.8 px above Figma's, so the
    numerals were 1 px high; tops of 2.5 and 2.8 render like 2. This is a per-leaf baseline offset
    found by the audit: OD-18 outranks the plan's "no knob tuned during the audit" (§11.4 step 7,
    I-88) for this leaf. It is a `top`, not a `translate` (I-45).
  - `ChargePips`: each box stroke is drawn on the edges the Figma render shows, which sit on a
    1/8 px grid (`PIP_GEOMETRY.edgeStepsPerPx`); the fills, widths and viewBox keep the node
    geometry. A `normalised` change of at most 0.063 px that needs a CD row (CD-17 type) in the
    register (reference doc 15), which WP-DOCS owns.
- Checks run: `npm run check` → `EXIT=0` (client 159 files, 863 tests; core 85 files, 487
  tests). Harness `hud-draft` re-shot: health-value and aether-value now shift 0 (OD-18 /
  OD-21(d) floor), the charge boxes match; byte-identical to the auditor's combined probe.
- Next step: WP-DOCS registers the charge-box CD row and records the numeral baseline knob; the
  re-audit of `hud-draft`.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD visual fix round 2 — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: two of the three defects of the WP-HUD raster audit, round 2.
  - `LevelBadge.module.css`: the XP glow draws only the fill's shadow, as Figma does. A
    drop-shadow filter also paints the copy it shades, and the copy's anti-aliased edge showed
    through the r 80.5 mask and tinted the stroke's outer edge. The copy now sits
    `--xp-glow-shift` (whole px, at least 400 Figma px) left of its place, outside the masked
    wrapper, and the shadow is offset back by the same shift. The 80.25 fill clip stays.
  - `SegmentedBar.module.css`: the health and aether marker → rest step gets three stops at a
    quarter, half and three quarters, each the straight-alpha mix Figma draws (relative colour
    from the rest token towards the white marker, so the minimums set follows); the gradient
    names `in srgb` so those stops keep the legacy interpolation space. The cream bars get the
    premultiplied points of their own ramp, so they render unchanged (byte-identical in the
    harness, both colour sets).
  - Not done here: the HUD key-label centre needs `KeyGlyph.module.css` (WP-F) changed, which is
    not additive; it is routed to WP-F as a CCR.
- Checks run: `npm run check` (result quoted in the WP-HUD report). Harness `hud-draft` re-shot:
  xp-ring 4.17 %, xp-ring-inner 4.54 %, level-icon 4.43 % (official mask), all MATCH under the
  CD-25 information mask; health marker zone 0 px over dE 2.3, aether 16. The 1280 × 720, dark,
  green, minimums and minimums-peak scenarios change only on the ring edge and the marker
  columns; null and live-no-data are byte-identical; the CSS path equals `hud-draft`.
- Next step: WP-F applies or rejects the KeyGlyph CCR; the re-audit of `hud-draft`.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD key-label centre (KeyGlyph CCR applied) — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the HUD key-label defect of the WP-HUD audits (rounds 2 and 3), on the
  orchestrator's instruction to apply the open CCR to `KeyGlyph.module.css` (WP-F file).
  - `.hud` padding is `calc(1 * var(--hud-u)) calc(2 * var(--hud-u)) 0 calc(3 * var(--hud-u))`,
    so the content centre sits on the Figma text node 65:668 (+13, +13 of the 25 × 25 box). The
    digits were about 1 px high and 0.6 px left.
  - The CCR said to check the change against OD-21(f) (key-cap overflow). With the padding alone
    the 23-unit line box overflows the 22-unit content box (scroll 23 × 24, client 23 × 23), so
    the line height is now `calc(22 * var(--hud-u))`: the line box fills the content box (FID-17).
    At 1920 × 1080 (DPR 1 and 2) this renders byte-identical to the padding alone; at 1280 × 720
    it also centres the digits vertically (padding alone left them about 0.5–0.9 px high).
  - `KeyGlyph.test.tsx`: a test of the `.hud` rule (box, stroke, padding, line height). It
    failed before the CSS change.
- Checks run: `npm run check` (result quoted in the WP-HUD report). Harness, every scenario
  before and after: only pixels inside the six HUD key boxes change; key-label rows ult / 1 / 2 /
  3 are 4.81 / 3.69 / 5.77 / 4.17 % (were 8.01 / 5.13 / 10.26 / 9.46), shift 0, ink box 0, glyph
  centroids within 0.17 px of Figma's (OD-18 floor). The CSS path still equals the raster path.
  The text lists are unchanged.
- Next step: the re-audit of `hud-draft`; WP-F confirms the change to its file.

### 2026-10-18 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD OD-9 docs record — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the HUD-vs-Figma critic's one finding, OD-9 not yet recorded in the docs. Docs
  only; no code changed.
  - Reference 15 §3: register row CD-28 (`fill-in`): the red vertical fill is the on-cooldown
    look, cut from the bottom to `cooldownRemainingTicks / cooldownTicks`; the gold glow is the
    ready look; the fill's direction is a default for the owner to confirm (HC-C1).
  - Architecture 13 §10 (Implementation status): the `AbilityBar` cooldown sweep of §3 is that
    vertical fill, with a link to CD-28. §3's design text is unchanged.
  - Architecture 05 §15 `PlayerSnapshot` sketch: `xp` is the XP earned inside the current level
    (resets on level-up), `xpToNext` the XP the current level needs to reach the next.
  - `last-reviewed` 2026-10-18 on all three; `INBOX.md` HC-C1 gains one sentence naming CD-28.
- Checks run: `npm run check` (result quoted in the WP-HUD report). Harness `hud-draft` re-shot
  and compared with the previous shot and the Figma reference.
- Next step: the PR's deviation table lists the vertical fill as acceptable (owner design).

### 2026-10-19 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD XP-ring edges and glow (CSS-quality audit) — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the two fixable XP-ring defects of the WP-HUD CSS-quality audit (65:653).
  - `LevelBadge.module.css`, arc edges: the conic gradient uses the Figma's own edge geometry
    as soft ramps. It starts at −1.05° with a 0.69° fade-in, has the orange stop at
    p × 174° + 1.05°, and fades out over 0.75° centred on p × 360°. The hard `transparent 0`
    stop is gone, because Chrome draws conic hard stops aliased (the end was a staircase and the
    start 1.4 px late). The fade-in narrows to the gap left before a full turn
    (`min(0.69deg, (1 − p) × 360deg)`), so p = 1 closes with no notch. With no XP (p = 0),
    `LevelBadge` sets `data-xp-arc="none"` and the fill and glow copy draw no arc; the edge ramps
    alone would leave a 1–2 px sliver at 12 o'clock.
  - `LevelBadge.module.css`, glow: the drop-shadow σ is now `calc(4 * var(--hud-u))`, a tuning
    value with a comment: Figma's blur 10 is nominally σ 5 but measures as σ 4 here, the same
    finding as `SLOT_GLOW_SIGMA`.
  - `LevelBadge.test.tsx`: the existing exact pin of the drop-shadow string now says
    `calc(4 * …)` (still exact). Three new tests cover the gradient stops with no hard stop, p = 0
    (`data-xp-arc="none"` and the `background: none` rule) and p = 1 (no attribute, and the
    fade-in and fade-out stops that close the ring).
- Checks run: `npm run check` (result quoted in the WP-HUD report). Harness `hud-draft`, raster
  and CSS paths, re-shot. The two paths are still byte-identical to each other, because the HUD
  does not depend on the renderer. The shot is byte-identical to the auditor's combined probe.
  Only the badge box changed: 132 of 139 rows are identical, and xp-ring, -outer and -fill moved
  from 4.17 to 3.60 %. Arc-edge zone: 36 px over 2.3 before, 13 after. Glow bands r 81–93:
  dL* −0.28 to +0.33, with 0 px over 2.3. In harness scenarios at p = 0, 1 and 0.998, the ring
  is empty at p = 0, closes with no dip at 12 o'clock at p = 1, and shows a closing gap at 0.998.
- Next step: the re-audit of `hud-draft` on both paths. The stroke edge (r 79–81) and the level
  number stay open, as the audit found.

### 2026-10-23 — Phase 2 / Track B (S1 carry-over) / HUD and character select, WP-HUD frame 8:2 and CD-25 dispositions — feat/hud-charselect-hud — sholtzman + Claude Code

- What was done: the HUD-vs-Figma critic's two docs findings. Docs only; no code changed.
  - Reference 15 §1: frame 8:2's role reads "deleted by the owner 2026-10-18 (OD-9); 62:231 is
    the only HUD frame" (the Figma no longer has the node).
  - Reference 15 §3, CD-25: the status reads "registered (OD-3, 2026-10-18); mask pending owner
    sign-off (HC-C1)"; the row states the measurement's outcome instead of its condition, and
    points to HC-S4. The level-number mask is still not applied: it waits for the owner.
  - `INBOX.md`: HC-C1 asks the owner to sign off CD-25 and its mask; HC-Q2 (2) asks how an
    uncharged ultimate looks, with CD-28's default, and no longer cites 8:2; HC-Q2 (5) is marked
    answered by OD-9 (CD-28); new HC-S4 records the hybrid grain field ("option A") as a
    better-than-design candidate, not built.
  - `last-reviewed` 2026-10-23 on reference 15.
- Checks run: `npm run check` (result quoted in the WP-HUD report). The harness could not re-shoot
  `hud-draft`: its sources and the shot and diff tools are gone from the scratch space. Every
  file outside `docs/` and `INBOX.md` hashes the same before and after this edit, so the HUD
  render is unchanged; the region numbers were re-measured on the last shot of that code.
- Next step: the owner signs CD-25 (then the mask is applied) or picks HC-S4.

### 2026-10-24 — Phase 2 / Track B (S1 carry-over) / HUD and character select, final visual audit (stream C) — fix/hud-charselect-visual — sholtzman + Claude Code

- What was done (recorded by stream B from stream C's report): the final pixel audit of 62:125,
  62:70, 58:271 and 62:231 against the Figma as refreshed on 2026-10-24, on the Figma-raster
  path, until a round changed nothing; every remaining difference has a ruling (register CD-29 to
  CD-35). Fixes: the measured blur for the label and countdown glows (OD-27; 32 regions better,
  none worse); the picked Legend title centred on the owner's renamed 55:257 box; the battle axe
  with the owner's Noise grain, extracted from his own frame (OD-28, register CD-37). Also the CSS
  effects path measured once for information, a live-content layout review on both teams and at
  1280 × 720, and the HUD's slot meanings re-checked against OD-9.
- Checks run: `npm run check` before the commits, `EXIT=0`: core 85 files, 487 tests; client 199
  files, 1208 tests, statements 95.38 %; docs check passed (log in the stream's working folder).
- Next step: the owner signs CD-25's mask (HC-C1); docs that quote the match budget use the new
  totals (141,646 / 359,902 B, OD-29 (d)).

### 2026-10-24 — Phase 2 / Track B (S1 carry-over) / HUD and character select, docs for the owner's sign-off (stream B) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only; no code changed):
  - Architecture, append-only (OD-26): one Implementation-status note each in 01 (new §8), 02 (new
    §12), 05 (new §18), 06 §10, 13 §10, 14 §14 and 17 (new §12), and three paragraphs citing
    DEC-50 and DEC-52 to DEC-55 in 13 §2, §7 and §9. Two 13 §10 sentences wait for the merged live
    probe (`⟨PENDING-A⟩`).
  - Every change to existing design text is an unapplied patch with the owner's edit table (T-01
    to T-79, plus A-1 and A-2 merged earlier), inlined in `INBOX.md` HC-T1.
  - Reference 15: a `floor` kind; CD-26 records the frame's own Oracle/Cantor inconsistency and the
    panel-subtitle mask; new rows CD-29 to CD-37 (rendering floors with every number from the final
    audit in §4, fit-to-width titles, the battle-axe extraction).
  - New `docs/plan/ui-enhancements-plan.md` (UE-01 to UE-12, each a data-selectable variant with
    the Figma original kept live) with its task line in Phase 6, sprint 6.3.
  - `INBOX.md`: HC-T1, HC-B1 (reconciled) and HC-C1 rewritten; HC-Q15 with the measured sizes;
    new HC-S5; the owner's playtest of 2026-10-24 recorded in Done.
  - Ids re-checked after `git fetch` across 39 remote refs and the open PRs: DEC-48…55, OQ-63…70,
    FR-119, ADR 0018 and the CD, HC and UE ids are unique. An independent fact-check found 19
    imprecisions; all are fixed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 487 passed (487)"; client "Tests 1207 passed (1207)", statements 95.38 %; "✓ built";
  "Checked 113 Markdown files under docs/." and "Documentation check passed.".
- Next step: after the merge and the upstream sync, replace the `⟨PENDING-A⟩` sentences with the
  live-probe result and regenerate the patch on the merged tree; the owner answers HC-T1, HC-B1,
  HC-C1, HC-Q1 (5) and HC-S5.

### 2026-10-24 — Phase 2 / Track B (S1 carry-over) / HUD and character select, screen registration, live probe and upstream sync — feat/hud-and-character-select — sholtzman + Claude Code

- What was done (recorded by stream B from the coordinating session's results):
  - `ui/App.tsx` registers `CharacterSelectScreen` and `MatchScreen` in `PHASE_SCREENS`
    (`5c0f7da`). Only `MatchScreen` renders the viewport; `PlaceholderScreen` no longer shows it.
    The App test that pins this failed first against the old App (5 phases showed a viewport).
    Eight unused tokens this branch had added were removed, each grepped first.
  - A live probe of the built app passed all ten criteria in development and production builds:
    no canvas and no animation frame before the match, the world prepared only in
    `match-loading`, the loop running in the match and stopped after Leave match, the
    keyboard-only flow, Esc and C left to the page on the selection screens, no page errors, and
    the `Match` created only in the match. Long frames during character select are judged on the
    production build (OD-30): none in seven runs.
  - `useFitFontSize` measures after layout through a one-shot `ResizeObserver` and applies the
    fit with `flushSync`; its new tests failed first. Residual risk: the class-to-Legend step is
    not measurably cheaper, so a slower machine may still stutter there.
  - Merged `origin/phase/2-sprint-2-work` (34 commits: PRs #31, #33, #34, #35, #36, #37, #41) as
    `5755dfe`.
  - Evidence: the probe records are outside the repository (`eternalus-agent-work/hud-charselect/`
    `wf7/probe-r2/`, `results/f2.json`).
- Checks run: after F2, `npm run check` → `EXIT=0` (core 487 tests; client 1219 tests); after the
  sync, `npm run check` → `EXIT=0`: core "Test Files 112 passed (112)", "Tests 606 passed (606)";
  client "Test Files 199 passed (199)", "Tests 1220 passed (1220)", statements 95.36 %;
  "Checked 116 Markdown files under docs/." "Documentation check passed."
- Next step: the owner's sign-offs (INBOX HC-T1, HC-B1, HC-C1, HC-Q1 (5)).

### 2026-10-24 — Phase 2 / Track B (S1 carry-over) / HUD and character select, docs follow-up after the sync (stream B) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only):
  - Architecture 13 §10: the two placeholder sentences now record the screen registration and
    the live check, with its residual risk and where the evidence is. 05 §18 records that the
    HUD's aether, level and XP stay `null` after the sync, because core's entity snapshot carries
    only health (INBOX HC-F6 gains a line).
  - Reference 15: Select Class's label glow is an open residual for the owner, not a floor
    (CD-30); CD-21 now gives its fifteen `minimums` tokens and the thirteen pairs' ratios in both
    sets (new §5, computed as `tokenContrast.test.ts` computes them); a new appendix lists the
    build rulings OD-1 to OD-30 that the docs cite. INBOX HC-C1 matches.
  - The unapplied design-text patch was regenerated on the synced tree (79 edits, only line
    numbers moved) and the HC-T1 table updated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 606 passed (606)"; client "Tests 1220 passed (1220)", statements 95.36 %; "✓ built";
  "Checked 116 Markdown files under docs/." "Documentation check passed."
- Next step: the pre-PR critic on the merged branch, then the owner's sign-offs.

### 2026-10-24 — Phase 2 / Track B (S1 carry-over) / HUD and character select, docs for the pre-PR critic's run 1 (stream B) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only):
  - Architecture 13: the three paragraphs citing the owner's decisions (§2 DEC-50, §7 the display
    switches, §9 the variants) moved from the design text into the §10 note until he approves
    their wording, because §2's table still described the old lifetime (critic S5). §10 now also
    records the missing shield segments (N17), a re-attach restarting at tick 0 (N21), the minimap
    inside the HUD ring (N23), the fixed slots and the unbuilt default-action prompt (N25), the
    frame-only minimap panel (N26) and the plan entry for each deferred HUD piece (N29).
    Architecture 14 §14: a failed asset is warned about, not raised as a typed error.
  - Reference 15's appendix defines every cited ruling part (OD-11a to OD-29d) and OD-31 to
    OD-33; every OD id cited in the repository resolves there.
  - `INBOX.md` HC-B1 adds the critic's BD1, BD2 and NF1 to NF5, merged with the existing rows.
    HC-T1 lists rows T-01 to T-99: T-86 to T-90 for the critic's items, and T-91 to T-99 for ADR
    0018's own amendments, which apply only if the owner accepts it.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 606 passed (606)"; client "Tests 1220 passed (1220)", statements 95.36 %; "✓ built";
  "Checked 116 Markdown files under docs/." "Documentation check passed."
- Next step: the working ids that resolve nowhere in the repository (the DV rows and the work
  package names) wait for a ruling; then the critic's second run.

### 2026-10-25 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the pre-PR critic's rework round (lanes A and B) — feat/hud-and-character-select — sholtzman + Claude Code

- What was done (code; recorded by stream B from the orchestrator's facts and the lane reports):
  - Lane A, `fix/hud-charselect-critic-a`, 20 commits for the critic's S1, S2, N4, N5, NF3, S4,
    N9, N6, N7 and NF4: `loadDisplayContent()` takes injectable catalogues and both its
    validations are tested; the locked fourth card, the Magus's alternate-layout description and
    the team names are core display content; `main.tsx` injects the catalogue's known asset ids,
    so `game/content/` reads no `data/` module; each placed image declares its draw box on its
    manifest entry, published with the URLs, replacing five `ui/` tables (the HUD weapon art
    included); the character-select shell is split into its own files and hooks; both card rows
    share one tested focus helper, and Back returns focus to View Details in the alternate layout.
  - Lane B, `fix/hud-charselect-critic-b`, 15 commits for N10 to N16, N2, N3 and N22: derived
    selectors moved to `bridge/selectors/`; companion files renamed after their owners;
    `classNames` moved to `ui/components/`; the glow buttons' plate boxes moved into their skin
    rules; oversized files and functions split; sibling tests for `useAssetUrl`, `useStageScale`,
    `FakeViewportCanvas` and `GameCanvasChrome`; a recording `FakeSessionContext` replaces
    `spyContext`; the bridge re-exports core's `PlayableTeam` and `Team`; three constructors
    gained TSDoc. `GameCanvasChrome`'s CSS stays in `GameCanvas.module.css` (a PR note).
  - Merged into `feat/hud-and-character-select` as `751a057` (lane A), `e260398` (lane B) and
    `f529a90` (with the docs round 4b56fc6). Conflicts: `testSessionDeps.ts` and
    `FakeSessionContext` (lane B's recording fake, reading lane A's `shippedCatalogue()`), the
    `WeaponPanel.tsx` imports, and `boxes: {}` added to lane B's three tests that dispatch
    `groupUrlsChanged`.
  - Not in this round: N1 (the test fixtures still live in `bridge/`) and S3 (a separate code
    sweep of the working ids cited in code). Open gap: the one-line hook wiring
    `rovingKeyDown(actions.move)` is untested; the helper is tested.
  - Reports: `eternalus-agent-work/hud-charselect/critic/rework1/` (A1 to A4, B1 to B3), outside
    the repository. The pixel re-shoot of the merged tree was still running when this entry was
    written.
- Checks run (merged tree, as reported by the orchestrator): `npm run check` → `EXIT=0`; core
  "Tests 615 passed (615)"; client "Tests 1305 passed (1305)", statements 95.99 %.
- Next step: the pixel re-shoot result, the code sweep (S3), then the critic's second run.

### 2026-10-25 — Phase 2 / Track B (S1 carry-over) / HUD and character select, ADR 0018 accepted as corrected, the PR register and doc drift (stream B, round B6) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only):
  - The owner accepted ADR 0018 on 2026-10-24 and corrected it on 2026-10-25 (DEC-56, his words
    quoted in the decisions log): sub-classes (Legends) are MVP, and the pick ships first as setup
    data. ADR 0018 is rewritten to match, retitled "Sub-classes (Legends) are MVP" (the file keeps
    its name) and accepted. Applied, revised to match: ADR 0006's Status line; FR-057 keeps only
    mid-match class switching, and the new FR-119 (MVP) covers sub-classes and names the content
    files instead of copying the roster; architecture 04 §9 (heading too), 17 R2 and the
    architecture README's D11 row; the phase 2 and phase 4 plan items. HC-Q1 (5) is answered;
    HC-Q17 asks which phase builds sub-class gameplay. DEC-56, FR-119 and HC-Q17 were checked
    free on every local and remote ref after a fetch.
  - The unapplied patch (INBOX HC-T1) now has 89 rows: the applied ones left it, T-100 to T-102
    carry ADR 0018's id wording to `AGENTS.md`, 04 §10 and 17 R26 for the owner, and T-64, T-73
    and T-78 now say sub-classes are MVP.
  - New `docs/changelog/pr-feat-hud-and-character-select.md` (build ruling OD-35): the plan's
    deviation table DV-01 to DV-138 with final DEC numbers, the applied ADR 0018 rows, and one
    line for each working id the branch cites (249 ids, drafted from the plan's sources by two
    subagents and reviewed; 14 render-log lines are marked as restated from the asset sources,
    because that log was not recovered). A resolver script found a definition in the repository
    for every id cited on the branch's added lines (849 ids, 0 unresolved).
  - Status notes match the merged code: 02 §12 (`loadDisplayContent()` also returns the locked
    cards and the team names, with optional catalogues; `main.tsx` injects the catalogue's asset
    ids), 13 §10 and 14 §14 (draw boxes on manifest entries and in `asset-urls`), 17 §12 (the
    display names are core content, named by file).
  - Reference 15's appendix gains OD-34 to OD-36.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 615 passed (615)"; client "Tests 1305 passed (1305)", statements 95.99 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed."
- Next step: the roster audit (B7), the owner's sign-offs (HC-T1, HC-B1, HC-C1, HC-Q17), the
  code sweep and the critic's second run.

### 2026-10-25 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the roster rows, the staff fill-in and the PR register's index (stream B, round B7) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only; the branch was first fast-forwarded to the task branch's `dfe56a0`,
  the code sweep, which touches no docs):
  - Reference 15: CD-38 registers the Magus staff in the HUD's weapon panel as a `fill-in`
    (centred at its native size in the weapon art's layout box; no Figma original exists), and the
    appendix gains OD-37, which supersedes OD-8's "stays unused" for that slot only. INBOX HC-C1
    lists CD-38.
  - The unapplied patch (INBOX HC-T1) has 95 rows. The rows that copied a display name, a title or
    a Legend name now cite DEC-48, DEC-49 or DEC-56 and point to the content files; T-65 replaces
    reference 01's eight sub-class rows with one pointer row (T-66 to T-72 merged into it). New rows
    T-103 to T-115 carry DEC-56 into reference 01, reference 10, the glossary, the naming and
    more-abilities suggestions and the post-MVP backlog, for one sign-off. HC-T1 flags T-93a, the
    applied FR-057 acceptance sentence, as agent-written. HC-Q16 points to the content file.
  - The PR register (`docs/changelog/pr-feat-hud-and-character-select.md`) names the round-4
    critic of R4-08, defines the streams, the lanes, the rounds B1 to B8 and the merged rows T-66
    to T-72, and follows the code sweep (the fixtures in `bridge/__fixtures__/`). The resolver
    found a definition in the repository for every id cited on the branch's added lines (869 ids,
    0 unresolved, on `dfe56a0` plus this round).
  - `docs/changelog/README.md` lists the register. The index still lacks the earlier PR records
    (`pr-feat-sim-kernel.md`, `pr-feat-session-shell-home.md`, `pr-feat-settings-keybindings.md`,
    `pr-feat-minion-follow-prototype.md`); they are not backfilled here.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 615 passed (615)"; client "Tests 1305 passed (1305)", statements 95.99 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed."
- Next step: the roster audit's list of docs (B8), then the owner's sign-offs.

### 2026-10-25 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the roster audit's doc items (stream B, round B8) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only; the roster rename-friction audit and its rulings are build ruling
  OD-38, and the code fixes are a separate round):
  - The unapplied patch (INBOX HC-T1) has 122 rows. New rows T-116 to T-135 remove the remaining
    copies of class names and "post-MVP sub-classes" from the requirements, architecture 04, 05,
    17 and 18, the phase 4 plan, the backlog, reference 10 and 11, the glossary and the reference
    README, each pointing to the content files; four are optional, and T-125 (architecture 18) is
    addressed to its owner, SamarjitBhogal. T-136 to T-142 and the revised T-100 to T-102 change
    "never renamed once used" to "never renamed once a save or a release stores it"; their
    wording waits for the owner's answer to HC-Q18 (4). T-77's term is now "Flying", and T-101
    no longer quotes a stale display name. Two stale texts of the owner's are flagged in HC-T1,
    not edited (CP-13's "Why" line and phase 4's exit criterion 3).
  - Reference 15: the shipped side of the Figma's renamed Legends (§1, CD-13, CD-14, CD-26) now
    points to `packages/core/src/content/legends/specs/`; the Figma's own strings stay. The
    appendix gains OD-38.
  - INBOX: HC-F2 cites ADR 0018 point 5 (the id stays the owner's question); new HC-Q18 asks four
    decisions with recommendations (the art-id prefix guard, class id versus entity kind,
    self-naming prose, how far id permanence reaches) and notes the provenance strings and the
    asset rename.
  - The resolver found a definition in the repository for every id cited on the branch's added
    lines (900 ids, 0 unresolved).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 615 passed (615)"; client "Tests 1305 passed (1305)", statements 95.99 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed."
- Next step: the code fixes' round and its progress entry, then the owner's sign-offs (HC-T1,
  HC-Q17, HC-Q18).

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the roster audit's code fixes (lane B, OD-38) — feat/hud-and-character-select — sholtzman + Claude Code

- What was done (code; recorded by stream B from the orchestrator's facts and the proof in
  `eternalus-agent-work/hud-charselect/roster-audit/fixes/`, outside the repository; the audit's
  items P1 to P11 are defined in `docs/changelog/pr-feat-hud-and-character-select.md`):
  - Lane B, `fix/hud-charselect-critic-b`, 12 commits (`f23ce76`, `51b4e61`, `59c7bdc`,
    `c1671e0`, `b4637d5`, `1cc5568`, `d0be63f`, `84cf26c`, `eed8002`, `6703db0`, `cbdcb27`,
    `f896faf`), merged together with round B8 (`0b85863`) into `feat/hud-and-character-select`
    as `fcc7c85`.
  - P1: the Results screen's "X wins." and the explorer's stronghold labels read the team names
    from content.
  - P5: (a) boot fails on a presentation key with no content entry; (b) `CharacterSelectState`
    logs ERROR `client.session` for a class or Legend id the catalogue does not have and ignores
    it (`SessionContext` gained `logger`); a judgement call: a known Legend id under the wrong
    class is ignored silently; (c) `Match` logs ERROR `client.match` when core rejects the
    player's spawn.
  - P2: the content tests build their expected prose from `displayName`.
  - P3: the art-name guards read the names from content. The asset id
    `legionnaire-legend-portrait` became `warrior-legend-portrait` (4 webp files moved with
    `git mv`, 100 % similarity, the same SHA-256), the constant `LEGIONNAIRE_LEGEND` became
    `WARRIOR_LEGEND`, and the About screen's collapsed credits show the new id.
  - P4 and P7: tests read the expected names and ids from content (helpers
    `rosterNamesThatAreNotIds` and `firstAvailableSpecId` in
    `apps/client/src/game/content/__fixtures__/shippedCatalogue.ts`).
  - P11: id TSDoc in `legendSpecs.types.ts` and `lockedClasses.types.ts`. `f896faf` dropped the
    stale "ADR 0018, proposed" from two content comments.
  - Pixels: 246 of 250 shots are byte-identical to the baseline. The 4 that differ are the
    harness's own asset-check page (`check-assets-fonts`, 4 variants): the same thumbnails,
    reordered because the renamed URL sorts later, checked by eye and by the bounding box. No app
    screen changed.
  - Trial renames, before → after: a sub-class title with its Legend names, 4 failures in 3 files
    plus stale prose → 2 tests, both in `legendSpecCatalogue.test.ts`; a class display name, 3
    tests → 1; a Legend id, 16 tests in 6 files → 6 in 3 files. The Legend-id trial found that
    the new name guard flags that Legend's art ids once its id differs from its title (`INBOX.md`
    HC-Q18 (1)).
  - Disclosed for the critic: `Match.ts` has 335 lines and `buildDisplayCatalogue.ts` 304, both
    past the ~300-line guideline.
- Checks run (at `fcc7c85`, the orchestrator's log `results/verify-fcc7c85.log` in the same
  folder): `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  615 passed (615)"; client "Tests 1312 passed (1312)", statements 96.02 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed." The id resolver: 900
  ids, 0 without a definition.
- Next step: the production live probe (running), the critic's second run, ponytail, `/verify`.

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the roster-fix round's record, the owner's visual sign-off and two id-wording rows (stream B, round B9) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, after fast-forwarding the docs branch to `fcc7c85`):
  - The progress entry above for the roster-fix round, from the orchestrator's facts.
  - PR register (`docs/changelog/pr-feat-hud-and-character-select.md`): the roster-fix round,
    round B9, and the audit's items P1 to P5, P7, P8 and P11.
  - Reference 15: the appendix gains OD-39 (the owner judged the visuals good enough for the
    MVP; his functional UI/UX improvements wait for Sprint 3) and OD-39a (he confirmed it on the
    current head; the Legend title centring was checked), with his words.
  - INBOX: new HC-U1 for Sprint 3 (his UI/UX list, carrying CD-25's mask, CD-30 and CD-38).
    HC-C1 records his words and that he viewed the live host; its box stays his to tick. HC-Q18
    (1) gains the trial finding (the name guard flags 7 art ids in 20 files and 1 token once
    `oracle` stops being an id), and (4) notes that the locked-class id's TSDoc already applies
    ADR 0018 point 5. HC-T1 gains T-143 and T-144 (the naming suggestions' "never change once
    used" and "never renamed once used"), which wait for HC-Q18 (4); the table has 124 rows, and
    the intro's one 104-character line is rewrapped.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 615 passed (615)"; client "Tests 1312 passed (1312)", statements 96.02 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed." `git apply --check` on
  the unapplied patch prints nothing; the id resolver: 908 ids, 0 without a definition.
- Next step: the owner's sign-offs (HC-T1, HC-C1, HC-Q17, HC-Q18), then the critic's second run.

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the doc side of the pre-PR critic's second run (stream B, round B10) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only; the critic's code findings are being reworked in lanes A and B):
  - PR register (`docs/changelog/pr-feat-hud-and-character-select.md`): a section for the critic's
    second run at `fcc7c85`. It records the verdict (request-changes, no blockers), each finding
    with its severity, class and where it goes, the refuted list, and build-01: the JavaScript
    bundle grew from 385.94 kB at base to 666.44 kB, partly from 62 inlined images. It also holds
    the notes for the pull request's description and the merge preconditions.
  - INBOX HC-T1: a note at its top splits the rows. Group (i) is 47 rows that only record the
    owner's decisions or align `apps/client/AGENTS.md` with the approved design; it is the merge
    precondition the critic asked for, and its patch also applies on its own. Group (ii) needs his
    judgement. Nothing is ticked. New row T-145 schedules the replacement of the interim "Leave
    cathedral" control in Phase 2, sprint 2.8 (register CD-22). T-32, T-36, T-41 and T-43 add the
    manifest entry's draw box and the bridge's shared HUD layout geometry, and T-79, the drafted
    architecture 08 status note, now names `createBrowserMatch` and `MatchHost`. The table has 125
    rows.
  - INBOX: HC-Q7 (1) names FR-111 and asks for the terms of the art tools, a merge precondition;
    new HC-Q19 asks about the minimap's click intent, its visibility setting and the M key.
  - Architecture 13 §10 (the branch's status note): the Session bullet names the uncaught
    `Simulation.step()` exception and Phase 6, sprint 6.4; shield segments and the `default-action`
    prompt point at Phase 4, sprint 4.7; the `toggle-minimap` binding has no handler (HC-Q19).
  - Architecture 08 gains no note directly: an earlier one was removed so that 08 stays unchanged
    until the owner approves its note (`fb310c6`), so the note stays HC-T1 row T-79.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 615 passed (615)"; client "Tests 1312 passed (1312)", statements 96.02 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed." `git apply --check`
  prints nothing for the whole patch and for group (i) alone; the id resolver: 913 ids, 0
  without a definition.
- Next step: the next round, with the rework's facts; the owner's sign-off of HC-T1 group (i)
  and his answer to HC-Q7 (1).

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the rework of the pre-PR critic's second run (lanes A and B) — feat/hud-and-character-select — sholtzman + Claude Code

- What was done (code; recorded by stream B from the orchestrator's facts and the evidence in
  `eternalus-agent-work/hud-charselect/critic/run2/rework/`, outside the repository; the finding
  ids are defined in `docs/changelog/pr-feat-hud-and-character-select.md`):
  - Lane A, `fix/hud-charselect-critic-a`, 7 commits, merged as `6b84d64`: the `accessibleNames`
    tests moved beside their file (`3244c4d`, ui-screens-06); `legendStepState.shownLegend`
    extracted and tested (`c2b1182`, ui-screens-01); one "No data yet" string and the template
    `STRINGS.noDataFor(label)` replace two strings (`c0a1713`, ui-screens-07); the selection cards'
    props types in companion files and a shared `previewHandlers.ts`, the card functions now 66 and
    61 lines (`8a6eb2f`, ui-screens-08); `cssRule` throws on a missing selector, with
    `hudTestSupport.test.ts`, and its 21 callers pass (`3140a5f`, ui-hud-components-assets-07);
    `bindLatestActionShortcut`, tested in Node, and the unused `isEnabled` dropped (`e450fa0`,
    ui-hud-components-assets-06); the glow buttons' chrome plates placed at their manifest draw
    boxes, with `BOXED_CHROME_PLATES` and the literal CSS boxes deleted (`7c8d70b`,
    ui-hud-components-assets-01). Disclosed: one test was inverted on purpose, because a plate's
    box now belongs to the plate; the chrome image gains inline CSS custom properties, runtime
    values from the manifest, as `WeaponPanel` does.
  - Lane B, `fix/hud-charselect-critic-b`, 10 commits, merged as `66482f4`: a roster fact dropped
    from a TSDoc (`8893235`, core-bridge-11); a size pin replaced by a comparison with
    `LEGEND_SPECS.all()` (`a2e825b`, core-bridge-10); the `SpecDetailNames` export dropped
    (`b90d942`, core-bridge-04); the profile screen's display name moved into core content,
    `content/profile/profileDisplayName.ts`, through `loadDisplayContent()` (`61401b2`, `e93e61e`,
    game-data-02); `LegendSpecDefinition.isSelectable`, true for every Legend today, replaces the
    client presentation's status (`c17e116`, `4dfb446`, game-data-03); the HUD mirror's TSDoc gives
    its real reason (`6b2e4a6`, core-bridge-06); `GameCanvasChrome.module.css`, with the built CSS
    byte-identical once class names are normalised (`63a9de1`, game-data-07);
    `assetsInlineLimit: 0` with `vite.config.test.ts` (`dc5bdfa`, build-01): 666.44 → 557.09 kB,
    gzip 242.72 → 174.14 kB, data URIs 62 → 0, image files emitted 99 → 152.
  - Tests: core 615 → 617, client 1312 → 1331; no assertion dropped (per-file counts in each
    lane's notes).
  - Pixels: 246 of 250 shots byte-identical to the baseline. The 4 that differ are the harness's
    asset-check page (`check-assets-fonts`, 4 variants), byte-identical to the shots verified in
    the roster-fix round. The shoot reported "worktree untouched: NO"; the only files it changed
    were 36 gitignored TypeScript build outputs, and no tracked file changed.
- Checks run (at `66482f4`, the orchestrator's log `results/verify-66482f4.log` in the same
  folder): `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  617 passed (617)"; client "Tests 1331 passed (1331)", statements 96.3 %; the JavaScript bundle
  557.32 kB (gzip 174.19 kB); "✓ built"; "Documentation check passed." The id resolver: 913 ids,
  0 without a definition.
- Next step: the ponytail review (running) and its cuts, the critic's delta check, the final
  check and the live probe.

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the record of the critic's second-run rework (stream B, round B11) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, after fast-forwarding the docs branch to `66482f4`):
  - The progress entry above for the rework round, from the orchestrator's facts.
  - PR register: each reworked finding of the second run names its commit; build-01's outcome (no
    image inlined; the bundle at 557.32 kB, still over Vite's 500 kB warning from code growth);
    the rework's test totals and pixel proof; the N22 definition now says the control's CSS has
    its own module.
  - Status notes: architecture 02 §12 names `content/profile/profileDisplayName.ts` and
    `LegendSpecDefinition.isSelectable`; 17 §12's display-name bullet adds the profile screen's
    name; 14 §14 says the build inlines no asset, so each group's bytes load with the group.
  - INBOX: HC-T1 gains T-146, FR-090's acceptance (the profile screen's display name lives in
    core content, not `ui/`), in group (i) because its basis is rule 11 (48 rows in group (i), 126
    in the table); new HC-Q20 on the bundle size, to decide in Sprint 3.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 617 passed (617)"; client "Tests 1331 passed (1331)", statements 96.3 %; "✓ built";
  "Checked 117 Markdown files under docs/." "Documentation check passed." `git apply --check`
  prints nothing for the whole patch and for group (i) alone; the id resolver: 917 ids, 0
  without a definition.
- Next step: the next round after the ponytail cuts and the critic's delta; the owner's sign-off
  of HC-T1 group (i) and his answer to HC-Q7 (1).

### 2026-10-26 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the ponytail cuts, the critic's delta re-check and the final check (pre-PR gate steps 2 and 3) — feat/hud-and-character-select — sholtzman + Claude Code

- What was done (code in lanes A and B; recorded by stream B in round B12 from the orchestrator's
  facts and the evidence in `eternalus-agent-work/hud-charselect/{ponytail,critic/delta,results}/`,
  outside the repository; the cut and finding ids are defined in
  `docs/changelog/pr-feat-hud-and-character-select.md`):
  - Ponytail (ADR 0010, level lite): four area reviewers proposed 20 cuts; a skeptic per area
    accepted 19 and rejected pt-ui-hud-components-1 (a shared screen-reader-only stylesheet would
    belong to no component, against ADR 0002). The orchestrator added pt-orch-1, the second pin of
    the class ids in `loadDisplayContent.test.ts`. Lane A (`ui/`, 10 commits, `b45b295` to
    `98f9ab2`, net −84 lines) merged as `30329db`; lane B (core, bridge, game and data, 10 commits,
    `cc8ff8c` to `09a86ab`, net −64 lines) merged as `a9e8295`. Net −148 lines.
  - Tests unchanged in number (core 617, client 1331); every changed test file keeps its number of
    tests and expectations; one expectation changed on purpose (pt-orch-1).
  - Pixels at `a9e8295`: 246 of 250 byte-identical to the baseline; the 4 that differ are the
    known reorder on the harness's asset-check page, byte-identical to the shots verified in the
    roster-fix round. "Worktree untouched: NO" was 3 gitignored build outputs only.
  - Live probe at `a9e8295`: the development build passes every criterion, with its long-frame
    check during character select information only (OD-30); the production build passes every
    criterion, that one included. The in-match check confirms pt-game-data-1 in a real browser.
  - The critic's delta re-check (`fcc7c85` to `a9e8295`): request-changes only because owner
    items remain (C-01 and core-bridge-01 through `INBOX.md` HC-T1 group (i); HC-Q7 (1) for C-02
    and ui-hud-components-assets-04). Every upheld run-2 code violation is closed, and the delta
    adds no code violation. New: d-core-game-bridge-01 (acceptable: three public API changes of
    `@eternalus/core` to call out in the pull request) and C-03 (this entry). Refuted: d-ui-01.
  - Round B12 (docs): the PR register gains the ponytail table, the delta verdict, the API note
    and the remaining merge preconditions; `INBOX.md` HC-Q20 gives the bundle size at `a9e8295`.
    The pull request's description is drafted outside the repository
    (`eternalus-agent-work/hud-charselect/streams/docs/PR-DESCRIPTION.md`).
- Checks run: step 3 at `a9e8295` (the orchestrator's log `results/verify-a9e8295.log`):
  `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 617
  passed (617)"; client "Tests 1331 passed (1331)", statements 96.3 %; the JavaScript bundle
  556.27 kB (gzip 173.96 kB); "✓ built"; "Documentation check passed." Round B12's docs commit:
  `npm run check` → `EXIT=0` with the same test totals, "Documentation check passed.";
  `git apply --check` prints nothing for the whole patch and for group (i) alone; the id
  resolver: 919 ids, 0 without a definition.
- Next step: the owner's sign-off of HC-T1 group (i) and his answer to HC-Q7 (1), the merge
  preconditions; then the pull request opens with the drafted description.

### 2026-10-27 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the doc side of the /pr-review before the merge (stream B, round B13) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `a171761`; the review's finding ids are defined in the PR register's
  new `/pr-review` section, `docs/changelog/pr-feat-hud-and-character-select.md`):
  - The `/pr-review` (six areas and a skeptic, at `a171761`): request-changes, no blocker upheld.
    The register records the verdict, the failing checklist items, every finding's handling, the
    owner items, the items not changed with their reasons, and an integration recipe for the merges
    with the nine sibling pull requests. HC-B1 joins the merge preconditions. The code repairs are
    in progress in other worktrees.
  - Reference 12: OQ-03's status says MVP (DEC-56) with the phase open (HC-Q17). The Phase 6 plan is
    back to its base text: its UI enhancements task line waits as `INBOX.md` HC-T1 T-152 until
    HC-S5 is answered, and the UI enhancements plan says the task is unscheduled.
  - HC-T1 gains T-147 to T-151 in group (i) (the naming suggestions record DEC-48; the D11 row
    records ADR 0018) and T-152 in group (ii): 132 rows, 53 in group (i).
  - Proposed for the owner: ADR 0019 (DEC-50) and ADR 0020 (the client test configuration), both
    in the decisions index; new `INBOX.md` HC-Q21 (the merge order) and HC-Q22 (the HUD's weapon art
    against `feat/weapons`). The pull request's description is rewritten to the template, outside
    the repository.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  617 passed (617)"; client "Tests 1331 passed (1331)"; "✓ built"; "Checked 119 Markdown files
  under docs/." "Documentation check passed." `git apply --check` prints nothing for the whole
  patch and for group (i) alone; the id resolver: 935 ids, 0 without a definition.
- Next step: the code repairs' commits (recorded in a later round); the owner's answers to the merge
  preconditions (HC-T1 group (i), HC-Q7 (1) and (3), HC-B1), ADR 0019 and ADR 0020, and HC-Q21.

### 2026-10-27 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the resumed check of round B13 (stream B's successor) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `5e2a00e`; a resumed run of round B13, whose first run was
  interrupted during its final checks): every round-B13 item was checked against `c3ffd28` and
  `5e2a00e` and found in place. The D2b patches regenerate byte-identical from the committed tree
  (132 rows over 35 files; group (i) 53 rows over 18 files), and the inline HC-T1 table matches the
  generated one row for row. HC-Q21, HC-Q22, T-147 to T-152 and the ADR numbers 0019 and 0020
  appear on no other local or remote ref after a fetch.
  - PR register, merge preconditions: the HC-T1 group (i) bullet now notes 53 rows since the
    `/pr-review` (the critic's 48 kept), and the HC-Q7 bullet adds (3), the wording of the owner's
    credit (pr-ui-hud-components-assets-03), as the description and the owner items already said.
  - `INBOX.md`: HC-B1 says it is now a merge precondition (pr-docs-process-09), and HC-Q7 says its
    (3) goes with (1) before the merge.
  - Outside the repository, the pull request's description: a note on the title, and the body now
    starts at the template's "Summary"; the test cases are recounted with a script kept beside it
    (773 at the base, 1,608 at `a171761`, each `it.each` call counted once; the first run's grep
    gave 766 and 1,596); the code repairs are mentioned only as in progress.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  617 passed (617)"; client "Tests 1331 passed (1331)"; "✓ built"; "Checked 119 Markdown files
  under docs/." "Documentation check passed." `git apply --check` prints nothing for the whole
  patch and for group (i) alone; the id resolver: 935 ids, 0 without a definition.
- Next step: unchanged from round B13: the code repairs' commits (a later round); the owner's
  answers to the merge preconditions (HC-T1 group (i), HC-Q7 (1) and (3), HC-B1), ADR 0019 and
  ADR 0020, and HC-Q21.

### 2026-10-27 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the /pr-review's code repairs and their review (stream B, round B14) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (code in lanes A and B and one follow-up; recorded by stream B from the evidence in
  `eternalus-agent-work/hud-charselect/pr-review/`, outside the repository; the finding ids are
  defined in the PR register's `/pr-review` section,
  `docs/changelog/pr-feat-hud-and-character-select.md`):
  - Lane A, merged as `a632723`: `14d90cd` (pr-ui-hud-components-assets-01: `usePauseOverlayFocus`
    and 7 tests), `c3290dd` (pr-ui-screens-02: sibling tests for `useClassSelectStep`, 6, and
    `useLegendSelectStep`, 5; `onCardKeyDown` typed as `ReturnType<typeof rovingKeyDown>`),
    `90f915a` (-04) and `c0ec551` (-05). Lane B, merged as `932c7c7`: `2fbe59b` (pr-game-data-04),
    `2a58d2d` (pr-game-data-03: progress reported once per entry, still monotonic), `42bb212`
    (pr-ui-screens-04: `RoleRatingRangeRule`), `1853e14` (pr-core-bridge-03) and `b918397` (the
    code part of pr-docs-process-06). Every new or changed test went red first.
  - The repairs' review (one reviewer and a skeptic, `a171761` to `932c7c7`): no blocker; rd-01,
    this record, upheld as should-fix; the nits rd-02 to rd-04 fixed in `76bae8e`, `71a5b24` and
    `7166412`, and `c72266b` caches an entry before its rendition warnings (red, then green).
  - Docs: the register marks each repaired finding with its commit, records the review, and its
    integration recipe keeps four imports in `defaultContentRules.ts`; 14 §14's status note records
    the per-entry progress and the retired rejected load. HC-T1 gains T-153 (group (ii): 14 §11's
    "ends at the manifest sum" holds only when every file loads) and T-154 (group (i): DEC-49's file
    list names `RoleRatingRangeRule.ts`): 134 rows, 54 in group (i).
- Checks run: at `c72266b` (the orchestrator's log `pr-review/check-c72266b.log`): `npm run check`
  → `EXIT=0`: core "Tests 619 passed (619)"; client "Tests 1357 passed (1357)", statements
  96.45 %; the JavaScript bundle 556.61 kB (gzip 174.04 kB); "Documentation check passed." Live
  probe at `c72266b`: development ALL PASS (its long-frame check information only, OD-30),
  production ALL PASS. Pixels at `932c7c7`: 246 of 250 byte-identical, the 4 others the known
  asset-check page reorder. This round's docs commit: `npm run check` → `EXIT=0`: "All matched
  files use Prettier code style!"; core "Tests 619 passed (619)"; client "Tests 1357 passed
  (1357)"; "✓ built"; "Checked 119 Markdown files under docs/." "Documentation check passed."
  `git apply --check` prints nothing for the whole patch and for group (i) alone; the id
  resolver: 938 ids, 0 without a definition.
- Next step: the owner's decisions (ADR 0019, ADR 0020, HC-Q21, HC-Q22, HC-B1, squash or merge
  commit, HC-T1 group (i), HC-Q7 (1) and (3)), then the pull request.

### 2026-10-27 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the ponytail review's doc cuts before the merge (stream B, round B15) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `b783682`; the second review round's ponytail findings pc-03 to
  pc-06 and the plan part of pc-07, in `eternalus-agent-work/hud-charselect/pr-review/`, outside
  the repository):
  - pc-03: ADR 0019 and ADR 0020 have short titles like the other ADRs ("0019. SessionController
    owns the Match", "0020. Client test configuration"); their descriptions keep the detail. The
    regenerated `docs/README.md` index now differs from `a171761` by the two new rows only.
  - pc-04: in the D2b generator, HC-T1 row T-152 loses the basis note that the prose above the
    table already gives and gets a shorter "Branch says" cell; T-153 and T-154, added in round
    B14, were also wider than their columns and are shortened too. No cell is wider than its
    column at `a171761`, so the inline table differs from `a171761` by its eight new rows only
    (T-147 to T-154). The two patches are unchanged.
  - pc-05: the PR register's owner items point to the merge preconditions instead of repeating
    them, and the findings rows pr-docs-process-07 and -09 say "(above)", where the list is.
  - pc-06: the register's "Not changed" entry for pr-ui-hud-components-assets-06 points to ADR
    0020's Consequences, which keeps the reasons.
  - pc-07: the UI enhancements plan's Related line no longer repeats §1's "unscheduled".
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  619 passed (619)"; client "Tests 1357 passed (1357)"; "✓ built"; "Checked 119 Markdown files
  under docs/." "Documentation check passed." `git apply --check` prints nothing for the whole
  patch and for group (i) alone; the id resolver: 936 ids, 0 without a definition.
- Next step: unchanged from round B14: the owner's decisions (ADR 0019, ADR 0020, HC-Q21, HC-Q22,
  HC-B1, squash or merge commit, HC-T1 group (i), HC-Q7 (1) and (3)), then the pull request.

### 2026-10-27 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the owner's critic loop and its fixes (stream B, round B16) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (code on `fix/hud-charselect-critic-b`, merged into the task branch, and docs on
  this branch; recorded by stream B from the evidence in
  `eternalus-agent-work/hud-charselect/pr-review/`, outside the repository; the finding ids and
  rounds B15 and B16 are defined in the PR register's section "The owner's critic loop",
  `docs/changelog/pr-feat-hud-and-character-select.md`):
  - The loop: two critics in parallel, correctness and ponytail, for two rounds at most. Round 1
    (`a171761` to `df70ab5`): both approve; cc-01 should-fix, cc-02 to cc-04 and pc-01 to pc-07
    nits. Round 2 (`df70ab5` to `be4aca3`): both approve; every accepted round-1 finding fixed,
    cc-03 and pc-01 in part; new cc2-01 (should-fix), cc2-02, cc2-03, pc2-01 and pc2-02. The loop
    stops after round 2, so these were fixed without a third round.
  - Round 1's findings: cc-01 fixed in round B14 (`b783682`); cc-02 in `eade1c2` (`freeAll` and
    `release(group)` go on past a throwing release and rethrow the first error; red before the fix
    (2 tests) and with either half reverted); cc-03 in part in `4bbe7e8` (an exported, tested
    `isOverlayOpen`; red on the break `overlay === 'pause'`), the effect's dependency array staying
    out of reach of the Node-only tests; cc-04 in `8439831` (TSDoc); pc-01 in `289f793`, then
    `6750f03`; pc-02 rejected: `StructureStrip`'s `SIDE_CLASS` record matches its sibling
    variant-to-class records, the registry style of `AGENTS.md` rule 12, for about 6 lines; pc-03 to
    pc-06 in round B15 (`66eca5e`, `b1f7121`, `6e838a6`, `8765a16`); pc-07 in `0c05712` (the TSDoc)
    and in round B15 (`6cfabc8`, the plan). The five code commits (`eade1c2`, `8439831`, `4bbe7e8`,
    `0c05712`, `289f793`) merged as `be4aca3`, with 3 new client tests.
  - Round 2's findings: pc2-01 fixed in `6750f03` (`radioGroup` moved into `ui/testStore.tsx` and
    the second builder deleted; the test count unchanged; a deliberate break turned 4 tests red);
    cc2-01 and cc2-02 in this round (this entry, and the register's new section, which defines the
    loop's ids and rounds B15 and B16); cc2-03 by the correction at the end of this entry; pc2-02 in
    this round (14 §14's status note keeps one sentence on progress, the one HC-T1 T-153 depends on,
    without commit hashes).
- Checks run: at `be4aca3` (the coordinating session's log `pr-review/check-be4aca3.log`):
  `npm run check` → `EXIT=0`: core "Tests 619 passed (619)"; client "Tests 1360 passed (1360)",
  statements 96.47 %; the JavaScript bundle 556.75 kB (gzip 174.10 kB); "Documentation check
  passed." Live probe at `be4aca3`: development ALL PASS (its long-frame check information only,
  OD-30), production ALL PASS. This round, on the final code (`6750f03`) with this round's docs:
  `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 619 passed
  (619)"; client "Tests 1360 passed (1360)", statements 96.48 %; the JavaScript bundle 556.75 kB
  (gzip 174.10 kB); "✓ built"; "Checked 119 Markdown files under docs/." "Documentation check
  passed." `git apply --check` prints nothing for the whole patch and for group (i) alone; the id
  resolver: 937 ids, 0 without a definition.
- Next step: unchanged from round B14: the owner's decisions (ADR 0019, ADR 0020, HC-Q21, HC-Q22,
  HC-B1, squash or merge commit, HC-T1 group (i), HC-Q7 (1) and (3)), then the pull request.
- Correction (cc2-03; round B14's entry is not rewritten): `90f915a` and `c0ec551` in round B14's
  entry are pr-ui-hud-components-assets-04 and -05.

### 2026-10-27 — Phase 2 / integration — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: fetched origin and merged origin/phase/2-sprint-2-work at 230a330 into the
  existing map branch at 1f7295a using --no-commit --no-ff, as requested by the owner. The only
  conflict was in this progress log; preserved both histories. All source changes merged
  cleanly, including the client test fixture's new Legend progression/aether fields. Existing
  map presentation, mirrored seeded scenery and roof cutaways were preserved; no new
  dependencies or unrelated changes were introduced.
- Checks run: npm run check:quick passed. npm run check passed in full, exit 0: formatting,
  no-JS, lint, typecheck, knip, coverage, production build and docs. Core 597/597 tests and
  client 429/429 tests pass. Knip retains its existing configuration hint only. Verbatim tail:
  Checked 113 Markdown files under docs/.
  Documentation check passed.
  git diff --check and git diff --cached --check passed; no unmerged index entries remain.
- Next: review and commit the resolved merge, then push when authorized. The merge is left
  pending and uncommitted, so GitHub and HEAD do not include Phase 2 until the merge commit
  is made. No commit, push or PR action performed.

### 2026-10-25 — Phase 2 / sprint 2.2 — feat/minion-m1-marching (merge of phase 2) — SamarjitBhogal + Claude Code

- What was done: merged `origin/phase/2-sprint-2-work` (`230a330`: PRs #31, #34, #35, #36) into
  PR #38's branch. 12 conflicts. `defaultStrategyRegistry.ts` now holds both the `movement` and
  `attack` keys (claudiodh's note on #38). `DefaultSystemPipeline` takes the phase branch's
  required `state` and progression content, plus this branch's optional horde wiring; the order is
  hordes → status effects → movement → pathing → combat → progression → spawn → death →
  invariants, pinned by its test. The PROTO-01 pieces the phase branch still carried (the `decide`
  hook, `Brain` on `Unit`, the escort test definition, `EntityStore.positionOf` / `isSteering` /
  `controllerOf`) stay deleted; `isAlive`, `setAttackTarget` and `teamOf` stay for combat. The
  medium and heavy minions get `xpValue` 45 and 120 (`balancing.md` "XP sources"), now required.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 609 passed (609)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: carry this merge into #39 (M2a) and #40 (M4).

### 2026-10-25 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception (merge of M1 and phase 2) — SamarjitBhogal + Claude Code

- What was done: merged the updated `feat/minion-m1-marching` (`68a6e31`, which carries
  `origin/phase/2-sprint-2-work` at `230a330`) into PR #39's branch. 8 conflicts. The pipeline
  keeps M1's merged signature and adds this branch's AI and neighbour index to the `hordes`
  wiring: ai → hordes → status effects → movement → space → pathing → combat → progression →
  spawn → death → invariants, pinned by its test. `Unit` installs `StatusEffects`, `Combat` and
  `ControllerBinding`; `UnitDefinition` keeps `attack` beside `controller: ControllerId` and
  `aiProfile`; `EntityStore` keeps `teamOf`, `isAlive`, `setAttackTarget` and `controllerOf`;
  the invariant runner lists `horde-membership-consistent` beside the combat and progression
  invariants; `Simulation.defaultContent` passes the level curves through.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 633 passed (633)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: merge #38, then this PR.

### 2026-10-25 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai (off feat/minion-m2a-brains-perception) — SamarjitBhogal + Claude Code

- What was done: on SamarjitBhogal's request, the minion plan now plans for enemy bots of every
  entity type. Doc 18 gets MS-28 (proposed; MS-3 marked superseded), camp mobs and checkpoint
  defenders in its entity legend, a new §7.1 (both are leashed guards that reuse
  `GuardController` with a camp or capture point as home), a test line, a "scheduled here,
  designed elsewhere" note for bosses, the Rover, the bot tree and A\*, and open question 4. The
  plan gets phases M6 (camps and checkpoint defenders), M7 (bosses) and M8 (Rover, A\*, bot
  ability use), their PR rows, and a §1.1 coverage table listing every AI-driven entity with its
  controller, design doc and build phase (turrets stay in Phase 2 sprint 2.3). Pointers in doc 11
  §4, doc 07 §7 and the Phase 3 plan. Because DEC-47 (sholtzman) kept camps, checkpoint spawns,
  A\* and the Rover in Phase 3, the change is marked proposed and an `INBOX.md` item asks for
  sign-off and for the checkpoint defenders' team and leash.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 633 passed (633)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: owner sign-off on the INBOX item; merge after #39 (this branch is cut from M2a).

### 2026-10-25 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai (review fixes) — SamarjitBhogal + Claude Code

- What was done: `/pr-review` on `13553b0..4f0feab` requested changes with four should-fixes,
  all applied. (1) The new rows of doc 18's decision and entity tables and the plan's phase table
  are now as wide as the existing columns, so Prettier no longer reflows the untouched rows (the
  phases are renamed M6 Camps, M7 Bosses, M8 Rover, and the entity row "Zone defender"). (2)
  `camp-cleared` is not in 03's event catalogue: §7.1 now says M6 adds it, with `SpawnSystem` as
  the emitter only a `Recommendation:`. (3) Doc 07 §7 marks the defenders' `GuardController`
  holding as proposed (MS-28). (4) M7 is also blocked by M3, since its done-when fights bot
  Legends.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 633 passed (633)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: draft PR to `phase/2-sprint-2-work`, merged after #39; the owner answers the MS-28
  INBOX item.

### 2026-10-25 — Minion system M2b (minion controller) — feat/minion-m2b-minion-controller (off docs/minion-plan-all-enemy-ai) — SamarjitBhogal + Claude Code

- What was done:
  - **Contract:** `Controller.decide` takes one `DecisionInput` (state, id, brain, perception) and
    returns `{ commands, memory, rngState }`; `AiSystem` writes the brain back (SamarjitBhogal's
    answer to the M2a INBOX item, doc 11 §2 updated). `AiSystem` owns one `Perception`.
  - **`MinionController`** (18 §6.1): `marching → engaging → returning → marching`, acquiring by
    priority, then distance, then id; switching only to a strictly better rank; ending a chase on
    death, leash or aggro duration with one `stop`; re-forming within `reformDistance` of its slot
    with an aggro cooldown. Registered in `defaultControllerRegistry`, with its content injected
    by `Simulation` (aggro rules, formations, kind classes through the new `KindSet.hasKind`).
  - **Shared ranking helper** `ai/aggroRank` (MS-27) over 11 §4.3's priority list.
  - **Content:** `content/ai/aggro/` (`lane-minion`: League/Dota numbers scaled by minion speed,
    all `TUNE`); the three minions get `controller: 'minion'`, `aiProfile: 'lane-minion'` and
    their `balancing.md` attacks (12 / 1.0 s, 28 / 1.2 s, 70 / 1.6 s; reach 1.5 m as the
    Warrior's, `TUNE`).
  - **Movement:** `PathingSystem` chases a member's attack target and stops at attack reach
    (`MovementContext.arrivalRadius`); slots come from the new `state/formationSlot`, which the
    controller also uses. `HordeSystem` holds the anchor while the leader has a target.
  - **`stop`** clears the attack target too (MS-26), through `EntityStore.clearAttackTarget`;
    `EntityStore.attackTargetOf` is new.
  - **Tests:** every FSM transition, the ranking helper, chase and anchor hold, `stop`, and two
    match scenarios: opposing opening hordes fight with kills on both sides and clean invariants,
    and the same seed gives the same hash tick for tick. The M1 marching scenarios run with
    minions that cannot fight.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 655 passed (655)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: the pre-PR gate, then M3 and M5a off this branch.

### 2026-10-25 — Minion system M2b, pre-PR gate — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `7a87de1..35b4361`) approved with five
  should-fixes, all applied: AI profiles are checked at `Simulation` construction
  (`Controller.hasProfile`, `AiSystem.assertRegistered`); `aggroRank` takes an options object
  (four-parameter limit); one `FORMATIONS` record feeds `PathingSystem` and the controller; doc
  11 §1 and §8 show the new contract, and §10 records the profile and constructor-injection
  stand-ins. Nits applied: shared ranking types in `aggroRank.types.ts`, the kind classifier as
  content (`content/ai/unitClasses.ts`, with a turret stand-in row in the plan), no array
  allocation while returning, TSDoc for `arrivalRadius`, the fight test derives its counts from
  config. Two better-than-design items (the chase in `PathingSystem`, `state/formationSlot`),
  constructor injection and the scaled aggro numbers are an `INBOX.md` item. Not changed:
  `AiSystem` still creates its own `Perception` (accepted). Ponytail (lite): `FRESH_MINION_MEMORY`
  deleted, `formationSlot` returns early for the leader.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 657 passed (657)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: draft PR; M3 (bot laners, roster option chosen by SamarjitBhogal) and M5a off this
  branch.

### 2026-10-25 — Minion system M3 (bot laners) — feat/minion-m3-bot-laners (off feat/minion-m2b-minion-controller) — SamarjitBhogal + Claude Code

- What was done:
  - **Roster** (SamarjitBhogal's choice): `SimulationOptions.roster` lists the bot Legends (team,
    class, `laner` or `rover`, difficulty); `Simulation` spawns them when the match is built, at
    their own end of their lane in ranks, after checking each controller and difficulty exists.
    `RosterSlot` is exported (API addition). The client's `useMatch` passes a placeholder roster
    of nine bot laners per team (the player is their team's Rover, DISC-51).
  - **Lanes** (18 §8, MS-20): `state/assignLanes` fills each team's lanes evenly in roster order,
    fewest Legends first, lowest index on a tie.
  - **Per-entity controller:** `Placement.controller` (`ControllerSpawn`) overrides the
    definition's controller and gives the brain its starting memory (the lane);
    `SpawnContextReader` validates it; `AiSystem` starts brains from it.
  - **`BotLegendController`** (11 §4.2): the `laner` tree (`Survive`, `Fight`, `Push`,
    `Regroup`) on a small `ai/bt/` node library and `ai/utility/` scorer; difficulty content in
    `content/ai/difficulties/` (`TUNE`, no reference values), retreat points in
    `content/ai/botLaner.ts`. `EntityStore` gains `healthFractionOf` and `isInReach`, which
    `CombatSystem` now uses too.
  - **Tests:** each branch of the tree, the node library, the scorer, lane assignment, the
    spawn's controller, and match scenarios: the roster spreads over the lanes, bots push with
    their hordes the same way twice, and bad rosters fail at construction.
  - INBOX: bot numbers and base healing. Stand-ins in plan §3.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 676 passed (676)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: the pre-PR gate.

### 2026-10-25 — Phase 2 / sprint 2.2 — feat/minion-m4-flow-fields (merge of M1 and phase 2) — SamarjitBhogal + Claude Code

- What was done: merged the updated `feat/minion-m1-marching` (`68a6e31`, which carries
  `origin/phase/2-sprint-2-work` at `230a330`) into PR #40's branch. 2 conflicts: this log (both
  sides kept) and `DefaultSystemPipeline`, which keeps M1's merged signature and order and builds
  the lane flow fields only when the horde wiring is passed and the match has a map, handing them
  to `PathingSystem` as before.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 631 passed (631)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: merge #38 and #39, then resolve this PR's overlap with M2a (see the PR's merge order).

### 2026-10-25 — Minion system M8 setup (merge of M4) — feat/minion-m8-rover-astar (off feat/minion-m3-bot-laners) — SamarjitBhogal + Claude Code

- What was done: M8 needs M3 and M4, so this branch merges `feat/minion-m4-flow-fields`
  (`9cb64a0`, PR #40) into M3. That resolves the overlap #40 records with M2a: the movement
  context keeps M2b's `arrivalRadius` and gains M4's `flow`; `LaneFollowMovementStrategy` checks
  arrival against the context, follows the field when the line to its target is blocked and uses
  M2a's `queryCircle`; `PathingSystem` keeps M2a/M2b's shape (neighbours from `state.space`, the
  shared slot function, the chase) and takes the flow fields as a fourth parameter, rebuilding
  them within the cell budget. M4's routing scenarios run with minions that cannot fight.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 698 passed (698)"; client "Tests 416 passed (416)"; "Documentation check passed."
  The generated-map hash scenario gets the 60 s timeout the other long M4 scenarios have.
- Next step: M8 itself (Rover, A\* for Legends, bot ability use).

### 2026-10-25 — Minion system M3, pre-PR gate — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `0b59134..1eec4f4`) requested changes with
  one blocker, fixed: `legendsPerLane` was never read. `assignLanes` now fills lanes up to it and
  throws when a team's laners do not fit, and `Simulation` assigns every lane before it spawns
  anything. Should-fixes applied: a bot that heals is shown playing its lane again (a `move`
  back to the lane, no `stop`); `Regroup` returns to the nearest point of the bot's lane (11 §4.2,
  "the lane corridor") instead of its own end; an invalid `Placement.controller` throws instead
  of silently falling back; `placeholderRoster` has its own client file and test. Nits applied:
  `ControllerId` derives from `CONTROLLER_IDS`, `ControllerSpawn` sits beside `Placement`,
  retreat points tie-break by id, one test file per class, the condition-notes convention is
  documented on `BtNode`, doc 18 says roster order. Accepted: `assignLanes` in `state/` (beside
  `formationSlot`), retreat arrival measured to the structure's centre while structures are map
  features. Ponytail (lite): lean already, no cuts.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 679 passed (679)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: critic re-check, draft PR; M8 merges these fixes.

### 2026-10-25 — Minion system M3, critic re-check — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: the critic re-check (`1eec4f4..c2d9d1e`) approved: the blocker and should-fixes
  are fixed. Its remaining items applied: `Placement`'s TSDoc is back on it; a plan §3 stand-in
  records that no lane counts a human laner while the human is always the Rover (DISC-51);
  roster order over 18 §8's id order is an INBOX sign-off item; `spawnRoster` hands each spawn to
  a small `spawnBot`; the retreat tie-break by id has a test.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 680 passed (680)"; client "Tests 416 passed (416)"; "Documentation check passed."

### 2026-10-25 — Minion system M5a (MVP modifiers) — feat/minion-m5a-modifiers (off feat/minion-m2b-minion-controller) — SamarjitBhogal + Claude Code

- What was done:
  - **Strength by distance** (MS-16, DISC-24): `combat/MinionStrengthStep`, a damage step after
    `StatusModifierStep`: a horde member's hits × `m(t)` and hits on it ÷ `m(t)`, with
    `m(t) = clamp(1 + k(1 − 2t), min, max)` over its lane progress; Legends and non-horde units
    are 1. Content `content/mobs/minionModifiers.ts` (`balancing.md` k 0.5 and max 1.5; min 1.0
    because DISC-24 makes it an addition on top of base stats; INBOX asks to confirm, and how
    far a fallen tower moves the base point).
  - **Enraged** (MS-16): `systems/EnragedSystem` after `SpawnSystem`: each `structure-destroyed`
    of a SpawnerTower or BuffTower (`ENRAGING_STRUCTURES`) adds one `enraged` stack to the losing
    team's minions on that lane and to every later horde there. Stacks per team and lane live
    in `TeamState.enragedByLane`, hashed once any exists.
  - Stand-ins (plan §3): lane progress follows the polyline until M4's fields; nothing emits
    `structure-destroyed` until structure entities exist.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 664 passed (664)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: the pre-PR gate.

### 2026-10-25 — Minion system M5a, pre-PR gate — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `0b59134..389953d`) requested changes with
  one blocker, fixed: a horde spawned in the same update as a tower loss got the stack twice;
  `EnragedSystem` now gives new hordes their lane's stacks before it adds the loss, with a test.
  Should-fixes applied: a scenario test drives a real `Simulation` (light minions near home hit a
  Warrior harder than base through the damage pipeline) with a same-seed hash check; doc 18's
  pipeline positions and `paths:` name `EnragedSystem` and `MinionStrengthStep`; the strength
  test builds its curve from content. Better than the design (INBOX): enraged in its own system
  rather than `SpawnSystem`. Accepted: the 1.0 floor reads DISC-24 over `balancing.md`; `t` per
  hit along the polyline; only towers enrage (`balancing.md`); enraged has no live trigger until
  structure entities (M2c). Not changed: `enragedByLane` stays mutable like its sibling counters.
  Ponytail (lite): lean already, no cuts.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 667 passed (667)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: draft PR.

### 2026-10-25 — Phase 2 / sprint 2.2 — feat/minion-m4-flow-fields (merge of M1 and phase 2) — SamarjitBhogal + Claude Code

- What was done: merged the updated `feat/minion-m1-marching` (`68a6e31`, which carries
  `origin/phase/2-sprint-2-work` at `230a330`) into PR #40's branch. 2 conflicts: this log (both
  sides kept) and `DefaultSystemPipeline`, which keeps M1's merged signature and order and builds
  the lane flow fields only when the horde wiring is passed and the match has a map, handing them
  to `PathingSystem` as before.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 631 passed (631)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: merge #38 and #39, then resolve this PR's overlap with M2a (see the PR's merge order).

### 2026-10-25 — Phase 2 / SCRUM-183 — feat/weapons (damage from weapons) — Claudio + Claude Code

- What: merged `origin/phase/2-sprint-2-work` (PRs #31, #34, #35, #36) by a plain merge (no
  force); conflicts kept both sides (level curves and weapons injected side by side:
  `loadDefaultContent(tickRate, curves, weapons)`, `createDefaultContentRules(curves, weapons)`,
  `Simulation({ levelCurves, weapons })`). Then a Legend's damage comes from its weapon, not the
  Legend: `LegendDefinition` drops `attack` (`attack?: never`) and requires
  `defaultLoadout.primaryWeaponId`; `Legend.basicAttack` has no fallback; `KnownWeaponRule` flags a
  Legend with no weapon. Shipped `raptor-talons` (Warrior), `wuuthrad` (Sentinel), `magus-staff`
  (Magus, melee only until SCRUM-169) from the 05 §10 table, numbers = each class's `balancing.md`
  basic attack, all `TUNE`; INBOX item updated. Tests that spawn Legends now pass a weapon source.
- Gate: critic approve, no blockers. Should-fix done: the Wuuthrad note no longer says "no heavy
  weapon is MVP" (07 rates spear / battle axe MVP; only Wuuthrad is MVP-if-time); the
  `UnitAttack` comment says a mob's attack lives on its definition and a Legend's on its weapon.
  The 05 §10 design sentence "Until weapons land, a unit's basic attack is
  `UnitDefinition.attack`" is left as written (design docs are append-only); the Implementation
  status covers it. Nits left: a raw `TypeError` for a Legend without `defaultLoadout` passed
  through unvalidated `SimulationOptions.content` (types require it; a guard trips
  `no-unnecessary-condition`); import order of the new `loadWeapons` imports. Ponytail-review: 3
  cuts (one `newFactory()` helper in `playerScenarios`, `DefaultSystemPipeline` and `AiSystem`
  tests, −73 lines).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 608 passed (608)"; client "Tests 416 passed
  (416)"; "✓ built in 98ms"; "Documentation check passed."
- Next step: Sam confirms the default weapons and numbers (INBOX); ranged attacks with
  projectiles (SCRUM-169, Aryan).

### 2026-10-26 — Minion system M8 (Rover, A\* for Legends, bot casts) — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done:
  - **A\* for Legends** (10 §9): `map/AStarPathfinder` (octile costs and heuristic, no corner
    cutting, ties by cell index, string pulling, a cell budget from `content/ai/pathfinding.ts`)
    behind the new `state/PathQuery` port (`state.paths`). `Simulation` builds one `WorldMap`
    for it and the lane flow fields. The flow-field heap is now `map/CellHeap`, shared by both,
    and line of sight is `WorldMap.isLineClear` (`FlowField` delegates).
  - **Bot leaves:** `ai/BotLeaves` holds the conditions and actions both bot trees use;
    `moveTo` heads for the A\* waypoint when the straight line is blocked.
  - **Bot casts:** a fighting bot casts `ability-1` at its enemy when `abilityUseChance` comes
    up on its brain's RNG stream, at most every `castIntervalTicks` (difficulty content).
  - **`RoverController`** (11 §4.7): `Survive`, `Hunt`, `Fight`, `Mirror`, `Defend`; content
    `content/ai/difficulties/rover.ts` and `content/ai/rover.ts`. Roster Rovers spawn at their
    Stronghold with no lane; the client's placeholder roster adds the enemy Rover.
  - **Tests:** the pathfinder (clear line, detour, determinism, no way), line of sight, the
    heap, the Rover's branches (a driven Legend is not the human), bot routing and casting, and
    match scenarios: a Rover spawns at its Stronghold, laners and a Rover play with no warnings
    and the same hash twice.
  - Stand-ins (plan §3) and INBOX (numbers; A\* as a query rather than a movement strategy).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 717 passed (717)"; client "Tests 417 passed (417)"; "Documentation check passed."
- Next step: the pre-PR gate.

### 2026-10-26 — Minion system M8, pre-PR gate — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: the critic (`architecture-reviewer`, `9f3842c..ab0dad2`) requested changes with
  three blockers, all fixed. (1) A\* is shown taking the shorter side of an off-centre stamped
  footprint, with the hand-computed optimal octile cost (`lastCost`), and going straight again
  once the footprint is cleared. (2) The Rover's `Defend` could never run because `Mirror`
  always came first: the two are now one utility pick over the lanes, `StructurePressure` (from
  the new `laneScores`, counted from the calmest lane) against `HumanProximity` (the human's
  lane), weighted in `content/ai/rover.ts`. (3) Tests show the Rover choosing the pushed lane
  over the human's, the human's on a tie, and the worst lane with no human in sight.
  Should-fixes: A\* snaps a blocked start or goal to the nearest open cell (a Rover inside its
  Stronghold's footprint walks out); string pulling walks forward and stops at the first unseen
  cell; `CellHeap.clear` resets only queued cells; the human search asks `Perception` for
  Legends only and the stand-in names the rule it bends; `GameState` takes its indexes as one
  object; `Simulation` builds the world and the controllers in helpers; A\*'s limits are
  validated `GameConfig.map` values (`pathMaxExpansions`, `pathSnapCells`). Nits: the leaf test
  uses a stub `PathQuery`; doc 18's status wording; import order; the INBOX item states that A\*
  now costs inside the decision budget. Not changed: no path cache yet (a stand-in row);
  `castIntervalTicks` stays in ticks, recorded in 11 §10. Ponytail (lite): lean already.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 724 passed (724)"; client "Tests 417 passed (417)"; "Documentation check passed." One
  earlier run timed out M4's 5-lane routing scenario at its 60 s limit under coverage while the
  machine was loaded; it takes about 10 s without coverage.
- Next step: critic re-check, then the draft PR.

### 2026-10-26 — Minion system M8, critic re-check — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: the re-check (`ab0dad2..1da6bbc`) confirmed the three blockers fixed and found
  a new one: `npm run check` failed because M4's 3- and 5-lane routing scenarios took 57–60 s
  under coverage against a 60 s limit. Timed at `9f3842c` (before M8) they were as slow, and a
  profile put three quarters of the time in `SpaceSystem`: M2a's `SpatialHash.rebuild` cleared
  and prefix-summed a per-cell array of hundreds of thousands of cells every tick. Root-cause
  fix: `rebuild` sorts the points by cell and index and queries binary-search each cell's run,
  so the cost follows the unit count (the scenarios now take 5–9 s under coverage), with a
  regression test on a 10^6 × 10^6-cell world. This departs from 10 §5's counting-sort storage,
  so it is a better-than-design item in INBOX and doc 10 §12. Should-fixes: doc 11 §10
  describes the Rover's `Lane` pick; doc 03's config table lists the A\* fields; INBOX lists the
  Rover's lane weights and the calmest-lane rule. Nits: `mostLaneScore` replaces the Rover's
  copy of the score maximum; a full lane tie goes to the middle lane (tested);
  `UtilityScorer.best` is generic over the option id; TSDoc fixes. Not changed: no cross-field
  check of `pathSnapCells` against footprint sizes.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 726 passed (726)"; client "Tests 417 passed (417)"; "Documentation check passed."
- Next step: critic re-check, then the draft PR.

### 2026-10-26 — Minion system M8, critic round 3 — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: the third critic pass (`1da6bbc..8b84fd3`) approved: the check is green (the
  routing scenarios take 8–13 s under coverage) and the new `SpatialHash` is correct. Its nits
  applied: `rebuild` throws a `RangeError` (tested) when cells × points would make the sort keys
  inexact; the TSDoc and the INBOX sign-off item say a rebuild is O(n log n) with one view object
  per rebuild, and that a NaN position is never found; an INBOX line is re-wrapped.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 727 passed (727)"; client "Tests 417 passed (417)"; "Documentation check passed."
- Next step: the draft PR.

### 2026-10-27 — Phase 2 / sprint 2.2 — feat/minion-m8-rover-astar (owner sign-offs) — SamarjitBhogal + Claude Code

- What was done: SamarjitBhogal accepted both M8 better-than-design items in chat. Doc 10 §5
  now describes the sorted `SpatialHash` layout (O(n log n) rebuild, one view per rebuild) and
  §12 drops the deviation; doc 11 §6 says a bot's A\* is a `PathQuery` inside the decision
  budget, and sprint 3.2's done-when and the minion plan's M8 row follow. The Rover and cast
  numbers stay as built (design docs first, else the agent's judgement). INBOX records the
  decisions. Docs only.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 727 passed (727)"; client "Tests 417 passed (417)"; "Documentation check passed."
- Next step: merge the updated M3 branch in, so this PR carries the M2b and M3 answers too.

### 2026-10-27 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners (owner answers) — SamarjitBhogal + Claude Code

- What was done: SamarjitBhogal answered the M3 INBOX item in chat. Roster order for bot lanes
  is accepted, so doc 18 §8 says roster order; base healing is out of the minion system's scope
  for now (the Phase 3 plan's laner test says so); the bot numbers stay as built (design docs
  first, else the agent's judgement). The INBOX item records the decision. Docs only.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 680 passed (680)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: none for M3; merge after #44.

### 2026-10-27 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers (DISC-24 tower shift, sign-off) — SamarjitBhogal + Claude Code

- What was done: on SamarjitBhogal's answers in chat. (1) DISC-24's shift is built: a team's
  base-stat point starts at mid-lane and moves toward the enemy by
  `MINION_STRENGTH.shiftPerTowerLost` (0.1 of the lane, `TUNE`, the agent's judgement with no
  reference) for each lane tower the enemy has lost on that lane, capped at `maxBasePoint` (0.9);
  the curve is `m(t) = clamp(1 + k · (1 − t / c), min, max)`. `TeamState.enragedByLane` is renamed
  `towersLostByLane`, since enraged and the shift read the same count, which `EnragedSystem`
  keeps. New `MinionStrengthStep` test. (2) `EnragedSystem` as its own system is accepted: 03 §4's
  `structure-destroyed` and `horde-spawned` rows name it; docs 05 and 18 describe the shift. The
  INBOX item records the decision; the floor stays 1.0 until the owner says otherwise.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 668 passed (668)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: none for M5a; nothing emits `structure-destroyed` until M2c, so the shift is live
  only in tests until then.

### 2026-10-27 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers (critic on the tower shift) — SamarjitBhogal + Claude Code

- What was done: the `architecture-reviewer` critic approved 2af508f with one should-fix: the
  shift's direction is the agent's reading of DISC-24, not the owner's decision. INBOX now
  records only what the owner decided and asks the direction as its own question, with
  readings (a), built as an interim, (b) and (c). Nits applied: `MinionStrengthStep` refuses a
  base-stat point outside the lane (new test), and `StateHasher`'s variable and test name say
  lost towers (the hash tag stays `enraged`, so hashes do not change).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 669 passed (669)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: the owner picks the DISC-24 reading; merge after #44.

### 2026-10-27 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller (owner sign-offs) — SamarjitBhogal + Claude Code

- What was done: SamarjitBhogal accepted the M2b better-than-design items in chat. Doc 18 §5.2
  now says `PathingSystem` reads `Combat.targetId` and hands the strategy a target and arrival
  radius; §7's guard strategy follows; §5.1 names `state/formationSlot.ts` as the slot function's
  home; doc 11 §1 says controllers get their content through their constructor from `Simulation`
  (the §10 deviation line is gone). The INBOX item records the decision; the numbers stay as built
  (design docs first, else the agent's judgement). Docs only.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 657 passed (657)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: none for M2b; merge after #43.

### 2026-10-27 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai (MS-28 answered) — SamarjitBhogal + Claude Code

- What was done: SamarjitBhogal answered the MS-28 item in chat. The minion system does not
  control bosses; every other mob type may be driven by it. Doc 18 MS-28 is now an owner
  decision that excludes bosses, and a "Not handled here: bosses" note replaces bosses in the
  "scheduled here" note. The plan drops M7 (the numbering keeps M8 so branch and PR names stay
  valid), and its §1.1 row for bosses points to Phase 3 sprint 3.6. Doc 11 §4 and the Phase 3
  plan say `BossController` stays in sprint 3.6. Checkpoint defenders fight for the team that
  owns the point (doc 18 §7.1, doc 07 §7). The defenders' leash, and the team of an unowned
  point's defenders, are a new open INBOX item.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 633 passed (633)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: the owner answers the leash item before M6.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review — SamarjitBhogal + Claude Code

- What was done: added `.coderabbit.yaml` so CodeRabbit reviews every PR into `main` or a
  `phase/*` branch (drafts included) by `.claude/skills/pr-review/SKILL.md`: the skill, the
  checklists, `AGENTS.md` files, the code-structure doc and `CONTRIBUTING.md` are loaded as code
  guidelines, a `**/*` path instruction maps the skill's severities, and a blocking
  (`mode: error`) pre-merge check holds the skill's blocker list. `auto_approvals.enabled` lets
  CodeRabbit request changes on blockers and approve once they are resolved. The config
  validates against CodeRabbit's `schema.v2.json`. `docs/process/git-workflow.md` §review
  rules notes it.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; "Documentation
  check passed."; core "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 225ms".
- Next step: the owner makes CI a required status check on `main` and `phase/*` (CodeRabbit
  cannot run `npm run check`), then confirms CodeRabbit reviews this branch's PR.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review (pre-PR gate) — SamarjitBhogal + Claude Code

- What was done: pre-PR gate on the CodeRabbit config. The critic requested changes (2
  blockers). Fixes: `allow_author_approval: false`; ADR 0018 (proposed) records the decision,
  with a `guardrails.md` §1 row and a §5 note; the blocking check now fails only on the skill's
  blockers (guardrail weakening, agent product decisions; approved dependencies pass) and the
  rest are review findings; the path instruction adds the three-way classification;
  `tool-setup.md` §7 documents CodeRabbit; architecture docs and `guardrails.md` are loaded as
  guidelines. Ponytail cut 3 lines of defaults from `.coderabbit.yaml`.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 182ms"; "Documentation
  check passed." Critic second pass: approve; its should-fix items are applied
  (`override_requested_reviewers_only: true`, accurate self-approval wording, CI on `phase/*` in
  `guardrails.md` §5, ADR 0018 in `related:`).
- Next step: the product owner accepts ADR 0018 and answers whether CodeRabbit's approval
  counts toward the required approval; make CI a required check on `main` and `phase/*`.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review (CodeRabbit review of PR #48) — SamarjitBhogal + Claude Code

- What was done: addressed CodeRabbit's two major comments on PR #48. Any actionable inline
  comment makes CodeRabbit request changes, so the path instruction now posts only blockers that
  way and `should-fix`/`nit` findings as nitpicks in the summary. CodeRabbit's approval counts
  toward GitHub's required approvals, so `guardrails.md` §5 now asks for a Code Owner review
  (`.github/CODEOWNERS` lists only people) and ADR 0018 says so. The minor comment
  (`auto_pause_after_reviewed_commits: 0`) was declined and resolved: we should not demand too
  many reviews from CodeRabbit.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 192ms"; "Documentation
  check passed."
- Next step: the owner turns on "Require review from Code Owners" and required CI on `main` and
  `phase/*`, and accepts ADR 0018.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review — SamarjitBhogal + Claude Code

- What was done: second round of CodeRabbit threads on PR #48. Team decision: CodeRabbit's
  approval is enough for task PRs into `phase/*`; phase PRs into `main` keep a Code Owner
  (teammate) approval. Recorded in ADR 0018, `guardrails.md` §5, `git-workflow.md` and
  `sdlc.md` §4. Declined the PROGRESS heading nit: a note after the branch is an existing
  convention in this log.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 186ms"; "Documentation
  check passed."
- Next step: the owner enables the "phase branches" ruleset (PR, 1 approval, required CI, Code
  Owner review off), adds required CI on `main`, and accepts ADR 0018.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review — SamarjitBhogal + Claude Code

- What was done: third round of CodeRabbit threads on PR #48. `.coderabbit.yaml` reads from the
  PR branch, so `auto_approvals.overrides` now withholds CodeRabbit's approval on PRs that touch
  review or guardrail config. ADR 0018 rewritten as accepted (team decision including the
  product owner): context, numbered decision, options, consequences. The "phase branches"
  ruleset is active (PR, 1 approval, Code Owner review off, the three CI checks required).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 191ms"; "Documentation
  check passed."
- Next step: add the three CI checks as required on `main`.

### 2026-10-27 — Phase 2 / sprint 2.2 — chore/coderabbit-pr-review — SamarjitBhogal + Claude Code

- What was done: fourth round of CodeRabbit threads on PR #48. The approval override now also
  covers `.claude/skills/pr-review/**` and its `.agents/` mirror, so a PR that changes the
  review procedure needs a teammate's approval. ADR 0018 says so.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 585 passed (585)"; client "Tests 416 passed (416)"; "✓ built in 182ms"; "Documentation
  check passed."
- Next step: add the three CI checks as required on `main`.

### 2026-10-28 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the owner's answers to the merge decisions (stream B, round B17) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `7a55b2e`; the owner's answers of 2026-10-28, given in chat from a
  decision page whose items D1 to D8 the PR register's new section "Owner answers of 2026-10-28"
  defines):
  - D1, `INBOX.md` HC-T1 group (i) ("Approve all 54"): `d2b-group-i.patch` applied once
    `git apply --check` printed nothing; the 19 files equal the generator's group (i) copies
    (`b1121f5`).
  - D3, HC-B1 ("Approve all"), and D4, ADR 0019 ("Accept"): the 24 HC-T1 rows whose only open basis
    was HC-B1 or DEC-50 applied with the D2b generator's new `--apply-b17` (`e28854b`). Six rows
    tied to HC-B1 or ADR 0019 stay pending because they also carry another open item: T-11 and T-31
    (HC-Q7 (2)), T-16 (HC-F9, HC-Q8), T-23 (HC-Q2), T-29 (HC-Q14) and T-90 (HC-F7). DEC-22 gets the
    appended note HC-B1's BD1 promised.
  - D4 and D5: ADR 0019 and ADR 0020 accepted, recorded as ADR 0018 records its acceptance
    (`9f7cb80`).
  - D2, HC-Q7 (1) and (3): DEC-51's appended note and FR-111 reworded (`7b87f76`); new HC-T1 rows
    T-155 to T-157 propose the same for references 10 and 11 (pending: no row existed for them);
    HC-Q7 (3) holds a credit drafted from his words for his confirmation. He did not state the
    tools' terms, so HC-Q7 stays open for them and for (2), (4) and (5).
  - D8, HC-Q22: new DEC-57 in a new batch 2026-10-28, with his words. DEC-57 was free on all 82
    local and remote refs after `git fetch` and in every local worktree (the game-loop plan's
    working copy names DEC-57 as the next free number and assigns none).
  - D6 and D7: HC-Q21 (b) and the merge commit recorded in `INBOX.md`, the PR register (owner items,
    the integration recipe, the /pr-review's disposition cells) and the pull request's description
    (outside the repository); the merge commit departs from `docs/process/git-workflow.md`'s squash
    default (§4, §5) for this pull request only.
  - `INBOX.md` (`160d096`): HC-T1's prose and table (78 rows applied, 59 pending, each open item
    named), HC-B1, HC-Q21 and HC-Q22 ticked with his answers, HC-Q7's answer, a Done entry.
  - Every edit to a sholtzman-owned doc this round (`last-reviewed` 2026-10-28 on each doc):
    - Group (i) rows: `apps/client/AGENTS.md` T-01 to T-04, T-06; architecture 04 T-50, T-54, T-119,
      T-121; 05 T-122; 13 T-87, T-88; 17 T-123, T-124; the architecture README T-151; reference 01
      T-61 to T-65, T-103 to T-106, T-115; reference 10 T-107, T-128, T-129; reference 11 T-130,
      T-131; the decisions log T-154; reference 14 T-73, T-74; the glossary T-76 to T-78, T-108; the
      naming suggestions T-109, T-110, T-147 to T-150; the more-abilities suggestions T-111 to
      T-113; the reference README T-134, T-135; the backlog T-114, T-126; the phase 4 plan T-127;
      requirements 02 T-117; requirements 06 T-116, T-146.
    - HC-B1 and ADR 0019 rows: architecture 01 T-45; 02 T-37, T-40, T-42 to T-44, T-89; 04 T-51; 05
      T-55; 13 T-07 to T-09, T-14, T-15, T-21, T-25, T-27, T-86; 14 T-30, T-32 to T-35; 17 T-48.
    - The branch's Implementation-status notes (not design text): 01 §8, 02 §12 and 17 §12 say which
      of their rows are now in the design text; in 13 §10 the bullet on DEC-50 and DEC-52 to DEC-55
      is replaced by one on the `match` row that still waits (T-16).
    - ADR 0019 and ADR 0020: Status line, frontmatter `status: active` and description.
    - Decisions log: the batch 2026-10-28 with DEC-57; appended notes at the end of DEC-22's and
      DEC-51's decision cells (Prettier re-padded the DEC-21 to DEC-24 table, whitespace only).
    - Requirements 06: FR-111's statement, source and status; its acceptance and phase are
      unchanged.
    - PR register: the section "Owner answers of 2026-10-28", a dated status under the merge
      preconditions, the owner items, the integration recipe's intro and step 5, and five /pr-review
      disposition cells.
    - `docs/README.md` regenerated (the descriptions changed by T-103 and T-111, and ADR 0019's and
      ADR 0020's).
  - Outside the repository (`eternalus-agent-work/hud-charselect/streams/docs/`): the D2b generator
    gains `--apply-b17` and the rows T-155 to T-157; `d2b.patch` now holds the 59 pending rows over
    30 files and `EDIT-TABLE.rows.md` all 137 rows plus A-1 and A-2; `d2b-group-i.patch` is applied
    and no longer generated. The id resolver now ignores `FNV-1a`, a hash name that a group (i)
    table re-pad put on an added line. Backups in `b17-backup/`.
- Checks run, on `160d096` with this entry and the register's last fix in the working tree:
  `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 619 passed
  (619)"; client "Tests 1360 passed (1360)", statements 96.48 %; the JavaScript bundle 556.75 kB
  (gzip 174.10 kB); "✓ built"; "Checked 119 Markdown files under docs/." "Documentation check passed."
  `git apply --check d2b.patch` (the 59 pending rows) prints nothing; the post-B17 tree plus that
  patch equals round B16's fully patched copies in all 36 files of B16's patch except this round's
  own edits (the four status notes, T-155 to T-157), `last-reviewed` ignored; the id resolver: 958
  ids, 0 without a definition (it resolves D1 to D8 to the architecture README's decision rows, the
  first definition it finds; the register's new section defines the decision page's D1 to D8 and
  says they differ).
- Next step: the owner's remaining answers (the tools' terms in HC-Q7 (1) if he wants them stated,
  the credit draft in HC-Q7 (3), the rest of HC-T1); the code change to `assetLicences.ts` once he
  confirms the credit; then, once the minion stack and `feat/weapons` have merged into
  `phase/2-sprint-2-work`, the one integration with the register's recipe (HC-Q21 (b)), and the pull
  request, merged with a merge commit.
- Flag for the owner: the requirements README ("How to cite and change a requirement") and NFR-010
  change a requirement only through an accepted ADR. FR-111 was reworded on his answer to HC-Q7 (1),
  which the item said would decide its wording, and on DEC-51's note; no ADR records it.
- Correction (`b1121f5`'s message is not rewritten): it says T-103 and T-113 changed the two index
  descriptions; they are T-103 and T-111.

### 2026-10-28 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the owner's non-blocking answers (stream B, round B18) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `5415d6d`: `a6ed088` ADR 0022, `ac007bd` the decisions log,
  `a1c03fb` the applied rows, `bdafffa` INBOX and the register; the owner's 42 answers of
  2026-10-28 to the non-blocking questions, given in chat from a second decision page whose keys
  N1 to S2 the PR register's new section "Owner answers of 2026-10-28 (non-blocking)" defines; his
  verbatim answers and a ledger, one row per answer with where it is recorded, are outside the
  repository in `eternalus-agent-work/hud-charselect/decisions/`):
  - `INBOX.md`: an "Answered 2026-10-28" line with his words under each of the 34 items he answered;
    HC-F4, HC-F5, HC-F7, HC-F9, HC-Q6, HC-Q10, HC-Q12, HC-Q14 and HC-Q15 ticked; HC-T1's answer
    and its regenerated table (127 rows applied, 16 pending); his Sprint 3 list in HC-U1; the
    register rows CD-25, CD-30 and CD-38, row T-153's section and rows T-155 to T-157 explained by
    name and content; a Done entry.
  - Decisions log: a new batch 2026-10-28 with DEC-58 to DEC-70 (his rename, "still not final";
    the `harbinger` id and the "Coming Soon..." card; the fixed 60 s countdown and the locked view;
    the bot rosters; the HUD rules; the class kits; the weapons; the detail rows and the View
    Details modal; the developer hotkey; Cinzel everywhere; load on demand; the destroyed-structure
    look; sub-class gameplay next sprint), his words quoted, readings marked; notes appended to
    the decision cells of DEC-48, DEC-49, DEC-51 and DEC-57 (Prettier re-padded those two tables,
    whitespace only). DEC-58 to DEC-70 were free on all 82 local and remote refs after `git fetch`,
    in every local worktree and in `INBOX.md`.
  - ADR 0022 (new, accepted on his delegation, "I don't care what number is used"): records his
    answer that made FR-111's rewording of round B17, as NFR-010 asks; adds nothing beyond it.
    0022 was free on every ref; 0021 stays the game-loop plan's. `docs/README.md` regenerated.
  - Every edit to a sholtzman-owned doc this round (`last-reviewed` 2026-10-28 on each):
    - HC-T1 rows applied (49, `--apply-b18` of the D2b generator): `AGENTS.md` T-100;
      `CONTRIBUTING.md` T-136; `apps/client/AGENTS.md` T-05; architecture 01 T-46; 02 T-36, T-38,
      T-39, T-41, T-138; 04 T-101, T-120; 05 T-139; 06 T-56, T-57; 08 T-58, T-79 (a new §11
      status section); 09 T-59; 13 T-11, T-16 to T-20, T-22, T-24, T-26, T-28, T-29, T-90; 14
      T-31, T-153; 16 T-140; 17 T-47, T-102; plans phase 1 T-80 (sprint 1.4's `Match` task
      ticked), T-85; phase 2 T-145 (a new sprint 2.8 task); phase 3 T-84; phase 4 T-83; phase 5
      T-81, T-82; reference 08 T-141; reference 11 T-132; the glossary T-133; the suggestions
      README T-142; the naming suggestions T-143, T-144; requirements 02 (CP-13) T-137;
      requirements 06 (FR-047's statement) T-118.
    - Implementation-status notes (not design text): the lead sentences of 01 §8, 02 §12, 06 §10,
      14 §14 and 17 §12 now say their rows are in the design text; 13 §10's first bullet now names
      what still waits (the `character-select` and `menu` → `loading` rows, §3's HUD rows); 06
      §10's camera bullet adds that the developer hotkey (DEC-66) is not built.
    - Decisions log, ADR 0022 and the PR register's new section, as above; `last-reviewed` only on
      06, 08, 09, 16, the phase 1, 2, 3 and 5 plans, reference 08 and the suggestions README (the
      others already had 2026-10-28).
  - Not applied, with reasons (`INBOX.md` HC-T1): T-10 and T-13 held, because his bots are filled
    at LOCK IN with the enemy mirroring the player (DEC-61), which changes where the rosters are
    completed; T-12 and T-75 redrafted to DEC-60 and applied with that build; T-23 redrafted to
    his HUD rules (DEC-62), for his approval; T-152 waits for his list of enhancements; T-155 to
    T-157 explained, for his approval; T-125 is SamarjitBhogal's. New rows T-158 to T-161
    (`flying` to `harbinger` in architecture 04 §1 and §12, 17 R1 and the phase 4 plan's sprint
    4.1; approved with HC-F2, applied with the content rename) and T-162, T-163 (reference 12
    OQ-02 and the naming suggestions; for his approval).
  - Outside the repository: the D2b generator gains `--apply-b18`, the redrafts and T-158 to
    T-163; `d2b.patch` now holds the 16 pending rows over 11 files. Backups in `b18-backup/`.
- Checks run, on `5415d6d` with all of this round's edits in the working tree (this entry's
  checks line still a placeholder): `npm run check` → `EXIT=0`: "All matched files use Prettier
  code style!"; core "Tests 619 passed (619)", statements 99.19 %; client "Tests 1360 passed
  (1360)", statements 96.48 %; the JavaScript bundle 556.83 kB (gzip 174.14 kB); "✓ built";
  "Checked 120 Markdown files under docs/." "Documentation check passed."
  `git apply --check d2b.patch` (the 16 pending rows) prints nothing; the post-B18 tree plus that
  patch equals round B17's fully patched copies in all 30 files of B17's patch except this
  round's own edits (T-12, T-23, T-75 and T-152 redrafted, T-158 to T-163, the status notes),
  `last-reviewed` and table padding ignored; before any change, the B17 generator reproduced every
  B17 output byte for byte on `5415d6d`. The id resolver: 1010 ids, 0 without a definition (it
  resolves a decision-page key such as N2 or F10 to the first definition it finds; the register's
  new section defines the page's keys and says they differ).
- Next step: the build work his answers order (the content rename and the "Coming Soon..." card;
  the fixed countdown, the locked view and the bot rosters; the HUD's empty frames; the
  destroyed-structure look; the developer hotkey; Cinzel in the menus; load on demand; step errors
  to the session; the art-id guard), each with its doc rows; his open answers (the bots' Legends,
  the weapon panel, CD-25's mask, the Magus description, HC-Q7 (1) and (4), the enhancements,
  T-155 to T-157, T-162, T-163, T-23); next sprint: the class kits and sub-class gameplay; then
  the integration with the sibling pull requests (HC-Q21 (b)).

### 2026-10-28 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the critic's check of round B18, loop 1 (stream B, round B19) — docs/hud-charselect-docs — sholtzman + Claude Code

- What was done (docs only, on `0cd98b7`: `f35683d` ADR 0023, `bfd6607` the corrected rows,
  `38dc4d1` the decisions log, `6f0430c` INBOX and the PR register). The architecture critic, loop 1
  of the owner's three, read the 49 rows round B18 applied against the design at `230a330`: no
  blocker, 3 should-fix findings and 7 nits (its report is outside the repository, in
  `eternalus-agent-work/hud-charselect/decisions/record-and-research.json`). All ten are fixed:
  - Should-fix: `cancel-match` left 13 §3's `CharacterSelectScreen` Emits (T-166; no `ui/` file
    emits it, DEC-60); 13 §6.2 now gives the reason 13 §10 gives for reading the pause key in `ui/`
    (a paused match's stopped loop cannot read it) and the `clientActions` sketch marks
    `pause-menu` as the exception (T-169, T-170); the content-id rule cites the new ADR 0023 and
    `INBOX.md` HC-Q18 (4) instead of ADR 0018 point 5, which covers Legend ids only (T-175 to
    T-179, and the basis cells of HC-T1 rows T-100 to T-102 and T-136 to T-144).
  - Nits: the owner's Keep of 2026-10-28 beside the `Recommendation:` labels of HC-F9, HC-F7 and
    HC-Q14, and `--text-min` named in place of a copied 12 px (T-164, T-167, T-168, T-169); the
    `MemoryStorageAdapter` target kept (T-165); 02 §3's interim wording moved to 02 §12 (T-171);
    09 §2's sentence order (T-172); the exact test name (T-173); "no non-test file" (T-174);
    `Recommendation:` notes appended to DEC-61 and DEC-62 for the recorder's interim defaults.
  - ADR numbers: 0023 was free on all 82 local and remote refs after `git fetch`, in every local
    worktree, in `INBOX.md` and in `eternalus-agent-work/`, and is used for the content-id record.
    **0024 is reserved for the coming "load on demand" ADR** (DEC-68; INBOX HC-Q20). The load-on-
    demand research (`eternalus-agent-work/hud-charselect/decisions/research/load-on-demand.md`)
    calls that ADR "0023" while leaving the number to the orchestrator; read it as 0024. 0021
    stays the game-loop plan's.
  - Every edit to a sholtzman-owned doc this round (`last-reviewed` already 2026-10-28 on each):
    - HC-T1 rows applied (16, `--apply-b19` of the D2b generator): `AGENTS.md` T-175; architecture
      02 T-171; 04 T-176; 09 T-172; 13 T-164 to T-170; 17 T-177; the phase 1 plan T-173, T-174;
      the naming suggestions T-179; requirements 02 (CP-13) T-178. Prettier re-padded 13 §2's
      table, whitespace only.
    - Implementation-status notes (not design text): 13 §10's Session bullet (`SessionController`
      takes no `persistence` yet, so its transitions test has no `MemoryStorageAdapter`) and 02
      §12's Assets bullet (the generated `assets/manifest.json` of 14 §11 stays planned).
    - The decisions log: notes appended to the decision cells of DEC-61 and DEC-62 (the rows are
      not rewritten; no other row changed).
    - ADR 0023 (new, accepted on the owner's delegation of 2026-10-28, as ADR 0022 was;
      `docs/README.md` regenerated); the PR register's new section "The critic's check of round
      B18 (loop 1)"; this entry.
    - `INBOX.md` (not under `docs/`): HC-T1's round B19 bullet and regenerated table, a line under
      HC-Q18 naming ADR 0023, a Done entry.
  - Not changed: T-12's pending redraft still names `cancel-match` as a trigger; HC-T1 flags it for
    the DEC-60 build. The TSDoc of `lockedClasses.types.ts` and `legendSpecs.types.ts` still cites
    ADR 0018 point 5 (code; ADR 0023 says it can cite the new record when that code next changes).
  - Outside the repository: the D2b generator gains T-164 to T-179, `--apply-b19`,
    `B19-APPLIED.rows.md` and `basis_b19()`; its README records the round. Backups in
    `b19-backup/`. The new rows were first numbered after the row each corrects, with a letter
    suffix, and renumbered before any commit, because a six-character id would have re-padded all
    of HC-T1's table (pc-04).
- Checks run, on `0cd98b7` with all of this round's edits except this entry in the working tree:
  `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 619 passed
  (619)", statements 99.19 %; client "Tests 1360 passed (1360)", statements 96.48 %; the
  JavaScript bundle 556.83 kB (gzip 174.14 kB); "✓ built"; "Checked 121 Markdown files under
  docs/." "Documentation check passed." Before any change the B18 generator reproduced every B18
  output byte for byte on `0cd98b7`. After it, `git apply --check d2b.patch` (the 16 pending rows)
  prints nothing; the patched copies differ from round B18's only by this round's own edits (04,
  13, 17 and the naming suggestions; the other seven files are byte for byte the same); no edit-
  table cell is wider than its column, so the inline table changes only in its 12 basis cells and
  16 new rows. T-164 to T-179 were free on every ref and in the agent working folders. The id
  resolver against `230a330`, with this entry written: 1028 ids, 0 without a definition.
- Next step: a second critic loop on round B19 if the coordinating session runs one (two of the
  owner's three remain); then the build work round B18 listed, ADR 0024 (load on demand) among it.

### 2026-10-29 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the owner's build-plan answers (batch 1 docs pass, round B20) — feat/hud-plan-b1 — sholtzman + Claude Code

- What was done (docs, plus code comments): `3849c8b` the applied rows, `4fca16b` two Nadirev
  comments, `90442f6` the records; on 2026-10-30 the critic's loop 2 (approve, no blocker) and its
  ponytail review were applied in place to this unmerged text, in one `docs(docs)` and one
  `chore(client)` commit. On 2026-10-29 the owner answered the build plan's P1 to P11 and the
  enhancement review page (verbatim in
  `eternalus-agent-work/hud-charselect/decisions/owner-answers-2026-10-29-plan.md`), with the
  instruction: "Answers must be documented in the code so I do not need to make these decisions
  again."
  - Decisions log: DEC-100 to DEC-108 (numbering in the log's batch intro), and dated notes on
    DEC-48, DEC-51, DEC-53, DEC-57, DEC-59 to DEC-62, DEC-65, DEC-66 and DEC-69.
  - HC-T1: T-155 to T-163 applied; the critic's loop 2 (round B20a) added T-180 and restored the
    marker T-155 had dropped; 7 rows pending (`INBOX.md` HC-T1).
  - Every edit to a sholtzman-owned doc (detail in the commits; `last-reviewed` bumped on each but
    this log):
    - `docs/architecture/04-entity-architecture.md`: HC-T1 T-158, T-159 (first line only), T-180.
    - `docs/architecture/17-extension-recipes.md`: T-160.
    - `docs/plan/phase-4-legends-abilities-and-loadouts.md`: T-161.
    - `docs/reference/game-design/10-art-and-lore.md`: T-155.
    - `docs/reference/game-design/11-mvp-scope.md`: T-156, T-157.
    - `docs/reference/game-design/12-open-questions.md`: T-162.
    - `docs/reference/suggestions/naming.md`: T-163.
    - `docs/reference/game-design/13-owner-decisions-log.md`: the new batch and the eleven notes.
    - `docs/plan/ui-enhancements-plan.md`: DEC-100's values (UE-01, UE-06, UE-07, UE-08, UE-12,
      every default on) and the answered owner question.
    - `docs/changelog/pr-feat-hud-and-character-select.md`: the section "Owner answers of
      2026-10-29"; notes on ruling I-82 and roster item P8.
    - `docs/plan/PROGRESS.md`: this entry.
    - `INBOX.md` (not under `docs/`): dated notes on the answered items, HC-T1's bullet and table, a
      Done entry; HC-Q1 (1)'s "Necromancer" is the question as asked on 2026-10-17 and is left as
      written.
  - Code comments: Nadirev cites DEC-58 (`4fca16b`); `RETIRED_NAMES` cites DEC-49 and DEC-58, and
    `--font-game` cites DEC-67 (the `chore(client)` commit).
  - Stale text that changes with the build: what `INBOX.md` HC-F1, HC-F8 and HC-Q4 track, and also
    13 §10's status note, reference 14 §5, `bridge/selectors/selectStructureStrip.ts` (the Wall
    tile) and `game/input/keybindings.ts` (no V).
- Checks run: `npm run check` EXIT=0, core 620/620, client 1363/1363; `npm run docs:check` passes.
- Next step: merge into `feat/hud-and-character-select`; steps 6 and 7 of the build plan.

### 2026-10-29 — Phase 2 / sprint 2.2 — chore/ci-drop-macos — SamarjitBhogal + Claude Code

- What was done: CI matrix drops `macos-latest` and keeps `ubuntu-latest` and `windows-latest`,
  to save Actions minutes on the education plan. macOS behaves like Linux for the Node tooling,
  and the git hooks plus the local `npm run check` still run on macOS machines. `guardrails.md`,
  `git-workflow.md`, `sdlc.md`, the PR checklist, the harness doc, phase exit criteria and
  NFR-019 / ES-07 updated to match (requirement change needs sholtzman sign-off on the PR).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 608 passed (608)"; client "Tests 416 passed (416)"; "✓ built in 225ms"; "Documentation
  check passed."
- Next step: the repo admin removes the `npm run check (macos-latest)` required check from the
  `main` protection and the "phase branches" ruleset.

### 2026-10-29 — Phase 2 / sprint 2.2 — chore/ci-drop-macos — SamarjitBhogal + Claude Code

- What was done: CodeRabbit review on PR #50. Added ADR 0019 (proposed) because requirement
  changes need an ADR plus product-owner acceptance (`docs/requirements/README.md`). NFR-019,
  ES-07 and the `ci.yml` comment now say macOS developers run the full check locally; the git
  hooks run only `check:quick` and are not full coverage.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 608 passed (608)"; client "Tests 416 passed (416)"; "✓ built in 230ms"; "Documentation
  check passed."
- Next step: sholtzman accepts ADR 0019 on the PR (then flip its status to accepted); the admin
  removes the macOS required check.

### 2026-10-29 — Phase 2 / sprint 2.2 — chore/ci-drop-macos — SamarjitBhogal + Claude Code

- What was done: ADR 0019 marked accepted by the repository admin (SamarjitBhogal); no separate
  product-owner sign-off needed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 608 passed (608)"; client "Tests 416 passed (416)"; "✓ built in 226ms"; "Documentation
  check passed."
- Next step: the admin removes the `npm run check (macos-latest)` required check, then PR #50
  merges.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m1-marching — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (CI drops macOS, ADR 0019) into PR #38 and
  answered its CodeRabbit threads: `StateHasher.test.ts` pins the no-horde hash input and covers
  horde progress, member ids, `issuedIds`, `unitsRequested` and `unitsSuppressed`; architecture 03
  no longer says `GameState` lacks `recentCommands`; architecture 10 says `SpatialHash` cells
  yield items in reverse insert order.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests 639 passed (639)"; client "Tests 415 passed (415)"; "✓ built in 222ms"; "Documentation check passed."
- Next step: merge this into the stacked minion PRs (#39, #40 and up).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: merged the updated M1 (with `phase/2-sprint-2-work`) into PR #39 and answered
  its CodeRabbit threads. `SpawnSystem` validates the opening and scheduled waves when it is built
  (unknown mob, wrong weight class → `ContentValidationError`) and keeps the Stronghold as a
  spawner even without recurring waves, so its opening hordes still spawn. The horde integration
  test derives its minion count from the config; the plan's M4 blocker is M1; the core
  `AGENTS.md` import table matches architecture 02 (`ai/` may import `content/` types).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  666 passed (666)"; client "Tests 415 passed (415)"; "✓ built in 175ms"; "Documentation check
  passed."
- Next step: merge this into the enemy-AI plan (#43) and M2b (#44).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m1-marching — SamarjitBhogal + Claude Code

- What was done: CodeRabbit on PR #40 (which carries M1's commits): team spawn counters change
  only through `GameState.recordSpawnRequest`, which rejects a spawned count outside
  0..requested (architecture 03 §2); `TeamState` fields are readonly and `SpawnSystem` calls it.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  639 passed (639)"; client "Tests 415 passed (415)"; "✓ built in 236ms"; "Documentation check
  passed."
- Next step: merge into M2a (#39) and M4 (#40) and up the stack.

### 2026-10-29 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai — SamarjitBhogal + Claude Code

- What was done: merged the updated M2a (with M1's CodeRabbit fixes and `phase/2-sprint-2-work`)
  into PR #43; kept this branch's M6/M8 plan rows and tags beside M2a's M4 blocker fix. Earlier
  PROGRESS entries stay as written (historical records, owner's call).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  666 passed (666)"; client "Tests 415 passed (415)"; "✓ built in 227ms"; "Documentation check
  passed."
- Next step: merge into M2b (#44).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: merged the updated enemy-AI plan (M2a, M1 and `phase/2-sprint-2-work`) into PR
  #44, resolving its conflict, and answered its CodeRabbit threads. `followerIndex` in
  `state/formationSlot.ts` is the one follower-index rule; `MinionController.isAtSlot` uses it, and
  `PathingSystem` now counts every follower, so a member skipped this tick no longer shifts the
  slots behind it (regression test fails on the old loop).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  692 passed (692)"; client "Tests 415 passed (415)"; "✓ built in 234ms"; "Documentation check
  passed."
- Next step: merge into M5a (#45) and M3 (#46).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: merged the updated M2b into PR #46 and answered its CodeRabbit threads. Owner
  decisions recorded in INBOX (M1 item): first heavy horde at the countdown's end; horde
  membership only in `state.hordes`, so doc 18 §3.2, §4, §9 and 15's invariant drop `hordeId`.
  Guard tests now assert outcomes (`HordeSystem` without a map, `PathingSystem` unknown formation,
  no map, no horde) and the horde invariant test checks one violation's id and entity.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  718 passed (718)"; client "Tests 416 passed (416)"; "✓ built in 207ms"; "Documentation check
  passed."
- Next step: merge into M8 (#47).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: merged the updated M2b (M2a, M1 and `phase/2-sprint-2-work`) into PR #45. With
  M1's readonly `TeamState`, `towersLostByLane` now changes only through
  `GameState.recordTowerLost`, which `EnragedSystem` calls; tests use it instead of writing the
  record. Earlier PROGRESS entries stay as written (owner's call).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  705 passed (705)"; client "Tests 415 passed (415)"; "✓ built in 268ms"; "Documentation check
  passed."
- Next step: none for M5a; M3 (#46) and M8 (#47) next.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m4-flow-fields — SamarjitBhogal + Claude Code

- What was done: merged the updated M1 (with `phase/2-sprint-2-work`, the M1 CodeRabbit fixes and
  the `GameState.recordSpawnRequest` counter guard) into PR #40 and answered its CodeRabbit
  threads. Spawn-wave validation landed in M2a (PR #39) and reaches M4 through the merge order.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  661 passed (661)"; client "Tests 415 passed (415)"; "✓ built in 229ms"; "Documentation check
  passed."
- Next step: merge into M8 (#47) after M3.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: merged the updated M3 and M4 (with every lower minion PR and
  `phase/2-sprint-2-work`) into PR #47, resolving the `GameState` `{ space }` constructor in the
  merged tests, and answered its CodeRabbit threads. `SpatialHash.queryCircle` binary-searches
  once per covered row instead of once per cell (same results; the Rover's 400 m sense query got
  cheaper); doc 10's sketch marks `radii` and `queryRect` as planned; Sprint 3.2's A\* item no
  longer claims camp chases (M6 owns them).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  765 passed (765)"; client "Tests 417 passed (417)"; "✓ built in 201ms"; "Documentation check
  passed."
- Next step: none; all minion PRs are merged up to date with `phase/2-sprint-2-work`.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m1-marching — SamarjitBhogal + Claude Code

- What was done: second CodeRabbit round (threads on #38, #40, #44, #45). `EntityStore.countOnTeam`
  counts living units only, so a unit killed earlier in the tick no longer blocks a wave under the
  cap before `DeathSystem` removes it (regression test fails on the old count). `StateHasher`
  tests cover counters without any horde and change only `memberIds` (two-member horde).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  641 passed (641)"; client "Tests 415 passed (415)"; "✓ built in 319ms"; "Documentation check
  passed."
- Next step: merge up the stack again.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: second CodeRabbit round on PR #39. Owner signed off `ai/` importing `content/`
  types; architecture 11 §1 now matches 02 §2 and the core `AGENTS.md` (recorded in the PR
  description). The brain hash test also varies `controllerId` and `profileId`. Merged M1's
  living-unit cap fix.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  668 passed (668)"; client "Tests 415 passed (415)"; "✓ built in 179ms"; "Documentation check
  passed."
- Next step: merge up the stack again.

### 2026-10-29 — Phase 2 / sprint 2.2 — fix/phase-2-failing-tests — SamarjitBhogal + Claude Code

- What was done: CI on `phase/2-sprint-2-work` failed on Windows: `LaneFlowFields.test.ts`
  "mirrors each lane's Light field onto its Dark field: 5 lanes" timed out (6.3 s > 5 s) under
  coverage. It ran three `expect`s per grid cell; it now finds the first non-mirrored cell in a
  plain loop and asserts there is none (2088 ms → 27 ms locally with coverage). Same check:
  mask, integration and mirrored direction per cell; a no-flip mutation fails it.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  663 passed (663)"; client "Tests 415 passed (415)"; "✓ built in 165ms"; "Documentation check
  passed."
- Next step: merge into `phase/2-sprint-2-work` so the phase PR goes green.

### 2026-10-29 — Phase 2 / sprint 2.2 — fix/phase-2-failing-tests — SamarjitBhogal + Claude Code

- What was done: PR #53's Ubuntu job then timed out on `Simulation.hordes.test.ts` "gives the same
  hash on the generated map for the same seed, tick for tick" (5.09 s; 1.5 s locally). Core's
  `vitest.config.ts` now sets `testTimeout: 60_000`, so no whole-match simulation test fails on
  runner speed alone. No test or assertion changed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  663 passed (663)"; client "Tests 415 passed (415)"; "✓ built in 174ms"; "Documentation check
  passed."
- Next step: merge into `phase/2-sprint-2-work`.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batch 2 of the build plan (steps 6 to 9 and DEC-109; docs pass, round B21) — feat/hud-plan-b2 — sholtzman + Claude Code

- What was done: batch 2 built steps 6 to 9 of the build plan and DEC-109 in 14 commits on
  `9620398` (`4f1d2b5` to `20bf6ef`): the bot roster content and the bots filled at LOCK IN under
  a 60 s countdown that LOCK IN does not end (DEC-60, DEC-61, DEC-102); the "Failed to Choose
  Legend" popup (DEC-102); the locked view, with Esc on the Legend step only (DEC-60); the Legend
  panel's Ultimate / Abilities rows, Oracle's Unison Ward as ability 1 (DEC-65, DEC-103); 32 px
  Legend card titles (the owner's edit of frame 58:271); the `view-details` action on V and View
  Details on both selection steps (DEC-103); the alternate layout's View Details and Select Class
  (DEC-109). This docs pass (round B21) records it:
  - HC-T1 (the D2b generator outside the repository, round B21): T-10, T-12, T-13, T-75 and T-152
    redrafted; T-181 to T-190 new; nothing applied; 17 rows pending (`INBOX.md` HC-T1).
  - Every edit to a sholtzman-owned doc (`last-reviewed` bumped on each but this log):
    - `docs/architecture/13-game-interface.md`: §10's status note (the built flow, the screens,
      the session, the bridge's `selection-locked`, View Details' interim reduce-motion reading, a
      known-gaps bullet).
    - `docs/architecture/02-code-structure.md`: §12's status note (`fillRosters.ts`, the bot
      roster, core's new type exports).
    - `docs/architecture/17-extension-recipes.md`: §12's status note (a selection step, a
      keybinding action, the bot roster).
    - `docs/reference/game-design/15-figma-frames-and-creative-decisions.md`: frame 145:2 in §1;
      rows CD-39 to CD-46; dated notes on CD-09 and CD-10.
    - `docs/reference/game-design/13-owner-decisions-log.md`: dated notes on DEC-52 and DEC-109.
    - `docs/changelog/pr-feat-hud-and-character-select.md`: "Changed since the table" marks DV-70,
      DV-71 and DV-81 superseded.
    - `docs/plan/PROGRESS.md`: this entry.
    - `INBOX.md` (not under `docs/`): notes under HC-F1, HC-F7, HC-Q5, HC-Q9 and HC-C1; HC-T1's
      bullet and table; a Done entry.
  - Not ticked: HC-Q5. DEC-109 answers its View Details question only; the Magus description and
    the class step's row titles stay open (DEC-109's appended note).
- Checks run: batch 2's `npm run check` EXIT=0, core 628/628, client 1431/1431
  (`eternalus-agent-work/hud-charselect/build-1029/check-b2-dec109.log`); its red proofs are
  `redproofs-b2-steps67.txt`, `redproofs-b2-steps89.txt` and `redproofs-b2-dec109.txt` in the same
  folder. This pass (docs only): `npm run check` EXIT=0, core 628/628, client 1431/1431,
  "Documentation check passed." (`check-b2-docs.log` there); `git apply --check` of the D2b patch
  prints nothing.
- Next step: the critic gate on `feat/hud-plan-b2`, then merge into `feat/hud-and-character-select`.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batch 2's critic loop 1 (findings F1, V1 to V6 and the nits; docs pass, round B22) — feat/hud-plan-b2 — sholtzman + Claude Code

- What was done: the architecture critic's loop 1 on batch 2 (`9620398..a37cd83`) and the visual
  shoot. Code fixes (the coordinating session, in the same working tree): F1, the three Legend
  mini portraits move from the `selection-primary` group to `selection`
  (`data/resources/selectionLegendStripAssets.ts`; 49,506 / 118,376 B move between the group
  budgets, OD-44), so the alternate layout's View Details shows them
  (`coreCatalogue.assets.test.ts` now counts the minis as drawn by both layouts); V1, View
  Details' filter
  (`ui/components/modalKeyFilter.ts`) also stops mouse buttons bound to an action, and a
  `pause-menu` button closes it; V2, `ClassDetailsScreen.test.tsx`; V4, the roster's random stream
  is injected (`SessionControllerDeps.createRosterRng`, bound in `main.tsx`) and
  `game/session/Rng.types.ts`' TSDoc corrected; V5, the comment in `LegendDetailsPanel.tsx`.
  Rejected: V3 (a test of the V press that opens View Details needs a DOM test environment, a new
  dependency only the owner approves; `INBOX.md` HC-Q23). This docs pass (round B22) records it:
  - HC-T1 (the D2b generator outside the repository, round B22): T-12 redrafted without the
    `cancel-match` trigger (V6); T-191 new (02 §6: the display loader also carries the bot roster,
    the critic's nit; the wording is the owner's); nothing applied; 18 rows pending.
  - Every edit to a sholtzman-owned doc (`last-reviewed` already 2026-10-30 on each but this log):
    - `docs/architecture/13-game-interface.md`: §10's known-gaps bullet (V1, V2, V3).
    - `docs/reference/game-design/15-figma-frames-and-creative-decisions.md`: dated notes in the
      Why cells of CD-42 (V5: no rating bars is the recorder's reading, not DEC-103's) and CD-45
      (the locked Legend's panel against DEC-60's "details of the class").
    - `docs/changelog/pr-feat-hud-and-character-select.md`: the "Integration recipe" gains two
      items for M3 (`botRoster.test.ts` restates `assignLanes`; `occupied` and the lane mix).
    - `docs/plan/PROGRESS.md`: this entry.
    - `INBOX.md` (not under `docs/`): HC-T1's bullet and table; notes under HC-C1 and HC-Q15; new
      HC-B2 (better than the design: a view over a selection step, and its name) and HC-Q23; a Done
      entry.
  - V4: no current doc says the session's only random stream is `createRng` or `LcgRng`; the old
    mentions are in dated records, which stay as written.
- Checks run: `npm run check` EXIT=0 (core 116 files / 628 tests, client 236 files / 1440 tests,
  build, "Documentation check passed."). Red proofs, each break turned its test red and was
  restored byte-identical: F1 (minis spread back into `SELECTION_PRIMARY_ASSETS`), a mini's group
  back to `selection-primary`, V1 (the button handler returns at once), V2 (no description; no
  strip; always open), V4 (LOCK IN builds its own `SeededRandom`). This pass (docs only):
  `npm run docs:check` "Documentation check passed."; Prettier clean on the touched files;
  `git apply --check` of the D2b patch prints nothing.
- Next step: the critic's loop 2 on the fixes, then merge into `feat/hud-and-character-select`.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batch 2's critic loops 2 and 3 (round B23) — feat/hud-plan-b2 — sholtzman + Claude Code

- What was done: the architecture critic's loop 2 on `a37cd83..b1bb032` approved (no blocker or
  major; loop 1's findings resolved, V3's rejection acceptable); its minor finding and nits are
  fixed in `e7f7cf4` and this round: the roster stream's name and fork move from
  `SessionController.constants.ts` (the class no longer reads them) into
  `game/session/createRosterRng.ts`, bound in `main.tsx` and the test deps, with its own test (the
  same seed repeats; the stream is apart from the seed's own); the TSDoc of `modalKeyFilter.ts`,
  `useModalKeyFilter.ts` and `ViewDetailsScreen.tsx` names the bound mouse buttons, and says that a
  `pause-menu` button's release is no longer filtered once the view closes. Declined: View Details'
  backdrop keeps the selection tokens `--selection-art-shade` and `--selection-drop-shadow` (its
  own palette; the critic agreed); ponytail loop 2's hoisted `pause-menu` match (two different
  questions, no line saved). Loop 3 on `b1bb032..e7f7cf4` approved with nits only.
  - Every edit to a sholtzman-owned doc: `docs/architecture/02-code-structure.md` §12
    "Implementation status" names `createRosterRng.ts` among the `game/session/` files (a status
    note, not design text); `docs/plan/PROGRESS.md`: this entry.
- Checks run: `npm run check` EXIT=0 on `e7f7cf4` plus this round (core 116 files / 628 tests,
  client 237 files / 1442 tests, build, "Documentation check passed."). Red proofs, each break turned its test red and
  was restored byte-identical: the button listeners left bound on unbind; the button listeners in
  the bubble phase; a second control in the class View Details; LOCK IN building its own
  `SeededRandom` (again, after the move); the roster stream without its fork; the roster stream
  off the match seed.
- Next step: merge `feat/hud-plan-b2` into `feat/hud-and-character-select` (no fast-forward, local);
  then the remaining build-plan steps.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batches 3 and 4 of the build plan merged (steps 4, 10, 11, 12 partial, 13; DEC-110 to DEC-112, DEC-114; docs pass, round B24) — feat/hud-plan-b3a — sholtzman + Claude Code

- What was done: lane 3b (merged in `dfab3f7`) built steps 4, 10 and 11: the Coming Soon void on the
  locked card (`180601d`, DEC-104), the empty live HUD kit with the Vanguard's helmet only
  (`80a9689`, DEC-101) and destroyed structures on the strip (`cf7efbe`, DEC-69, DEC-108). Lane 4
  (merged in `373e426`) built step 12 in part and step 13: a crashed match ends and returns to the
  menu with a message (`cca838d`, DEC-106) and the developer camera tools show or hide on
  Cmd/Ctrl+Shift+F3 (`e84c8aa`, DEC-105). Lane 3a built DEC-110 to DEC-112 (`b1fe73e`, `8d33344`,
  `1662eb8`, docs in `e0597fc`). DEC-114 (`1f5cb75`): the live HUD shows the art that fits the
  picked Legend (the Vanguard's Courage gadget, the Magus staff, the Bulwark's Wuuthrad) and leaves
  every other frame empty; red proofs 8/8 (`eternalus-agent-work/hud-charselect/build-1029/b34-redproofs-dec114.txt`,
  outside the repository).
  - Docs (round B24): `13-owner-decisions-log.md` gets DEC-114 to DEC-116 (the owner's answers Q1
    to Q3; no DEC-113 row, the number belongs to `docs/game-loop-and-results-plan`) and a dated
    note on DEC-101; reference 15 gets dated notes on CD-05, CD-38 and OD-37; the PR register's
    "Integration recipe" gets one item (a destroyed structure must stay published with health 0;
    check against PR #55); `INBOX.md`: HC-T1's round B24 bullet and table (T-184 redrafted, T-192 to
    T-208 new, 35 pending), status notes under HC-F2, HC-F6, HC-F8, HC-Q4 and HC-Q8, HC-Q24 to
    HC-Q26 (answered) and HC-Q27 (accept the crash-report ADR), a Done entry.
  - Every edit to a sholtzman-owned doc: the decisions log (DEC-114 to DEC-116 rows; the DEC-101
    note), reference 15 (three dated notes in Why cells and the OD-37 row), the PR register (one
    dated paragraph), this entry. The design-text changes (17 new rows and T-184's redraft) are
    pending rows in the D2b patch, not applied.
- Checks run: the merged check before DEC-114 gave EXIT=0 (core 628/628, client 1475/1475;
  `eternalus-agent-work/hud-charselect/build-1029/b34-check-merged.log`, outside the repository).
  The final check: to be filled by the orchestrator. This pass (docs only): `npm run docs:check`
  and Prettier on the touched files, `git apply --check` of the D2b patch.
- Next step: critic loop 1 (running), merge into `feat/hud-and-character-select`, the owner's
  acceptance of ADR 0025, the step-12 report lane, steps 15 and 16; step 17 waits for PRs #55 to
  #58.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batches 3 and 4's critic loop 1 (items m1, m2, n1, n3, A2, B1, M2; DEC-117, DEC-118; docs pass, round B25) — feat/hud-plan-b3a — sholtzman + Claude Code

- What was done: code fixes from the critic's loop 1 (the orchestrator's, uncommitted when this docs
  pass ran): `MatchHost` runs a client-only one-shot action from a table of action to handler
  (`runOneShotAction`, one entry: `toggle-developer-camera`; m1, DEC-117); the two default chords of
  `toggle-developer-camera` are ordered by platform at load, Cmd first on an Apple device (n1,
  DEC-118); a test ties the stored chord modifiers (`CHORD_MODIFIERS`) to the bridge's
  `ChordModifier` type (m2); the test order nit (n3); a `ponytail:` comment on `endCrashedMatch`
  (A2: the menu banner is DEC-106's interim; build-plan step 12 replaces it with ADR 0025's report
  popup and `ErrorBoundary`). Red proofs 8/8 in
  `eternalus-agent-work/hud-charselect/build-1029/b34-redproofs-loop1.txt` (outside the repository).
  - Docs (round B25): `13-owner-decisions-log.md` gets a fourth batch of 2026-10-30 with DEC-117 and
    DEC-118 (the owner's answers B1, m1 and n1; DEC-119 stays unused) and dated notes on DEC-57,
    DEC-62 and DEC-105; reference 15 gets CD-47 (a destroyed structure's look, DEC-69, `cf7efbe`);
    status notes in architecture 13 §10, architecture 06 §10 and architecture 14 §14 (the chord
    `modifiers` field added inside schema version 1); `INBOX.md`: HC-T1's round B25 bullet and table
    (T-196 redrafted, T-209 to T-212 new, 39 pending), HC-B3, HC-Q28 and HC-Q29 (answered), a Done
    entry.
  - Every edit to a sholtzman-owned doc: the decisions log (DEC-117 and DEC-118 rows; dated notes on
    DEC-57, DEC-62 and DEC-105), reference 15 (the CD-47 row), architecture 13 §10, 06 §10 and 14 §14
    (one dated status note each), this entry. The design-text changes (T-196's redraft and four new
    rows) are pending rows in the D2b patch, not applied.
  - The orchestrator, after the docs pass: the 14 §14 note words the optional field as a reading
    for the owner, not an interim, and `INBOX.md` gains HC-B4 (better than the design: an optional
    field that old saves lack needs no new save version; open). ADR 0025's draft is checked against
    the installed Vite 8.3.1 and React 19.3 types (one fix: `componentStack` may be null) and added
    as `docs/decisions/0025-error-reports-through-the-local-dev-server.md` (proposed); HC-Q27 names
    it.
- Checks run: `npm run check` EXIT=0 (core 628/628, client 1482/1482, documentation check passed;
  `eternalus-agent-work/hud-charselect/build-1029/b34-check-loop1-fixes.log`, outside the
  repository). The previous entry's final check, run on `3588904`: EXIT=0 (core 628/628, client
  1477/1477; `b34-check-3588904.log` in the same folder). This docs pass also ran `npm run
docs:check`, Prettier on the touched files and `git apply --check` of the D2b patch.
- Next step: critic loop 2, merge into `feat/hud-and-character-select`, the owner's acceptance of
  ADR 0025, the step-12 report lane.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batches 3 and 4's critic loop 2 (items V1, D1, N1 to N3) — feat/hud-plan-b3a — sholtzman + Claude Code

- What was done: the critic's loop 2 found no blocker; every loop-1 item is closed. Fixes:
  - V1 and N1: `game/input/keybindings.ts` is plain data again (no platform read; the developer
    camera chords in literal order, Ctrl first). `main.tsx` reads the platform (a user agent that
    contains "Mac") and injects it as `isApplePlatform` into `SettingsController`, which lists the
    platform's own chord first each time it publishes the settings and saves what it published
    (`ownPlatformChordsFirst` in `game/input/bindingEdits.ts`). DEC-118's behaviour is unchanged.
    Red proofs 6/6 in `eternalus-agent-work/hud-charselect/build-1029/b34-redproofs-loop2.txt`
    (outside the repository; script `redproof_loop2.py` beside it). The `main.tsx` line has no unit
    test (composition root); the type makes the flag required.
  - D1: ADR 0025 (proposed) no longer says the plugin's middleware runs before Vite's own; the
    plugin depends on no Vite middleware order or check, refuses a `Host` other than `localhost`,
    `127.0.0.1` or `[::1]` (DNS rebinding), and its Watch line names `server.allowedHosts: true`
    and `server.https`. The critic's Vite source lines were not re-read: the installed Vite chunk
    files are not readable in this session; the `allowedHosts` warning was read in Vite's types.
  - N2: `last-reviewed` bumped in architecture 06 and 14 (13 was already current). N3: the loop-1
    Done entry in `INBOX.md` names HC-B4.
  - Every edit to a sholtzman-owned doc: the decisions log (a dated note on DEC-118 and one more
    path in its last cell), ADR 0025 (§1, §2, §8 item 2, Watch), architecture 13 §10 (the status
    note names `SettingsController`), 06 and 14 (`last-reviewed` only), `INBOX.md` (a dated note
    under HC-Q28, the loop-1 Done entry, a new Done entry), this entry. No design text changed.
- Checks run: `npm run check` EXIT=0 (core 628/628, client 1485/1485, documentation check passed;
  `eternalus-agent-work/hud-charselect/build-1029/b34-check-loop2-fixes.log`, outside the
  repository), run with this entry in place.
- Next step: critic loop 3 (the last) on this round, merge into `feat/hud-and-character-select`;
  the owner's answers to HC-Q27 (ADR 0025) and HC-B4 before the PR.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, batches 3 and 4's critic loop 3 (items T1, T2, D2, D3) — feat/hud-plan-b3a — sholtzman + Claude Code

- What was done: the critic's loop 3 (the last of three) closed all five loop-2 items and found no
  blocker. Fixes:
  - T1: loop 2 deleted the four user-agent tests and left the platform check untested in
    `main.tsx`. Correction to the previous entry ("The `main.tsx` line has no unit test"): the check
    is now `isAppleUserAgent` in `apps/client/src/game/isAppleUserAgent.ts` (beside
    `developerFlags.ts`, same pattern), tested for a Mac, an iPad, an iPhone, Windows and Linux;
    `main.tsx` passes it `window.navigator.userAgent`.
  - T2: the Apple row of `SettingsController.test.ts` also checks `controller.bindings`, so the
    order the controller keeps (and the next rebind swap reads) is pinned.
  - D2: DEC-118's last cell names `bindingEdits.ts` for `ownPlatformChordsFirst`. D3: one ADR 0025
    line rewrapped.
  - Red proofs 4/4 in `eternalus-agent-work/hud-charselect/build-1029/b34-redproofs-loop3.txt`
    (outside the repository; script `redproof_loop3.py` beside it). No critic loop 4 (the owner's
    limit is three); these fixes have red proofs and a full check, not a critic read.
  - Every edit to a sholtzman-owned doc: the decisions log (DEC-118's last cell), ADR 0025 (one
    line rewrapped), `INBOX.md` (a Done entry), this entry. No design text changed.
- Checks run: `npm run check` EXIT=0 (core 628/628, client 1490/1490, documentation check passed;
  `eternalus-agent-work/hud-charselect/build-1029/b34-check-loop3-fixes.log`, outside the
  repository), run with this entry in place.
- Next step: merge into `feat/hud-and-character-select`; the owner's answers to HC-Q27 (ADR 0025)
  and HC-B4 before the PR.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, record ADR 0025's acceptance (DEC-124) and HC-B4 (DEC-125) (docs pass, round B26) — feat/hud-plan-b5 — sholtzman + Claude Code

- What was done: the owner accepted ADR 0025 ("sure. accept both. continue"), answered its three
  open questions as recommended in one dialog, and took option 1 of HC-B4. His words are kept
  verbatim in `eternalus-agent-work/hud-charselect/decisions/owner-answers-2026-10-30-adr0025-hcb4.md`
  (outside the repository).
  - Docs (round B26): `13-owner-decisions-log.md` gets a fifth batch of 2026-10-30 with DEC-124
    (ADR 0025 accepted: (a) the silent-error list of its §6 as written; (b) a screen crash outside
    a match uses a new reason `'screen-crashed'`, "The screen stopped because of an error.", and the
    same note popup; (c) the copy-mode text and a "Copy report" button) and DEC-125 (a record's
    `schemaVersion` is bumped only for a field old saves cannot satisfy), and dated notes on
    DEC-115 and DEC-116. ADR 0025 is accepted (`status: active`, its description and Status line);
    each open question carries its answer, and the two pointers to them (§5 Q2, §6 Q1) carry the
    answer in brackets. Architecture 14 §14's status note records DEC-125. `INBOX.md`: HC-Q27 and
    HC-B4 answered and ticked; dated notes under HC-Q8, HC-Q25 and HC-Q26; HC-T1's round B26 bullet
    and table (T-202, T-203 and T-207 redrafted, T-208's status changed, T-213 to T-226 new, 53
    pending); a Done entry.
  - The orchestrator: the citation comment for DEC-125 in
    `apps/client/src/data/persistence/dto/SettingsDto.ts`.
  - Every edit to a sholtzman-owned doc: the decisions log (the fifth batch's DEC-124 and DEC-125
    rows; dated notes on DEC-115 and DEC-116), ADR 0025 (frontmatter `description` and `status`,
    the Status line, the pointers to Q2 in §5 and to Q1 in §6, one answer under each open
    question), architecture 14 §14 (one dated note), `INBOX.md`, this entry; `docs/README.md`'s
    index line for ADR 0025 is regenerated from the new description. The design-text changes (14
    new rows and three redrafts) are pending rows in the D2b patch, not applied.
- Checks run: `npm run docs:check` "Documentation check passed." (122 files); Prettier clean on
  the seven touched files; `git apply --check` of the D2b patch printed nothing; the pre-commit
  `npm run check:quick` passed. The full `npm run check` was not run on this commit: the writer
  part of step 12 was being built in the same worktree, uncommitted; the lane's full check runs
  after the writer part.
- Next step: build-plan step 12 (ADR 0025 §8) in this lane: core (the external command log, the
  replay checkpoints, `exportReplay()`, `recentContext()`), then the writer, then the popup.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, build-plan step 12 (ADR 0025 §8 items 1 to 3: replay export, error-report writer, crash popup) — feat/hud-plan-b5 — sholtzman + Claude Code

- What was done: three code commits on top of `f9fbaf8`.
  - `531cd90` (core): `Simulation.enqueueCommand` logs external commands; checkpoints at tick 0
    and every `REPLAY_CHECKPOINT_EVERY` ticks; `exportReplay()`; `recentContext()` in
    `diagnostics/recentContext.ts`, shared with `InvariantRunner`; `LogContext` exported.
  - `6db5713` (writer): the dev-server plugin `apps/client/errorReportsPlugin.ts`; under
    `src/data/logging/` the `ErrorReport` types and constants, the `ReportWriter` port with its
    contract test, the dev-server and memory writers, `ErrorReporter` (the crash path, notes, and
    ADR §6's silent reports), `logWindowErrors.ts`; the match evidence chain; the `main.tsx`
    wiring; `logs/` in `.gitignore`.
  - `226e2c6` (popup): `ErrorBoundary` (the one class component, DEC-115) around the current
    screen in `App`; `CrashReportNotice` with DEC-106's words and DEC-124 (b) and (c) (asking,
    saving, saved, copy); `CrashReportFlow` and `handleScreenCrash` in `src/game/session/`; the
    reporter is a `SessionController` dependency; a loop crash and a screen crash in a match both
    report before the session leaves `match`; outside a match the session returns to the menu
    with `'screen-crashed'`. The `'match-crashed'` banner and the DEC-106 interim are removed.
- Red proofs (scripts and outputs in `eternalus-agent-work/hud-charselect/build-1030/`, outside
  the repository): core 10 breaks, writer 56, popup 54; every break RED, baseline and restore
  green, production files restored byte for byte.
- Checks run: `npm run check` EXIT 0 on `226e2c6`'s tree. Core 118 files, 634 tests; client 252
  files, 1657 tests; client coverage (lines, branches, functions, statements) 96.79 / 93.59 /
  95.23 / 97.23; "Documentation check passed." (122 files).
- Gaps reported to the owner, not changed: ADR 0025 does not define `reportCrash`'s input or a
  failed note write (the writer returns copy mode); the plugin's answer `file` uses
  `ERROR_REPORTS_FOLDER`, not its `dir` option; `ErrorReport.constants.ts` is in the app and the
  node tsconfig projects; `SESSION_TRANSITIONS` has no move to `menu` from `menu` or
  `pre-launch` (a menu crash goes back to `home`; a `pre-launch` crash keeps the popup and the
  reveal runs on); the source is `screen:<registry id>`, not the component name (names are
  mangled in a build); the saving and saved texts are recommendations, not owner words.
- Next step: the pre-PR gate (critic and ponytail, at most three loops) on `f9fbaf8..HEAD`, then
  a `--no-ff` merge into `feat/hud-and-character-select`; then build-plan step 15 (load on demand).

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, build-plan step 12's critic loop 1 (six minor items, four nits, ponytail cuts) — feat/hud-plan-b5 — sholtzman + Claude Code

- What was done: the critic (architecture-reviewer on `f9fbaf8..c228b73`) found no blockers, six
  minor items and four nits; the ponytail review found five cuts. Fixed in `dce7b0c`:
  - The report's stack text and the FATAL record keep React's component stack.
  - The popup's title comes from what crashed (`cause`: match or screen), not the session reason,
    so a crash in the pre-launch reveal says "The screen stopped because of an error.".
  - A crash number keys the dialog, so a second crash starts with an empty note.
  - A saved report whose note write failed has its own copy text (`isReportSaved`), not DEC-124
    (c)'s "could not be saved".
  - A happy-dom test with the real `App` and `GameCanvas` shows the report comes before the
    viewport detach.
  - The tick is read through `RunningMatch.currentTick()`, in a try/catch, not by building the
    evidence.
  - `SessionCrashes` owns the crash wiring; `SessionController.ts` is 310 lines.
  - `ErrorBoundary.types.ts`; the plugin tests are split in two files with shared fixtures.
  - A test links each silent-report rule's body to its log site.
  - `reportedErrorOf` moves to `data/logging/`; `logWindowErrors` reuses it; one `errorText`
    const.
  - Not done, with reasons: `ErrorReporter.withNote`'s non-JSON branch stays (it keeps `addNote`
    from rejecting; cutting it deletes a test); `logTail.slice(-LOG_TAIL_RECORDS)` stays (the one
    place the report's limit applies to both evidence sources); DEC-115 and DEC-116's "Where"
    cells stay as written (historical rows; their dated notes record the acceptance).
  - `INBOX.md`: HC-Q30 asks the owner for the popup's three texts with no owner words (saving,
    saved, note not saved) and three behaviours (the second click after a saved note, a crash in
    the pre-launch reveal, a crash of the home screen); `strings.ts` cites it.
- Red proofs: 27 breaks, every break RED in its own test file, baseline and restore green
  (`eternalus-agent-work/hud-charselect/build-1030/s12-loop1-redproofs.txt`).
- Checks run: `npm run check` EXIT 0 on `dce7b0c`'s tree. Core 118 files, 634 tests; client 255
  files, 1672 tests; client coverage 96.92 / 93.85 / 95.35 / 97.36; "Documentation check passed."
- Next step: critic loop 2 on `c228b73..HEAD`, then the `--no-ff` merge into
  `feat/hud-and-character-select`.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, build-plan step 12's critic loop 2 (one minor item, five nits) — feat/hud-plan-b5 — sholtzman + Claude Code

- What was done: the critic (on `c228b73..4ad6d72`) found no blockers, one minor item and five
  nits, and found that the three items loop 1 declined have reasons that hold. The ponytail review
  found four cuts.
  - `INBOX.md` HC-Q30 (the minor item): item 5 is built as option A until the owner answers, not
    as the recommended B; its "Today" now says the popup stays open over the starting match and
    its two buttons only close it.
  - Code (the commit after `4ad6d72`): `MATCH_CRASH_BODY` in `SessionCrashes.constants.ts`;
    `crashMatch` private; `crashNumber`'s TSDoc; `logWindowErrors` reads the message and the stack
    once per event; `ErrorReporter.test.ts` (335 lines) split into the silent path (195) and
    `ErrorReporter.crash.test.ts` (106), with the shared setup in
    `__fixtures__/errorReporterSetUp.ts`. The test count is 33 before and after (the file at
    `4ad6d72` was run beside the split files).
  - Not done, with reasons: no `SessionCrashes.test.ts`, because `SessionCrashes` is
    `SessionController`'s crash wiring moved out for the file length, and
    `SessionController.crash.test.ts` tests and red-proofs it through the session's public API; a
    sibling test would repeat those tests. Ponytail: the try/catch around the tick read stays (a
    crash path must not throw into `componentDidCatch`, `currentTick` is a port method, and a test
    holds it); `componentStack` stays a string that is `''` when React gives none (ADR 0025 §5).
  - For the PR: `GameCanvas.crash.test.tsx` imports `ui/App` from `game/` (test only, as
    `main.tsx` composes them; precedent `SettingsScreen.rebind.test.tsx`), and it holds the
    client's first `vi.mock`; `LogContext` is a new export of `@eternalus/core`.
- Checks run: no new behaviour, so no red proofs (refactors and moved tests; the existing tests
  cover them). `npm run check` EXIT 0: core 118 files, 634 tests; client 256 files, 1672 tests;
  client coverage 96.93 / 93.85 / 95.37 / 97.37; "Documentation check passed."
- Next step: critic loop 3 (the last) on this loop's diff, then the `--no-ff` merge into
  `feat/hud-and-character-select`.

### 2026-10-30 — Phase 2 / Track B (S1 carry-over) / HUD and character select, build-plan step 12's critic loop 3 (no findings) — feat/hud-plan-b5 — sholtzman + Claude Code

- What was done: the critic (on `4ad6d72..299a2da`) found nothing at any severity: every loop-2
  item fixed or declined with a reason that holds, the `ErrorReporter` test split moves the tests
  unchanged (15 `it(` and 34 `expect(` before and after), `logWindowErrors` behaves the same, and
  HC-Q30 item 5 matches the build. The gate ends after three loops with no blockers.
- Checks run: `npm run check:quick` EXIT 0 at `299a2da`; the full `npm run check` EXIT 0 ran on
  the loop-2 code (`c604ee0`'s tree; `299a2da` changes only `INBOX.md` and this file).
- Next step: the `--no-ff` merge into `feat/hud-and-character-select` waits: an unfinished merge
  of `origin/phase/2-sprint-2-work` (started 2026-10-30 18:41, not by this lane) is open in that
  worktree, and the owner chose to wait for it to be committed or aborted. Then build-plan step
  15 (load on demand).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (now with M4, PR #40) into PR #39. M4 and M2a were
  built in parallel, so the steering code was joined: `PathingSystem` keeps M2a's `state.space`
  neighbours and gains M4's flow fields (rebuilt within `flowFieldCellBudget`, one per horde lane);
  `LaneFollowMovementStrategy` routes along the field where the line to the slot is blocked and
  queries `queryCircle`; M4's own grid and `cellSize` are dropped. Doc 18's status note covers both.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  690 passed (690)"; client "Tests 415 passed (415)"; "✓ built in 174ms"; "Documentation check
  passed."
- Next step: merge into the enemy-AI plan (#43) and up the stack.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (now with the CI test-timeout fix, PR #53) into
  PR #39. The only conflict was `PROGRESS.md`; both sides' entries are kept in date order.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  690 passed (690)"; client "Tests 415 passed (415)"; "✓ built in 149ms"; "Documentation check
  passed."
- Next step: merge into the enemy-AI plan (#43) and up the stack.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: third CodeRabbit round on PR #39. Doc 18's implementation status no longer says
  the damage pipeline is missing (`combat/DamagePipeline` is built; structures have only the
  `Structure` base). `SpawnSystem` now reads definitions from the factory
  (`EntityFactory.definitions` is public read-only) and `DefaultSystemPipeline` drops its separate
  `definitions` option, so a horde request the dev-spawn handler accepted can always be spawned.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  690 passed (690)"; client "Tests 415 passed (415)"; "✓ built in 150ms"; "Documentation check
  passed."
- Next step: merge into the enemy-AI plan (#43) and up the stack.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2a-brains-perception — SamarjitBhogal + Claude Code

- What was done: at the owner's request, commented out `Simulation.hordes.test.ts` "brings every
  opening horde to its enemy end with no stuck mob" (3 and 5 lanes). With M2a's brains and
  perception the 530 s march takes about 8 s locally but 95–125 s on the GitHub runners under
  coverage, past the 60 s timeout. A named `vitest/no-commented-out-tests` disable with a reason
  sits above it. Restore it once the march is cheaper or runs in a separate non-coverage job.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  688 passed (688)"; client "Tests 415 passed (415)"; "✓ built in 155ms"; "Documentation check
  passed."
- Next step: restore the march test (owner to choose: shorter march or soak job).

### 2026-10-30 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (now with M1, M2a and M4 merged, and the CI test
  timeout fixes) into PR #43. Conflicts: doc 18's frontmatter (kept `camps` in `tags`, newest
  `last-reviewed`) and `PROGRESS.md` (both sides' entries kept in date order).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  688 passed (688)"; client "Tests 415 passed (415)"; "✓ built in 162ms"; "Documentation check
  passed."
- Next step: merge into M2b (#44) and up the stack.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: merged the enemy-AI plan (#43, now with the merged M1, M2a and M4) into PR #44.
  M2b and M4 were built in parallel, so the steering code was joined: `PathingSystem` keeps M2b's
  chase, `arrivalRadius` and `formationSlot`, and gains M4's flow fields (fourth constructor
  argument, rebuilt each tick, `context.flow`); `LaneFollowMovementStrategy` routes along the field
  where the line to its target (slot or chased unit) is blocked and stops within `arrivalRadius`.
  The M4 march tests now use the marching-only content, since M2b minions fight when hordes meet.
  `packages/core/AGENTS.md` describes the `ai/` contract as returning a `Decision` (CodeRabbit).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  714 passed (714)"; client "Tests 415 passed (415)"; "✓ built in 173ms"; "Documentation check
  passed."
- Next step: merge into M5a (#45) and M3 (#46).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: merged the updated M2b (#44, now with M4's flow fields joined in) into PR #46.
  Conflicts: doc 18's frontmatter and status note (M4 and M3 sentences both kept; lane assignment
  no longer listed as unbuilt) and `PROGRESS.md` (both sides' entries in date order).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  740 passed (740)"; client "Tests 416 passed (416)"; "✓ built in 159ms"; "Documentation check
  passed."
- Next step: owner sign-off on the `packages/core/AGENTS.md` import-boundary row (CodeRabbit
  thread); merge into M8 (#47).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: merged the updated M2b (#44, now with M4's flow fields joined in) into PR #45.
  Conflicts: `DefaultSystemPipeline` imports (both kept), doc 18's status note (M4 and M5a
  sentences both kept) and `PROGRESS.md` (both sides' entries in date order).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  727 passed (727)"; client "Tests 415 passed (415)"; "✓ built in 157ms"; "Documentation check
  passed."
- Next step: review and merge after M2b.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: merged the updated M3 (#46, with M2b's join of M4's flow fields) into PR #47. M8
  had joined M4 and M2b itself, so its side was kept for `PathingSystem`, `MovementStrategy.types`,
  `LaneFollowMovementStrategy` and the pipeline (the shared `world` grid); `laneMatch` takes
  M2b's `isMarchingOnly` flag, so the march tests stay marching-only while the determinism test
  fights. Doc 18's status note and `PROGRESS.md` keep both sides.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  765 passed (765)"; client "Tests 417 passed (417)"; "✓ built in 159ms"; "Documentation check
  passed."
- Next step: review and merge after M3.

### 2026-10-30 — Phase 2 / sprint 2.2 — docs/minion-plan-all-enemy-ai — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PRs #43 and #47. Doc 18 §7.1 no longer says
  `GuardWithinLeashInvariant` covers camp mobs and defenders unchanged (doc 15 defines it for tower
  guards; extending it is M6 work, defenders wait on §10 item 4). The minion plan's M6 blockers add
  the owner's answer on the defenders' leash and unowned-point team; its description and purpose
  exclude turrets as well as bosses, matching the coverage table. Docs index regenerated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  688 passed (688)"; client "Tests 415 passed (415)"; "✓ built in 159ms"; "Documentation check
  passed."
- Next step: merge up the stack.

### 2026-10-27 — Phase 2 / map objects — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: connected authored physical footprints to deterministic swept-circle collision,
  retaining both Cathedral entrances and all stronghold lane entrances. Added obstacle-backed
  map-object health, persistent destruction snapshots, ordinary attack targeting, walkable ruins,
  health bars and minimap invalidation. Building collapse damages owned contents through the
  shared damage pipeline. Terrain stays indestructible; Cathedral health follows its existing
  indestructible requirement. Missing scenery HP uses the owner's approved temporary value in
  content. Seeded placement and mirrored object identities are preserved. No sprite assets or
  dependencies were added. Updated the governing map, structure and physics implementation notes.
- Checks run: npm run check:quick passed. npm run check passed, exit 0: formatting, no-JS,
  lint, typecheck, knip, coverage, production build and documentation. Core 615/615 tests and
  client 435/435 tests pass. The coverage suite preserves its thresholds and time limits; the
  existing map-overlap test now rejects disjoint bounds before the same polygon checks and
  assertions. Regression coverage includes entrances, tunnelling, bridge crossings, destruction,
  walk-through ruins, replay hashes and minimap refresh. Browser preview loaded without console
  errors; the existing pre-launch placeholder limited manual gameplay verification. Verbatim tail:

  ```text
  Checked 113 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: human playtest and balance temporary scenery health. Changes remain uncommitted; no PR,
  commit or push action was performed.

### 2026-10-30 — Phase 2 / PR #30 review corrections — feat/buildings-and-map-objects — Gurshaan + Codex

- What was done: merged origin/phase/2-sprint-2-work at c5b4d23 with the owner's explicit
  approval, resolved all conflicts and restored the saved local collision/destruction work.
  Kept the merge uncommitted. Replaced ID-based selection and reflection with authored metadata
  and per-kind interior/placement registries; shared Cathedral massing, precinct and throne-room
  content; derived palace scale from generated wall footprints; centralized palette and passage
  constants. Restored append-only design text and recorded the approved mirrored-camp amendment.
  Refiled the HUD-owned input/toolbar follow-ups. Logged match seeds and mocked startup RNG in
  tests. Removed renderer caching and close-view detail from this change, preserving their code
  and tests in a local renderer follow-up patch/archive, scheduled in INBOX with Gurshaan as owner.
  SceneView again owns all draw order. Preserved the three Match explorer signatures. Added
  GameState.livingBuffTowerCount(team), excluding obstacle proxies, and the shared throne anchor
  and room bounds for the separate game-loop integration. The later coordinated rename remains
  deferred. Physical map placements are injected explicitly, preserving headless horde scenarios.
- Checks run: npm run check:quick passed; focused geometry, seed, input, collision, destruction
  and BuffTower-query regressions passed. npm run check passed, exit 0: format, no-JS, lint,
  typecheck, knip, coverage, build and documentation. Core 725/725 tests and client 428/428
  tests passed. The renderer-specific tests travel with the extracted renderer code; no
  guardrail or coverage threshold was weakened. An initial Knip runtime memory-allocation
  failure was retried; the retry identified an unused type export, which was fixed before the
  passing full gate. Verbatim final tail:

  ```text
  Checked 115 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: independent architecture critic and reviewer-owned Ponytail handoff; update PR target,
  title and description with honest gate status. The renderer follow-up still needs material
  metadata, cache activation inside SceneView, file-length/capture-layer corrections and
  camera-moving p95 measurements before its own PR. No commit, push or new PR was performed.

### 2026-10-30 — Phase 2 / Sprint 2 — PR #30 critic follow-up

- Branch: feat/buildings-and-map-objects.
- Fixed the critic's content-injection violation: Simulation supplies map-object definitions to
  WorldObjectStore; the store no longer imports global content policy. Added a custom definition
  ID and health regression. Independent code re-review approved the fix with no new blocker.
- Checks: npm run check:quick passed. npm run check passed (exit 0): 726 core tests and
  428 client tests, coverage, formatting, lint, typecheck, Knip, build and docs. Verbatim tail:

  ```text
  Checked 115 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: PR metadata update is blocked by GitHub integration permissions (403 Resource not
  accessible by integration). Prepared title, phase-branch target and description are saved
  outside the repository for manual application. Ponytail and its post-cut full check remain
  required before merge. Changes and the pending Phase 2 merge remain uncommitted and unpushed.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #44 (and the critic's follow-ups). A chasing minion no
  longer follows the lane flow field, which leads to the lane's end, not to its target:
  `PathingSystem` hands the strategy no field while a member has an attack target. Regression test
  (upstream target across the blocked lane's rift) fails on the old code. Doc 18 §5.2 says so; a
  `ponytail:` remark names the ceiling (terrain between chaser and target can stall it; A* to the
  target replaces it). Merged the enemy-AI plan's latest doc fixes.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  715 passed (715)"; client "Tests 415 passed (415)"; "✓ built in 161ms"; "Documentation check
  passed."
- Next step: merge into M5a (#45) and M3 (#46).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #46. `Simulation` now refuses a roster whose team has more
  Legends than `match.legendsPerTeam`, before anything spawns (five lanes of `legendsPerLane` 3
  held 11 laners against a cap of 10); test in `Simulation.bots.test.ts`. Merged M2b's chase fix.
  The `packages/core/AGENTS.md` import-boundary thread still needs the owner's sign-off.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  741 passed (741)"; client "Tests 416 passed (416)"; "✓ built in 179ms"; "Documentation check
  passed."
- Next step: owner sign-off; merge into M8 (#47).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #45. Doc 11's implementation status now says why
  `AiSystem` is first today and second once `CommandApplySystem` heads the pipeline (§1 keeps the
  design order; `Simulation.step()` applies commands until then, doc 03). CodeRabbit's wording
  ("after `CommandApplySystem`") was not used: that system does not exist yet. Merged M2b's chase
  fix.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  728 passed (728)"; client "Tests 415 passed (415)"; "✓ built in 150ms"; "Documentation check
  passed."
- Next step: review and merge after M2b.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #44. Dropping the flow query while chasing also dropped
  the blocked-line check, so a chase could steer into a rift. `PathingSystem` now always passes the
  lane field and sets `MovementContext.isChasing`; `LaneFollowMovementStrategy` still detects a
  blocked line, routes a march along the field and holds a chase. The rift test now expects the
  chaser to hold; a strategy test covers blocked and clear chases. Doc 18 §5.2 updated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  716 passed (716)"; client "Tests 415 passed (415)"; "✓ built in 169ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; merge into M5a (#45) and M3 (#46).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #45 (a chase could steer through a rift). Merged M2b's fix
  (#44): `PathingSystem` always passes the lane field with `MovementContext.isChasing`, so a
  blocked chase holds and a march still routes. CodeRabbit's suggestion (route the chase along the
  lane field) was not used: that field leads to the lane's end, which its own #44 review flagged.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  729 passed (729)"; client "Tests 415 passed (415)"; "✓ built in 150ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; merge after M2b.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #44. Separation was added after a held chaser's steering
  was zeroed, so a neighbour behind it could push it onto unwalkable ground.
  `LaneFollowMovementStrategy` now checks the final heading (separation included) over
  `blockedLookAhead` and holds any mob it would take onto blocked ground. Regression test (a held
  chaser with a neighbour one unit behind) fails on the old code. The routing test's stub now
  blocks only the line toward the slot; its no-direction case now expects a hold, not a step onto
  blocked ground. Doc 18 §5.2 updated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  717 passed (717)"; client "Tests 415 passed (415)"; "✓ built in 177ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; merge into M5a (#45) and M3 (#46).

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2b-minion-controller — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #44. The final-heading check always probed
  `blockedLookAhead` ahead, so a chaser with a clear line to a target just in front of blocked
  ground held outside attack reach. A chase with a clear line now probes only up to its target
  (arrival stops it there); marches keep the full look-ahead, since a shorter probe let formation
  members edge into the blocked lane's rift face and stall (the blocked-lane march test caught it).
  Regression test (chaser at x 46, target at x 49, blocked from x 50) fails on the old code.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  718 passed (718)"; client "Tests 415 passed (415)"; "✓ built in 162ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (now with M2b, #44) into PR #45; only
  `PROGRESS.md` conflicted (both sides kept in date order). This brings M2b's final-heading check,
  which answers CodeRabbit's thread that separation could push a held chaser onto blocked ground.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  731 passed (731)"; client "Tests 415 passed (415)"; "✓ built in 156ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5a-modifiers — SamarjitBhogal + Claude Code

- What was done: cleared CodeRabbit's failed pre-merge check on PR #45. `GameState.test.ts` uses
  exact `toEqual` again (with `towersLostByLane: {}`) instead of `toMatchObject`. The owner chose
  DISC-24 reading (a), so the tower shift helps the team that destroyed the tower: INBOX item
  ticked, DEC-48 added to the decisions log, no code change. A comma fix in 11 §10. The two open
  threads (lane field during chases, separation in a blocked chase) were already fixed by the M2b
  merge, with tests.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  731 passed (731)"; client "Tests 415 passed (415)"; "Documentation check passed."
- Next step: CodeRabbit re-review and approval.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (with M5a) into PR #46. Doc 18's status note,
  INBOX, the plan's stand-in table and this log kept both sides. CodeRabbit round:
  `Simulation.spawnRoster` also checks `limits.maxUnitsPerTeam` (Legends are Units), with a test;
  doc 11 §10 says `profileId` names each controller's own content (aggro rules for minions,
  difficulties for bot Legends). The `ai/` → `teams/` (types) boundary already matches 02 on the
  phase branch, so no change.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  757 passed (757)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: CodeRabbit re-review; PR ready for review.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m3-bot-laners — SamarjitBhogal + Claude Code

- What was done: cleared CodeRabbit's failed "pr-review skill verdict" pre-merge check on PR #46.
  `PathingSystem.test.ts` again covers a mapped match without a spatial index (dropped when the
  no-op cases were split). `AiSystem.test.ts` covers `assertRegistered` falling back to the
  controller id as the profile when a definition names none (pass and throw).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  759 passed (759)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: push, then CodeRabbit re-review and approval.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/status-control-immune — claudiodh + Claude Code

- What was done: SCRUM-228 follow-up (05 §8, more-abilities §7). Status definitions gain
  `polarity`, `controlClass` and `onExpire` (`apply-status` specs; unknown ids rejected at load).
  New status `control-immune` (Unshaken, 0.5 s, `TUNE`). `StatusEffectApplier.expire` runs
  `onExpire` on time-out only, credited to the same source, so `stun` is followed by
  `control-immune`; `apply` refuses `hard` control on a `control-immune` target. 05's
  Implementation status note and the INBOX status-effects item updated (crushed's class to
  confirm).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 612 passed (612)"; client "Tests 416 passed (416)"; "✓ built in 101ms"; "Documentation
  check passed."
- Next step: Sam confirms INBOX item (6); then `slowed` with `independent` stacking (crushed's
  release), `controlResistance` and the DEC-42 wobble once its questions are answered.

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/status-control-immune (review round) — claudiodh + Claude Code

- What was done: PR #52 review round (CodeRabbit, Copilot). Documented in 05's Implementation
  status that `control-immune` stops chains of separate stuns only: a stun refreshed before it
  expires never expires, so a steady refresher still locks the target. The recovery rule is a new
  INBOX question (status effects, point 7). `crushed` as `hard` stays the open point (6).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 667 passed (667)"; client "Tests 415 passed (415)"; "✓ built in 95ms"; "Documentation
  check passed."
- Next step: Sam answers points (6) and (7).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/object-pool — claudiodh + Claude Code

- What was done: SCRUM-427. `ObjectPool<T>` in `packages/core/src/utils/` (Object Pool, 04 §11,
  research §6): `capacity` objects made up front, `reset` on `acquire` and on `release`,
  `acquire()` returns `undefined` when empty, a double release throws. Test covers the phase 1
  plan's "resets fields on acquire, nulls references on release". Not exported from `index.ts`
  (the client does not need it). Pooled `GameEvents` payloads are not wired: they clash with the
  recent-events ring buffer and with handlers that keep payloads; question added to `INBOX.md`.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 616 passed (616)"; client "Tests 416 passed (416)"; "✓ built in 106ms"; "Documentation
  check passed."
- Next step: Sam answers the INBOX item; the first real user is projectiles (SCRUM-169).

### 2026-10-29 — Phase 2 / sprint 2.2 — feat/object-pool (review round) — claudiodh + Claude Code

- What was done: PR #51 review round (CodeRabbit, Copilot). `ObjectPool.release` rejects an object
  the pool did not make (it would grow past `capacity`), with a test; the reuse test checks
  identity, not shape. INBOX pooling item notes that option (2) needs a deep or immutable
  snapshot of nested payloads. The "resolve before merge" note stays with the owner.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 672 passed (672)"; client "Tests 415 passed (415)"; "✓ built in 96ms"; "Documentation
  check passed."
- Next step: Sam answers the INBOX pooling item.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: merged the updated M3 (#46) into PR #47: M2b's chase fix (no lane field while
  chasing), M3's roster cap and the enemy-AI plan's doc fixes, which also answer #47's CodeRabbit
  thread (the plan's scope now excludes turrets as well as bosses). The plan table keeps M8's row
  (`PathQuery`) and the new M6 blockers; the new chase test uses M8's `GameState` indexes object.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  766 passed (766)"; client "Tests 417 passed (417)"; "✓ built in 169ms"; "Documentation check
  passed."
- Next step: review and merge after M3.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: merged `phase/2-sprint-2-work` (M3 #46, M5a #45) into PR #47. The movement
  context keeps M8's `flow` and M2b's `isChasing`; the pipeline keeps M8's shared `world` plus
  M5a's `EnragedSystem`; doc 11 takes the phase's `profileId` bullet; other docs keep both sides.
  CodeRabbit round: `spawnBot` creates by the definition's `kind`, not its id; `moveTo` stops and
  fails when A\* finds no way. Regression tests for both fail on the old code.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  786 passed (786)"; client "Tests 417 passed (417)"; "✓ built in 272ms"; "Documentation check
  passed."
- Next step: review and merge (M3 and M4 are merged).

### 2026-10-30 — Phase 2 / sprint 2.2 (CodeRabbit, target memory) — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: CodeRabbit round on PR #47 (review of `da6734b`). When A\* finds no way,
  `BotLeaves.moveTo` now also clears `targetId` in the bot's memory: its `stop` clears the live
  attack target, and the stale memory made the next fight skip `attack-target`. The regression
  test fails on the old code.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  787 passed (787)"; client "Tests 417 passed (417)"; "✓ built in 252ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; review and merge.

### 2026-10-30 — Phase 2 / sprint 2.2 (CodeRabbit, line checks) — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: CodeRabbit's outside-diff finding on PR #47 (`WorldMap.isLineClear` sampling can
  miss a clipped corner) is valid, but an exact cell walk made minions hold at rift corners and
  failed the M4 blocked-lane routing test (no wall-avoidance term yet). Deferred by the owner to
  `CollisionSystem`: a `ponytail:` note on `isLineClear` and an `INBOX.md` FYI item.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  787 passed (787)"; client "Tests 417 passed (417)"; "✓ built in 163ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; review and merge.

### 2026-10-30 — Phase 2 / sprint 2.2 (CodeRabbit, roster test) — feat/minion-m8-rover-astar — SamarjitBhogal + Claude Code

- What was done: CodeRabbit's "Pr-Review Skill Verdict" pre-merge check on PR #47 flagged
  `placeholderRoster.test.ts` as loosened (checklists §2): M8 had narrowed it to the laners and
  used `find` for the dark-player Rover. For both player teams it now asserts the full roster's
  length (19), the laner checks and the exact non-laner list. CodeRabbit accepted the deferred
  line-check finding.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  787 passed (787)"; client "Tests 419 passed (419)"; "✓ built in 159ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; review and merge.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/status-control-immune (sync) — claudiodh + Claude Code

- What was done: PR #52 synced with `phase/2-sprint-2-work` at the author's explicit request. The
  earlier revert was reverted first, so the base's commits stay in the branch. This picks up the
  `LaneFlowFields` mirror test fix (`923f336`) that failed the Windows runner. The duplicate
  `PROGRESS.md` heading now reads `(review round)`. No feature code changed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 763 passed (763)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: Sam answers the open INBOX points for this PR; team review.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/object-pool (sync) — claudiodh + Claude Code

- What was done: PR #51 synced with `phase/2-sprint-2-work` at the author's explicit request. The
  earlier revert was reverted first, so the base's commits stay in the branch. This picks up the
  `LaneFlowFields` mirror test fix (`923f336`) that failed the Windows runner. The duplicate
  `PROGRESS.md` heading now reads `(review round)`. No feature code changed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 768 passed (768)"; client "Tests 416 passed (416)"; "Documentation check passed."
- Next step: Sam answers the open INBOX points for this PR; team review.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/status-control-immune (review fixes) — Claude Code, for claudiodh, on Sam's request

- What was done: review fixes F1/F2/N1/N2 and DEC-99 applied on Sam's request, on behalf of the
  author. Merged `phase/2-sprint-2-work` (PROGRESS.md conflict: both sides kept, date-ordered).
  `crushed` now has `onExpire` → `control-immune` (DEC-99 (a)); a re-applied stun keeps `refresh`
  (DEC-99 (b)). New tests: stun and crushed each followed by `control-immune`; a `StateHasher`
  determinism check. 05 §8, more-abilities §7 and INBOX points (6)/(7) updated.
- Fail-first breaks, run: remove `crushed` `onExpire` → the crushed case red; remove `stun`
  `onExpire` → the stun case red; hash ignores `control-immune` → the hash test red. Author's
  tests, derived by reading, not run: remove the `onExpire` loop in `expire`; drop the
  `controlClass === 'hard'` clause; `remove` calls the follow-ups; make `control-immune` permanent.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 793 passed (793)"; client "Tests 419 passed
  (419)"; "✓ built in 276ms"; "Documentation check passed."
- Next step: squash-merge: the branch has sync/revert commits.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/object-pool (review fixes) — Sam Holtzman + Claude Code, for claudiodh

- What was done: PR #51 review fixes, applied on Sam's request on behalf of the author. F1: merged
  `phase/2-sprint-2-work` again; the only conflict was `PROGRESS.md`, resolved by keeping both
  sides' entries, ordered by date. T2: the "allocates none after construction" test now counts
  `create` calls and asserts the count stays at `capacity` over acquire and release cycles, and
  keeps the identity assertion. DEC-94 applied: `ObjectPool` TSDoc says event payloads are not
  pooled; the INBOX item is ticked with the answer; the phase 1 plan item is ticked with an
  updated status sentence (`IdGenerator` and `RingBuffer` already exist in `utils/`).
- Fail-first breaks (run, then restored): (A) `acquire` made one extra `create()` call and
  discarded it → "reuses the same objects and allocates none after construction" red ("expected 6
  to be 2"), the only failing test. (B) `acquire` returned `create()` instead of the pooled object
  → "resets fields on acquire", "nulls references on release", the reuse test and "rejects a double
  release" red.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 796 passed (796)"; client "Tests 419 passed
  (419)"; "Documentation check passed."
- Next step: squash-merge: the branch history has revert/merge noise.

### 2026-10-30 — Phase 2 / sprint 2.2 — fix/coderabbit-review — sholtzman + Claude Code

- What was done: applied the product owner's rulings on the review of the merged PR #48 (DEC-95
  to DEC-98, with the owner's follow-up picks on the critic's questions). ADR 0018 gained a dated
  amendment: player-facing and architecture decisions go to the product owner as blockers
  (visibility, not a veto); CodeRabbit blocks but never approves; nobody's text is a sign-off for
  someone else (the owner's own description counts on the owner's own PRs); drafts are not
  reviewed; learnings stay in this repo, wait 7 days for an admin, and
  are logged for the product owner. `.coderabbit.yaml` follows it (validated against
  `schema.v2.json`). The SDLC, git workflow, guardrails and tool-setup docs say "humans approve"
  again. New `scripts/coderabbit/collect-learnings.mjs` (zero dependencies, `gh api`) writes
  `docs/agents/coderabbit-learnings.md`; its 7 tests each failed on a deliberate break. The
  workflow that runs it every 2 days (`.github/workflows/coderabbit-learnings.yml`) and the
  `workflow_dispatch:` line in `ci.yml` were added by the product owner: agents may not edit
  workflows.
- Checks run (with the workflow files in, after merging the phase tip `9c58897`; only
  `PROGRESS.md` and the decisions log conflicted, both sides kept): `npm run check` → `EXIT=0`:
  "All matched files use Prettier code style!"; core "Tests 787 passed (787)"; client "Tests 419
  passed (419)"; "✓ built in 112ms"; "Documentation check passed." Pre-PR gate: architecture critic PASS after 2 rounds;
  ponytail review "Lean already".
- Next step: the repo admin turns on Code Owner review on `phase/**` and `main`, only then allows
  Actions to create and approve PRs, and deletes the stored "no human approval" learning in the
  CodeRabbit app.

### 2026-10-30 — Phase 2 / sprint 2.2 — docs/renumber-dec-48 — sholtzman + Claude Code

- What was done: PR #45 logged its DISC-24 tower-shift decision as DEC-48, but the HUD and
  character-select branches have used DEC-48 since 2026-10-18 (class names are display names) and
  cite it in about 36 files. The tower-shift row is now DEC-120, with a note under its batch that
  maps the old number; its `INBOX.md` citation follows. The 2026-10-30 PR #45 entry above still
  says DEC-48: past entries are not rewritten, and the note maps it.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  787 passed (787)"; client "Tests 419 passed (419)"; "✓ built in 258ms"; "Documentation check
  passed."
- Next step: none; the HUD branches keep DEC-48.

### 2026-10-30 — Phase 2 / sprint 2.2 — fix/horde-leave-stronghold — SamarjitBhogal + Claude Code

- What was done: hordes spawn inside the Stronghold's blocking footprint, so the lane steering held
  every minion; a mob on unwalkable ground now walks straight to its slot (`isWalkableAt`), and one
  separation would push onto blocked ground keeps its own heading (crowds at a wall deadlocked).
  Doc 18 §5.2 updated; regression tests fail on the old code. Critic PASS (both changes better
  than the design; its fixes applied); ponytail: lean already. Merged the phase branch (#59, #60).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  791 passed (791)"; client "Tests 419 passed (419)"; "✓ built in 172ms"; "Documentation check
  passed."
- Next step: the product owner signs off on the doc 18 §5.2 change on PR #61 (ADR 0018, DEC-96;
  `INBOX.md` item); then mark it ready for review.

### 2026-10-30 — Phase 2 / sprint 2.2 — docs/pr-review-rulings — sholtzman + Claude Code

- What was done: recorded the owner's 2026-10-30 rulings from the open-PR review in the decisions
  log: DEC-85 (mirrored random camps, #30-A), DEC-86 (capture rules, #49), DEC-87 (spawn timeline),
  DEC-89 (most-struggling lane), DEC-90 (Legend XP target), DEC-91 (horde event names, #38-E),
  DEC-93 (tier-1 and tier-2 first waves at +165 s and +195 s, amending DEC-87). Requirements FR-005,
  FR-031, FR-033, FR-037 and FR-049 now cite them; structures doc §7 states the capture rules;
  INBOX DEC-15 question (1) closed by DEC-85; the XP-curve item notes that the resize waits for
  bot laners (PR #46). DEC-88 and DEC-92 belong to the game-loop work.
  Later the same day: DEC-94 (ObjectPool covers projectiles, not event payloads; PR #51) and
  DEC-99 (`crushed` is hard control; a re-applied stun restarts its timer; PR #52). The coding
  principles Object Pool row and the glossary's Object Pool entry cite DEC-94.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  731 passed (731)"; client "Tests 415 passed (415)"; "✓ built in 257ms"; "Documentation check
  passed." Moved onto the phase head `9c58897` (PRs #46 and #47; `INBOX.md` and this log kept both
  sides), then again `EXIT=0`: core "Tests 787 passed (787)"; client "Tests 419 passed (419)";
  "✓ built in 117ms"; "Documentation check passed." Moved onto `f12d680` (PRs #60 and #61; this
  log, `INBOX.md` and the decisions log kept both sides), then `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 791 passed (791)"; client "Tests 419 passed (419)"; "✓ built
  in 118ms"; "Documentation check passed."
- Next step: a PR into `phase/2-sprint-2-work`. Docs owned elsewhere still to align
  (doc 18 §3.1/§3.3/§10, doc 07 §6 tower rows, doc 12 §2, FR-003) go to their sessions.

### 2026-10-30 — Phase 2 / sprint 2.2 — fix/minion-m1-review — sholtzman + Claude Code

- What was done: fixed the review findings on the merged PR #38 (minion M1) and the stalls they
  hid. Wave hordes spawned inside their structure's footprint never moved; the lane field now
  leads every reachable blocked corridor cell out (MS-31, Call 4 B). A mob that would slide along
  a wall faces the slide direction and walks that way (MS-35). The anchor holds while any member
  fights (MS-33). One opening horde per lane at load-in, every wave timed from the countdown's
  end (MS-30; `match.initialHordesPerTeam` removed). First tier-1 and tier-2 waves at +200 s and
  +230 s (DEC-127). `GameState.world` is a `MatchWorld` (F7d). Horde membership lives only in
  the store (MS-29). Separation falls off as 1/r (F7b). Merged the phase branch at `f12d680`
  (#61): MS-31 and MS-35 replace #61's walk-out and separation hold, and a chase on blocked ground
  follows the field out (DEC-126). Docs 02, 03, 04, 06, 10, 12 and 18, the minion plan and the
  phase 2 plan updated, and a status note under doc 07 §6; DEC-128 records Call 2 (MS-32). Ponytail
  cut: `FlowFieldBuilder.pointWallsOut` uses `cellOf`. The `INBOX.md` #61 item is decided and the
  MS-33 item added. Merged `docs/pr-review-rulings` (PR #62) for the DEC-87 and DEC-93 rows; FR-005
  now gives the DEC-127 first times.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  818 passed (818)"; client "Tests 419 passed (419)"; "✓ built in 108ms"; "Documentation check
  passed." After merging PR #62, again `EXIT=0`: core "Tests 818 passed (818)"; client "Tests 419
  passed (419)"; "✓ built in 107ms"; "Documentation check passed." Critic round 2: approve, no
  blockers; after its fixes, `EXIT=0`: core "Tests 818 passed (818)"; client "Tests 419 passed
  (419)"; "✓ built in 116ms"; "Documentation check passed."
- Soak (seed 1, 3 lanes, 900 s): skipped spawns 30.61 % light / 33.47 % dark without bots, 23.62 %
  / 43.22 % with bots; the < 5 % bar still fails until #56 gives hordes structures to attack.
- Next step: pre-PR gate and the PR into `phase/2-sprint-2-work`; then merge this fix into #55
  and #56 and build the Legend-only chase limit (MS-34) on #56.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-structures — SamarjitBhogal + Claude Code

- What was done: the part of sprint 2.1 the minion plan's M2c needs (unowned, so built here as
  plan row M2s). `Stronghold`, `SpawnerTower`, `BuffTower` and `Gate` entities with
  `content/structures/structureCatalogue.ts` (base health from `balancing.md`) and registry lines;
  `Simulation` builds one per map structure feature, in feature id order, with its lane.
  `BreakabilityRule` content, `StructureSystem` (emits `structure-destroyed` and
  `structure-breakability-changed`, gates unbreakable until 2 of 3 BuffTowers are down) and
  `BreakabilityStep` in the damage pipeline. The client registers an empty `StructureView` (the map
  layer already draws buildings). Docs 03, 07, 18 and the minion plan updated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  727 passed (727)"; client "Tests 416 passed (416)"; "✓ built in 160ms"; "Documentation check
  passed." After the critic (blockers: the BuffTower count kept in the system, and
  `Collider.isUnbreakable` not hashed; both fixed, total now from config) and ponytail (lean, no
  cuts): core "Tests 728 passed (728)", client "Tests 416 passed (416)", `EXIT=0`.
- Next step: M2c on top of this branch.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards — SamarjitBhogal + Claude Code

- What was done: minion plan M2c on top of M2s. `state/LaneStructures` (the lane-order objective
  index, built once the structures spawn); `HordeSystem` holds the anchor `objectiveHoldGap` in
  front of the next standing objective; `MinionController` attacks the breakable objective as
  `lane-objective` (gate holding until `structure-breakability-changed`); `assessLanes` scores
  structure damage not dealt and structures lost; `SpawnSystem` spawns from the structure entities
  (a destroyed tower stops) and runs the guard plans (`content/structures/guardPlans.ts`, posts in
  `state.guards`, respawn after 120 s, DISC-21 shrink); `GuardController` on the shared
  `ai/LeashBehaviour`; `LeashedChaseMovementStrategy`; guards steered by `PathingSystem`;
  `GuardWithinLeashInvariant`. Light, medium and heavy guard content. Four sign-off items in
  `INBOX.md`. Docs 18 and the minion plan updated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  751 passed (751)"; client "Tests 416 passed (416)"; "✓ built in 184ms"; "Documentation check
  passed."
- Pre-PR gate: critic round 1 had one blocker (no test for `PathingSystem`'s guard steering), now
  tested with a guard engage-and-return match too; should-fixes applied (`GuardRoster` split out
  of `SpawnSystem` with its own tests, the DISC-21 shrink names its structure kind in content,
  guards acquire inside their leash, INBOX items 5–8, a plan §3 row). Critic round 2: approve, no
  blockers. Ponytail: lean, no cuts. Final `npm run check` → `EXIT=0`: core "Tests 755 passed
  (755)", client "Tests 416 passed (416)", "✓ built in 172ms", "Documentation check passed."
- Next step: M5b.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m5b-if-time — SamarjitBhogal + Claude Code

- What was done: minion plan M5b (MVP-if-time) on top of M2c. Minion XP: `Veterancy` component,
  `VeterancySystem` (kills from `entity-died`, a level per 2 mob kills up to 3, +10% max health,
  the `veteran` and `rallied` statuses, aura every 0.5 s within 4 m), content in
  `content/mobs/minionVeterancy.ts`; `Veterancy` is hashed. Ghosted first wave:
  `AggroRuleDefinition.ghostFirstWaveTicks` read by `LeashBehaviour.rankOf`, shipped at 0 (off).
  Tower Guardians not built (ranged attacks and numbers missing; `INBOX.md`). Docs 11 and 18
  updated.
- Pre-PR gate: critic approve, no blockers; should-fixes applied (only kills of lane minions count,
  per the game doc; tests for the level cap, non-minion victims and the aura cadence; a hasher test
  for `Veterancy`; doc 05's status note; doc 11's design text restored). Ponytail: lean, no cuts.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  763 passed (763)"; client "Tests 416 passed (416)"; "✓ built in 153ms"; "Documentation check
  passed."
- Next step: M6.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m6-camps-defenders — SamarjitBhogal + Claude Code

- What was done: minion plan M6, forest camps. `Camp` structure and three forest-camp definitions;
  light, medium and heavy camp mobs and the `camp-mob` aggro profile; camp groups as `group` guard
  plans activated at the countdown's end (balancing.md compositions, 6 m leash, 120 s group
  respawn); `GuardRoster` emits `camp-cleared` (new in doc 03's catalogue); guard plans are looked
  up by structure definition id; posts may be neutral and skip the unit cap. Checkpoint defenders
  not built: `CaptureSystem` is only on PR #49, which conflicts with the minion stack (INBOX).
  INBOX notes record the two earlier minion items as applied by their `Recommendation:`s.
- Pre-PR gate: critic round 1 had one blocker (no test of a neutral camp mob through
  `GuardController`), now tested with a camp-post leash invariant case; doc 15's leash row covers
  camp mobs; the one-way aggro between neutral and team units is an INBOX question. Ponytail: lean.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  768 passed (768)"; client "Tests 416 passed (416)"; "✓ built in 144ms"; "Documentation check
  passed."
- Next step: the owner's INBOX answers; checkpoint defenders once PR #49 lands.

### 2026-10-30 — Phase 2 / sprint 2.2 — fix/struggling-lane-signals (on PR #56) — Claude Code for sholtzman

- What was done: the owner's most-struggling lane (DEC-89) in `assessLanes`. The three terms are
  now `structureDamageTaken` (the team's own lane structures' lost share of their starting
  health), `pushedBack` (unchanged) and `alliesHurt` (the lane's share of the damage the team's
  Legends and mobs took). New `state/AllyDamageStore` on `GameState.allyDamage`, fed by a
  `damage-applied` subscriber in `GameState` (lane = `LaneRoutes.nearestLane` of the victim; only
  hits from the victim's enemy team count) and hashed by `StateHasher` while it holds
  damage. `SpawnSystem` clears a team's tally right after it picks that team's Stronghold
  heavy-wave lane. Weights 1/3 each, `TUNE: DEC-89`. Doc 18 §3.3, §10 item 1 and the MS-9 row
  updated. Written for Samarjit to integrate into PR #56 (no capacity on his side).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  768 passed (768)"; client "Tests 416 passed (416)"; "✓ built in 270ms"; "Documentation check
  passed." Every new test was seen red against a deliberate break first.
- Critic round 2 (same day): the enemy-only rule (a removed or same-team attacker no longer
  counts; new test seen red first, "expected 2 to be +0"), trimmed `AllyDamageStore` TSDoc, doc 18
  MS-9 note and §3.3 bullet. Correctness critic: PASS. `npm run check` → `EXIT=0`: core "Tests 769
  passed (769)"; client "Tests 416 passed (416)"; "Checked 115 Markdown files under docs/."
- Next step: the pre-PR gate (critic, ponytail) and Samarjit's integration into PR #56. PR #47
  refactors `LaneAssessment` into `laneScores`/`mostLaneScore`: expect a merge conflict there.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-structures — sholtzman + Claude Code

- What was done: merged `fix/minion-m1-review` (PR #63, with the phase head `f12d680` and PR #62)
  into PR #55. `Simulation`, the damage steps, `Placement`, `SpawnContextReader` and the pipeline
  keep both sides; `spawnStructures` reads `state.world` (F7d replaced `state.map`). Docs 03, 05,
  18 and this log keep both sides. `EnragedSystem` loses its "nothing emits `structure-destroyed`
  yet" remark: `StructureSystem` emits it now.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  830 passed (830)"; client "Tests 420 passed (420)"; "✓ built in 101ms"; "Documentation check
  passed."
- Next step: M2c (#56) merges this; its end-to-end test kills a tower and checks the lane's
  `enraged` stack.

### 2026-10-30 — Phase 2 / sprint 2.2 (CodeRabbit) — feat/minion-structures — sholtzman + Claude Code

- What was done: CodeRabbit's two findings on PR #55. `AiSystem.update` now also throws when an
  entity's AI profile is one its controller does not have (injected content skips
  `assertRegistered`); the regression test fails on the old code. A destroyed SpawnerTower or
  BuffTower still spawning waves is M2c's work (#56 builds it): the minion plan's stand-in row now
  says so, and its enraged row says only the human's Legend can destroy a structure until M2c.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  831 passed (831)"; client "Tests 420 passed (420)"; "✓ built in 106ms"; "Documentation check
  passed."
- Next step: CodeRabbit re-review; M2c (#56) merges this.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards — sholtzman + Claude Code

- What was done: merged PR #55 (`3ba4e79`, with PR #63) into M2c over DEC-89; the merge commit
  lists each side kept. Lane-minion test filters skip guards; two `SpawnSystem` tests run to the
  DEC-87/DEC-127 first waves. Rover lane `pressure` 3 → 4.5, since DEC-89 dropped the constant
  damage-not-dealt term, so a lane pushed most of the way still outweighs the human (INBOX
  updated). CodeRabbit on #56: doc 11 §10 registry and `structuresWithin` notes, INBOX "eight
  items", direct `LaneStructures` tests, `StructureSystem`'s in-sync guard, the M2c entry above
  split into two three-bullet entries. MS-34 (DEC-135): only a Legend escapes a chase by time;
  `MARCHING_ONLY` now disarms tower guards too, since a guard chases a non-fighting minion to its
  death. Every new or retimed test seen red against a break.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 880 passed (880)"; client "Tests 420 passed (420)"; "Documentation check passed."
- Next step: the tower-to-enraged scenario test, the test-file splits, the pre-PR gate.

### 2026-10-31 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards — sholtzman + Claude Code

- What was done: the tower-to-enraged scenario test (`Simulation.modifiers.test`) showed that
  `finite-transforms` stopped the match once an enraged minion ran at 1.1 × `maxSpeed`.
  `Movement.topSpeed` now holds the cap the statuses allowed, and the invariant checks against it
  (INBOX: approve the doc 04/10/15 wording). The minion plan drops its "only the human's Legend"
  row. Four long test files split by concern (#63's promise). Soak (seed 1, 3 lanes, bots, 900 s):
  skipped light 36.37 %, dark 54.24 % (#63: 23.62 %, 43.22 %); tower guards hold 36–38 of the
  144-unit cap. Not tuned (the prompt says report, do not change numbers).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 883 passed (883)"; client "Tests 420 passed
  (420)"; "Documentation check passed."
- Next step: the pre-PR gate, then push and reply on #56.

### 2026-10-31 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards — sholtzman + Claude Code

- What was done: pre-PR gate for #56. Critic round 1 (`f2b264a..61b9a1b`): one blocker, fixed:
  `cf93e2a` had split the 2026-10-30 M2c entry, which was already on the remote; it is restored
  word for word (the merge entry above still says "split", as it was then). Also fixed: a stale
  Rover remark and a literal 30 in a test. Rejected: the `topSpeed` multiplier gap
  (`StatusEffects.test` covers the math). DEC-137: unit cap 144 → 300 (soak at 300: light 0 %,
  dark 15.78 %, the rest from hordes holding at an unbreakable gate). INBOX: the docs that still
  say 144 and `maxDecisionsPerTick`, and the gate hold. Critic round 2: PASS. Ponytail: no cuts.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 883 passed (883)"; client "Tests 420 passed (420)"; "✓ built in 111ms"; "Documentation
  check passed."
- Next step: push, the CodeRabbit replies and the summary comment on #56.

### 2026-10-31 — Phase 2 / sprint 2.2 — feat/buildings-and-map-objects — sholtzman + Claude Code

- What was done: fixed PR #30's review findings for the author, at the product owner's request:
  merged the phase branch and #63; H1 objects stamp the `WorldMap`, a destroyed one (and its
  feature) reopens; S1 walk out of a footprint; DEC-121 (a) side teams; G1 map centre opened;
  DEC-133 tower hordes walk out before their brain engages, until wholly on walkable ground or at
  the exit; DEC-121 (c) collision right after movement, pinned. Three critic rounds, every finding
  fixed; each new test failed under a break first. Residual seed-2 "stall" = fight tail, 0 under a
  strict metric.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  887 passed (887)"; client "Tests 433 passed (433)"; "Documentation check passed."
- Next step: push to PR #30 (merges after #63); Sam applies the design-text drafts for DEC-121 (c)
  and DEC-133 (INBOX); author: S3, S5, S6, N2.

### 2026-11-02 — Phase 3 / minion M2c — feat/minion-m2c-objectives-guards — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (with #30's map objects, collision and DEC-133
  deploy) into #56. Conflicts: `Simulation` (one factory: map-object, unit and structure
  definitions), the pipeline's tick-order remark, `SpawnSystem` (deploy kept beside the structure
  spawners), `PathingSystem.test` (chase tests stay in `PathingSystem.chase.test`, #30's deploy
  tests kept), `SpawnSystem.test` imports, and both sides of the decisions log and this file. A
  probe (seeds 1, 2, 360 s, bots and map objects, every invariant) found 35 tower guards spawned
  inside fort walls for the whole match; `GuardRoster` now moves a blocked post to the nearest clear
  point inside its leash, straight out, then around the ring (DEC-138, owner's pick 2026-11-02;
  architecture 18 §7). Critic: PASS, 0 blockers; its two should-fixes (the DEC row, the rule in
  §7's design text) applied, and the new test also asserts guards spawned. Test:
  every guard clear and leashed on seeds 1 and 2 (red before the fix). `Simulation.structures`'
  guard test placed its dummy beside a post that stood off the 60 m map; the dummy moved beside an
  on-map post, assertions unchanged. Probe after: 0 violations, 4.5–5.2 ms per tick (dev laptop).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 954 passed (954)"; client "Tests 434 passed (434)"; "✓ built in 182ms"; "Documentation
  check passed."
- Next step: commit and push the merge on #56, retarget #56 to `phase/3-sprint-3-work`, close
  #55 (contained in #56), then rebase M5b (#57) and M6 (#58).

### 2026-11-02 — Phase 3 / minion M5b — feat/minion-m5b-if-time — SamarjitBhogal + Claude Code

- What was done: merged #56's head (`a90ee14`: M2c on `phase/3-sprint-3-work`, DEC-89, DEC-135,
  DEC-137, DEC-138) into #57, which was built on M2c's 2026-10-30 head. Conflicts, both sides
  kept: `LeashBehaviour`'s remark (MS-34's Legend-only timeout plus the ghosted wave),
  `mobs.types` (`MinionVeterancyDefinition` beside `MinionStrengthCurve`), the pipeline's
  tick-order remark (veterancy after progression), doc 18's status paragraph (M3, M5a and M5b),
  INBOX (M5b item beside the cap, gate-hold and `topSpeed` items) and this file. Fixed after the
  merge: `VeterancySystem.test` builds `GameState` from `matchWorldOf` (#30's signature).
  `Simulation.modifiers`' enraged siege test assumed the first lane to lose a tower spawns there
  again; with minion XP, seed 1's dark Stronghold falls at 238.5 s, before the first wave at 240 s.
  It now follows the first loss that a horde of that team and lane follows (light lane-0, 240 s);
  the same assertions, plus "at least one tower lost" and an enraging kind. Critic: PASS, no
  blockers; should-fixes applied (this result, a rewrapped remark). It traced the 238.5 s fall:
  M2c alone loses that Stronghold at 340.7 s; minion XP brings it forward. Probe (seeds 1, 2,
  360 s, bots, map objects, every invariant): 0 violations, 4.5–5.0 ms per tick (dev laptop).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 962 passed (962)"; client "Tests 434 passed (434)"; "✓ built in 189ms"; "Documentation
  check passed."
- Next step: push #57, retarget it to `phase/3-sprint-3-work`; then M6 (#58).

### 2026-11-02 — Phase 3 / minion M2c — feat/minion-m2c-objectives-guards — SamarjitBhogal + Claude Code

- What was done: CodeRabbit's #57 thread on `GuardRoster.update`: an empty post counted its team's
  units (a walk of the entity store) before the cheap checks, so every post of a fallen structure
  paid it each tick. The cap count now runs last; the same posts fill on the same ticks.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 954 passed (954)"; client "Tests 434 passed (434)"; "✓ built in 218ms"; "Documentation
  check passed."
- Next step: merge into #57 (M5b) and #58 (M6).

### 2026-11-02 — Phase 3 / minion M2c — feat/minion-m2c-objectives-guards — SamarjitBhogal + Claude Code

- What was done: DEC-138's post search stepped one nav cell (5 m), so where a plan's leash span is
  shorter (camps: posts at 3 m, edge at 7 m) it tried only the ring and kept a post inside the
  camp fire (M6 merge probe: 46 camp mobs in furniture on seeds 1 and 2). It now steps one body
  radius: a gap a guard fits through is two radii wide, so no step skips one. Test:
  `GuardRoster.test` with a 3 m leash span and a block 1 m past the posts (red before the fix).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 955 passed (955)"; client "Tests 434 passed (434)"; "✓ built in 266ms"; "Documentation
  check passed."
- Next step: merge into #57 (M5b) and #58 (M6).

### 2026-11-02 — Phase 3 / minion M2c — feat/minion-m2c-objectives-guards — SamarjitBhogal + Claude Code

- What was done: the M6 merge probe still found 6 camp mobs in camp fires on seed 1 (two mirrored
  camps): the nav grid blocks every 5 m cell a footprint touches, so a fire's 8 m stone blocks the
  grid past the 7 m camp leash, though the ground there is clear. DEC-138's search now runs again
  on the map objects alone when nothing in the leash is clear on both; guards seek, and collision
  uses the exact shapes. Test: `GuardRoster.test` with the grid blocked past the leash and the
  object only over the posts (red without the second pass).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 956 passed (956)"; client "Tests 434 passed (434)"; "✓ built in 261ms"; "Documentation
  check passed."
- Next step: merge into #57 (M5b) and #58 (M6).

### 2026-11-02 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards — sholtzman + Claude Code

- What was done: MS-36 / DEC-144, "distance, then time" (the owner's answers A b, B a, C a, D b).
  `LeashBehaviour` rewritten: the leash tests the target's position, not the mob's; no time limit
  inside it (a Legend too; supersedes DEC-135's Legend limit); a target outside it is dropped
  after `leashGraceTicks` (90) unless another enemy in reach is taken first; a dead target's
  killer takes the next enemy at once; a returning mob acquires; the cooldown (Legends only)
  starts at the leash break; call for help (`callForHelpRadius` 7.5) brings in an enemy attacking
  a horde-mate; guards never take or keep a target outside their circle. 15 new or rewritten
  controller tests, each red on 79bb571's leash code first (record in the agent-work folder,
  `m56-ms36-tests-red.log`). Probes (seed 1, 3 lanes): 0 crossings in 300 s with and without
  bots; soak 900 s with bots at cap 300 skips 0 % for both teams (dark was 15.78 %); 16v16 fight
  over by 51 to 54 s with call for help, still on at 60 s without. Docs: decisions log DEC-144
  batch; doc 18 MS-36, §6.1, §7; doc 11 §4.3; phase-3 plan; INBOX gate pile-up item closed.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 963 passed (963)"; client "Tests 434 passed (434)"; "✓ built in 124ms"; "Documentation
  check passed."
- Next step: the pre-PR gate (critic, ponytail), push to #56, and the #56 comment.

### 2026-11-02 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards (round 2) — sholtzman + Claude Code

- What was done: MS-36 / DEC-144 round 2, from the critic's first review and the owner's answers
  E b, F b, G a and "No, emergent is enough" (a guard does not step back to pull its target in).
  `LeashBehaviour`: a target outside the leash with no other enemy in reach is chased and attacked
  for `leashGraceTicks`, then the leash breaks (E); guards get a grace of 0 and stop at their
  circle at once (`content/ai/aggro/towerGuard.ts`); after a break the cooldown leaves alone only
  the enemy that escaped, a minion too (new memory field `escapedId`; F); a call for help beats
  the escape and cooldown filters; `attack()` emits nothing when the mob already fights that
  target. `returning` kept; an INBOX item asks the minion owner (G). `Simulation.modifiers.test`
  now checks the first defended loss whose lane spawns again (a lost SpawnerTower ends its lane's
  light hordes, doc 18 §3.1); its assertions are unchanged. 10 new or changed tests, each red
  first (`m56-ms36-r2-ef-red.log`, `m56-ms36-r2-helpcall-red.log` in the agent-work folder).
  Probes (seed 1, 3 lanes): 0 crossings in 300 s with and without bots; soak 900 s with bots at
  cap 300 skips 0 % for both teams, mean step 0.508 ms, worst 3.71 ms; 16v16 fight over at 49 s
  and 54 s. Docs: decisions log DEC-144 row and the round-2 answers, batch order fixed (the
  2026-10-30 M2c batch now sits below the 2026-10-31 PR #30 batch); doc 18 MS-36, §6.1, §7; doc 11
  §4.3; INBOX (G).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 965 passed (965)"; client "Tests 434 passed (434)"; "✓ built in 120ms"; "Documentation
  check passed."
- Next step: critic round 2, push to #56, and the #56 comment.

### 2026-11-02 — Phase 2 / sprint 2.2 — feat/minion-m2c-objectives-guards (round 3) — sholtzman + Claude Code

- What was done: MS-36 / DEC-144 round 3, from the critic's second review and the owner's guard
  answers ("1 + 2, skip 3" and "Widen tolerance"). Guards have no rest (`aggroCooldownTicks` 0),
  and the guards of one structure defend each other anywhere in its circle: `LeashRules` gains
  `isMate` and `helpRadius` (minion: its horde and `callForHelpRadius`; guard: the same home, a
  reach derived from its post). The `guard-within-leash` tolerance grows from 2 m to 5 m
  (`content/structures/guardPlans.ts`): a guard fighting a target at the circle's edge can stand
  beyond it by its melee stance (up to 3.1 m), plus one decision's walk (1.2 m). Found when
  `Simulation.modifiers` tripped the invariant (10.01 m); the overshoot was latent before (3436366
  trips it at 594 s, after that test's window). Guards now hold longer (the first defended loss
  comes at 613 s, was 351 s), so that test searches 900 s, not 500 s; its assertions are
  unchanged. Critic round 2: F2 test (the escaped enemy is fought again after the cooldown), F4
  TSDoc, F5 doc 18 §6.1 wording, ponytail cut 1 (early `continue`); ponytail cut 2 (inline
  `moveGuardTo`) rejected: a base helper with 8 call sites. 4 new tests, each red first
  (`m56-ms36-r3-cooldown-ends-red.log`, `m56-ms36-r3-guards-red.log`,
  `m56-ms36-r3-tolerance-red.md` in the agent-work folder). Docs: decisions log DEC-144 row and
  the guard answers; doc 15 §3; doc 18 MS-36, §6.1, §7; INBOX (edge dance kept for tower fire).
- Correction to the round-2 entry above (critic round 2 F3): it says the `Simulation.modifiers`
  assertions are unchanged. Not exact: the `memberIds.length > 0` check became part of picking
  the loss, and the `towersLostByLane` literal `{ [lane]: 1 }` became a tally of the team's losses.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 969 passed (969)"; client "Tests 434 passed (434)"; "✓ built in 109ms"; "Documentation
  check passed."
- Next step: critic round 3 (the last of three), push to #56, and the #56 comment.
- Critic round 3 (the last of three): APPROVE WITH NITS, 0 blockers. Fixed: F1 (the tolerance
  basis is 3.55 m, not 3.1 m: a heavy guard, 0.8 m, against a Sentinel, 1.25 m, at 1.5 m reach;
  5 m still covers walk plus stance with about 0.5 m of margin; new `guardPlans.test` checks the
  sum for every guard), F2 (the "outside" enemy in the guard test now stands inside the guard's
  help query, 9 m past the edge), F3 (the `Simulation.modifiers` tally counts only
  `ENRAGING_STRUCTURES`), F7 (two guard test names), F4 (doc 18 status note and INBOX M2c item:
  no aggro timeout since DEC-144), F10 ("leav" → "leave" in the decisions log and INBOX). F5 and
  F6 answered in the #56 comment; F8 (`callForHelpRadius: 0` stays) and F9 (moving tests to a
  `LeashBehaviour.test.ts` is a follow-up) rejected. Ponytail: 1 cut, applied
  (`GuardController.rulesFor` uses `geometry.distance`). Red first:
  `m56-ms36-r3-critic3-red.log`, `m56-ms36-r3b-tolerance-red.log`.
- Correction to the text above: "4 new tests, each red first" was overstated. The guard test
  that the enemy outside the circle is left alone passed on the old code too (its enemy stood
  outside the help query); F2 moved it, and it is now red under a break. The `Simulation.modifiers`
  window: the base searched 300 s for the loss and 400 s for the next horde (500 s was round 2's).
- Rebased onto #56's `be5366d` (SamarjitBhogal's merge of phase 3 and the DEC-138 guard-post
  fixes, pushed during round 3). Conflicts only in doc 18 §7, the decisions log and this file;
  both sides kept. Note: DEC-138 is used twice, by the guard-post batch here and by a docs ruling
  on the local HUD branch; one of them needs a new number before both reach the phase branch.
- Checks run (rebased head, before this bullet): `npm run check` → `EXIT=0`: "All matched files
  use Prettier code style!"; core "Tests 974 passed (974)"; client "Tests 434 passed (434)"; "✓
  built in 114ms"; "Documentation check passed." Soak (cap 300, bots, 900 s): 0 non-INFO log
  records, 0 % spawns skipped, step mean 0.460 ms, worst 3.25 ms.
- Next step: push to #56 and post the #56 comment.

### 2026-11-03 — Phase 3 / minion M2c — feat/minion-m2c-objectives-guards (test split, `returning` merge) — SamarjitBhogal + Claude Code

- Critic round 3's F9, done on #56 at the owner's request (it was listed as a follow-up above).
  The 17 shared leash tests (cooldown, grace, call for help, target death, acquiring while
  returning, priority ranking; 16 word for word, 1 renamed in the merge below) moved from `ai/MinionController.test.ts` (551 lines) to the new
  `ai/LeashBehaviour.test.ts` (299 lines), still driven through `MinionController`'s rules. The
  9 minion-specific tests stay (144 lines). The shared setup moved to
  `ai/__fixtures__/minionControllerSetup.ts`. The move changed no test body or assertion; 26
  tests before and after. Five were then updated for the merge below.
- `returning` merged into the resting state (DEC-155, answering DEC-144 G: option b).
  `LeashBehaviour` runs `idle ⇄ engaging`: a leash break emits `stop` and rests the mob at once,
  with `escapedId` and the cooldown; `PathingSystem` already walks a mob with no target back to
  its slot or post. Removed: `LeashRules.isHome`, `MinionController.isAtSlot` and its scratch
  points, `AggroRuleDefinition.reformDistance` (both profiles) and `MinionControllerContent.formations`
  (only `isAtSlot` read it). Five tests updated to the new state: two leash-break tests expect
  the resting state, and the three `returning:` tests now check that a memory saved as
  `returning` reads as resting, keeping its cooldown. Doc 18 §5.2, §6.1, §7, §9, the phase-3
  plan's FSM line, the decisions log (DEC-155) and the INBOX item (moved to Done) follow. New
  INBOX item for sholtzman: FR-071 (`06-mvp-requirements.md`) still names `returning`.
- Critic (`architecture-reviewer`, working tree vs `879525f`): APPROVE WITH NITS, 0 blockers.
  Applied: the decision recorded as DEC-155 (was only in INBOX), the FR-071 INBOX item, TSDoc and
  plan rewraps, a test comment, `GuardController` keeps its `Pick` of the content, this entry's
  wording.
- Checks run (after the critic fixes): `npm run check` → `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 974 passed (974)"; client "Tests 434 passed (434)"; "✓ built
  in 260ms"; "Documentation check passed."
- Next step: push to #56; sholtzman answers the FR-071 INBOX item.

### 2026-11-02 — Phase 2 / Track B (S1 carry-over) / HUD and character select, merge of the phase branch and T-199 (DEC-143) — feat/hud-plan-b6 — sholtzman + Claude Code

- What was done: merged `origin/phase/2-sprint-2-work` (`e2c3e1e`; every phase PR since `230a330`,
  #42 to #63 and #30) as `54716be`: #30's buildings ported into `MatchCamera`, `Match` and
  `prepareMatchWorld`; the simulation gets the map, the map objects and the setup's bots; the old
  interior model and "Leave cathedral" deleted. Then DEC-143 (T-199): `game/BuildingRoofs.ts` owns
  roof cutaways (the player's building opens, closes on leaving or death; developer clicks add to
  it), the roof click is developer-only, the minimap has a test that it draws with the explorer
  hidden or shown. Docs: 06 §10 (T-199 row, notes), 13 §10, 02 §12, reference 05 and 15 (CD-22)
  dated notes, the phase 2 plan's leave-interior task. Red proofs in
  `eternalus-agent-work/hud-charselect/build-1102/w4-redproof.md`.
- Checks run: `npm run check` EXIT 0 on the merge and again on T-199 (core "Tests 936 passed
  (936)", client "Tests 1694 passed (1694)", "Documentation check passed.").
- Next step: the critic and ponytail gate on `feat/hud-plan-b6`; the owner drops the phase 2
  leave-interior task and answers T-199 (HC-T1).

### 2026-11-02 — Phase 2 / Track B (S1 carry-over) / HUD and character select, the pre-PR gate — feat/hud-plan-b6 — sholtzman + Claude Code

- What was done: batch 5 merged (`62652b0`, `da57c29`, `3ceb877` via `dccd92f`); hiding the
  explorer puts the developer's roofs back (`b3e2a2e`); critic loop 1 fixes (replay carries its
  setup, `ReplaySetup`; pointer claims; base zoom on leaving the explorer); DEC-147 to DEC-149
  built (bot difficulty by role in core content, `createMatchSeed`, developer-roof names, a dead
  Legend opens no roof, `crashToMenu`, core `findBuildingAt`), with a test pinning the interim
  spawn adoption until A19 (`99563b4`); loop 2 fixes (generic replay types in `diagnostics/`,
  `MatchRequest.roster`); DEC-150 to DEC-152 (`6f67263`, `826f929`, `eaa5f7c`); critic loop 3
  and its fix, the critic's BD-A (`5500a0c`: with the explorer shown a click attacks on release,
  a drag never attacks, a click on the Legend's own building attacks, DEC-153); docs (`dd41ca1`
  and this entry's commit). The owner's one delta re-check (DEC-153): approve, four nits, one doc
  fix, three rejected (`docs/changelog/pr-feat-hud-and-character-select.md`). The HUD lane's
  DEC-138 renumbered DEC-154 (SamarjitBhogal pushed DEC-138 first, #56). Red proofs in
  `eternalus-agent-work/hud-charselect/build-1102/` (`loop*-redproofs-*.md`).
- Checks run: `npm run check` EXIT 0 on the final tree: "All matched files use Prettier code
  style!"; core "Tests 945 passed (945)"; client "Tests 1735 passed (1735)"; "Documentation check
  passed." (knip printed one configuration hint, not a failure).
- Next step: merge into `feat/hud-and-character-select` and open the PR to
  `phase/2-sprint-2-work`; BD-B (`Match`'s pointer and explorer controls in their own class) at the
  A19 merge (`INBOX.md` HC-S6).

### 2026-11-02 — Phase 2 / Track B (S1 carry-over) / HUD and character select, PR #68 Windows CI — feat/hud-and-character-select — sholtzman + Claude Code

- What was done: PR #68's first CI run failed on `windows-latest` only (2 of 1735 client tests).
  The note test made the report read-only to prove the rename, and Windows refuses to replace a
  read-only file; it now proves the rename by the file's identity (`stat` `ino`), on every
  platform. The browser-match replay test (a whole match recorded and replayed) took 6.4 s on the
  runner against the 5 s default; it gets the 60 s that core gives its whole-match tests. Red
  proof: `eternalus-agent-work/hud-charselect/build-1102/pr68-windows-ci-redproofs.md`.
- Checks run: `npm run check` EXIT 0: "All matched files use Prettier code style!"; core "Tests
  945 passed (945)"; client "Tests 1735 passed (1735)"; "Documentation check passed."
- Next step: PR #68 CI on both runners; a teammate review.

### 2026-11-03 — Phase 2 / Track B (S1 carry-over) / HUD and character select, PR #68 Windows CI (2) — feat/hud-and-character-select — sholtzman + Claude Code

- What was done: PR #68's second CI run failed on `windows-latest` only, on a different
  whole-match client test (`createBrowserMatch.test.ts`, 5.2 s against the 5 s default). The
  runner's speed is the one cause of three failures across two runs, so the client suite now has
  core's 60 s `testTimeout` in `apps/client/vitest.config.ts` and the replay test's own 60 s is
  gone (`bfe4fac`). Changelog bullet "Windows CI" and the PR body brought in line.
- Checks run: CI run 41593504943 on `bfe4fac`: `npm run check (windows-latest)` pass,
  `npm run check (ubuntu-latest)` pass. Local `npm run check` EXIT 0: "All matched files use
  Prettier code style!"; core "Tests 945 passed (945)"; client "Tests 1735 passed (1735)";
  "Documentation check passed."
- Next step: a teammate review of PR #68; it merges after the minions and weapons PRs (merge
  commit).

### 2026-11-03 — Phase 2 / Track B (S1 carry-over) / HUD and character select, PR #68 review — feat/hud-and-character-select — sholtzman + Claude Code

- What was done: SamarjitBhogal approved PR #68 with five optional follow-ups. The owner chose two:
  the PR targets `phase/3-sprint-3-work` and merges now (DEC-157). The replay's command
  log stamps each external command with the tick it applied in: `Simulation` keeps the bots' and
  the external commands in two queues and `step()` applies the bots' first, the order a replay
  reproduces. ADR 0025 amendment 2026-11-03, architecture 03 §3, DEC-156. File-length splits
  scheduled (`INBOX.md` HC-S7). Red proof: both new tests in `Simulation.replay.test.ts` fail on
  the old `Simulation.ts` (`eternalus-agent-work/hud-charselect/build-1102/dec156-redproof.txt`).
- Checks run: `npm run check` EXIT 0: "All matched files use Prettier code style!"; core "Tests
  947 passed (947)"; client "Tests 1735 passed (1735)"; "Documentation check passed."
- Next step: merge PR #68 with a merge commit once CI passes; #56, #57 and #58 resolve the
  conflicts with it.

### 2026-11-03 — Phase 2 / sprint 2 — feat/buildings-and-map-objects — branch sync

- What was done: fetched origin, fast-forwarded the local branch from 796f77d to its remote
  head dd1a416, then to Phase 2 head e2c3e1e. Both updates were fast-forwards; no conflicts,
  new merge commits or source edits were required. HEAD and origin/phase/2-sprint-2-work have
  no commits unique to either side.
- Checks run: npm run check passed (exit 0): formatting, no-JS, lint, typecheck, Knip,
  coverage, build and documentation; core 887/887 tests and client 433/433 tests passed.
  Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: continue work from the synchronized branch. This required progress entry is
  uncommitted; no commit or push was performed.

### 2026-11-03 — Phase 2 / sprint 2 — feat/buildings-and-map-objects — map detail pass

- What was done: added lane-facing cathedral side portals and steps, plus matching interior
  thresholds and selection footprints, retaining the existing walkable wall openings. Roads now
  use joined world-space surfaces, soft shoulders and restrained wear; explicit isLaneSurface
  metadata removes the main view's overlaid fixed-pixel lane line while retaining minimap routes.
  Replaced uniform rubble with cached artwork by object kind: stumps and fallen logs, burned house
  shells, scattered rock shards, broken walls/towers, collapsed tents, furniture and gate timber,
  and palace debris. Extended ruin bounds keep fallen logs visible. Fire is cosmetic and existing
  destruction collision/snapshot behavior is preserved. Updated the map design amendment.
- Checks run: npm run check:quick passed. Focused geometry and rendering regressions passed;
  visually inspected a render sheet made from the actual views. An initial full run caught the
  interior-fit test's old footprint expectation; updated it to cover and require all four authored
  door thresholds, with no assertions removed. Final npm run check passed (exit 0): formatting,
  no-JS, lint, typecheck, Knip, coverage, build and docs; 891 core and 450 client tests passed.
  Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: human playtest and review of the visual changes. All changes remain uncommitted;
  no push or PR was performed.

### 2026-11-03 — Phase 2 / sprint 2 — feat/buildings-and-map-objects — front shield arc

- What was done: replaced the complete outer stronghold ring with mirrored blue front arcs,
  following the author's confirmed annotated outline. Preserved all original lane, gate and tower
  anchor positions; taller tips join the rear mountain boundary. Shield panel artwork follows the
  physical polygons, with translucent glass, luminous rims, runes and emitters. Artwork retains
  segment destruction ownership, and the main view omits the replaced plain feature fills.
  Added optional boundary metadata, validation, legacy closed-ring support and regressions for
  geometry, presentation, anchor preservation and mountain containment. Updated the map design.
- Checks run: npm run check:quick passed. Initial full tests caught shifted tower deployment
  positions; corrected the geometry while keeping the existing deployment assertions unchanged.
  Two default-worker runs then hit the unchanged roof-toolbar test's five-second startup timeout;
  it passed in isolation. Final npm run check passed (exit 0) with VITEST_MAX_WORKERS=2:
  formatting, no-JS, lint, typecheck, Knip, coverage, build and docs; 904 core and 451 client tests
  passed. All timeouts, assertions and coverage thresholds remain unchanged. Visually inspected
  a preview rendered from the actual map views. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: human playtest and review of the shield appearance. Changes remain uncommitted;
  no push or PR was performed.

### 2026-11-04 — Phase 2 / course sprint 3 (phase/3-sprint-3-work), PR #69 review fix and pre-PR gate — fix/pr69-local → feat/buildings-and-map-objects — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` 387a5fd (PR #68) into the PR branch (eb0e012).
  Owner rulings DEC-158 (the Stronghold wall is a shield arc from cliff face to cliff face) and
  DEC-159 (no closed-ring wall: `wallRing.frontArc` required; closed-ring branches and the tests
  that covered only the closed ring removed; ring tests of gate order, chord, splitting, narrowing
  and anchors ported to the arc). Seal test (each tip on its cliff corner); layout validation
  rejects outer gates past ±90°; one `shieldReach` from `boundaryPoint`; `MapShieldBuilder` no
  longer guesses vertex order; `strongholdRing` throws instead of inferring; palace ruins drop the
  timber ground by identity. Each new or ported test was turned red by a deliberate break first.
  Gate: critic r1 approve (S1–S4), r2 request-changes (narrowing test could not fail; fixed), r3
  approve; ponytail: 1 cut taken (shared reach), 5 rejected with reasons in the PR review.
- Checks run: `npm run check` on 95cc4a5 → EXIT=0; core "Tests 967 passed (967)", client
  "Tests 1753 passed (1753)", "Documentation check passed."
- Next step: push to `feat/buildings-and-map-objects` (remote head must still be 52c1297), approve
  #69; after #56 and #64 merge, re-run #56's soak probe and #64's zone tests.

### 2026-11-02 — Phase 3 / minion M6 — feat/minion-m6-camps-defenders — SamarjitBhogal + Claude Code

- What was done: brought #58 onto #57's head (M5b on M2c on `phase/3-sprint-3-work`) in three
  merges (`1c023a6`, `08dd3fc` and this one). Conflicts, both sides kept: `GuardRoster` (M6's camp
  plans by definition id, first fill tick, neutral cap exemption and `camp-cleared`, with DEC-138's
  clear posts and the cheap-checks-first refill), `SpawnSystem`'s guard-plan validation, M2c's
  split of `Simulation.hordes.test` (M6's camp test moved to `Simulation.structures.test`), docs
  15, 18 and the plan (CaptureSystem is now PR #64), INBOX (the owner's newer answers; M6's two
  agent notes dropped, superseded by DEC-89 and the 2026-10-29 decision; the M6 item now names
  PR #64) and this file. After the merge: camp mobs' `movement` became `movementProfile`; two tests build
  `GameState` from `matchWorldOf`; the removed `initialHordesPerTeam` is dropped. The merge probe
  (seeds 1, 2, 360 s, bots, map objects, every invariant) found camp mobs inside camp fires; fixed
  on #56 (body-radius step, then an objects-only second pass) and merged in. New test: every camp
  mob clear of map objects once camps fill, seeds 1 and 2 (seed 1 red before). Probe after: 0
  violations, 5.6–6.5 ms per tick (dev laptop).
- Critic: PASS, no blockers; its should-fix (the INBOX item's PR #49) and nits applied.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 971 passed (971)"; client "Tests 434 passed (434)"; "✓ built in 218ms"; "Documentation
  check passed."
- Next step: push #58, retarget it to `phase/3-sprint-3-work`. Checkpoint defenders wait for #64.

### 2026-11-02 — Phase 3 / minion M6 — feat/minion-m6-camps-defenders — SamarjitBhogal + Claude Code

- What was done: CodeRabbit's two #58 threads. Doc 07's status note no longer lists camps as not
  built (M6 adds `Camp`). Not changed: the 2026-10-30 M6 entry's four bullets, since pushed
  entries are never rewritten (OG-12); new entries keep the three-bullet shape.
- Checks run: `npm run docs:check` and Prettier on the two docs; docs-only change.
- Next step: merge #56, #57, #58 in order.

### 2026-11-02 — Phase 3 / minion soak — feat/minion-m6-camps-defenders — SamarjitBhogal + Claude Code

- What was done: the minion plan's done-when soak on #58's head (`816c238`), a throwaway probe,
  not committed: seeds 1 and 2, 3 lanes, 600 s, bot rosters, map objects. With every invariant
  once a second: 0 violations (`guard-within-leash` for tower guards and camp mobs, map-object
  overlap, horde membership), 0 guard posts refilled after their due tick, 0 % of 496 horde units
  skipped per team, at most 284 / 250 units on a team (cap 300). Tick time at the release
  invariant level (developer laptop, not the reference laptop): seed 1 p50 1.58, p95 3.35, p99
  4.00, max 10.99 ms (4 of 18,000 ticks over 8 ms); seed 2 p50 1.44, p95 2.61, p99 3.13, max
  7.92 ms. With heavy invariants every 30 ticks, those ticks cost 160 to 360 ms, so heavy-level
  soaks run slowly. No tower fell and no camp was cleared in 600 s on the generated map: hordes
  march about 1.5 km and bots never attack structures or camps (minion plan §3).
- Checks run: the probe above; docs-only change, `npm run docs:check` passes.
- Next step: bot laners attack structures (the M3 stand-in), on a branch from #58's head.

### 2026-11-02 — Phase 3 / minion M3 stand-in — feat/minion-bot-structures — SamarjitBhogal + Claude Code

- What was done: bot laners attack structures (doc 11 §4.2 `Push`; minion plan §3's M3 stand-in).
  New `Push` branch ahead of following the horde: `BotLeaves.findObjective` takes the lane's next
  standing enemy structure from `laneStructures.objectiveFor` (a gate only once breakable) when
  the bot is within `engageRadius` of the point hordes gather at; `siege` sends `attack-target`,
  walks to that point, then straight at the structure, and holds in reach. `Fight` still outranks
  it. Tests: three `Push` cases in `BotLegendController.test` (its index now holds units only, as
  `SpaceSystem` does) and a two-lane scenario where bots hit dark structures in 90 s, both red
  before. Probe (seed 1, 1,200 s, bots, map objects, heavy invariants every 10 s): bots' first
  structure hit at 220 s, 134 bot and 80 minion hits, 3 structures lost (2 without this change),
  0 violations. Plan §3's row is now "Bot laners never cast". Critic: PASS, no blockers; its
  should-fixes applied (a test that a unit near the structure is fought first; the straight last
  leg to an off-lane Stronghold as a `ponytail:` remark and a plan §3 row).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 976 passed (976)"; client "Tests 434 passed (434)"; "✓ built in 352ms"; "Documentation
  check passed."
- Next step: pre-PR gate, then a draft PR into `phase/3-sprint-3-work` that merges after #58.

### 2026-11-02 — Phase 3 / minion plan stand-ins — feat/minion-bot-structures — SamarjitBhogal + Claude Code

- What was done: plan §3's M4 row "Nothing marks a lane flow field dirty" removed: PR #30's
  `DefaultSystemPipeline` reopens a destroyed blocking map object's cells and marks the lane fields
  over them dirty, and gates are not blocking in the MVP, so no gate change alters the grid.
- Checks run: `npm run docs:check` and Prettier; docs-only change.
- Next step: the owner's call on the two remaining M4/M5a stand-ins (strength by the field's
  distance; a wall-avoidance term now that `CollisionSystem` exists).

### 2026-11-02 — Phase 3 / minion M4 test — chore/minion-full-march-test — SamarjitBhogal + Claude Code

- What was done: restored the full-match march test commented out at the owner's request on
  2026-10-30 (PR #39: 530 s, over 100 s on CI under coverage). Since M2c a horde holds at its first
  enemy objective, and march-only hordes cannot attack, so "reach the enemy end" cannot pass; the
  test checks sprint 3.1's metric for the first objective instead: for 3 and 5 lanes (seed 1),
  every opening mob (full size, counted) comes within 15 m along its lane of its first enemy
  objective's gather point (18 §6.2), with under 1 % of samples off walkable ground and no
  warnings. Only the opening hordes march (long countdown); the loop stops once every mob arrives
  and samples once a second; 1.4–2.6 s locally. Critic round 1 blocked "arrived" judged on horde
  anchors (which move whether or not mobs follow); it now judges each mob (at 1 m only 6 of 96
  arrive, so it measures mobs). A missing objective throws. Plan §3 row and INBOX item for the
  redefined M4 done-when.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 973 passed (973)"; client "Tests 434 passed (434)"; "✓ built in 156ms"; "Documentation
  check passed."
- Next step: critic round 2, then a draft PR into `phase/3-sprint-3-work` after #58.

### 2026-11-04 — Phase 3 / minion stack merge — chore/minion-full-march-test — sholtzman + Claude Code

- What was done: #56, #57, #58 and #66 merged into `phase/3-sprint-3-work` (8e058d8) after an
  independent audit with no merge-blockers. Merged `phase/3-sprint-3-work` into this branch (#67)
  and resolved its two docs conflicts with #66: this log keeps all three 2026-11-02 entries in
  commit order; minion plan §3 takes #66's rows (no "flow field dirty" row, "Bot laners never
  cast", the straight-last-leg row) and adds this branch's M4 done-when row.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 1056 passed (1056)"; client "Tests 1736 passed (1736)"; "✓ built in 390ms";
  "Documentation check passed." This entry was added after that run (docs-only).
- Next step: merge #67, then `fix/minion-stack-followups` from `phase/3-sprint-3-work`.

### 2026-11-04 — Phase 2 / course sprint 3 (phase/3-sprint-3-work), PR #69 base sync — fix/pr69-local → feat/buildings-and-map-objects — sholtzman + Claude Code

- What was done: pushed 32eefbf; the base had moved to f40811f (#56, #57, #58, #66, #67, the
  minion stack), so `origin/phase/3-sprint-3-work` was merged again (1e33263). Only this file
  conflicted; both sides kept. Re-ran #56's soak probe (cap 300, bots, 900 s) on 1e33263 and on
  f40811f: the gameplay output is identical (skipped 0 % / 0 %, deaths 1639, non-INFO 0); step
  times overlap over three runs each (mean 0.62–0.76 ms both; worst-tick spikes on both).
- Checks run: `npm run check` on 1e33263 → EXIT=0; core "Tests 1076 passed (1076)", client
  "Tests 1754 passed (1754)", "Documentation check passed."
- Next step: push, approve #69; after #64 merges, re-run #64's zone tests.

### 2026-11-04 — Phase 2 / course sprint 3 (phase/3-sprint-3-work), PR #69 review follow-up — fix/pr69-local → feat/buildings-and-map-objects — sholtzman + Claude Code

- What was done: Samarjit's review of 97d7263 (approve with S1–S3). S3: `MapFeature.wallBoundary`
  no longer copies `frontArc` (nothing read it); the new test was red on the old code, and the
  golden map hash changed only because of that field (adding it back gives the old hash). N2: the
  missing-wall error says "wall arc". S1 (scoped title) and S2 (PR description with the gate
  results) are PR metadata, set when this is pushed.
- Checks run: `npm run check` → EXIT=0; core "Tests 1076 passed (1076)", client "Tests 1754
  passed (1754)", "Documentation check passed."
- Next step: push, set the PR title and description, squash-merge; after #64 merges, re-run #64's
  zone tests.

### 2026-11-04 — Phase 3 / horde steering deadlock — fix/horde-guard-deadlock — sholtzman + Claude Code

- What was done: a unit whose pull toward its target is cancelled by separation no longer stalls
  for good. Root cause: `addSeparation` zeroed any sum shorter than `minSteer`, so two units that
  met head-on (one extra entity before the first wave put the light lane-0 leader on its light
  guard's post at (76, 20), the guard 0.995 ahead and walking back to it) each had a pull of 1
  against a push of about 1.21; both nets fell to 0.21 and both stood still from tick 634 to past
  tick 1,800. Now, when the push cancels a pull, the unit steps aside: a quarter turn from the
  pull, to the side the push leans to, else always the same side, so two units meeting head-on
  step to opposite sides. A unit with no pull still settles to zero. Shared by
  `LaneFollowMovementStrategy` and `LeashedChaseMovementStrategy`; no new tuning number. Tests,
  both red first: `LaneFollowMovementStrategy.test` "steps aside, never stalls, …" ("expected 0
  to be greater than or equal to 0.25") and the structures scenario with one extra entity
  ("expected 80.50056128703002 to be greater than 111"). Hash tests compare runs, none pins a
  literal; all pass.
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; core
  "Tests 1056 passed (1056)"; client "Tests 1736 passed (1736)"; "✓ built in 249ms";
  "Documentation check passed."
- Next step: pre-PR gate, then PR into phase/3; unblocks #64.

### 2026-11-04 — Phase 3 / horde steering deadlock, critic round 1 — fix/horde-guard-deadlock — sholtzman + Claude Code

- What was done: the critic (request-changes) found that no test pinned the "side the push leans
  to" rule (hard-coding one side still passed 1058/1058) and that its probe measured this rule as
  the main source of the new shuffling: 16 of 20 wedge layouts reversed almost every tick, against
  4 of 20 with a fixed side. The side step is now always a quarter turn to the left of the pull.
  Two units meeting head-on still step to opposite sides in world terms. New test
  `LaneFollowMovementStrategy.test` "steps to the left of its pull, whichever way the push that
  cancels it leans", red first with the lean rule put back ("expected { x: +0, y: -1 } to deeply
  equal { x: +0, y: 1 }"). A `ponytail:` note names the ceiling (a crowd pressed into a gap can
  shuffle) and the upgrade (10 §9 `AvoidanceStrategy`). Doc 18 §5.2 states the rule. The
  critic's whole-match probe, reversals over 120° per minion-minute: two-lane fight 240 s, 59.1
  before the fix and 68.3 with the fixed side; full match 360 s, 27.9 before and 35.4 with the
  fixed side. Remaining shuffle is an owner acceptance item.
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; core
  "Tests 1059 passed (1059)"; client "Tests 1736 passed (1736)"; "✓ built in 222ms";
  "Documentation check passed." This line was filled in after that run (docs-only).
- Next step: critic re-check of this round, then PR into phase/3; unblocks #64.

### 2026-11-04 — Phase 3 / horde steering deadlock, critic round 2 — fix/horde-guard-deadlock — sholtzman + Claude Code

- What was done: the critic re-check approved (no blockers) and found one error in the round-1
  wording. **Correction to the round-1 entry above:** the side step is not "to the left of the
  pull". World +y is south, so a pull east steps south: a quarter turn to the unit's right,
  clockwise on screen. The behaviour was right; only the stated direction was wrong. Doc 18 §5.2,
  the `addSeparation` TSDoc and the test name now say "to the same side of its pull every time",
  with no direction. Test nits applied: the neighbours are named by their side
  (`neighbourSouth`/`neighbourNorth`), and the offset comes from `minSteer`, so retuning it keeps
  the test on the side-step branch. Still red with the lean rule put back. The remaining shuffle
  (round 1: 27.9 to 35.4 reversals per minion-minute, full match) is listed in the PR for owner
  acceptance; 10 §9 already allows it for the MVP.

### 2026-10-28 — Sprint 2/3 planning — docs/game-loop-and-results-plan — sholtzman + Claude Code

- What was done: wrote `docs/plan/game-loop-and-results-plan.md` (status draft, proposed) for
  the owner's game loop, the 30 s win/lose screen and the stretch post-game screen. Five readers
  mapped core, client, requirements, parallel PRs and architecture; one planner drafted; three
  independent critics (architecture, correctness, ponytail) and a reviser ran three rounds
  (39, 24 and 17 findings; 1 blocker and 15 majors in all, every finding applied or rejected
  with a reason, log in `eternalus-agent-work/game-loop-plan/critic-log.md`). The orchestrator
  checked the two round-3 majors (construction-time scoring rows, replayable human seat)
  against `11-game-ai.md:280`, `GameConfig.types.ts:49` and `GameEvents.ts:12`. The plan
  decides architectural choices A1–A19 and routes 11 product questions (GL-Q1–Q19, some IDs
  retired) to the owner. No architecture doc, ADR or INBOX item was edited; `docs/README.md`
  index regenerated.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 619 passed (619)"; client "Tests 1360 passed (1360)"; "✓ built in 207ms";
  "Documentation check passed."
- Next step: the owner answers GL-Q1, Q2, Q3 and Q10 first (they block GL-3 and GL-0); GL-1
  (director kernel) can start now on `feat/match-director`.

### 2026-10-28 — Sprint 2/3 planning (GL-0) — docs/game-loop-and-results-plan — sholtzman + Claude Code

- What was done: recorded the owner's answers to every GL-Q (chat, 2026-10-28). Plan §5c quotes
  them and wins over older plan text; §1, §2, §4.3, §5a A3/A4, §6, §7 (GL-0 to GL-4, GL-7, new
  GL-12 respawn, GL-13 names, GL-14 code rename) and §9 follow them. Decisions log batch
  DEC-71 to DEC-82; ADR 0021 (draft, proposed: the sovereign is the win objective, a generic
  `ObjectiveLostCondition`, no time limit, family `sovereign`); one INBOX item with the six
  points left open (gem look, verdict lines, rename timing, bonus against Host units, code-name
  veto, accept ADR 0021 and the §6 edits). GL-0 ran on this plan's branch, not on a separate
  one. GL-1 (`feat/match-director`) started in its own worktree.
- Checks run: `npm run docs:index`; `npm run docs:check`; Prettier on the changed docs.
- Next step: GL-1's result and its critic; GL-2 after GL-1.

### 2026-10-29 — Sprint 2/3 planning (GL-0 close-out) — docs/game-loop-and-results-plan — sholtzman + Claude Code

- What was done: the owner accepted the six open points, ADR 0021 and the plan §6 edits ("all
  accepted. continue"): DEC-83; ADR 0021 accepted (frontmatter `active`); ADR 0006 Status line
  "amended by 0021"; the INBOX item moved to Done; plan §5c settled. The critic round over GL-0
  and GL-1 (architecture reviewer, correctness and ponytail critics) led to these fixes here:
  GL-Q12 quoted in full, and the team total and FR-007 points marked as defaults, not rulings;
  "Capture points: Aryan" removed (the owner named no one); the "accepts that gap" reading of
  GL-Q3 (a) marked as the plan's; ADR 0021 places BuffTower immunity in a 05 §9 `DamageStep`;
  plan §6 gains a "Lands with" column and rows for 03, 04 §2, 05 §9, 10 §2, 12 §3/§8 and 15;
  stale `spawn-kings`/`king-slain` and the old free-number note fixed. A new INBOX item holds
  the five points the round raised (attacks during the countdown, team total, capture-points
  owner, tower-wave start, four better-than-design items). Rejected: "the INBOX item never
  existed" (it was uncommitted at INBOX.md:19; its text is kept verbatim in
  `eternalus-agent-work/game-loop-plan/owner-answers-2026-10-28.md`).
- Checks run: `npm run docs:index`; `npm run docs:check` → "Documentation check passed.";
  Prettier on the changed docs → "All matched files use Prettier code style!".
- Next step: GL-1's fixes and design-doc edits on `feat/match-director`; then GL-2.

### 2026-10-30 — Sprint 2/3 planning (DEC-88) — docs/game-loop-and-results-plan — sholtzman + Claude Code

- What: logged DEC-88 in the owner decisions log (new batch 2026-10-30, above DEC-84's batch).
  During the countdown every unit is idle and can only turn; nothing walks, dashes, is knocked
  back, attacks or casts; spawns go on. It amends DEC-84 (1). The owner's words are quoted from
  chat and from his spawn-timeline page notes; verbatim with the question:
  `eternalus-agent-work/game-loop-plan/owner-answers-2026-10-28.md`, last section. The code and
  the FR-003 / architecture 12 edits are on `feat/match-director`.
- Checks run: Prettier on the decisions log → no change to other tables (diff stat +54 −1);
  `npm run docs:check` → "Documentation check passed."
- Next step: this branch (DEC-71 to DEC-84, DEC-88) merges before the GL branches.

### 2026-10-31 — Sprint 2/3 planning (GL-3 prep: the spawn request) — docs/game-loop-and-results-plan — sholtzman + Claude Code

- What: INBOX item GL-Q22 (Samarjit agrees the sovereign's `spawn-requested` shape before GL-3
  starts). The owner chose to post the ask on PR #56 (posted, issue comment 6549022784, against
  #56 `f2b264a` and #63 `03cd1a7`) and approved fixing the structures doc (07) §6 to match the
  match director doc (12) §2: logged as DEC-136, which also covers 07 §11's event list. Plan §6's
  GL-3 spawn row now names 07 §6 and §11. The draft:
  `eternalus-agent-work/game-loop-plan/gl3-spawn-request-draft.md`; verbatim answers:
  `owner-answers-2026-10-28.md`, last section.
- Checks run: `git grep spawn-requested` over `packages` on ten refs → no match (the plan's §4.3
  already says M1 has no such path); Prettier on the changed docs; `npm run docs:check`.
- Next step: record Samarjit's answer in GL-Q22; GL-3 starts after M1 (#63) merges.

### 2026-11-05 — Phase 3 / map-object overlap check speed — fix/blocking-at-bounds — sholtzman + Claude Code

- What was done: `WorldObjectStore.blockingAt` tested every map object's polygons for each unit,
  and `NoMapObjectOverlapInvariant` calls it for every moving unit each tick. With the minion
  stack's tower guards, a generated map with map objects (1080 entities) spent 8.8 s of 8.9 s in
  that invariant over 125 ticks under `TEST_DEBUG_CONFIG`. On CI under coverage, PR #64's test
  "counts a Legend anywhere on its building floor, with map objects on" took 66 s (ubuntu) and
  73 s (windows) and timed out at 60 s. Each store record now keeps its footprints' box, and
  `blockingAt` skips an object whose box misses the circle before any shape test; the result is
  the same. The box helper moved out of `StaticCollisionIndex` to `utils/geometry.ts`
  (`boundsOf`), and both use it. The same 125 ticks now take 0.19 s (invariant 91 ms).
- Checks run: new test `WorldObjectStore.test.ts` "skips an object whose footprint box misses the
  circle, without testing its shape" (footprint points count their reads). Red with the box test
  removed ("expected 54 to be +0"), green with it. Its edge case (centre outside the box, circle
  across the edge) is red with `radius` dropped from the box test ("expected null to be 'rock'").
  `geometry.test.ts` covers `boundsOf`, including no points. `npm run check` before the gate:
  `exit=0`: core "Tests 1080 passed (1080)"; client "Tests 1754 passed (1754)".
- Pre-PR gate: critic approved, no blockers; it fuzzed the old and new `blockingAt` over 318k
  cases with 0 differences. Applied: its two should-fix items (the edge case above, this check
  result) and its nits (one `points` list, `boundsOf(points)` named for a point set, the
  empty-input box documented and tested, one fixture factory in the store test, which is also
  ponytail's two cuts). Its better-than-design items are in `INBOX.md`.
- Re-check after the gate: `npm run check` `exit=0`: core "Tests 1081 passed (1081)"; client
  "Tests 1754 passed (1754)"; "✓ built in 276ms"; "Documentation check passed.".
- Next step: a PR into `phase/3-sprint-3-work`; after it merges, PR #64 merges phase 3 again.

### 2026-11-04 — Phase 3 / owner rulings of 2026-11-04 — docs/playtest-rulings — sholtzman + Claude Code

- What was done: recorded the owner's answers of 2026-11-04 in the decisions log (two batches):
  DEC-160 to DEC-169, DEC-180 and DEC-181 (minion-stack follow-ups; DEC-160 and DEC-165 carry
  their same-day amendments) and DEC-182 to DEC-189 (playtest fixes; DEC-188 lists three defaults
  to confirm). DEC-170 to DEC-179 are other sessions' and are not written. `INBOX.md`: the M4
  done-when item is answered (DEC-167); answers added under Minion M6, M5b, M3, the unit-cap item
  and HC-Q6. Minion plan: phase M9 (crowd avoidance, DEC-180) and a stand-in row; the healing
  stand-in row names DEC-188. Phase 4 sprint 4.4: the weapon hit model (DEC-184). No design text in
  `docs/architecture/` is edited: it goes with each code PR. Second pass (2026-11-05): critic r1 fixes
  (camp-mob wording in DEC-165 and DEC-166 marked "as built"; DEC-168 list of B2 to B9 corrected
  against the audit); DEC-183, DEC-185, DEC-186, DEC-187 and DEC-188 amended with the owner's
  answers of 2026-11-05; new batch DEC-190 to DEC-193 (XP rework, sign-offs, facing chevron, stuck
  units and leash); `INBOX.md`: the deferred walkable-walls item. Open: the audit's items B3 and
  B5 have no named owner in the runner reports. The owner answered the DEC-193 leash question
  ("Lane minions only") and three minimap defaults (DEC-187) on 2026-11-05.
- Checks run (`npm run check`, 2026-11-05, log `eternalus-agent-work/playtest-2026-11-04/check-rulings-r2.log`):
  `All matched files use Prettier code style!`; core `Tests  1079 passed (1079)`; client
  `Tests  1754 passed (1754)`; `✓ built in 311ms`; `Documentation check passed.`; `exit 0`.
- Next step: the code PRs (`fix/minion-stack-followups`, `fix/click-attack-units`,
  `feat/local-minimap`, `feat/structure-xp`, `feat/out-of-combat-heal`) update the architecture
  docs and cite these DEC numbers.

### 2026-11-05 — Phase 3 / owner answers from the decision page — docs/playtest-rulings — sholtzman + Claude Code

- What was done: the owner answered 22 open calls (heal, facing, tower access, better-than-design
  B1 to B5) on a decision page. The answers are DEC-215 to DEC-218 in the owner decisions log; his
  words are verbatim in `eternalus-agent-work/playtest-2026-11-04/OWNER-ANSWERS.md` ("Round 3").
  No code changes here: the code follows on `feat/out-of-combat-heal`, `feat/unit-facing-chevron`
  and `fix/minion-stack-followups`.
- Checks run: `npx prettier --check` and `npm run docs:check` on the changed docs (docs-only).
- Next step: build DEC-215 to DEC-217 on their branches; confirm the DEC-217 (12) wall reading.

### 2026-11-05 — Phase 3 / owner answers DEC-219, two DEC pointers, follow-ups INBOX item — docs/playtest-rulings — sholtzman + Claude Code

- What was done: the owner answered four questions through the question dialog. DEC-219 records
  them: the fort wall that took the killing hit falls with its tower (confirms DEC-217 (12)), the
  guard refill counters count attempts, veteran and rallied combine as built, and DEC-217 is built
  on its own branch after `fix/minion-stack-followups`. DEC-165 now points to doc 18
  "Implementation status" (was §9, the tests section) and DEC-181 to doc 18 §7 (was §7.1). A new
  INBOX item lists the 12 better-than-design items from the follow-ups critics for sign-off.
- Checks run: `npx prettier --check` and `npm run docs:check` (docs-only).
- Next step: build DEC-217 (12), (15), (17) on a new branch after the follow-ups PR.

### 2026-11-06 — Phase 3 / owner answers DEC-220, DEC-217 (14) wording, tidy-PR and map INBOX items — docs/playtest-rulings — sholtzman + Claude Code

- What was done: the owner decisions log has a new batch with DEC-220 (the owner's 2026-11-06
  answers to the chevron critic's round 3: a unit inside a building's outline faces its centre,
  camp mobs face out from the camp centre, a guard back at its post faces outward again, the
  start-facing port goes to the tidy PR). DEC-217 (14) now says "makes less than 1 m of progress
  toward where it heads in 2 s", the owner's option (a); the batch intro records the correction.
  `INBOX.md` has two new items: the better-than-design items found on the follow-ups, chevron,
  heal and tower-ruins branches (for the tidy PR, DEC-218), and the fort overlap that the map
  generator makes with two or more towers of one kind per lane.
- Checks run: Prettier and `npm run docs:check` on the changed docs; the full `npm run check`
  runs on the phase/3 merge that follows this entry.
- Next step: merge phase/3 (#71) into this branch; push; PR #75 merges first (merge order).

### 2026-11-06 — Phase 3 / playtest rulings, merge of phase/3 (PR #71) — docs/playtest-rulings — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35` (PR #71). Only
  `docs/plan/PROGRESS.md` conflicted (both sides appended entries); every entry is kept, phase/3's
  first. The first check failed on Prettier: in the previous entry's INBOX text a code span broke
  across two lines, and Prettier re-indented it on each pass. The span is now one word
  (`EntityStore.reachAimOf`), wrapped at 100.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/playtest-rulings.check2.log`):
  EXIT=0, core 1079 passed, client 1754 passed, docs check passed.
- Next step: push; PR #75 merges first.

### 2026-11-07 — Phase 3 / playtest rulings, merge of phase/3 (PR #80) — docs/playtest-rulings — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `ed10145` (PR #80). `INBOX.md` and
  `docs/plan/PROGRESS.md` conflicted (both sides appended). `INBOX.md`: the item from PR #80
  first, then the three items of this branch and its ticked M4 line. `PROGRESS.md`: every entry
  kept, phase/3's first. This branch is the first link of a merge chain: #74, #78, #76 and #77
  each merge the branch before them, so the five PRs merge in that order with no new conflicts.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-merge-74-79/check-75-merge.log`): exit 0, Prettier passed, core
  `Tests 1081 passed (1081)`, client `Tests 1754 passed (1754)`, docs check passed.
- Next step: push; PR #75 merges first, then #74, #78, #76 and #77.

### 2026-10-28 — Game loop plan GL-1 (Phase 3 sprint 3.5, pulled forward) / the match director kernel — feat/match-director — sholtzman + Claude Code

- What: built GL-1 of the game loop and results plan (its §4.1, §4.2, A1, A2, A14) with the
  owner's rulings of 2026-10-28. Uncommitted in the working tree, on `feat/hud-and-character-select`
  at `81a2022`.
  - Core `match/`: `MatchDirector` (start, then per tick: fire due entries, update the phase),
    `MatchTimeline` (resolve marks to ticks, stable sort), the phase registry
    (`defaultMatchPhases.ts`: `CountdownPhase`, six rule-less phases on `PassivePhase`), the action
    registry (`defaultTimelineActions.ts`: `EnterPhaseAction`), `DirectorContext`.
    `systems/MatchDirectorSystem` runs after `DeathSystem`, before `InvariantSystem`.
  - The countdown is a freeze (owner): `MatchState.isMovementHeld` (hashed); `CountdownPhase`
    sets it on enter and clears it on exit; `MovementSystem` holds every entity while it is set.
    `Simulation` starts the director before tick 0, so the hold covers tick 0. Only movement is held.
  - `config/`: `MATCH_PHASES` and `MatchPhase` (moved from `state/`), `MatchTimelineEntry`,
    `MatchConfig.timeline` (the default built from `countdownSeconds`), `plannedMatchSeconds` 1800
    (DEC-13's 30 minutes; a planning length, not a cap), the 12 §3 validation rules.
  - `state/`: `MatchState`, `GameState.match`, `setPhase` (stamps the tick, emits
    `phase-changed`), `phaseChangesThisTick()`; `Snapshot.match` (`phase`, `phaseEnteredTick`,
    `upcoming`) replaces `Snapshot.phase`; `StateHasher` appends the match fields once the match
    leaves its initial state. `diagnostics/`: `PhaseMonotonicInvariant` (`phase-monotonic`).
  - `DefaultSystemPipeline` takes an options object (five inputs). The wander-seed-7 fixture's
    config gains the `timeline` field `GameConfig` now requires; its commands and checkpoints are
    unchanged and it still reproduces. Tests that walk from the first ticks run with
    `countdownSeconds: 0` (core: `Simulation`, follow-leader and player scenarios; client:
    `DeviceIntentSource`, `Match`).
  - Every new test was seen red under a deliberate break before it passed.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 682 passed (682)", statements 99.23 %;
  client "Tests 1360 passed (1360)", statements 96.48 %; "✓ built"; "Documentation check passed."
- Next step: the pre-PR gate (critic, ponytail, re-check); then GL-2 (victory and `MatchResult`)
  on this branch.

### 2026-10-29 — Game loop plan GL-1 (Phase 3 sprint 3.5, pulled forward) / critic rounds 1 and 2, 10 s countdown — feat/match-director — sholtzman + Claude Code

- What: two critic loops on GL-1 (two of the owner's three), the owner's DEC-84 points, and doc
  fixes. Still uncommitted, on `feat/match-director` at `81a2022`. Correction to the entry above:
  the branch is `feat/match-director`, not `feat/hud-and-character-select`.
  - Round 1 fixes: the timeline must have an `enter-phase` entry, and the first one must fall at
    `round(countdownSeconds × tickRate)`; no entry enters `victory` or `defeat`
    (`TERMINAL_MATCH_PHASES`); a backward phase move throws when `debug.throwOnViolation` is set,
    else it is logged through the `Logger` port and the phase stays (`MatchDirector` takes an
    options object); a simulation with custom systems has no schedule; the freeze length is
    pinned (steps 0 to T); hash tests vary each match field alone; the countdown scenario moved
    to `match/scenarios/`. Core went from 682 to 700 tests.
  - `match/` may use the `Logger` port, `makeLogRecord` and `DebugConfig` of `diagnostics/`
    (12 §1, 02 §2, core `AGENTS.md`); `diagnostics/` never imports `match/`.
  - DEC-84 (5): the `countdownSeconds` default is 10 s (`TUNE`), was 60 s; tests moved from tick
    1,800 to tick 300.
  - Round 2 (architecture, correctness, ponytail): no blockers. Applied: the 12 §4 sketch matches
    the code (`start(state)`, `update(state)`, `DirectorContext = { state, enterPhase }`,
    `readonly` phase fields, `schedule` not hashed); FR-003 and the 12 §2 `countdown` row use
    DEC-84's words (only walking is held; attacks and casts work) and say camp units spawn in the
    countdown; the 12 frontmatter `paths` list the match files in `config/`, `state/` and
    `systems/`; the 02 §9 action row names `ACTION_RULES`; `CountdownPhase` cites DEC-81 and
    DEC-84. Rejected: one `countdownTicks` helper (two readers; the third, a `SpawnSystem`
    countdown gate, goes away under the owner's later tick-0 wave ruling); a shorter `Simulation`
    constructor (55 lines, inside the limit); always-throw, dropping the has-entry rule and
    dropping the initial-state hash rule (each conflicts with 12 §4 or an existing test).
  - A round-2 critic mutated six source files while it ran; they were restored and diffed
    against a baseline before any check counted.
- Fail-first breaks: each new test was seen red under a deliberate break, then the file was
  restored.
  - GL-1 build: entries fire one tick late, 4 red; `toSorted` removed or `round` → `floor`, 1 red
    each; `CountdownPhase.exit` keeps the hold, `EnterPhaseAction.run` does nothing, a wrong
    registry class, `MatchDirectorSystem.update` does nothing, `MovementSystem` ignores the hold,
    1 red each; `PhaseMonotonicInvariant` never flags, 3 red; `StateHasher` never appends the
    match fields, 3 red; each 12 §3 validation rule neutralised, 1 to 6 red.
  - Round 1: has-entry rule off, 1 red; countdown-tick rule off, 3 red; always throw, never
    throw, or log without skipping, 2 red each; log on forward moves, 3 red; always build a
    schedule, 1 red; entries fire one tick late or early, 12 red each; director before
    `MovementSystem`, 4 red; `phaseEnteredTick`, `timelineCursor` or `isMovementHeld` left out of
    the hash, 1 red each.
  - 10 s default: changing only `defaultGameConfig.ts` turned 7 tests red.
  - Not covered: `Simulation` passing its own `debug` to the director (hard-coding
    `throwOnViolation: true` leaves every test green). Validation keeps a backward move out of
    every valid config, so the `Simulation` API cannot reach it.
- Checks run: `npm run check` → `EXIT=0`, after every change above: core "Tests 700 passed
  (700)", statements 99.24 %; client "Tests 1360 passed (1360)", statements 96.48 %; "✓ built";
  "Documentation check passed."
- Next step: GL-2 (victory and `MatchResult`) on this branch, with a guard that rejects any move
  out of `victory` or `defeat` (12 §2 says both are terminal; round 2 found the forward check
  allows `victory` → `defeat`, unreachable until a verdict exists). Before the PR: the
  `docs/game-loop-and-results-plan` branch (DEC-71 to DEC-84) merges first, and this branch is
  rebased on the phase branch.

### 2026-10-30 — Game loop plan GL-1 (Phase 3 sprint 3.5, pulled forward) / DEC-88 countdown freeze, `match/` import list — feat/match-director — sholtzman + Claude Code

- What: the countdown now holds every unit idle (DEC-88, amends DEC-84 (1)). Still uncommitted, on
  `feat/match-director` at `81a2022`.
  - `MatchState.isMovementHeld` is renamed `isIdleHeld` (core, architecture 10 and 12; the
    entries above keep the old name). `CombatSystem.update` returns at once while it is set and
    keeps every target for after. Casting is not built (`cast-ability` goes to
    `UnsupportedCommandHandler`) and facing is not modelled, so the ability runtime's check waits
    for it; the DEC-88 row lists architecture 05 §7 as pending.
  - Tests: `CombatSystem.test.ts` "lands no attack while the match holds units idle, and keeps the
    target for after"; `countdown.scenario.test.ts` "holds attacks too: … first hits it one step
    after the countdown" replaces "holds only movement". Both were red before the fix ("expected
    55 to be 100", "expected 3 to be +0") and green after.
  - Docs: FR-003, the 12 §2 `countdown` row and the 12 §4 sketch use DEC-88's words. DEC-88 is
    logged on `docs/game-loop-and-results-plan`. The `match/` import list in 02 §2 and in the core
    `AGENTS.md` table now matches 12 §1 (`teams/` and content types; the `diagnostics/` part as a
    line under the 02 table). The minion system doc, §3.3 "The worst lane", still quotes the old
    02 list (`state/`, `config/` and `utils/` only); the PR #38 fix owns that doc.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 701 passed (701)", statements 99.24 %;
  client "Tests 1360 passed (1360)", statements 96.48 %; "✓ built in 282ms"; "Documentation check
  passed."
- Next step: GL-2 (victory and `MatchResult`) on this branch, with the terminal-phase guard in
  `MatchDirector.transition` and `PhaseMonotonicInvariant`.

### 2026-10-30 — Game loop plan GL-2 (Phase 3 sprint 3.5, pulled forward) / victory, `MatchResult`, the human's seat — feat/match-director — sholtzman + Claude Code

- What: built GL-2 of the game loop and results plan (§4.3, §4.5, A2, A3, A19). Still uncommitted,
  on `feat/match-director` at `81a2022`, beside GL-1.
  - Victory (core): `ObjectiveLostCondition` (a team loses when its last `WinObjective` dies; both
    on one tick is a draw; ADR 0021, DEC-71), the `WinObjective` marker, `VictoryConditionId`,
    `MatchResult` and `Verdict` in `state/`, `defaultVictoryConditions.ts`,
    `defaultMatchDirector.ts` (the director `Simulation` and the scenario test both build). The
    director checks conditions after `DeathSystem`, builds the result (`durationTicks`, `seed`,
    `configHash` over the canonical config, `finalHash` mid-tick before the terminal phase), enters
    `victory` or `defeat` for `MatchConfig.playerTeam` (a draw enters `defeat`), emits
    `match-ended` and is inert after. No move leaves a terminal phase (`transition` and
    `phase-monotonic`). `applyCommand` refuses every command once the result is set
    (`match-ended`, FR-002).
  - The seat (A19): `MatchConfig.seat` (`{ definitionId, at }`, `null` = sim mode).
    `Simulation` spawns it through the `dev-spawn` handler after the director starts, without a
    command, and sets `state.match.humanLegendId` (in the snapshot). Client `seatedConfig.ts`;
    `createBrowserMatch` seats the config; `Match.spawnPlayer` is gone.
  - Docs (owner docs, every edit reported): FR-002 (the sovereign win), FR-021 (the Stronghold is
    not a win objective), 12 Purpose/§1/§6/§10/§12/§13, 03 §3 and §4, 02 §2, 11 §7, 17 R17a, core
    `AGENTS.md` (`config/` may import `teams/` types; `match/` may import `components/`).
  - Critic loop (two rounds, correctness + ponytail; log
    `eternalus-agent-work/game-loop-plan/critic-log.md`): applied C1, C2, C4, C9, C10, C12,
    R2-C2, R2-C4; rejected C3 (code), C5 to C8, C11 with reasons; the independent `finalHash`
    verdict kept the 12 §6 order. Deferred to GL-3 (needs a `Simulation` that can end a match):
    log only the first post-end `match-ended` rejection, and a `Simulation`-level FR-002 test.
  - Owner answer after the report (DEC-92, logged on `docs/game-loop-and-results-plan`): after
    `match-ended` the world keeps running and no unit is held; the client stops the loop a few
    seconds later (GL-5; the number of seconds is open). 12 §4 cites it. No code change.
    Follow-up: the owner set the delay to 5 s.
  - Pre-PR architecture review, round 1 (`arch-review-gl2-round-1.md`): no blockers; 1 major,
    5 minor, 13 nits. M1 (doc changes beyond the plan): the owner signed them off (DEC-113).
    Fixed: m1 (one list feeds the match-field hash check; the existing tests fail under both
    breaks, `gl2-arch-r1-breaks.md`), m2 (`ponytail:` marker on the seat spawn), n1, n2, n5, n6,
    n12, n13. Deferred to GL-3: m4 (the timeline rules filter on `enter-phase`) and m5 (FR-002
    through `Simulation`). Rejected: n3; n4 (lint `no-unnecessary-type-arguments` while the
    union has one kind); n7 (the `new-system` skill covers strategies); n8 (an API change for
    the PR); n9 (the verdict follows from hashed entity state); n11 (base test files run to 528
    lines). For the PR: n10 (GL-1, the DEC-88 hold and GL-2 on one branch).
  - Checks after those fixes: `npm run check` → `EXIT=0` (`gl2-arch-r1-check-2026-10-30.log`):
    core "Tests 758 passed (758)", statements 99.26 %; client "Tests 1365 passed (1365)",
    statements 96.38 %; "✓ built in 237ms"; "Documentation check passed."
- Fail-first breaks: each new test was seen red under a deliberate break, then the file was
  restored (`cmp`). Step A: 23 breaks, `gl2-breaks.out`. Step B: 15 breaks, `gl2-stepB-breaks.md`
  (names partly inferred from backup files). Round 1: 4 breaks, `gl2-r1-breaks.md`. All in
  `eternalus-agent-work/game-loop-plan/`.
  - Not covered: a `Simulation`-level end with `hadHuman: true` (no shipped kind has
    `WinObjective` before GL-3).
- Checks run: `npm run check` → `EXIT=0` after every change above (last log
  `gl2-r2-check-2026-10-30.log`): core "Tests 758 passed (758)", statements 99.26 %; client "Tests
  1365 passed (1365)", statements 96.38 % (was 96.48: `spawnPlayer`'s covered lines left;
  thresholds untouched); "✓ built in 234ms"; "Documentation check passed."
- Next step: GL-3 (the King) after M1 and the `spawn-requested` shape agreed with Samarjit, with
  the two deferred items above; then the pre-PR gate. Before the PR the
  `docs/game-loop-and-results-plan` branch (DEC-71 to DEC-88) merges first and this branch is
  rebased on the phase branch.

### 2026-10-30 — Game loop plan GL-4 (Phase 3 sprint 3.5, pulled forward) / match scoring — feat/match-scoring — sholtzman + Claude Code

- What: built GL-4 of the game loop and results plan (§4.4, §4.5, A5, A6; DEC-79, DEC-84 (2),
  DEC-113 (8) and (10)). Uncommitted, on `feat/match-scoring` from `feat/match-director` at
  `2aa9651`.
  - Core: `match/Scoring.ts` (+ `Scoring.types.ts`), `state/ScoringState.types.ts`
    (`LegendStats`, `TeamStats`, `ScoringState`), `state/emptyScoringState.ts`,
    `content/match/scoring.ts` (`SCORING_WEIGHTS`: Legend kill 15 and assist 7, both `TUNE`;
    death 0; mobs by kind 1, 4, 12; `ASSIST_WINDOW_SECONDS` 30, `TUNE`) and `scoring.types.ts`,
    `MobKind` in `content/mobs/mobs.types.ts`. `Simulation` passes the content values into
    `createDefaultMatchDirector`, which builds `Scoring` before the seat spawns, so the seat's
    Legend has a row from the fold of tick 0. The director folds after the phase update and before
    the victory check, so a kill on the ending tick counts; `end()` copies the rows and team totals
    into `MatchResult.legends` and `teams`. `ScoringState` sits in `state.match` and joins the
    state hash once it differs from the empty state, so the golden replay
    (`wanderSeed7.replay.ts`) is unchanged and was not re-recorded. `index.ts` exports the
    `LegendStats` and `TeamStats` types (API change for the PR).
  - Rules: only a Legend (a row) earns a kill, and a hit names its attacker, so a hit still counts
    after its Legend left the store; a non-Legend last hit gives no kill and the assists still
    count; assists are for Legend victims only, inside the window (its last tick included), and
    never for the killer; Host mobs count as `minionKills`, neutral mobs as `neutralKills`, both
    by kind; bosses, the sovereign and other families give nothing; `structureDamage` counts the
    health a Legend takes off structures, with no points; a team's score is the sum of its
    Legends' scores; nothing is buffered once the match has a result. Points for structures,
    captures and holds (FR-007) wait for the owner's values (`ponytail:` note in
    `content/match/scoring.ts`).
  - Docs (owner docs, every edit reported): 12 §5 (the accepted §6 row: weights, assist rule and
    window, FR-007 points pending, `neutralKills`, team total) and §13; 03 §2 (`TeamState` comment
    drops `score`) and §4 (`Scoring` listens to `entity-spawned` and `damage-applied`); 02 §2
    (`state/` and `content/` rows).
- Fail-first breaks: each new test was seen red under a deliberate break, then the file was
  restored (`cmp`): 27 breaks, 36 test results, `eternalus-agent-work/game-loop-plan/gl4-breaks.md`
  (script `gl4-breaks.py` beside it).
- Checks run: `npm run check` → `EXIT=0` (`gl4-check-2026-10-30.log`): core "Tests 792 passed
  (792)", statements 99.29 % (was 99.26); client "Tests 1365 passed (1365)", statements 96.38 %;
  "✓ built" (the build line); "Documentation check passed."
- Next step: the pre-PR gate for GL-1, GL-2 and GL-4 (architecture critic, then ponytail), GL-5
  (the client end flow reads `MatchResult.legends` and `teams`), and GL-3 (the King) after M1.
  Owner points still open: structure, capture and hold points (FR-007).
- Critic loop (session c2172931, 2026-10-30, two rounds; triage in
  `eternalus-agent-work/game-loop-plan/critic-log.md`):
  - Round 1 correctness: FAIL on one major. Self-kills, self-assists and ally kills scored (no
    team check). Fixed: `Scoring` compares teams as `ProgressionSystem` does (O5, 05 §18), on
    hits, Legend kills and mob kills; self-damage is still blocked by `FriendlyFireStep`, so the
    self-kill test announces the events. Owner call on `structureDamage`: shield damage included
    (DEC-123). Fixed: the `death: 0` citation (the owner's request of 2026-10-27, not DEC-79), a
    `recentHits` check, the assist-ring bound wording in 12 §13. Rejected: a throw for an unknown
    mob kind (the type guard is the narrowing; `xpFor` does the same) and no kill for a neutral
    Legend (it is an enemy Legend).
  - Round 1 ponytail (`ponytail-gl4-round-1.md`): 2 cuts rejected (a merged filter loop is no
    shorter; `PendingChange` stays in `Scoring.types.ts` by CONTRIBUTING §3.1); 12 §5 now names
    `ASSIST_WINDOW_SECONDS` instead of copying 30 s.
  - Round 2: correctness PASS (one DEC-123 wording fix, two TSDoc nits fixed); ponytail PASS,
    0 findings (`ponytail-gl4-round-2.md`).
  - Owner rulings: DEC-122 (`LegendStats` holds only filled counters; plan §4.4 cites it) and
    DEC-123, on `docs/game-loop-and-results-plan`, uncommitted.
  - Fail-first: 3 new tests red before the fix; breaks B1-B5 each red, file restored (`cmp`):
    `gl4-breaks.md`, section "Critic round 1 fixes".
- Checks after the fixes: `npm run check` → `EXIT=0` (`gl4-r2-check-2026-10-30.log`): core
  "Tests 795 passed (795)", statements 99.29 %; client "Tests 1365 passed (1365)", statements
  96.38 %; "✓ built in 251ms"; "Documentation check passed." Only this entry changed after it.

### 2026-10-30 — Game loop plan GL-4 pre-PR review round 1 (Phase 3 sprint 3.5, pulled forward) — feat/match-scoring — sholtzman + Claude Code

- What: the pre-PR architecture review of GL-4 (`2aa9651..80d0a5d`): approve, 0 blockers, 5 minor,
  4 nits (`eternalus-agent-work/game-loop-plan/arch-review-gl4-round-1.md`). Owner answers, logged
  on `docs/game-loop-and-results-plan`: DEC-130 (own-side hits and kills score nothing, as O5),
  DEC-131 (FR-007 points, structure 5, capture 3 per checkpoint, hold 1 per minute, not built),
  DEC-132 (a design critic chose the as-built per-pair list of recent damagers over the design's
  per-victim ring: the ring can drop a valid assist and keeps hits from an earlier life; neither
  serves the checkpoint damage bias, which 05 §13 gives to `ProgressionSystem`). Applied:
  - Citations: `Scoring.ts` and 12 §5 cite DEC-130; `content/match/scoring.ts`'s `ponytail:`
    note and 12 §5 cite DEC-131; the 12 §5 `damage-applied` row describes the per-pair list
    (DEC-132) and drops "and the checkpoint damage bias"; the status note says "assist store".
  - 17 R3 (add a mob type): a new weight class also adds a `minionKill` value in
    `core/content/match/scoring.ts`. `packages/core/AGENTS.md`: `match/` holds `Scoring`.
  - Correction to the GL-4 entry above (entries are not rewritten): the work there was committed
    (`3af30f3`, `80d0a5d`), not "Uncommitted"; and per DEC-123 `structureDamage` counts health and
    shield damage, not only "the health a Legend takes off structures".
  - Not changed: the legend/mob branch in `Scoring` (a handler map when a third family scores);
    the `Pick<Scoring, 'fold'>` port (the doubles work).
  - Owner docs edited (reported): 12 §5 and §13, 17 R3.
- Checks run: comment and doc edits only; the pre-commit hook (typecheck, lint) and
  `npm run docs:check` pass.
- Next step: merge `docs/game-loop-and-results-plan` first (DEC-122, 123, 129 to 132); merge this
  branch into `feat/results-flow`; GL-4's ponytail review.

### 2026-10-30 — Game loop plan GL-5 (Phase 3 sprint 3.5, pulled forward) / client end flow and the MVP results screen — feat/results-flow — sholtzman + Claude Code

- What: built GL-5 of the game loop and results plan (§4.5 client path steps 1 to 6, "Win/lose for
  the viewer", "Results screen (MVP)", A8, A9, A18, §8 as far as it covers the win/lose screen;
  DEC-78, DEC-83 (2), DEC-92, DEC-74). Uncommitted, on `feat/results-flow` at `d8a803b` (GL-4 with
  the HUD branch merged in).
  - Core: `content/narrative/verdictLines.ts` (+ `.types.ts`: `VerdictLines`, `VerdictLineSet`),
    the `objective-lost` lines only (DEC-83 placeholders, `TUNE`), `{name}` for the fallen side's
    sovereign; `content/sovereigns/sovereignDisplayNames.ts` ("Emperor" per team, DEC-74), the one
    place the sovereign's display name lives, for GL-3's `monarch` to reuse. `loadDisplayContent()`
    returns both; `index.ts` exports the two types (API change for the PR).
  - Bridge: `match-ended { result, durationSeconds }`, the `continue` intent, `CountdownKind` with
    `results`; `matchSlice` keeps core's `MatchResult` and the length; `matchSetupSlice.resultsMs`;
    `connectBusToStore` keeps each countdown by a kind table; selectors `selectMatchVerdict`,
    `selectVerdictLine`, `selectMatchDurationText` (sharing `matchTimeText` with the match clock);
    the catalogue carries `verdictLines` and `sovereignNames`.
  - Game: `MatchBridge` latches core's `match-ended` and publishes it once from `afterTick`, and
    drops its listener on `destroy`; `Match.tick` calls `onEnded` once after that tick (the
    `RunningMatch` observer, passed through `MatchRequest` and `SessionContext.createMatch` beside
    `onCrash`); `MatchState` moves to `results` `RESULTS_DELAY_MS` (5 s, DEC-92) later on the
    session clock, never for a replaced match, and drops the timer when the match stops;
    `ResultsState` releases `match`, loads `selection` and runs `RESULTS_COUNTDOWN_MS` (30 s,
    DEC-78) to `menu`, `continue` skips it, and every exit releases `selection`. Both timings sit
    in `sessionTiming.constants.ts` with `ponytail:` notes until GL-11.
  - UI: `ResultsScreen` on the selection artboard: the verdict as the banner title, the countdown
    (`Countdown` gains a `label` prop), the verdict line, the length, then Continue (focused), Play
    again and Main menu; `ResultsScreen.module.css` (tokens only). `ResultsScreen.intents.test.tsx`
    clicks each button in a page (DEC-111).
  - Docs (owner docs, every edit reported): 13 §2 (`match` row trigger and work, `results` row,
    the session-time paragraph), §3 (`ResultsScreen` row), §5 (the `countdown` line in the
    sketch), §10 (Session and Bridge notes); 12 §13 (status of the verdict lines); 02 §12 (Core
    status); `packages/core/AGENTS.md` (`content/` may import `config/` types, plan §6 A2 row).
- Fail-first breaks: each new or changed test was seen red under a deliberate break, then the file
  was restored (`cmp`): 53 breaks, 87 test results, all red, all restores identical,
  `eternalus-agent-work/game-loop-plan/gl5-breaks.md` (script `gl5-breaks.py` beside it).
- Checks run: `npm run check` → `EXIT=0` (`gl5-check-2026-10-30.log`): core "Tests 806 passed
  (806)", statements 99.29 % (unchanged); client "Tests 1542 passed (1542)", statements 96.53 %
  (was 96.51); "✓ built"; "Documentation check passed."
- Next step: the pre-PR gate for GL-5 (architecture critic, then ponytail); owner sign-off on the
  items beyond the plan (the `durationSeconds` field, Play again and Main menu kept on the win/lose
  screen until GL-10); GL-3 (the sovereign) so a browser match can end; GL-11 moves both timings.

### 2026-10-30 — Game loop plan GL-5 critic round 1 (Phase 3 sprint 3.5, pulled forward) — feat/results-flow — sholtzman + Claude Code

- What: the critic loop on GL-5 (`d8a803b..3495c3b`). Correctness critic: PASS (2 minor, 3 nits,
  14 mutation probes all red). Ponytail critic: PASS (4 nits, 0 cuts). Applied:
  - `MatchBridge.afterTick` returns `true` only on the tick that publishes `match-ended`, and
    `Match.tick` calls `onEnded` on it; the `hasEnded` getter and `Match.wasEndReported` are gone
    (one end flag, not two).
  - `selectVerdictLine` picks the fallen team with one comparison instead of a table of three
    functions.
  - `sovereignDisplayNames.ts` is a `ponytail:` stand-in for the per-team display name on the
    `monarch` definition (plan §4.3); GL-3 moves the names there. This corrects the GL-5 entry
    above, which called it "the one place the sovereign's display name lives, for GL-3's `monarch`
    to reuse".
  - Owner docs (reported): 13 §2 `results` row says a failed `selection` load shows the screen
    without its art; 13 §10 drops the stale sentence "Nothing catches an exception thrown by
    `Simulation.step()`…" (a loop crash ends the match since DEC-106, as the same section's
    2026-10-30 note says).
  - Rejected: inlining `ResultsState.finish` (the one place GL-10 changes); the claim that GL-11
    moves only `RESULTS_COUNTDOWN_MS` (GL-11's acceptance: "`sessionTiming.constants.ts` holds no
    timing this plan added", which includes `RESULTS_DELAY_MS`).
- Fail-first breaks: 3 breaks, all red, restores checked by `shasum`
  (`eternalus-agent-work/game-loop-plan/gl5-r1-fix-breaks.md`).
- Checks run: `npm run check` → `EXIT=0` (`gl5-r1-check-2026-10-30.log`): core "Tests 806 passed
  (806)", statements 99.29 %; client "Tests 1542 passed (1542)", statements 96.53 %; "✓ built";
  "Documentation check passed."
- Next step: the owner signed off the GL-5 items beyond the plan (DEC-129, logged on
  `docs/game-loop-and-results-plan`); cite it at the values, then the pre-PR gate for GL-5.

### 2026-10-30 — Game loop plan GL-4 into GL-5, DEC-129 and DEC-134 cited (Phase 3 sprint 3.5, pulled forward) — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`49c7117`) into this branch (`ed2b93f`; the only conflict was
  this file, both sides kept). Cited the owner's answers at their values (rows on
  `docs/game-loop-and-results-plan`):
  - DEC-129: `match-ended`'s `durationSeconds` (`bridge/events.ts`, 13 §10 Bridge note); Play again
    and Main menu stay on the win/lose screen until GL-10 (a `ponytail:` note in
    `ResultsScreen.tsx`, 13 §10 Session note); `selectMatchDurationText` in 13 §3's
    `ResultsScreen` row.
  - DEC-134 (new, the owner's A1 and B1): the win/lose screen's wording stays as built
    (`ui/strings.ts`; `content/narrative/verdictLines.ts`, whose draw line names only the player's
    sovereign until GL-3); the 5 s run-on after the match ends does not stop for a pause
    (`MatchState.scheduleResults`, and a `MatchState.test.ts` case that pins it).
  - Owner docs edited (reported): 13 §3 (one citation in the `ResultsScreen` row, width kept), §10
    (two status-note sentences).
- Fail-first: the DEC-134 test went red when `setPaused(true)` dropped the pending move to
  `results`; restore checked by `shasum` and `cmp`
  (`eternalus-agent-work/game-loop-plan/gl5-dec134-break.md`).
- Checks run: the merge, before these edits: `npm run check` EXIT=0, core "Tests 806 passed
  (806)", client "Tests 1542 passed (1542)", "✓ built", "Documentation check passed."
  (`gl45-merge-check-2026-10-30.log`). After these edits: `npm run check` EXIT=0, core "Tests 806
  passed (806)", client "Tests 1543 passed (1543)", "✓ built", "Documentation check passed."
  (`gl5-cite-check-2026-10-30.log`).
- Next step: the pre-PR gate for GL-5 (architecture critic, then ponytail on GL-4 and GL-5).

### 2026-10-31 — Game loop plan GL-5 pre-PR gate round 1 (Phase 3 sprint 3.5, pulled forward) — feat/results-flow — sholtzman + Claude Code

- What: the pre-PR gate's architecture critic on GL-5 (`d8a803b..5badcf0`) and the ponytail review
  of GL-4 (`2aa9651..49c7117`) and GL-5.
  - Architecture critic: approve; 0 blocker, 0 major, 1 minor, 6 nits, 12 acceptable
    (`eternalus-agent-work/game-loop-plan/arch-review-gl5-round-1.md`). Fixed: V1 (17 R17a: a new
    condition adds its verdict lines, and a no-winner end that is not a draw first makes
    `selectMatchVerdict` tell the two apart); V2 (02 §12 and 12 §13: the sovereign-name file is a
    stand-in until GL-3); V3 (the `bridge/domain.types.ts` header allows bridge-only types such as
    `MatchVerdict`); V4 (`SessionCountdown` takes its selector and label, and the win/lose screen
    uses it, so the screen no longer re-renders each second); V6 (08 §11: `Match.tick` calls
    `onEnded`). V5, a correction to the first GL-5 entry above, which says "Uncommitted": that code
    was committed in `2ec78de` and `0732400`. Not changed: V7 (13 §5's sketch; 13 §10 lists
    `durationSeconds` with the other additions to the sketch and cites DEC-129).
  - Ponytail: PASS, 4 low-confidence cuts
    (`eternalus-agent-work/game-loop-plan/ponytail-prepr-gl4-gl5.md`). Applied: `selectVerdictLine`
    flips the team inline, as `buildMatchSetup` does. Rejected: dropping `LegendStats.controller`
    and `classId` (12 §5 names them); inlining `ResultsState.finish` (rejected in critic round 1:
    the one place GL-10 changes).
  - Owner docs edited (reported): 17 R17a, 02 §12, 12 §13, 08 §11; `last-reviewed` 2026-10-31 on
    each.
- Fail-first: two breaks of `SessionCountdown` (selector ignored; label ignored), both red, restore
  checked by `shasum` (`eternalus-agent-work/game-loop-plan/gl5-prepr-r1-breaks.md`).
- Checks run: `npm run check` EXIT=0, core "Tests 806 passed (806)", client "Tests 1544 passed
  (1544)", "✓ built", "Documentation check passed." (`gl5-prepr-r1-check-2026-10-31.log`).
- Next step: the GL PRs wait for the HUD PR (owner, 2026-10-30), then open in the order docs, HUD,
  match-director, match-scoring, results-flow.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge, BD-B — feat/match-director — sholtzman + Claude Code

- What: merged `phase/3-sprint-3-work` (`387a5fd`, PR #68) into `feat/match-director`
  (`45f53d2`), then built BD-B (`INBOX.md` HC-S6, DEC-139).
  - Merge fallout forced by A19 (core spawns the seat from config): phase/3's client tests seat
    the player with `seatedConfig` (`Match.roofs.test.ts`, `createBrowserMatch.test.ts`); the
    DEC-149 adoption test now proves `Match` takes the seat's Legend, not a roster twin, before any
    tick; the ADR 0025 evidence test reads the seat from the replay config, expects no command for
    it, and watches the TRACE ring at its own `write` (the seat's ERROR `core.match` is logged
    while the match is built, before `evidence()` exists).
  - Merge fallout forced by DEC-88: phase/3's horde, map-object and destruction tests step through
    the countdown; two `DefaultInvariantRunner` calls take the phase lists. `HordeSystem` holds
    every anchor while the match holds units idle (in the merge commit: phase/3's fight test is
    red without it); 18 §4 notes the hold.
  - BD-B: `MatchViewControls` holds the nine canvas-gesture members; `Match.controls` exposes it,
    `MatchHost` gives it to `CanvasPointerControls`. Architecture 06 §10 names the new owner of
    `leaveExplorer`, `setPointerClaimed` and `attackAt` (owner doc, reported).
- Fail-first breaks: the DEC-149 test is red when `Match` adopts the first Legend of the player's
  class and team (`expected [ 'entity-886' ] to deeply equal [ 'entity-885' ]`); the evidence
  test is red when the page sinks come before the ring (`lastInRing` was the INFO seed record).
  Both files restored and compared with the index. The `HordeSystem` test was seen red in the
  previous session ("expected 10.058333333333334 to be 10").
- Not covered: an error report made while the match is built has no match evidence (no running
  match yet); it falls back to the page log tail, which holds the seat's ERROR.
- Checks run: `npm run check` → `EXIT=0` (`md-check-bdb-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1087 passed (1087)", statements 99.08 %;
  client "Tests 1740 passed (1740)", statements 96.82 %; "✓ built in 260ms"; "Documentation check
  passed."
- Next step: the pre-PR gate against base `387a5fd` (architecture critic, ponytail, re-check),
  then the PR into phase/3; then the same merge for `feat/match-scoring` and
  `feat/results-flow`.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (minions) — feat/match-director — sholtzman + Claude Code

- What: merged `phase/3-sprint-3-work` (`8e058d8`: PRs #56, #57, #58 and #66, the minion work)
  into `feat/match-director` (`12e030b`). The round-1 critic fixes follow on top.
  - Conflicts, both sides kept: `GameState` (the match state, the lane-structure index and the
    ally-damage listener; phase/3's `phase` field stays gone, the match state replaced it),
    `HordeSystem` TSDoc (the countdown hold and the objective hold), `DefaultSystemPipeline` TSDoc
    (the system order with veterancy, structures and the director), the 03 §4 event table (this
    branch's rows plus `structure-breakability-changed` and `camp-cleared`), and `PROGRESS.md`
    (phase/3's entries first, then this branch's).
  - Merge fallout forced by DEC-88: two phase/3 tests in `Simulation.structures.test.ts` step
    through the countdown first (the guard chase and the horde hold at a tower), as the horde tests
    already do.
- Fail-first: both tests were red on the merged tree before the change ("expected 0 to be greater
  than 0"; "expected 81.59251823934368 to be greater than 111",
  `md-phase3-merge-check-2026-11-04.log`).
- Checks run: see the commit's check log, `md-phase3-merge-check-2-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/`.
- Next step: the round-1 critic fixes (`critic-log.md`, "match-director pre-PR gate").

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / pre-PR critic round 1 fixes — feat/match-director — sholtzman + Claude Code

- What: built the "Fix" rows of the round-1 triage (`critic-log.md`, "match-director pre-PR
  gate"; reports `arch-review-md-pr-round-1.md` and `-1b.md` in
  `eternalus-agent-work/game-loop-plan/`).
  - Blocker (plan A19's stand-in removal condition was met): `MatchConfig.seat` is
    `{ definitionId } | null`. Core spawns the human's Legend at `playerTeam`'s Stronghold through
    `Simulation.spawnLegend` (the roster, Rovers and seat share it), after the roster. An unknown or
    non-Legend definition logs ERROR `core.match` (reason `unknown-definition` or `not-a-legend`)
    and leaves `humanLegendId` `null`. A seat with no map throws, and the roster's size and Unit-cap
    checks count the seat. The client's `seatedConfig` sends only the definition id; `Match` points
    the camera at the seat Legend, or at the middle of the map when there is none.
  - The director and the systems are built before the roster spawns (the same move as
    `feat/match-scoring` `ad2e8e7`).
  - `MatchDirector` takes its hasher and its terminal phases through `MatchDirectorOptions`.
  - `MatchViewControls.test.ts`: 12 tests, one or more per member.
  - Docs: the win rule in reference 00, 03 and 04 (the King's death ends the match, ADR 0021);
    03 `phase-changed` row; 08 dated note; 11 §7 and 12 §13 (the seat); 12 `paths`, `ForfeitCondition`
    post-MVP, `early-game` row, §12; 02 §2 sentence; 18 §3.3 pointer; FR-002 and FR-003; INBOX
    HC-Q35 to HC-Q41 (owner calls A to E, decision page linked) and HC-S8 to HC-S10 (GL-3 items);
    dated notes on HC-Q32 and DEC-149.
- Fail-first breaks: every new or changed test went red against a deliberate break, then the file
  was restored and compared with `cmp`. The red lines are in the agent reports (session ee12bd59).
  Removed tests whose subject is gone: the client `strongholdOf` block and "rejects a seat outside
  the world".
- Not done: `MatchDeps.player` is now unused by `Match` (left for the critic round 2 or ponytail).
- Checks run: `npm run check`, log `md-r1-fixes-check-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/` (result in the commit message).
- Next step: critic round 2 (base `8e058d8`), ponytail, re-check, the PR into phase/3.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / the owner's calls on critic round 1 (DEC-170 to DEC-176) and PR #72 — feat/match-director — sholtzman + Claude Code

- What: built the owner's answers on the round-1 decision page (`INBOX.md` HC-Q35 to HC-Q41;
  verbatim in `eternalus-agent-work/game-loop-plan/owner-answers-2026-11-04-match-director-calls.md`).
  - DEC-170 (B1): `config/countdownTicks.ts`, used by every copy of the countdown-end formula.
  - DEC-171 (C1): `teams/playableTeams.ts` (`PLAYABLE_TEAMS`, `isPlayableTeam`, `opponentOf`).
  - DEC-172 (C2): `GameState.match` is read-only; `holdIdle`, `endMatch`, `seatHuman` and
    `advanceTimeline` write it.
  - DEC-173 (A2): the human's Legend is the roster's `human` slot (`RosterSlot.pilot`);
    `MatchConfig.seat` is gone; the client's `botRosterSlots` is `rosterSlots`.
  - DEC-174 (C3): `DefaultInvariantRunner` takes `DefaultInvariantRunnerOptions`.
  - DEC-175 (D1): the `end-game` mark 0.75 is the owner's ruling, cited at the value and in 12.
  - DEC-176 (E1): FR-006 states the built phases, `phase-changed` and the 30-minute length.
  - Merged PR #72 (`fix/horde-guard-deadlock`, 67c0001): the side step when separation cancels a
    pull. Our own side-step patch is dropped for it.
  - Docs: the decisions-log batch; architecture 02, 03, 08, 11 §7, 12, 15 §7, 18 §8 for A2;
    requirements FR-006; INBOX HC-Q35 and HC-Q39 to HC-Q41 answered, HC-Q42 new (DEC-80's
    Citadel spawn against the as-built lane start). The plan's A19 and §4.5 amendment note is on
    `docs/game-loop-and-results-plan` (#71, a945743).
- Fail-first breaks: `md-r2-breaks.md`, `md-a2-breaks.md` (20 breaks) and `md-c3-breaks.md`, all
  in `eternalus-agent-work/game-loop-plan/`; every file restored and compared with `cmp`.
- Checks run: `npm run check`, log `md-owner-calls-check-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/` (result in the commit message).
- Next step: critic round 2 (base `f40811f`), ponytail, re-check, the PR into phase/3 after #71
  and #72.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / critic round 2 fixes and the owner's calls (DEC-177 to DEC-179) — feat/match-director — sholtzman + Claude Code

- What: fixed the round-2 critic findings (`arch-review-md-pr-round-2.md`: approve, 0 blocker,
  5 minor, 10 nit) and built the owner's three answers (`INBOX.md` HC-Q43 to HC-Q45; verbatim in
  `eternalus-agent-work/game-loop-plan/owner-answers-2026-11-04-match-director-round-2.md`).
  - DEC-177 (#3): `state/MatchRecord.ts` implements `MatchState` and holds the five match writers;
    `GameState.match` is a `MatchRecord`, and callers write through `state.match`.
  - DEC-178 (#15): core exports `opponentOf`; the client's `buildMatchSetup.ts` uses it.
  - DEC-179: `eternalus-agent-work/` is in ESLint's `globalIgnores` and in `.gitignore`.
  - #1: a bot slot whose definition is unknown or not a Legend throws before any Legend spawns
    (`Simulation.legendRefusal`, shared with the human slot). #2: a test that a refused human
    slot counts toward the caps. #5: `MatchRequest.player` is gone; `seatedConfig` is
    `withPlayerTeam`. #9: `seatHuman` takes an `EntityId`. #14: the ghost-wave end is pinned at
    three countdowns. Ponytail P1, P2: `spawnLegend` and `roverName` inlined.
  - Docs (#4, #6 to #8, #10 to #13): HC-S7 dated note; 10 and 17 `last-reviewed`; 12 `paths`
    and §4 options comment; 02 and the core `AGENTS.md` note that every folder may import
    `teams/`; the `isIdleHeld` TSDoc names `HordeSystem`; HC-Q32 note and the `wanderSeed7`
    fixture header; DEC-173's Docs cell; 03 §2 sketch for DEC-177. The decisions-log batch and
    HC-Q43 to HC-Q45 answered.
- Fail-first breaks: `md-r2fix-breaks.md` in `eternalus-agent-work/game-loop-plan/`; every source
  restored.
- Checks run: `npm run check`, log `md-r2fix-check-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/` (result in the commit message).
- Next step: critic round 3 (the last) and ponytail on the delta, then the PR into phase/3 after
  #71; re-merge into `feat/match-scoring` and `feat/results-flow`.

### 2026-11-05 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#69) and critic round 3 — feat/match-director — sholtzman + Claude Code

- What: merged phase/3 `a58de03` (#69) into the branch (`1108596`); one conflict, the decisions
  log's top, where both sides added a batch (all three kept, newest first). Ran the pre-PR critic's
  round 3, the last: architecture critic approve, 0 blocker, 0 major, 0 minor, 8 nit
  (`arch-review-md-pr-round-3.md`); ponytail on the round-3 delta, no cuts
  (`ponytail-md-pr-round-3.md`). Fixed the nits:
  - #2: `MatchState` is an `interface` (a class implements it; CONTRIBUTING), in code and the 12
    §4 sketch. #3: the `Match.roofs` test docblock names the map it now uses. #4: `PlayerChoice`
    moved from `Match.types.ts` to the `withPlayer` test fixture (no production reader). #5:
    `defaultMatchPhases.test.ts` compares `MatchState`'s fields, not `MatchRecord`'s JSON.
  - #6: DEC-177's Docs cell names 02 §2 and the 12 `paths`; the batch intro and DEC-179 say that
    HC-Q45 had no recommendation (Q3's options had none marked). #7: this entry. #8: a PR note
    (commit `ca2d8cc` is typed `refactor` but changes bot-slot behaviour and adds an export).
  - #1 (better than the design): `INBOX.md` HC-Q46, who can reach the match writers; not built.
- Fail-first breaks: `md-r3-breaks.md` in `eternalus-agent-work/game-loop-plan/`.
- Checks run: `npm run check` on the merge `1108596` (log `md-r3-merge-check-2026-11-05.log`):
  EXIT=0, core 224 files / 1231 tests, client 269 files / 1769 tests, docs check passed. After the
  nit fixes: log `md-r3-fix-check-2026-11-05.log` (result in the commit message and the PR).
- Next step: the PR into phase/3 (merges after #71, which must first take phase/3); re-merge into
  `feat/match-scoring` and `feat/results-flow` (16 `state.<writer>(` calls become
  `state.match.<writer>(`); tell Samarjit about the edits in his files.

### 2026-11-06 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#71) for PR #74 — feat/match-director — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35` (PR #71, the game loop and
  results plan, merged 2026-11-07 UTC) into this branch, so PR #74 is no longer conflicting. One
  conflict, in this file: both sides appended entries. Kept every entry, phase/3's first, so this
  branch's diff to phase/3 stays a pure append. Git merged `INBOX.md`, the owner decisions log,
  `docs/README.md` and ADR 0006 without conflict. No DEC id appears twice in the merged log. The
  duplicate ADR numbers 0018 and 0019 were already on `a58de03`; this merge did not add them.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/match-director/md-merge-2dc2b35-check-2026-11-06.log`): EXIT=0, core 224
  files / 1231 tests, client 269 files / 1769 tests, docs check passed.
- Next step: push; PR #74 into phase/3.

### 2026-11-07 — Game loop plan / match director, merge of docs/playtest-rulings (PR #75) — feat/match-director — sholtzman + Claude Code

- What was done: merged `docs/playtest-rulings` (PR #75, which holds phase/3 at `ed10145`), so
  this PR merges after #75 with no conflicts (merge chain #75, #74, #78, #76, #77).
  `docs/plan/PROGRESS.md` and the owner decisions log conflicted. Decisions log: the batches of
  both sides interleaved newest first (on the same date, #75's batch first); 195 DEC rows, every
  number once; DEC-147 to DEC-149 keep this branch's text, which adds a "built" note to DEC-149.
  `PROGRESS.md`: every entry kept, #75's first.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-merge-74-79/check-74-merge.log`): exit 0, Prettier passed, core
  `Tests 1233 passed (1233)`, client `Tests 1769 passed (1769)`, docs check passed.
- Next step: push; PR #74 merges after #75.

### 2026-11-05 — Phase 3 / Legend XP rework (code and docs) — feat/structure-xp — sholtzman + Claude Code

- What was done: code, in two commits. 77a999e (DEC-186): a destroyed structure pays XP to every
  living Legend of the destroying team, event-driven by `structure-destroyed` in
  `ProgressionSystem`, audited by the `level-matches-xp` invariant (structure must be gone, no
  ally or double award). b44714e (DEC-190): new Legend XP curve and sources in `content/progression`
  so no same-level kill or structure gives several levels; not final. Critic round 1 follow-ups:
  `Award` union tagged with `kind`; `xp-gained.cause` required (`'kill' | 'structure-destroyed'`);
  one `legendOf` helper. Docs follow: INBOX income-estimate item marked superseded plus a new
  update; `balancing.md` XP recommendations marked superseded with a pointer; architecture 05 §20
  status note and phase 4 plan status updated. The DEC-186 and DEC-190 rows are on the docs
  branch, not this one.
- Tests: `ProgressionSystem.test.ts` (structure award, team filter, level-up, neutral, buildings),
  `LevelMatchesXpInvariant.test.ts`, `xpSources.test.ts` (all 49 levels, curve sum 7,742), and a
  pipeline test in `DefaultSystemPipeline.test.ts`: a real tower destroyed through the default
  pipeline pays 120 XP to each living Legend of the other team one tick later, once, with no
  invariant violation. Red line (structure branch disabled): "expected [ +0, +0 ] to deeply equal
  [ 120, 120 ]".
- Checks run: `npm run check` → `exit 0`: "All matched files use Prettier code style!"; core
  "Tests 1066 passed (1066)"; client "Tests 1736 passed (1736)"; "✓ built in 717ms";
  "Documentation check passed." Log: `eternalus-agent-work/xp-rework/check-xp-r2.log`. This
  entry was added after that run.
- Next step: add the DEC rows on the docs branch; build "pay on respawn" with GL-12.

### 2026-11-06 — Phase 3 / Legend XP rework, merge of phase/3 (PR #71) — feat/structure-xp — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35` (phase/3 (PR #71)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/structure-xp.check.log`): EXIT=0, core
  1089 passed, client 1754 passed, docs check passed.
- Next step: push.

### 2026-11-05 — Phase 3 / playtest fixes: click attack — fix/click-attack-units — sholtzman + Claude Code

- What was done: a click and the held attack button now target a living enemy unit under the
  cursor, not only map objects (ddc41ce). Critic round 1 fixes (d06de14): `Match.clickAt` resolves
  a click as unit, then roof, then map object; when units overlap the one drawn on top (largest y)
  wins, and an exact tie goes to the later snapshot entity (DEC-183); the click resolver gets the
  snapshot as a parameter and core owns the unit families list (`isUnitFamily`), both signed off as
  better than the design (DEC-191). Architecture 06 §10 describes the new click order. Critic
  round 2: no blockers. Each new test was turned red by a deliberate break first (runner report
  `report-click-attack-r2.md` in the work folder).
- Checks run: `npm run check` (log `check-click-docs.log` in the work folder) → `exit 0`: "All
  matched files use Prettier code style!"; core "Tests 1058 passed (1058)"; client "Tests 1746
  passed (1746)"; "✓ built in 300ms"; "Documentation check passed."
- Next step: ponytail review, then the PR into `phase/3-sprint-3-work` after the rulings PR
  (DEC-183 and DEC-191 rows).

### 2026-11-06 — Phase 3 / playtest fixes: click attack, merge of phase/3 (PR #71) — fix/click-attack-units — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35d` (phase/3 (PR #71)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/click-attack-units.check.log`): EXIT=0, core
  1081 passed, client 1764 passed, docs check passed.
- Next step: push.

### 2026-11-07 — Phase 3 / structure XP, merge of feat/match-director (PR #74) — feat/structure-xp — sholtzman + Claude Code

- What was done: merged `feat/match-director` (PR #74, which holds #75 and phase/3 at `ed10145`),
  so this PR merges after #74 with no conflicts (merge chain #75, #74, #78, #76, #77).
  `docs/plan/PROGRESS.md` and the phase 4 plan conflicted; the plan keeps both sides (this
  branch's DEC-184 hit model note and #74's structure XP status). One semantic conflict: the
  DEC-186 test in `DefaultSystemPipeline.test.ts` now builds the pipeline and the runner from
  options objects (#74, DEC-174). The review nit on #78 is in the same merge commit:
  `ProgressionSystem` finds the structure XP team with `opponentOf` (DEC-171).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-merge-74-79/check-78-merge.log`): exit 0, Prettier passed, core
  `Tests 1243 passed (1243)`, client `Tests 1769 passed (1769)`, docs check passed.
- Next step: push; PR #78 merges after #74.

### 2026-10-30 — Phase 2 / sprint 2.2 — feat/capture-points — Aryan Walanj + Claude

- What was done: reworked PR #49 on `phase/2-sprint-2-work` per the architecture review. Capture
  points are `CapturePoint` zones (`entities/zones/`) with a `Capturable` component and content in
  `content/zones/`, spawned by `Simulation` from the map's `capture-point` and `cathedral`
  features. `CaptureSystem` runs after `DeathSystem` with the DEC-86 rules: weighted majority
  (Legend 10, other units 1; structures, projectiles and zones never count), ties pause, rate
  grows with the margin up to `maxMargin`, enemies drain through 0 first, neutral units retake to
  neutral, unfinished captures revert to the last locking state. Tuning in
  `GameConfig.match.capturePoints` (validated, `TUNE`). `EntitySnapshot.capture`, `StateHasher`
  fields and `CaptureProgressBoundsInvariant`. Client `CapturePointView` (shared team colours,
  checkpoint count from the snapshot). The old `capture/` folder, `capturePointsFromMap` and
  `SimulationOptions.capturePoints` are gone. Merged the phase branch (#59–#61).
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core "Tests
  825 passed (825)"; client "Tests 424 passed (424)"; "✓ built in 1.10s"; "Documentation check
  passed." After merging the phase branch again (#62, #63, #30; `spawnZones` reads
  `GameState.world`): `EXIT=0`, core "Tests 921 passed (921)", client "Tests 438 passed (438)".
- Next step: critic and ponytail (pre-PR gate) in a Claude Code session; architecture re-review.

### 2026-11-02 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64) — sholtzman + Claude Code

- What was done: fixed PR #64's review findings for its author, at the product owner's request
  (DEC-145, DEC-146). A capture zone now covers its building's floor (`map/zoneArea.ts`,
  `components/ZoneArea.ts`): the fort court for an outer point, the whole Cathedral floor; a unit
  counts when its centre is on that floor. `checkpoint-reached` fires once per side until the
  zone changes owner, only for the side the progress leans toward. Each side's weighted presence
  is published (`CaptureSnapshot.presence`) and drawn as a split bar under the progress bar; the
  HUD density numbers are an INBOX item for the HUD branch. `EntitySnapshot.area`, StateHasher
  covers the reached marks. Critic round 1 (request-changes): the fort zone now ends at the walls'
  inner faces, a step that crosses 0 announces every checkpoint it passes, and doc fixes; ponytail
  cut `ZoneArea`'s bounding box. Every new test failed under a deliberate break first (A to H).
- Checks run: `npm run check` → `exit 0` before the critic (core "Tests 937 passed (937)") and
  after critic round 2 (approve) and the ponytail cut: "All matched files use Prettier code
  style!"; core "Tests 938 passed (938)"; client "Tests 440 passed (440)"; "✓ built in 116ms";
  "Documentation check passed."
- Next step: push to `feat/capture-points-v2` (PR #64); HUD branch: density % in
  `ObjectiveTracker` (INBOX).

### 2026-11-03 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64) — sholtzman + Claude Code

- What was done: answered the PR #64 review (head `48ba952`). `Simulation` builds one
  `EntityFactory`: `ZONE_DEFINITIONS` is one more definition source, and the second zone factory
  with its shared id counter is gone (finding 2; ids and hashes unchanged). The command factory
  can now see zones, so `DevSpawnHandler` refuses a zone with the new reason `map-only` (critic
  blocker: the step threw on a missing area; the new `Simulation.capture` test failed under a
  deliberate break first). `CaptureSystem.weightsInside` has a `ponytail:` remark for its
  O(zones × units) scan (finding 7). The PR description records the pre-PR gate; the base moves
  to `phase/3-sprint-3-work`.
- Checks run: `npm run check` → `EXIT=0`: "All matched files use Prettier code style!"; core
  "Tests 939 passed (939)"; client "Tests 440 passed (440)"; "✓ built in 124ms"; "Documentation
  check passed."
- Next step: Samarjit re-reviews #64. Whichever of #64 and the minion stack (#56 → #58) lands
  second resolves their conflicts (11 files, `git merge-tree`): one helper composes the units,
  zones and structures definition sources and refuses duplicate ids, and `spawnZones` runs after
  `spawnStructures` (feature id order for both is decided there).

### 2026-11-03 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64) — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`387a5fd`, the HUD PR #68) into #64 as
  `1d9efb8`, because #64's base moves to phase 3. The conflicts were docs only; two HUD tests
  gained the new snapshot fields (`MatchBridge.test.ts`) or leave out the zone spawns
  (`createBrowserMatch.test.ts`). Then `ZoneArea.contains` and `findBuildingAt` share one
  point-in-footprint test, `isPointInAnyPolygon` (`utils/geometry.ts`), as `INBOX.md` (PR #64
  density follow-up) asks of whichever PR lands second. They share the test, not `findBuildingAt`
  itself: the fort zone is the court inside the walls (DEC-145 (a)), not a building footprint.
  The new geometry test failed under a deliberate break first (`polygons.slice(0, 1)`: 3 tests
  red, one per caller). Dated notes record this in architecture 06 §10, DEC-149 and `INBOX.md`
  HC-S6 (b), which no longer gates #64. The critic (round 5: approve) found that the HUD still
  showed every capture point as neutral: `MatchBridge` now takes each point's owner and progress
  from the zone on its feature's position, and re-sends the last array while nothing changes
  (architecture 13 status note). Its tests failed first under three breaks: the static roster
  (1 red), a new array on each publish (2 red), and a link that misses (the whole-match test red).
  Critic round 6 (approve): a point whose zone is gone shows no capture again (neutral, no
  progress), not frozen values (break: keep the last values, 1 red); each point and its position
  are one `CaptureSite`. Its better-than-design item, a feature id on the zone's snapshot, is in
  `INBOX.md` for the owner.
- Checks run: `npm run check` on `a46e8f1` → `EXIT=0`: core "Tests 1000 passed (1000)"; client
  "Tests 1744 passed (1744)"; "Documentation check passed.". On the round 6 fixes it is not yet
  green: two runs ended with 9 and 4 core simulation tests "timed out in 60000ms" while the
  machine was swapping (5.7 of 7 GB swap used), so its later steps (`build`, `docs:check`) did
  not run. The core code is unchanged since `a46e8f1`. `MatchBridge.test.ts`,
  `createBrowserMatch.test.ts` and `AssetManifest.files.test.ts` pass alone ("Tests 19 passed
  (19)"). Critic round 7 (final loop, on `60c5b09`): approve; its nits are applied. Re-run on
  `b2d33e1` (2026-11-04, machine no longer swapping): `EXIT 0`: core "Tests 1000 passed (1000)";
  client "Tests 1744 passed (1744)"; "✓ built in 315ms"; "Documentation check passed.".
- Next step: Samarjit re-reviews #64 on base `phase/3-sprint-3-work`. The owner answers the
  feature-id item. The minion stack (#56 → #58) conflicts stay for whichever lands second.

### 2026-11-04 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64) — sholtzman + Claude Code

- What was done: the minion stack (#56, #57, #58, #66) landed in `phase/3-sprint-3-work` at
  `8e058d8` while #64 waited to be pushed, so this branch merges it. Ten files conflicted. In each
  code file both sides had added lines at one place, and both are kept: the entity and view
  registries, the `DefaultSystemPipeline` comment, `SpawnContextReader` (`laneId` and `area`),
  `StateHasher` and its test (veterancy and ally damage, capture), and `defaultGameConfig.test.ts`
  (unit cap 300, DEC-137, with `capturePoints`). Doc 15 takes phase 3's `guard-within-leash` row
  and #64's `capture-progress-bounds` row; `INBOX.md` and PROGRESS keep both sides. One conflict
  git did not show: phase 3's new `StructureView.test.ts` builds an `EntitySnapshot` without
  #64's `area` and `capture` (`error TS2739`); it now gives both as `null`, as the other view
  tests do. `spawnZones` runs after `spawnStructures` and the roster; a capture point's feature has
  no structure definition, so nothing spawns twice; `MatchBridge` links only snapshots with a
  `capture`.
- Checks run: `npm run check` on the merge, run 1: `error TS2739` in
  `StructureView.test.ts` (fixed above). Run 2: `EXIT 1`: client "Tests 1745 passed (1745)";
  core "Tests 1 failed | 1106 passed (1107)". The failing test is phase 3's
  `Simulation.structures.test.ts` "holds a horde that cannot fight in front of the first enemy
  tower on its lane (18 §6.2)": one light lane-0 minion stands at x 80.5, not within 15 of x 126.
  It is not a zone effect: the Cathedral zone moved off both lanes gives the same result, and on
  `8e058d8` alone (no #64 code) one `dev-spawn` before the first wave gives it too (0, 2 or 3
  give none). Cause, from a probe of `LaneFollowMovementStrategy` and `addSeparation`: the zone
  takes one entity id, so the horde's leader is `entity-40`; that leader walks the lane's centre
  line into a light tower guard standing at its post on the same line (77.15, 20.00), and the
  guard's separation push (strength 1.2) cancels its forward pull, so the steer falls under
  `minSteer` and it never moves on. A head-on deadlock in phase 3's steering that any extra entity
  can expose; #64 is not pushed until it is fixed.
- Next step: the owner chooses where the guard deadlock is fixed (phase 3 PR or #64). Then
  `npm run check` again, the push, and Samarjit's re-review on base `phase/3-sprint-3-work`.

### 2026-11-04 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64), merge 2 — sholtzman + Claude Code

- What was done: the owner chose a separate phase 3 PR for the guard deadlock in the entry above.
  That PR, #72, landed in `phase/3-sprint-3-work` at `c9de1a9` together with #67. `4f7c302` merges
  that head into this branch. Only `PROGRESS.md` conflicted; both sides' entries are kept.
- Checks run: `npm run check` on `4f7c302`: `EXIT 0`: core "Tests 1112 passed (1112)"; client
  "Tests 1745 passed (1745)"; "✓ built in 297ms"; "Documentation check passed.". The test that
  failed in the entry above now passes.
- Next step: push to #64 with base `phase/3-sprint-3-work`, then Samarjit's re-review.

### 2026-11-07 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64), merge 3 — sholtzman + Claude Code

- Correction to the entry above: its check was green on this machine only. On CI, head `85e70d3`
  failed on both runners (run 41979789406, from Samarjit's review): "counts a Legend anywhere on
  its building floor, with map objects on as the game ships (DEC-145)" hit "Test timed out in
  60000ms" (66222 ms on ubuntu-latest, 73035 ms on windows-latest); core "Tests 1 failed | 1111
  passed (1112)".
- What was done: the cause was phase 3's `NoMapObjectOverlapInvariant`, not this PR's code:
  `WorldObjectStore.blockingAt` tested every map object's polygons for each moving unit, each tick.
  #80 fixed that at the root in `phase/3-sprint-3-work` (`ed10145`); the test, its timeout and its
  debug config are unchanged. `6729054` merges `ed10145` (#69, #71, #80) into this branch.
  Conflicts: `06-map-and-minimap.md` `last-reviewed` (kept phase 3's later date) and this file
  (both sides' entries kept).
- Checks run: `Simulation.capture.test.ts` with coverage: the map-objects test took 1026 ms
  (Samarjit measured 31.1 s at `85e70d3` on his machine; not re-measured on this machine).
  `npm run check` on `6729054`: `exit=0`: core "Tests 1134 passed (1134)"; client "Tests 1763
  passed (1763)"; "✓ built in 231ms"; "Documentation check passed.".
- Next step: push to #64; this is done only when CI is green on both runners; then Samarjit's
  re-review.

### 2026-11-08 — Phase 2 / sprint 2.2 — fix/pr64-local (PR #64), merge 4 — sholtzman + Claude Code

- What was done: Samarjit approved `54b5c93` and CI was green on both runners, but #75, #74 (match
  director) and #78 landed in `phase/3-sprint-3-work` first, so #64 no longer merged. `0e7d389`
  merges `85b6781`. Fifteen files conflicted; each code conflict was both sides adding at one place,
  and both were kept: `capturePoints` beside `timeline` and `playerTeam` in `MatchConfig` (merged
  inside phase 3's `deepFreeze` build), `CaptureSystem` after `DeathSystem` and before
  `MatchDirectorSystem`, `spawnZones` after `spawnRoster` (which phase 3 moved below the pipeline;
  entity ids keep their order), and both sides' invariants, exports, validation rules, replay
  fixture fields and tests. Docs: both sides' rows and notes kept (03 event table, FR-021 and
  FR-031, DEC-149's two dated notes, `INBOX.md`). Phase 3's timeline rules then rejected the
  capture tests' 600 s countdown (the quarter mark came first); the test config now also sets
  `plannedMatchSeconds: 3600`, with no assertion changed.
- Checks run: the merge drops no line of either side beyond the resolved conflict lines and table
  padding (diffed against both sides and the merge base). No core code listens to
  `entity-spawned`, so zones announcing after the pipeline is built changes nothing. First
  `npm run check` on the merge: exit 1, the five capture tests ("match.timeline entries must be in
  tick order"). After the test fix: `exit=0`: core "Tests 1296 passed (1296)"; client "Tests 1778
  passed (1778)"; "✓ built in 275ms"; "Documentation check passed.".
- Next step: push to #64; done only when CI is green on both runners; then Sam merges it and
  PR-38-HELPER-25 merges phase 3 into #76 and #77.

### 2026-11-07 — Phase 3 / playtest fixes: click attack, merge of feat/structure-xp (PR #78) and review blocker — fix/click-attack-units — sholtzman + Claude Code

- What was done: merged `feat/structure-xp` (PR #78, which holds #74, #75 and phase/3 at
  `ed10145`), so this PR merges after #78 with no conflicts (merge chain #75, #74, #78, #76,
  #77). #74 moved the canvas gestures from `Match` to `MatchViewControls`, so the click order of
  this branch (unit, then roof, then map object; DEC-183, DEC-150) now lives in
  `MatchViewControls.clickAt`. It replaces `toggleRoofAt` and `attackAt`; its `snapshot`
  dependency gives the units and the map objects (was `mapObjects`). The tests call
  `match.controls.clickAt`; architecture 06 §10 keeps both sides. The explorer tests find the
  spawned dummy by `definitionId`, because #74 gives the test simulation the map and the map's
  guard posts hold other dark light mobs. Review blocker (a roof click must queue no attack):
  the `MatchViewControls` roof test puts a house under the roof and asserts that no
  `attack-target` is queued; `Match.explorer.test.ts` asserts one command after the roof click.
- Red proof: break = `clickAt` also calls `attackObjectAt` after it toggles a roof. The
  `MatchViewControls` test "clickAt cuts away the roof under the point and puts it back,
  attacking nothing (DEC-150)" went red. The new `Match.explorer.test.ts` assertion stays green
  under that break, because nothing attackable is under that roof point; the unit test is the
  guard.
- Critic loop (correctness and ponytail critics on this PR's diff over `feat/structure-xp`): no
  blockers. Fixed: the merge had dropped the line "Next step: push." from the structure-xp entry
  of 2026-11-06 (restored); comments and a test label named `Match.clickAt`, now
  `MatchViewControls.clickAt`. Not changed: `findUnitAt` treats every unit as an enemy when the
  attacker is gone from the snapshot (a test pins it; core rejects the command, so no state
  changes); `UNIT_FAMILIES` stays exported (its test reads it).
- Checks run: `npm run check:quick` exit 0 and the eight affected client test files pass; the
  full `npm run check` follows on this entry.
- Next step: full check; push; PR #76 merges after #78 once Samarjit re-approves.

### 2026-11-08 — Phase 3 / playtest fixes: click attack, merge of phase/3 after PR #64 — fix/click-attack-units — sholtzman + Claude Code

- What was done: #75, #74 and #78 merged into phase/3, then #64 (capture zones, `b02ef47`).
  Merged phase/3 `b02ef47` into this branch (`a7fd3a3`). Only `PROGRESS.md` conflicted
  (append-only; both sides kept, #64's entries first; line count ours + theirs − base = merged,
  5808). #64 added `area` and `capture` to `EntitySnapshot`, so the unit fixtures in
  `findUnitAt.test.ts`, `MatchViewControls.test.ts` and `PlayerCommands.test.ts` set both to
  `null`, as #64's own fixtures do (typecheck found them; git did not flag them).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-merge-74-79/check-76-post64.log`): exit 0, Prettier passed, core
  `Tests 1298 passed (1298)`, client `Tests 1789 passed (1789)`, docs check passed.
- Next step: push; PR #76 merges once Samarjit re-approves; then #77.

### 2026-11-05 — Phase 3 / local minimap — feat/local-minimap — sholtzman + Claude Code

- What was done: the minimap shows a local view. Commit `e1cf2f0`: the circle of 200 world units
  around the player (DEC-182: north up, ring clip, camera focus while dead, centre marker, a click
  moves the camera). Commit `b720143`: Legends and all mobs (minions, tower guards, camp mobs;
  not bosses or the dead) as team-coloured dots (DEC-187). Commit `4068bb4` (critic round 1): unit
  markers go through `EntityView.drawMinimap` and `minimapLayer`, one `MinimapProjection` serves
  the picture and the click (DEC-191), team outline per dot (white, near-black, grey, 1.5 px).
  Docs pass (this entry, docs only): architecture 04, 06 §8 and §10, 07, 08 §5 and 17 follow the
  code; 08 §5 records `MinimapProjection` in device pixels, not the `Projection` port (critic:
  acceptable), and names `MatchCamera` as the real `Projection`; reference 15 CD-18, INBOX HC-Q6
  (4) and HC-U1 note 1 have dated "superseded" notes; the phase-2 plan sprint 2.8 notes the unit
  part is met. DEC rows are on another branch; this branch does not edit the decisions log.
- Checks run: `npm run check` → `exit 0`: "All matched files use Prettier code style!"; core
  "Tests 1056 passed (1056)"; client "Tests 1746 passed (1746)"; "✓ built in 570ms";
  "Documentation check passed." This entry was added after that run (docs-only); `prettier --check`
  and `docs:check` were re-run after it.
- Next step: add the DEC rows (DEC-187 text "Legends and all mobs", the G1 outline answer),
  merge the sibling `unit-facing-chevron` work, then the pre-PR gate.

### 2026-11-06 — Phase 3 / local minimap, merge of phase/3 (PR #71) — feat/local-minimap — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35` (phase/3 (PR #71)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/local-minimap.check.log`): EXIT=0, core
  1079 passed, client 1764 passed, docs check passed.
- Next step: push.

### 2026-11-07 — Phase 3 / playtest fixes: local minimap, review blocker and merge of fix/click-attack-units (PR #76) — feat/local-minimap — sholtzman + Claude Code

- What was done: review blocker (DEC-187 (C), "a dot sits at the snapshot position"):
  `EntityLayer.drawMinimap` drew the interpolated position; it now draws at `entity.transform`.
  Then merged `fix/click-attack-units` (PR #76, which holds #78, #74, #75 and phase/3 at
  `ed10145`), so this PR merges after #76 with no conflicts (merge chain #75, #74, #78, #76,
  #77). #74 moved the minimap click from `Match` to `MatchViewControls`: the tests call
  `match.controls.lookAtMinimapPoint`, and architecture 06 and 08 name
  `MatchViewControls.lookAtMinimapPoint`. `MiniMapView` takes the centre (DEC-182), so the
  `MatchViewControls` test passes the camera's focus; the DEC-187 minimap test builds its
  snapshot with `Snapshot.match` (#74 replaced `Snapshot.phase`). `INBOX.md` keeps both notes on
  HC-Q6 (4), #75's (2026-11-04) first.
- Red proof: the `EntityLayer` minimap test was changed first to expect the snapshot positions 4
  and 20 at an `alpha` between 0 and 1; it failed (received the interpolated 2 and 15), then
  passed with the fix.
- Critic loop (correctness and ponytail critics on this PR's diff over `fix/click-attack-units`,
  two rounds; round 2 passed): `drawMinimap` skips an entity with no transform instead of falling
  back to the interpolated position (`show()` already drops such entities); the TUNE notes of the
  marker sizes and the outline width and colours cite the owner's acceptance (DEC-187 (C) and its
  second round); doc 06 names `MatchViewControls.lookAtMinimapPoint`. Not changed: the centre
  marker's size stays provisional (no DEC row accepts it).
- Checks run: `npm run check` at `3d0a4b2` (log
  `eternalus-agent-work/pr-merge-74-79/check-77-final.log`): exit 0, Prettier passed, core
  `Tests 1245 passed (1245)`, client `Tests 1790 passed (1790)`, docs check passed. The head of
  #76 (`f49ee99`, log `check-76-final.log`): exit 0, core `Tests 1245 passed (1245)`, client
  `Tests 1780 passed (1780)`.
- Next step: push; PR #77 merges after #76 once Samarjit re-approves; then #79 retargets.

### 2026-11-08 — Phase 3 / playtest fixes: local minimap, merge of fix/click-attack-units after PR #64 — feat/local-minimap — sholtzman + Claude Code

- What was done: #75, #74, #78 and then #64 (capture zones) merged into phase/3; #76 merged
  phase/3 `b02ef47`. Merged #76 `f2574a9` into this branch (`2954cd1`). #64 conflicts:
  `entityViews.constants.ts` (both added constants at the end; #64's capture constants first,
  then the minimap marker constants), `StructureView.test.ts` (this branch's gate fixture plus
  #64's `area` and `capture`), architecture 07 §12 (#64's capture-point glyph wording, then
  this branch's sentence that `MapView.drawMinimap` draws feature glyphs and only Legends and
  mobs have entity markers), `PROGRESS.md` (append-only). Typecheck found one more fixture: the
  DEC-187 minion in `MiniMapView.test.ts` sets `area` and `capture` to `null`. Line counts
  (ours + theirs − base = merged): `PROGRESS.md` 5879, `entityViews.constants.ts` 80.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-merge-74-79/check-77-post64.log`): exit 0, Prettier passed, core
  `Tests 1298 passed (1298)`, client `Tests 1799 passed (1799)`, docs check passed.
- Next step: push; tell eternalus-121 the new head (#79 merges it); PR #77 merges after #76
  once Samarjit re-approves.

### 2026-11-05 — Phase 3 / playtest fixes: unit facing chevron — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: units keep a facing and show it with a gold chevron (DEC-192), main view only.
  Commit `3f4bd38`: `Transform.facing` (a unit vector), `MovementSystem` turns along the velocity,
  `CombatSystem` turns to a target in reach, the snapshot carries the facing, the views draw the
  chevron, `EntityLayer` blends it between ticks. Critic round 1 fixes (this round, uncommitted):
  `Transform.lookAt(point)` replaces the scratch vector in `CombatSystem`; `isInReach` no longer
  allocates for a unit target; `finite-transforms` also checks the facing (unit length, tolerance in
  `FiniteTransformsInvariant.constants.ts`); new tests for `lookAt`, a steered attacker, a
  `cannot-attack` unit and a map-object target, each seen red first. Docs: architecture 03, 04 §3
  (the facing rules), 06 §8, 08 §8 and 10 §10 follow the code. INBOX has one open item with two
  owner questions (start facing, ring colour).
- Checks run: `npm run check` → `exit 0`: "All matched files use Prettier code style!"; core
  "Tests 1096 passed (1096)"; client "Tests 1771 passed (1771)"; "✓ built in 283ms";
  "Documentation check passed." This entry was added after that run (docs-only).
- Next step: critic round 2, then ponytail review, then the PR after #77.

### 2026-11-05 — Phase 3 / unit facing chevron, critic round 2 — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: critic round 2 approved (0 blockers). Its fixes: `isInReach` uses
  `geometry.distance` and its TSDoc names the missing-`Transform` case (`f5f0aaf`); the
  `EntityLayer.turn` TSDoc and 08 §8 say opposite facings snap at the midpoint (`a9601db`,
  `5643c3b`); 15 §3 names the facing length check, 10 cites DEC-192 and no longer limits the turn
  lerp to the client, 04 §3 names the `cannot-attack` exception, and the open INBOX item has (3) the
  `UnitView` better-than-design item (`5643c3b`). Correction to the entry above: the round 1 fixes
  it calls uncommitted are commit `6043999`.
- Checks run: `npm run check` on HEAD `5643c3b` (clean tree) → `exit 0`: "All matched files use
  Prettier code style!"; core "Tests 1096 passed (1096)"; client "Tests 1771 passed (1771)"; "✓
  built in 275ms"; "Documentation check passed." This entry was added after that run (docs-only).
- Next step: ponytail review, then the PR after #77 merges.

### 2026-11-05 — Phase 3 / unit start facing (DEC-216 (6)) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: before its first move or attack, a unit faces toward the enemy Stronghold, and a
  guard faces out from the centre of its home (DEC-216 (6)). The spawn gives the facing in
  `Placement.facing`; `SpawnContextReader.placed` reads it and `Unit` turns its new `Transform` to
  it. `MatchWorld.startFacing(team, position)` is the one place that decides "toward the enemy
  Stronghold"; `Simulation.spawnBot` (roster laners and Rovers), `DevSpawnHandler` (the player and
  developer spawns) and `SpawnSystem.spawnHorde` (lane minions, opening and developer hordes) use
  it; `GuardRoster` faces each guard (tower, Stronghold and camp posts) along post minus home.
  `INITIAL_FACING` stays as the fallback for a unit given no start facing (neutral non-guard, no
  map) and for structures; its `TUNE` note is gone. Verified as built, no change: (7) turn to a
  target in reach also between hits, a stunned unit does not turn (new `MovementSystem` test pins
  the movement half); (8) the base arc; (9) one gold `#d9a93a` for every unit; (10) disc and ring.
  New tests, each seen red first by a deliberate break: `MatchWorld`, `SpawnContextReader`,
  `Unit`, `DevSpawnHandler`, `SpawnSystem`, `GuardRoster`, `Simulation.bots` (with a same-hash
  check), `MovementSystem`. Docs: 04 §3 states the start facing; INBOX's chevron item is answered.
  (11) is not built.
- Checks run: `npm run check` → `exit 0`: "All matched files use Prettier code style!"; core
  "Tests 1105 passed (1105)"; client "Tests 1771 passed (1771)"; "✓ built in 251ms";
  "Documentation check passed." This entry was added after that run (docs-only).
- Next step: (11) face the hit spot after fix/minion-stack-followups lands its aim helper.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / match-director merge — feat/match-scoring — sholtzman + Claude Code

- What: merged `feat/match-director` (`12e030b`, which holds phase/3 `387a5fd`) into
  `feat/match-scoring` (`49c7117`).
  - Conflicts: `StateHasher` puts the scoring block right after the match fields, then phase/3's
    hordes, enraged, ai and world-object blocks (each only when non-empty, so the golden hashes
    hold); `GameState` keeps both imports; `GameState.test.ts` takes phase/3's five-argument
    constructor; `Simulation.ts` drops the unused `FOLLOW_LEADER_PROFILE` import; architecture 02
    and 03 tables take both sides; this file keeps every entry of both branches.
  - Merge fallout: `Simulation.scoring.test.ts` uses phase/3's
    `recordReplay(setup, plan, createTarget)` form.
  - Roster order (behaviour fix in the merge): phase/3 spawned the roster before the director, and
    `Scoring` gives a row only to a Legend whose `entity-spawned` it hears (12 §5). The roster bots
    had no scoreboard rows. `Simulation.spawnRoster` now runs after the director is built, just
    before `seatHuman`. Only `Scoring` and `seatHuman` listen to `entity-spawned`, and nothing
    spawns in between, so entity ids do not change.
- Fail-first break: the new test "gives a roster bot a bot row in the fold of tick 0" is red with
  `spawnRoster` back before the director (`expected [] to deeply equal [ ObjectContaining{…} ]`);
  file restored and compared with the backup (`cmp`).
- Checks run: `npm run check` → `EXIT=0` (`ms-check-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1125 passed (1125)", statements 99.1 %;
  client "Tests 1740 passed (1740)", statements 96.82 %; "✓ built in 484ms"; "Documentation check
  passed." The first run failed because this worktree had no `happy-dom` (5 client files did not
  start); `npm ci` from the unchanged lock fixed it.
- Next step: commit and push the merge, then merge `feat/match-scoring` into `feat/results-flow`
  the same way.

### 2026-11-04 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / match-scoring merge — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`ad2e8e7`, which holds `feat/match-director` and phase/3
  `387a5fd`) into `feat/results-flow` (`ce2c67b`).
  - Conflicts: `Match.ts` keeps GL-5's `onMatchEnded` wiring and `onEnded` call after phase/3's
    roof update, takes phase/3's removal of the demo escort and BD-B's move of the camera
    gestures to `MatchViewControls`; the bot roster's `difficulties` and GL-5's `verdictLines` and
    `sovereignNames` sit side by side in the content slice and its fixtures; core's `index.ts`
    exports both `VerdictLines` and `BotRole`; test imports take both sides.
  - Docs: architecture 13's `match` row names GL-5's end trigger and phase/3's crash trigger, and
    keeps GL-5's run-on and `results` row; phase/3's screen-crash paragraph comes before the edited
    selection paragraph; the implementation-status note holds both GL-5's end flow and phase/3's
    crash flow (checked with a word diff against phase/3's text after a padding-normalised
    `git merge-file`). Architecture 02 keeps phase/3's `BotRosterDifficultyRule.ts` and GL-5's
    verdict lines. This file keeps every entry of both branches (GL-5's four entries go before the
    two 2026-11-04 entries).
  - Merge fallout: phase/3's `Match.roofs.test.ts` gives GL-5's required `onEnded`.
- Checks run: `npm run check` → `EXIT=0` (`rf-check-2026-11-04.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1127 passed (1127)", statements 99.1 %;
  client "Tests 1789 passed (1789)", statements 96.83 %; "✓ built in 341ms"; "Documentation check
  passed."
- Next step: commit and push the merge; finish match-director's pre-PR gate, then PRs in the order
  #71, match-director, match-scoring, results-flow.

### 2026-11-04 — Phase 3 / sprint 3.1 — chore/coderabbit-config — SamarjitBhogal + Claude Code

- What was done: fixed the `.coderabbit.yaml` parse error ("An override must specify teams,
  paths, or both" at `reviews.auto_approvals.overrides[0]`) by giving the never-approve override
  `paths` globs matching every file, dotfiles included. The error made CodeRabbit fall back to
  defaults, which also dropped `base_branches` and skipped reviews on PRs into phase branches;
  both are fixed by this. Critic: approve, no blockers; its dotfile-glob and heading fixes
  applied. Ponytail: no cuts.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 887 passed (887)"; client "Tests 433 passed
  (433)"; "Documentation check passed."
- Next step: PR into `phase/3-sprint-3-work`; the custom check flags `.coderabbit.yaml` changes,
  so the product owner signs it off.

### 2026-11-05 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / match-director merge (the human slot, `MatchRecord`) — feat/match-scoring — sholtzman + Claude Code

- What: merged `feat/match-director` (`6d049e7`, PR #74's head with DEC-210) into
  `feat/match-scoring` (`ad2e8e7`), now rather than after #74's review (owner's call, 2026-11-05).
  - Conflicts: `MatchState` keeps #74's read-only fields and adds `scoring`; `MatchRecord` holds
    `scoring` (it starts as `createEmptyScoringState()`, which `GameState` held before);
    `MatchDirector.end()` copies the rows and team totals and hashes with `this.options.hasher`;
    `Simulation.ts` takes #74's `spawnRoster(…, logger)` (the human is a roster slot, DEC-173),
    still after the director, so `Scoring` hears every Legend's `entity-spawned`; the director and
    `GameState` tests take both sides' cases (scoring double, injected hasher and terminal phases);
    architecture 02 and 03 tables take both sides (padding-normalised `git merge-file`, Prettier,
    word diff against each side); this file keeps #74's entries, then this branch's.
  - Merge fallout: the scoring tests write through `state.match.seatHuman` and
    `state.match.endMatch`; `MatchRecord.test.ts` and `defaultMatchPhases.test.ts` read `scoring`;
    `Simulation.scoring.test.ts` puts the human in a roster slot on the two-lane map (at the light
    Stronghold) instead of `config.match.seat`, and checks that the training dummy is gone instead
    of "only a Legend is left" (the map's guard posts add mobs); architecture 12's status note
    says "the roster" instead of "the seat".
  - The human's row is still `human` although `spawnSlot` emits `entity-spawned` before
    `seatHuman`: `Scoring` reads `humanLegendId` at the fold, not at the event.
- Fail-first breaks (`Simulation.scoring.test.ts`, restored after each): `Scoring` marking every
  row `bot` turns "gives the human's Legend a human row" red; no attack command turns "counts a
  minion killed through full steps" red.
- Checks run: `npm run check` → `EXIT=0` (`ms-merge-check-2026-11-05.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1269 passed (1269)", statements 99.13 %;
  client "Tests 1769 passed (1769)", statements 96.93 %; "✓ built in 384ms"; "Documentation check
  passed." (125 files).
- Next step: commit and push, then merge `feat/match-scoring` into `feat/results-flow`.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#74, #75, #78, #80) — feat/match-scoring — sholtzman + Claude Code

- What: merged `origin/phase/3-sprint-3-work` at `85b6781` (PR #74 merged as `c3e178d`, after
  #80 and #75; #78 on top) into `feat/match-scoring`, so this branch's PR is based on the phase
  branch. One conflict, in this file: both sides added entries at the end. Kept every entry,
  phase/3's first, then this branch's, so the branch's diff to phase/3 only adds lines here.
  - #78 adds `cause` to `xp-gained`; `Scoring` reads `entity-spawned`, `damage-applied` and
    `entity-died` only, so no scoring code changes.
- Checks run: `npm run check` → `EXIT=0` (`ms-merge-85b6781-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier passed; core "Tests 1281 passed (1281)",
  statements 99.13 %; client "Tests 1769 passed (1769)", statements 96.93 %; "✓ built in 282ms";
  "Documentation check passed." (127 files).
- Next step: merge `feat/match-scoring` into `feat/results-flow`; then the pre-PR gate for both.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 critic round 2: the `ScoreBook` and structure points (DEC-211, DEC-212) — feat/match-scoring — sholtzman + Claude Code

- What: built the owner's calls on the GL-4 pre-PR critic, round 2
  (`eternalus-agent-work/game-loop-plan/arch-review-gl4-round-2.md`).
  - DEC-211 (1), finding 1, BTD-1: `state/ScoreBook.ts` holds the scoring data (plain data, so
    `StateHasher` hashes it) and is its only writer: `addRow`, `award`, `awardTeam`, `recordHit`,
    `takeAssists`. `MatchRecord` holds it as `scoreBook`; `MatchState.scoring` (and
    `MatchRecord.scoring`) is its read-only view: `LegendStats`, `TeamStats`, `RecentHit` and
    `ScoringState` are read-only at every depth, so `state.match.scoring.teams.light.score = 99`
    no longer compiles. `Scoring` keeps the rules and writes through `state.match.scoreBook` in its
    fold. The tests that wrote scoring directly (`MatchDirector.test.ts`, `StateHasher.test.ts`,
    `Simulation.scoring.test.ts`) use the writers; each keeps its assertions and adds one.
  - DEC-211 (3), BTD-2: the target's or victim's family picks its rule from a registry in `Scoring`
    (one for hits: Legend, structure; one for deaths: Legend, mob); no entry scores nothing.
  - DEC-211 (4), BTD-3: `match/ScoreKeeper.types.ts` (`fold`), which `Scoring` implements;
    `MatchDirectorOptions.scoring` takes it.
  - DEC-212, finding 2: `Scoring` listens to `structure-destroyed`; a fallen structure of a
    playable team gives the opposing team `SCORING_WEIGHTS.structureDestroyed` (5, `TUNE`,
    DEC-131) as team-only points and `structuresDestroyed + 1` (new `TeamStats` counter); a neutral
    camp gives nothing. The `ponytail:` note in `content/match/scoring.ts` now covers capture and
    hold points only and cites PR #64 (merged into the phase branch at `b02ef47`, not yet in this
    branch). No plan task or `INBOX.md` item schedules capture and hold scoring.
  - Findings 4 to 6: the assist window uses `TickRate.toTicks`; `ScoreBook.addRow` keeps one row
    per Legend (a second `entity-spawned` adds none); `minionKills` names "enemy team mobs (Host
    units and tower guards)" and a guard-kill test covers it (DEC-211 (2)).
  - Docs: architecture 03 §2 (`MatchRecord` sketch) and §4 (`structure-destroyed` listeners), 12
    §4 (`MatchState` sketch), §5 (rules and data apart, registry, `ScoreKeeper`, structure row,
    guards, FR-007 weights as design), §12, §13 (status; "wait for the owner's values" dropped), 02
    (state listings), 17 R3 (a scoring rule is a registry entry plus a `ScoreBook` writer),
    `packages/core/AGENTS.md` (`state/` row).
  - Hash: no fixture changed. A non-empty scoring now serialises `structuresDestroyed` per team;
    no recorded replay or checkpoint holds a non-empty scoring (the golden replay runs no
    director), and the empty check uses the new empty state, so an untouched match hashes as
    before.
- Fail-first breaks: 21, all red then restored (`cmp` equal), listed with test names and red
  messages in `eternalus-agent-work/game-loop-plan/gl4-r2-breaks.md` (b1 to b16 vitest, b17 to b21
  `tsc -b` "Unused '@ts-expect-error' directive" for the read-only view).
- Checks run: `npm run check` → `EXIT=0` (`gl4-r2-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): "All matched files use Prettier code style!"; core "Tests
  1304 passed (1304)", statements 99.14 %; client "Tests 1769 passed (1769)", statements 96.93 %;
  "✓ built in 251ms"; "Documentation check passed." (127 files).
- Next step: the GL-4 critic re-checks this diff; `feat/results-flow` takes it with its next merge
  (its `MatchResult` literals need `structuresDestroyed: 0` per team).

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#64), DEC-214, GL-4 critic round 3, DEC-221 — feat/match-scoring — sholtzman + Claude Code

- What: the work on this branch after the round-2 entry above.
  - `58e66bc`: merged `origin/phase/3-sprint-3-work` at `b02ef47` (PR #64, capture points) into
    this branch. Architecture 03 §4 keeps both new event rows (`structure-destroyed` from this
    branch, `checkpoint-reached` from #64). Check: `EXIT=0`, core "Tests 1357 passed (1357)",
    client "Tests 1778 passed (1778)", "Documentation check passed."
    (`ms-merge-b02ef47-check-2026-11-08.log` in `eternalus-agent-work/game-loop-plan/`).
  - `0009ed9`: DEC-214 (owner, 2026-11-08). Capture and hold points (DEC-131) are plan task GL-15,
    built on `feat/capture-scoring`, stacked on this branch, with its PR opened after this one's
    (game-loop plan §7, `INBOX.md` GL-15). This supersedes the round-2 entry's "No plan task or
    `INBOX.md` item schedules capture and hold scoring". The `ponytail:` note in
    `content/match/scoring.ts` and the 12 §13 status note name GL-15.
  - Pre-PR critic round 3, the last (`critic-log.md`): architecture approve (0 blocker, 0 major,
    3 minor, 3 nit, 3 better-than-design; `arch-review-gl4-round-3.md`); ponytail PASS
    (`ponytail-gl4-prepr-round-3.md`).
  - `00bb99e`: minor 2 (the GL-15 plan row has all seven cells), nit 5 (`ScoreKeeper.types.ts`
    in 12 §1 and 02 §2; `state/ScoringState.types.ts` in 12 `paths:`), nit 6 (`Readonly<>`
    dropped in `MatchResult.types.ts`; the `PLAYABLE_TEAMS` map is rejected: the `{ light, dark }`
    literal is compile-checked against `Record<PlayableTeam, …>`).
  - This commit: DEC-221 (owner, 2026-11-08). Minor 1: `match/` may import the types of
    `entities/` (02 §2, 12 §1, `packages/core/AGENTS.md`). Nit 4: a new counter needs a field and
    its counter name, and a `ScoreBook` writer only if its rule is not a plain award (12 §5, 17
    R3, `scoring.ts`). The critic's BTD-1 to BTD-3 go to GL-15. The GL-5 critic's B1 is plan task
    GL-16 and an `INBOX.md` item. Minor 3 is this entry.
- Checks run: `npm run check` → `EXIT=0` (`ms-dec221-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1357 passed (1357)", client "Tests 1778
  passed (1778)", "Documentation check passed." (127 files).
- Next step: merge this branch into `feat/results-flow` (GL-5 B2, B3 and its minors) and into
  `feat/capture-scoring` (GL-4 BTD-1 to BTD-3, then the GL-15 pre-PR gate); push; open the PRs.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#76, #77) — feat/match-scoring — sholtzman + Claude Code

- What: merged `origin/phase/3-sprint-3-work` at `120653b` (PR #76 click attacks, PR #77 local
  minimap) into this branch (`750fb64`), so its PR has no conflict with the phase branch. Two
  conflicts: this file (both sides only inserted; phase/3's entries first, then this branch's)
  and the `last-reviewed` line of 17 (kept 2026-11-08). No scoring code changed.
- Checks run: `npm run check` → `EXIT=0` (`ms-merge-120653b-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1359 passed (1359)", statements 99.15 %;
  client "Tests 1799 passed (1799)", statements 97.03 %; "Documentation check passed."
- Next step: push; open the GL-4 PR into the phase branch; merge this branch into
  `feat/results-flow` and `feat/capture-scoring`.

### 2026-11-05 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / match-scoring merge (the human slot, `MatchRecord`) — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`5da2ab5`, which holds PR #74's head `6d049e7`) into
  `feat/results-flow` (`4204741`).
  - Conflicts: `Match.lifecycle.test.ts` and `SessionController.endToEnd.test.ts` keep this
    branch's one `match-ended` subscription, with #74's "from the roster" wording;
    `packages/core/AGENTS.md` takes #74's `config/` and `teams/` rows and keeps this branch's
    `content/` row; architecture 12 takes the later `last-reviewed`; this file keeps both
    branches' entries.
  - The client's seat code (`seatedConfig`, `config.match.seat`) merged cleanly to #74's roster
    slot (`withPlayerTeam`); typecheck clean, no stale "seat" wording left outside this file.
- Checks run: `npm run check` → `EXIT=0` (`rf-merge-check-2026-11-05.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1271 passed (1271)", statements 99.13 %;
  client "Tests 1818 passed (1818)", statements 96.94 %; "✓ built in 311ms"; "Documentation check
  passed." (125 files).
- Next step: commit and push; open the GL-4 and GL-5 PRs once PR #74 merges.

### 2026-11-08 — Phase 3 / game loop GL-15 capture scoring (DEC-214) — feat/capture-scoring — sholtzman + Claude Code

- What: built plan task GL-15 on `feat/capture-scoring` (base `feat/match-scoring` `0009ed9e`).
  - DEC-214 (A1): `checkpoint-reached` for a playable team gives that team
    `SCORING_WEIGHTS.captureCheckpoint` (3, `TUNE`, DEC-131) as team-only points
    (`ScoreBook.awardTeamPoints`, no team counter); each of its living Legends whose centre is on
    the zone at the event (`ZoneArea.contains`, the test `CaptureSystem` counts presence with) gets
    `checkpointsWon + 1` (new `LegendStats` counter, no points).
  - DEC-214 (A2): `capture-point-owner-changed` moves `ScoringState.ownedPoints` (new, hashed;
    `ScoreBook.countOwnedPoints`); each fold, every owned point adds one tick to its team's
    `capturesHeldTicks` (new `TeamStats` counter, pooled), and each full minute
    (`TickRate.toTicks(SECONDS_PER_MINUTE)`) gives `SCORING_WEIGHTS.holdPerMinute` (1, `TUNE`)
    team-only points. A lost point stops adding and takes nothing back. Neutral camps score nothing.
  - The capture rules are a new class, `match/CaptureScoring.ts` (+ `.constants.ts`, `.test.ts`),
    that `Scoring` builds with its `defer` and calls in its fold after the buffered events, so
    `Scoring.ts` stays at 237 lines. The `ponytail:` note in `content/match/scoring.ts` is gone.
  - Hash: the empty scoring state carries the new fields at 0, so scoring stays out of the hash
    until something is counted (DEC-113 (8)); the golden replay and the untouched-match hash test
    pass unchanged.
  - Docs: architecture 12 §5 (event name `checkpoint-reached`, DEC-214 rules, writer list, hold
    points per full pooled minute) and §13 (built); 03 §2 (writer list) and §4
    (`checkpoint-reached` listeners).
- Fail-first breaks: 26, all red then restored (`git status` clean), listed with test names and red
  messages in `eternalus-agent-work/game-loop-plan/gl15-breaks.md`.
- Checks run: `npm run check` → `EXIT=0` (`gl15-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): "All matched files use Prettier code style!"; core
  "Tests 1377 passed (1377)", statements 99.15 %; client "Tests 1778 passed (1778)", statements
  96.98 %; "✓ built in 439ms"; "Documentation check passed." (127 files).
- Next step: PR after GL-4's; GL-5 (feat/results-flow) `MatchResult` literals need the new
  counters when the branches meet.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-15 BTD-1 to BTD-3 (DEC-221 (2)) and the GL-4 `98e285c` merge — feat/capture-scoring — sholtzman + Claude Code

- What: GL-4's three better-than-design items, built on this branch (DEC-221 (2)).
  - `fb0c118`: merged `feat/match-scoring` at `42e4c46` (DEC-221) into this branch.
  - `86eae52`: BTD-2, the scoring rules are injected: `match/defaultScoringRules.ts` builds them
    (as `defaultVictoryConditions.ts` builds the conditions); hit and death rules by family and
    listener rules (`StructureDestroyedRule`, `CaptureScoring`) in `match/rules/`, typed in
    `match/ScoringRule.types.ts` (`Scoring.types.ts` removed). BTD-1, the counter names come from
    the stats types, so a new counter is one field and its 0. BTD-3, one content export `SCORING`
    (the weights and the assist window; `ScoringOptions` in the content types).
  - `15b2ab7`: architecture 12 (paths, §1, §5, §13), 02 §2 and the new §9 "Scoring rules" registry
    row, 17 R3.
  - `e186f69`: merged `feat/match-scoring` at `98e285c` (phase/3 `120653b`, PR #76 and #77). Only
    this file conflicted (inserts only).
  - This commit: 12 §12 names the test files as built (`rules/CaptureScoring.test.ts`,
    `defaultScoringRules.test.ts`); the game-loop plan §4.4 says how `SCORING` reaches the rules.
    Left as they are: the plan's GL-15 row (next to the GL-16 row that `feat/results-flow` changes
    for DEC-222, so an edit here conflicts when the two meet), 03's event table (`Scoring`
    subscribes its listener rules, `Scoring.ts`), and DEC-221's file list (a dated record).
- Fail-first breaks: 14 deliberate breaks on `86eae52`, all red, each restored (`cmp` equal); in
  `eternalus-agent-work/game-loop-plan/gl15-btd-breaks.md`.
- Checks run: on `15b2ab7`, `npm run check` → `EXIT=0` (`gl15-btd-check-2026-11-08.log`): core
  "Tests 1380 passed (1380)", client "Tests 1778 passed (1778)", "Documentation check passed."
  On `e186f69`, `npm run check` → `EXIT=0` (`cs-merge-98e285c-check-2026-11-08.log`): core "Tests
  1382 passed (1382)", statements 99.15 %; client "Tests 1799 passed (1799)", statements 97.03 %;
  "Documentation check passed." Logs in `eternalus-agent-work/game-loop-plan/`.
- Next step: the GL-15 pre-PR gate (architecture critic, then ponytail), then push and open the PR
  into `feat/match-scoring`.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / match-scoring merge (phase/3 after #74) — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` at `03af15e` (which merged phase/3 at `85b6781`: #74 as
  `c3e178d`, #75, #78, #80) into `feat/results-flow`. One conflict, in this file: both sides added
  entries at the end. Kept every entry, `feat/match-scoring`'s first, then this branch's.
- Checks run: `npm run check` → `EXIT=0` (`rf-merge-03af15e-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier passed; core "Tests 1283 passed (1283)",
  statements 99.13 %; client "Tests 1818 passed (1818)", statements 96.94 %; "✓ built in 278ms";
  "Documentation check passed." (127 files).
- Next step: the pre-PR gate for GL-4 and GL-5, then their PRs (GL-5 targets
  `feat/match-scoring` until GL-4 merges).

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 round 2: DEC-212, DEC-213 and the critic's nits — feat/results-flow — sholtzman + Claude Code

- What: the owner's calls on the GL-5 critic, round 2 (DEC-213 B1, B2, B3, B5), the HUD
  structure strip on the real structures (DEC-212), and the critic's nits V1 to V8 and V10.
  - B1: `MatchBridge` takes the simulation's event subscription (`events: Pick<Simulation, 'on'>`)
    and keeps one listener table (`match-ended` today); `destroy()` unsubscribes all of it.
  - B2: `createMatch` and `MatchRequest` carry one `MatchObserver` (`crashed`, `ended`) in place of
    the `onCrash` and `onEnded` callbacks.
  - B3: the session countdowns are one record by kind, `matchSetupSlice.countdownsMs`, with one
    action (`countdownChanged`) and one selector (`selectCountdownSeconds(state, kind)`). The record
    stays in `matchSetupSlice`: the `match-setup` reset that clears it is that slice's, and moving
    it would change no behaviour.
  - B5: `match/defaultVictoryConditions.test.ts` checks that every default condition has verdict
    lines.
  - DEC-212: core puts each structure's map feature id on its placement, `Structure.mapFeatureId`
    and `EntitySnapshot.mapFeatureId?` (not hashed; the golden replay is unchanged).
    `MatchBridge` binds each strip tile to its structure in the snapshot before the first tick and
    publishes the structure's live health, and `current` 0 once it is gone. Tiles: every
    team-owned feature, as before; wall segments and turrets have no structure entity yet, so their
    health stays `null` and the one Wall tile shows no data (a destroyed gate still marks it
    destroyed, DEC-108).
  - Nits: V5 `VerdictLineSet` is a local type, core exports only `VerdictLines`; V6
    `bridge/selectors/matchTimeText.ts`; V4 the `DisplayContent` TSDoc and 02 §6; V1, V2, V3 in
    13 §2 and §5; V7 the plan's GL-3 row; V8 12 §13 re-wrapped; V10 DEC-92's Changes column.
  - Docs: architecture 02 §6, 03 §5, 07 §13, 08 (GL-5 note), 12 §8 and §13, 13 §2, §3, §5 and
    §10, the plan's GL-3 row and DEC-92's row.
- Fail-first breaks: 13, each recorded with its red message in
  `eternalus-agent-work/game-loop-plan/gl5-r2-breaks.md` (B1 `destroy()`, B3 reducer and
  `SessionCountdown`, B5 verdict lines, three core `mapFeatureId` breaks, five `MatchBridge` and
  `Match` live-health breaks, V6 clamp). B1 to B3 are refactors: the existing tests stay green and
  each changed assertion follows the designed change.
- Checks run: `npm run check` → `EXIT=0` (`gl5-r2-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier passed; core "Tests 1287 passed (1287)",
  statements 99.14 %; client "Tests 1827 passed (1827)", statements 96.95 %; "✓ built in 258ms";
  "Documentation check passed." (127 files).
- Next step: the pre-PR gate for GL-4 and GL-5 (critic, ponytail, re-check), then their PRs.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 critic round 3 and DEC-221 (B2, B3) — feat/results-flow — sholtzman + Claude Code

- What: the work on this branch after the GL-5 round-2 entry above.
  - `e915ec4`: merged `feat/match-scoring` at `0009ed9` (phase/3 `b02ef47` with PR #64, DEC-214)
    into this branch; 7 conflicts. `MatchBridge` keeps #64's live capture points (`captureSites`,
    `liveCapturePoints`) and this branch's live structures; 13 §10 states both as built.
  - `c262b58`: DEC-214 (B). The HUD Wall tile sums the health of its members whose health is
    known (today its gates) and shows no data only while none is; a destroyed member still marks
    it destroyed (DEC-108). This supersedes the round-2 entry's Wall tile "no data".
  - Pre-PR critic round 3, the last (`critic-log.md`): architecture approve (0 blocker, 0 major,
    2 minor, 3 nit, 3 better-than-design; `arch-review-gl5-round-3.md`); ponytail PASS, its 3
    optional cuts rejected with reasons in the log.
  - `fbe5c78`: merged `feat/match-scoring` at `42e4c46` (DEC-221, GL-16) into this branch.
  - This commit, DEC-221 (3). B2 and nit 3: `MatchBridge.keepUnchanged` keeps each roster item
    whose values did not change, and the last array when nothing changed, for both rosters, so a
    structure re-send with no health change no longer re-renders the store. The structure-array
    identity assertion is back in `MatchBridge.test.ts`, and a new test checks that an unchanged
    tile keeps its object. B3 and nit 5: `bridge/opponentOf.ts` (the bridge imports only types
    from core) is used by `selectVerdictLine` and by `selectStructureStrip`'s `SIDE_TEAM`. Minor
    1: 02 says core exports the type `VerdictLines` only. Nit 4: "capture is not simulated" is
    gone from `hud.types.ts`, `selectObjectives.ts` and the `MatchBridge` test title. 02 lists
    `bridge/opponentOf.ts`. Minor 2 is this entry.
- Fail-first breaks: 4, all red then restored (`cmp` equal), in
  `eternalus-agent-work/game-loop-plan/gl5-r3-btd-breaks.txt`: b1 the structures not kept (2
  red), b2 `keepUnchanged` never returns the last array (3 red), b3 no item kept (2 red), b4
  `opponentOf` returns its own team (4 red).
- Checks run: `npm run check` → `EXIT=0` (`rf-dec221-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1363 passed (1363)", statements 99.15 %;
  client "Tests 1839 passed (1839)", statements 97 %; "Documentation check passed."
- Next step: a targeted architecture critic on this commit's diff only; then push and open the PR.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 targeted critic (B2, B3) and the phase/3 (#76, #77) merge — feat/results-flow — sholtzman + Claude Code

- What: the targeted architecture critic on `89ab381` only (AGENTS pre-PR step 3; opus):
  approve, 0 blocker, 1 should-fix, 3 nits, 1 better-than-design, 3 acceptable.
  - `c464040`: should-fix 1, 13 §10 says that both rosters re-send each unchanged tile or point
    and the last array while nothing changes, and lists `bridge/opponentOf.ts`. Nit 2: the
    structure test changes `max` with `current` equal. Nit 3: the comments say the roster
    selectors return the same value (the slice object is new on each dispatch). Nit 4:
    `publishedCapturePoints`. The better-than-design item (move the helper out of `MatchBridge`)
    is `INBOX.md` HC-Q47. Acceptable: the bridge's copy of `opponentOf` (bridge imports only
    types from core; DEC-221 (3)), the re-padded 02 table, `SIDE_TEAM` as functions.
  - `633af66`: merged `feat/match-scoring` at `98e285c` (phase/3 `120653b`, PR #76 and #77) into
    this branch. Conflicts: `Match.afterStep` (phase/3's `livingPlayerAt` with this branch's
    `ended` observer), the `last-reviewed` lines of 07 and 08, and this file (inserts only).
- Fail-first breaks: b5 (the `max` check removed: 1 red, "expected { current: 10000, max: 10000 }
  to deeply equal { current: 10000, max: 12000 }"), restored (`cmp` equal); in
  `eternalus-agent-work/game-loop-plan/gl5-r3-btd-breaks.txt`.
- Checks run: `npm run check` → `EXIT=0` (`rf-merge-98e285c-check-2026-11-08.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1365 passed (1365)", statements 99.15 %;
  client "Tests 1860 passed (1860)", statements 97.05 %; "Documentation check passed."
- Next step: push; open the GL-5 PR into `feat/match-scoring`.

### 2026-11-08 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / DEC-222 (HC-Q47) — feat/results-flow — sholtzman + Claude Code

- What: the owner answered `INBOX.md` HC-Q47 in chat, "(b) Build it in GL-16". DEC-222 records it
  in the owner decisions log; HC-Q47 is closed; the game-loop plan's GL-16 row now moves
  `MatchBridge.keepUnchanged` out of `MatchBridge` and tests it, the length-change branch
  included. No code changes on this branch: GL-5 keeps today's form, which the critic called
  acceptable.
- Checks run: docs only; `npm run docs:check` and Prettier on the three changed files (below).
- Next step: open the GL-5 PR into `feat/match-scoring`.

### 2026-11-08 — Phase 3 / INBOX: PR #69 critic item (Stronghold feature type) — docs/inbox-stronghold-feature-type — sholtzman + Claude Code

- What was done: Sam chose to record the PR #69 round-3 critic's optional better-than-design item
  in `INBOX.md` ("Decisions needed from Sam"): a Stronghold feature type with `wallBoundary`
  required, so the type checker catches what `strongholdRing` checks at run time today. No code
  changed.
- Checks run: `npm run check` (log `eternalus-agent-work/pr-merge-74-79/check-inbox.log`): exit
  0, Prettier passed, core `Tests 1298 passed (1298)`, client `Tests 1799 passed (1799)`, docs
  check passed. Critic (`architecture-reviewer`): approve, 3 nits fixed. Ponytail: 1 cut taken.
- Next step: Sam approves the item for a follow-up PR, or drops it.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-16 map-feature link and the roster rule (DEC-231, DEC-222) — refactor/map-feature-link — sholtzman + Claude Code

- What: plan task GL-16, built on `refactor/map-feature-link` (base `feat/results-flow`).
  - Core: a `MapFeatureLink` component (`components/MapFeatureLink.ts`, `featureId`), installed
    by `Structure` and `Zone` when their placement names a map feature
    (`Placement.mapFeatureId`, read by `SpawnContextReader.mapFeatureId`).
    `Simulation.spawnZones` now passes each zone's feature id. `GameState.snapshotOf` reads the
    component for any entity (no `instanceof Structure`); an entity with no link carries no
    `mapFeatureId`. `Structure.mapFeatureId` (the getter) is gone; nothing else read it.
    `StateHasher` does not hash the link: it is set once from the map, which a replay carries
    (as `ZoneArea` and `ControllerBinding`), so recorded checkpoint hashes stay valid.
  - Client: `MatchBridge` binds each capture point to the zone whose snapshot names its feature
    (`captureByFeature`), never by position; `CaptureSite` (the feature position) is gone from
    `MatchBridge.types.ts`. The roster rule moved out of `MatchBridge` into
    `game/PublishedRoster.ts` (DEC-222): a class, not a function, because it owns the state the
    rule needs (the last published array), so `MatchBridge` drops its two mutable roster fields
    and each roster fixes its item check once, at construction.
  - Docs: architecture 13 §10 (HUD data: capture points by feature id, `PublishedRoster`), 03 §5
    (the `mapFeatureId` sketch comment), 04 §13 (the `MapFeatureLink` status bullet), 07 §13 (the
    structure id and the zones' link); the plan's GL-16 row (as built).
- Fail-first breaks: 15, all red then restored (`cmp` equal), in
  `eternalus-agent-work/game-loop-plan/gl16-breaks.md` (driver `gl16-run-breaks.py`).
- Checks run: `npm run check` → `EXIT=0` (`gl16-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1370 passed (1370)", statements 99.15 %; client "Tests 1865 passed (1865)",
  statements 97.06 %; "Documentation check passed."
- Next step: the architecture critic and ponytail on this branch (pre-PR gate); its PR opens
  after GL-5 merges (DEC-231). When it merges, `INBOX.md` "PR #64 better than the design?
  (critic round 6)" closes.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-16 pre-PR gate: critic fixes and DEC-233 — refactor/map-feature-link — sholtzman + Claude Code

- What: the pre-PR gate on GL-16 (ADR 0010).
  - Critic round 1 (approve; 1 minor, 4 nits): architecture 04 lists `MapFeatureLink` in the
    `Structure` and `Zone` installs (§1) and the component table (§3), and its §13 bullet only
    points there; 07 §13 drops the history clause; 13 §10 names `PublishedRoster` as a class; the
    decisions log's `last-reviewed` date; TSDoc on `CapturePointStatus.pointId`.
  - Its two better-than-design items, owner answer "A: build both (Recommended)" (DEC-233): one
    map feature may back several entities (the Cathedral's zone and its planned structure), so a
    consumer selects by feature id and by the group it reads, and at most one entity per feature
    carries each group (`MapFeatureLink`, `EntitySnapshot.mapFeatureId`, 04 §3, 13 §10); one
    static `MatchBridge.byFeature(snapshot, pick)` replaces `healthByFeature` and
    `captureByFeature`. New test: a capture point reads its zone when a structure names the same
    feature. `INBOX.md` GL-16 item records the answer.
  - Ponytail round 2: PASS, no cuts. Critic round 2 (approve; 2 minors, 3 nits): the plan's GL-16
    row as built, this entry, the 13 §10 wrap, and "at most one entity per feature carries each
    group" (04 §3 row, `byFeature` TSDoc). No round 3: what followed is docs and one TSDoc line.
- Fail-first breaks: 3 more (rows 16 to 18), all red then restored (`cmp` equal), in
  `eternalus-agent-work/game-loop-plan/gl16-breaks.md` (driver `gl16-r2-run-breaks.py`).
- Checks run: `npm run check` on `8f4d8aa2` → `EXIT=0` (`gl16-final-check-2-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1370 passed (1370)", statements 99.15 %; client "Tests 1866 passed (1866)",
  statements 97.06 %; "Documentation check passed."
- Next step: push the branch; its PR opens after GL-5 merges (DEC-231), then targets the phase
  branch. When it merges, `INBOX.md` HC-Q47 and "PR #64 better than the design? (critic round 6)"
  close.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-15 critic round 1 and DEC-223 — feat/capture-scoring — sholtzman + Claude Code

- What: the GL-15 pre-PR architecture critic, round 1 (base `98e285c`, head `4d9ca6c`): approve, 0
  blocker, 0 major, 2 minor, 4 nit, 5 better-than-design. The owner's calls on the
  better-than-design items are DEC-223; all are built on this branch.
  - `ca8c4ab`: a scoring rule is a `ScoringListener` (event bus and `defer` only) or a `TickScorer`
    (`scoreTick(book, state)`), listed apart in `ScoringRules`; `CaptureScoring` split into
    `rules/CheckpointRule.ts` and `rules/CaptureHoldRule.ts`; `TeamStats.checkpointsReached`;
    `checkpoint-reached` carries `presentLegendIds`, filled by `CaptureSystem`
    (`ZonePresence` in `CaptureSystem.types.ts`); the hold rule reads each point's owner from its
    `Capturable`, so `ScoringState.ownedPoints` and `ScoreBook.countOwnedPoints` are removed;
    `StructureDestroyedRule` lost its empty `scoreTick`. Minor 1: `SECONDS_PER_MINUTE` moved to
    `defaultScoringRules.ts`, its only user.
  - `ba1b270`: architecture 12 (paths, §1, §5 with the lasting capture rules moved in from §13
    (minor 2), §12, §13), 03 §2 and §4, 02 §2 and §9, 17 R3.
  - This commit: DEC-223 in the owner decisions log.
  - One test is deleted: `ScoreBook.test.ts` "counts the capture points each team owns up and
    down, with no points (DEC-214)". It tested only `countOwnedPoints`, which DEC-223 (4b)
    removes. The hold rule's owner reading has its own test in `CaptureHoldRule.test.ts`.
  - Not taken: nit 4 (a test file per extracted rule): each rule is guarded through
    `Scoring.test.ts` (fail-first rows 8 to 14 of `gl15-btd-breaks.md`). Nits 5 and 6 are moot
    (the code is removed).
- Fail-first breaks: 32 deliberate breaks on `ca8c4ab`, all red, each restored (`cmp` equal); in
  `eternalus-agent-work/game-loop-plan/gl15-r1-breaks.md`.
- Checks run: on `ba1b270`, `npm run check` → `EXIT=0` (`gl15-r1-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): core "Tests 1384 passed (1384)", statements 99.17 %;
  client "Tests 1799 passed (1799)", statements 97.03 %; "Documentation check passed."
- Next step: the GL-15 critic round 2 and ponytail, then push and open the PR into
  `feat/match-scoring` after GL-4's PR.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-15 critic round 2 and DEC-229 — feat/capture-scoring — sholtzman + Claude Code

- What: the GL-15 pre-PR gate, round 2 (base `98e285c`, head `e6bee16`). Architecture critic:
  approve, 0 blocker, 0 major, 1 minor, 2 nit, 2 better-than-design; it judged the deleted
  `ScoreBook.test.ts` test acceptable (the test and its method were both added on this branch).
  Ponytail: one optional cut (the `rowOf` guard in `CheckpointRule`), not taken: `ScoreBook.award`
  throws for an id with no row, and its contract is that callers check `rowOf` first.
  - `953cb85`: minor 1, architecture 07 §7 says `checkpoint-reached` names the Legends on the zone,
    and its status note says capture scoring is built; nit 2, DEC-223's wording; nit 3, 12 §12's
    test wording.
  - This commit: DEC-229 (the owner's call on the two better-than-design items: one entity query
    on `EntityStore`, plan task GL-17, its own PR after #79 and #85), the GL-17 plan row and
    `INBOX.md` item, and the plan's GL-15 row as built (DEC-223 file names). The plan table now
    differs from `feat/results-flow`'s (its GL-16 row, DEC-222): when the branches meet, keep this
    branch's GL-15 and GL-17 rows and that branch's GL-16 row.
- Checks run: `npm run docs:check` → "Documentation check passed."; Prettier on the changed files
  passed. Full `npm run check` on the PR head: in the PR description.
- Next step: push and open the PR into `feat/match-scoring` after GL-4's PR exists.

### 2026-11-09 — Phase 3 / HUD: live level and XP — feat/hud-level-xp — sholtzman + Claude Code

- What was done: the HUD shows the human Legend's live level and XP. Core: `EntitySnapshot`
  has a `progression` group (`level`, the XP inside that level, `xpToNext`) directly after
  `health`, `null` for every entity without `Progression`. `Progression.levelProgress(curve)`
  gives the XP inside the level and `xpToNext` (`null` at the curve's cap).
  `GameState.snapshot(curves)` takes the level-curve catalogue as a required parameter, and
  `Simulation` passes the same catalogue `ProgressionSystem` gets. Client: `MatchBridge.playerOf`
  fills `level`, `xp` and `xpToNext` from the snapshot; aether stays `null`. The design's
  `Snapshot.player` (05 §15) is not built yet; this is the interim 05 §18 names (the bridge
  projects the HUD player from the player's `EntitySnapshot`). The `damage-applied` and
  `entity-died` payloads are unchanged. Status notes: 03 §12, 05 §18, 13 §10, INBOX HC-F6.
- Owner answers (DEC-224, 2026-11-09, question dialog): the per-Legend `progression` group and
  the nullable `xpToNext` become the design (the critic's better-than-design item; 03 §5 and
  05 §15 sketches updated), and the HUD's XP ring is full at the level cap
  (`hudSlice.selectXpFraction`).
- Critic (architecture-reviewer, base `120653b2`): PASS WITH NOTES, no blockers. Fixed: 13 §10
  HUD data, the `MatchBridge.playerOf` TSDoc, `LevelProgress` in `Progression.types.ts` (the
  snapshot type reuses it), this entry's checks, `xpToNext` is `null` from `curve.cap` (not
  from the step list), tests for a player without progression, the cap in the bridge and a
  Leveller in the structured-clone test. Not changed: `GameState.ts` is over ~300 lines (315 at
  the base, 335 now); splitting it would cross open PRs #79 and #86, which edit it. Round 2
  (the delta after round 1 and DEC-224): PASS WITH NOTES, no blockers; fixed the `LevelBadge`
  TSDoc (full ring at the cap, DEC-224) and early returns in `selectXpFraction`; not changed: a
  badge-level cap test (the slice test and the badge's full-ring test cover it) and an assert on
  short curve tables (`loadLevelCurves` rejects them). Ponytail: nothing to cut.
- Red proof (logs in `eternalus-agent-work/hud-level-xp/`): `red-before.log`, the five new or
  changed tests failed before the change (`levelProgress is not a function`, `progression`
  undefined three times, the HUD's level and XP `null`); `red-critic-r1.log`, the cap test
  (`xpToNext: 150` at the cap); `red-critic-r1-b.log`, deliberate breaks (the bridge maps a
  missing `xpToNext` to 0; the snapshot group holds a function) turn the bridge and
  structured-clone tests red; `red-dec224.log`, the full-ring test (`expected null to be 1`).
- Checks run: `npm run check` on the final code (log
  `eternalus-agent-work/hud-level-xp/check-5.log`): exit 0, Prettier passed, core
  `Tests 1302 passed (1302)`, client `Tests 1800 passed (1800)`, docs check passed.
- Next step: push and open the PR into phase/3; whichever of this PR and the aether PR lands
  second resolves the adjacent `Snapshot.types.ts` lines.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#88) — feat/match-scoring — sholtzman + Claude Code

- What: merged `phase/3-sprint-3-work` (`089617e6`, PR #88 HUD level and XP) into GL-4 (`7ddc20e0`),
  so PR #93 merges again. Conflicts: 03 and the decisions log `last-reviewed` (took 2026-11-09);
  the decisions log batches (DEC-224's batch first, newest first, then GL-4's); this file (both, in
  date order). No code conflict.
- Checks run: `npm run check` on `7ddc20e0` → `EXIT=0` (`gl4-merge-88-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1363 passed (1363)", statements 99.15 %; client "Tests 1800 passed (1800)",
  statements 97.04 %; "Documentation check passed."
- Next step: merge this head into GL-5 (`feat/results-flow`) and GL-15 (`feat/capture-scoring`),
  then GL-5 into GL-16 (`refactor/map-feature-link`); push all four.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 merge (phase/3 after #88) — feat/capture-scoring — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`b0a48167`, GL-4 with phase/3 after PR #88) into GL-15
  (`6bd828be`), so PR #95 holds its base again. Conflicts: the decisions log (the 2026-11-09
  batches by number, newest first: DEC-229, DEC-224, DEC-223); this file (both, in date order).
  No code conflict, and no snapshot literal needed `progression`.
- Checks run: `npm run check` on `6bd828be` → `EXIT=0` (`gl15-merge-88-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1388 passed (1388)", statements 99.17 %; client "Tests 1800 passed (1800)",
  statements 97.04 %; "Documentation check passed."
- Next step: push; PR #95 waits for review.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 merge (phase/3 after #88) — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`b0a48167`, GL-4 with phase/3 after PR #88) into GL-5
  (`392ad70e`). Conflicts: `MatchBridge.test.ts` (#88's level and XP test kept, then GL-5's renamed
  structure-roster title); `GameState.test.ts` (both imports; both tests, GL-5's map-feature test
  now passes the curves to `snapshot`); 13 §10 "HUD data" (GL-5's paragraph, plus DEC-224's live
  level and XP; "XP and abilities" becomes "aether and abilities"); the decisions log (DEC-224's
  batch first, newest first); this file (both, in date order). #88 made
  `EntitySnapshot.progression` required, so two GL-5 snapshot literals in `MatchBridge.test.ts`
  gain `progression: null`. No production code changed beyond the merge.
- Checks run: `npm run check` on `392ad70e` → `EXIT=0` (`gl5-merge-88-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1369 passed (1369)", statements 99.15 %; client "Tests 1861 passed (1861)",
  statements 97.06 %; "Documentation check passed."
- Next step: merge this head into GL-16 (`refactor/map-feature-link`); push.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 merge (phase/3 after #88) — refactor/map-feature-link — sholtzman + Claude Code

- What: merged `feat/results-flow` (`2b369165`, GL-5 with GL-4 and phase/3 after PR #88) into GL-16
  (`76d04cff`). Conflicts: `GameState.ts` and `GameState.test.ts` imports (`MapFeatureLink` and
  `Progression`, both); `GameState.test.ts` (both tests, GL-16's link test now passes the curves to
  `snapshot`); 13 §10 "HUD data" (GL-16's paragraph, "XP and abilities" becomes "aether and
  abilities"; DEC-224's level and XP sentence came in from the merge); the decisions log (DEC-233,
  DEC-231, DEC-224 batches, newest first); this file (both, in date order). #88 made
  `EntitySnapshot.progression` required, so GL-16's `zoneSnapshot` literal in `MatchBridge.test.ts`
  gains `progression: null`. `GameState.snapshotOf` reads both the `MapFeatureLink` and the
  `Progression`. No production code changed beyond the merge.
- Checks run: `npm run check` on `76d04cff` → `EXIT=0` (`gl16-merge-88-check-2026-11-09.log` in
  `eternalus-agent-work/game-loop-plan/`): Prettier "All matched files use Prettier code style!";
  core "Tests 1374 passed (1374)", statements 99.15 %; client "Tests 1867 passed (1867)",
  statements 97.06 %; "Documentation check passed."
- Next step: push; the GL-16 PR opens after GL-5 merges (DEC-231).

### 2026-11-09 — Phase 3 / merge: #88 then #87 into phase/3 — docs/inbox-stronghold-feature-type — sholtzman + Claude Code

- What was done: a teammate approved #87 and #88 (CI green on both). Both append a PROGRESS entry,
  so they conflict in either order. #88 merges first, with a merge commit, because
  `feat/hud-aether-bar` stacks on its head `27319382`. This branch merged `27319382` and kept
  both entries in date order; `INBOX.md` merged cleanly.
- Checks run: Prettier on `PROGRESS.md` and `INBOX.md` passed; `npm run docs:check` passed; the
  pre-commit `check:quick` passed. CI runs the full `npm run check` on the pushed head.
- Next step: Sam's script merges #88, pushes this branch, waits for CI, then merges #87.

### 2026-11-09 — Phase 3 / corner camp boss (interim), critic round 1 — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: the PM approved pulling the corner camp boss (FR-033, cut 4) into Phase 3 as an
  **interim** version, which resolves critic F5. The boss is a `heavy-mob` (`corner-boss`) held
  over the corner camp's ring by `GuardController`, respawned 5 minutes after it dies. It has no
  `BossController` moves, no support units and no team-wide reward yet. Critic fixes: F1 stats
  now come from `balancing.md` "Mini-boss and Greater Boss relative to Legends", MiniBoss row
  (health 8,200, 205 per hit every 1.5 s, 500 XP; the XP goes through the ordinary kill path until
  the team-wide reward lands); F4 doc 07 §6 table restored, the interim note moved to §13
  "Implementation status", `last-reviewed` bumped; F6 the boss keeps the camp mob's target
  priority order; F8 the corner camp plan activates at `match-start` (game doc "from the start");
  F9 the test asserts every boss has a transform instead of a `NaN` fallback and an id filter;
  F10 the aggro rule id is `corner-boss` (file `content/ai/aggro/cornerBoss.ts`), apart from the
  planned `boss` controller kind.
- Follow-up (left for later): **F7** the leash (21.5 m), acquisition radius (26 m) and the test's
  `45 / 2` derive from the client's drawn ring size (`MapView.constants.ts`); put the camp's zone
  radius in core content and derive them from it. **B1** `leashRadius` lives in both the aggro rule
  and the guard plan (as for camp mobs); give each leash one home. **B2** store boss stats as
  multiples of `refHealth(level)` as `balancing.md` recommends, instead of absolute numbers. B1 and
  B2 are better-than-design items awaiting sign-off.
- Critic round 2: FAIL with one blocker, now fixed. N1: a stray line had replaced the blank line
  under doc 07's `## 6. Spawners` and failed Prettier; it is removed, so doc 07's diff against the
  base is only the `last-reviewed` bump and the "Implementation status" note. N2: this line is
  refreshed with the run below. N3 (acceptable, for the PR): `balancing.md` has no corner-camp
  stat row, so the corner boss borrows the MiniBoss (outer lanes) row, which describes the
  capture-point mini-boss.
- ponytail: 1 should-fix applied (test now covers match-start), net 0 lines. The corner boss
  scenario test runs with `countdownSeconds: 10`, so it checks the bosses while the countdown is
  still running; with the plan set back to `countdown-end` both seeds fail.
- Checks run: `npm run check` on the post-ponytail tree → exit 0: "All matched files use
  Prettier code style!"; core "Tests 1081 passed (1081)"; client "Tests 1754 passed (1754)";
  "✓ built in 2.85s"; "Documentation check passed." This line was filled in after that run
  (docs-only).
- Next step: PR into phase/3-sprint-3-work.

### 2026-11-09 — Phase 3 / corner camp boss (interim), PR #91 follow-ups — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` into this branch (a merge, no force push).
  Doc 07 kept the newer `last-reviewed` (2026-11-09) and both "Implementation status" notes
  (capture points, then the corner boss); this file kept every entry from both sides. Answered
  CodeRabbit on `Simulation.mapObjects.test.ts`: the corner boss test now counts the bosses inside
  each corner camp's ring and expects exactly one per camp, so two bosses in one camp and none in
  another fails.
- Checks run: `npm run check` → exit 0: "All matched files use Prettier code style!"; core
  "Tests 1304 passed (1304)"; client "Tests 1800 passed (1800)"; "✓ built in 4.06s";
  "Documentation check passed."
- Next step: push and re-request review on PR #91.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 merge (#87) — feat/match-scoring — sholtzman + Claude Code

- What: merged `phase/3-sprint-3-work` (`86b4fc04`, PR #87: one `INBOX.md` item and its PROGRESS
  entries) into GL-4 (`ec13abfc`), so PR #93 merges again. Conflict: this file (both, in date
  order). Docs only: `git diff --stat 7ddc20e0 ec13abfc` lists only `INBOX.md` and this file.
- Checks run: `npx prettier --check INBOX.md docs/plan/PROGRESS.md` → "All matched files use
  Prettier code style!"; `npm run docs:check` → "Documentation check passed." The full check of
  `7ddc20e0` (the entry above) holds for the code.
- Next step: merge this head into GL-5 and GL-15, then GL-5 into GL-16; push all four.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 merge (phase/3 after #87) — feat/capture-scoring — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`b0f3e17c`, GL-4 with phase/3 after PR #87: one `INBOX.md`
  item and its PROGRESS entries) into this branch (`abc49376`). Conflict: this file (both, in date
  order). Docs only: `git diff --stat 6bd828be abc49376` lists only `INBOX.md` and this file.
- Checks run: `npx prettier --check INBOX.md docs/plan/PROGRESS.md` → "All matched files use
  Prettier code style!"; `npm run docs:check` → "Documentation check passed." The full check of
  `6bd828be` (an entry above) holds for the code.
- Next step: push; PR #95 waits for review.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 merge (phase/3 after #87) — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`b0f3e17c`, GL-4 with phase/3 after PR #87: one `INBOX.md`
  item and its PROGRESS entries) into this branch (`d030d05a`). Conflict: this file (both, in date
  order). Docs only: `git diff --stat 392ad70e d030d05a` lists only `INBOX.md` and this file.
- Checks run: `npx prettier --check INBOX.md docs/plan/PROGRESS.md` → "All matched files use
  Prettier code style!"; `npm run docs:check` → "Documentation check passed." The full check of
  `392ad70e` (an entry above) holds for the code.
- Next step: merge this head into GL-16 (`refactor/map-feature-link`); push.

### 2026-11-09 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 merge (phase/3 after #87) — refactor/map-feature-link — sholtzman + Claude Code

- What: merged `feat/results-flow` (`463c4f15`, GL-5 with GL-4 and phase/3 after PR #87: one
  `INBOX.md` item and its PROGRESS entries) into GL-16 (`04af6887`). Conflict: this file (both, in date
  order). Docs only: `git diff --stat 76d04cff 04af6887` lists only `INBOX.md` and this file.
- Checks run: `npx prettier --check INBOX.md docs/plan/PROGRESS.md` → "All matched files use
  Prettier code style!"; `npm run docs:check` → "Documentation check passed." The full check of
  `76d04cff` (an entry above) holds for the code.
- Next step: push; the GL-16 PR opens after GL-5 merges (DEC-231).

### 2026-11-09 — Phase 3 / sprint 3.1 — chore/coderabbit-config — sholtzman + Claude Code

- What was done: the product owner keeps CodeRabbit, so PR #73 is finished for merge. `e24a62c`
  merges `phase/3-sprint-3-work` at `120653b`; only this file conflicted (both sides appended),
  and both sides are kept. ADR 0018 gets a dated note in its implementation status: CodeRabbit's
  validator rejects an override with neither `teams` nor `paths`, so the never-approve override
  lists paths that match every file; the intent of amendment item 2 is unchanged. This answers
  CodeRabbit's one blocker on #73. The fix is needed now: CodeRabbit skips every PR into
  phase 3 (#87: "Validation error: An override must specify teams, paths, or both", "Review
  skipped"). On #73's own head, CodeRabbit parsed the config and ran a full review.
- Checks run: `npm run check` on the merge with the ADR note → exit 0: core "Tests 1298 passed
  (1298)"; client "Tests 1799 passed (1799)"; "✓ built in 483ms"; "Documentation check passed."
- Next step: push; the product owner approves (his sign-off on the guardrail change); merge
  when CI is green on both runners.

### 2026-11-09 — Phase 3 / sprint 3.1 — chore/coderabbit-config — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `86b4fc0` into PR #73 to clear its conflict.
  Only this file conflicted (both sides appended); all entries are kept, in date order.
- Checks run: `npm run check` on the merge → exit 0: core "Tests 1302 passed (1302)"; client
  "Tests 1800 passed (1800)"; "✓ built in 477ms"; "Documentation check passed."
- Next step: push; the product owner approves; merge when CI is green.

### 2026-11-05 — Phase 3 / minion-stack follow-ups and tower access — fix/minion-stack-followups — sholtzman + Claude Code

- What was done (one line per commit, then this docs step):
  - `8f47858`: same-seed hash tests for minion levels, camp clear and respawn, and guard posts.
  - `72fcf70`: additive veteran damage (DEC-164), tower guards level up (DEC-165), one minion
    level with two sources (DEC-168 B3), guard and camp-mob stat blocks built from the lane-minion
    blocks (B5).
  - `09ed81d`: guard respawn rules as strategies (`each`, `group`; DEC-168 B4); `camp-cleared`
    names the killer of the last mob and its team.
  - `27675c5`: one leash decision both controllers call (`ai/decideLeashed.ts`, DEC-168 B1);
    split aggro profile types (B2); the anchor stays fixed per target (DEC-160); units fight back
    at camp mobs that attack them (DEC-166); leash durations in seconds.
  - `16ddf25`: owner round-2 answers: guards are rallied and a guard kill counts (DEC-165),
    guard refills counted (DEC-169), escaped-enemy take-back only inside the old leash (DEC-160
    G2), guard leash tolerance widened (DEC-181).
  - `37f47da`: structure definitions from one injected source (B8), breakability registry (B7),
    ally-damage listener `state/AllyDamageTally.ts` (B6), one steering helper in `PathingSystem`
    (B9 part 1).
  - `67fb042`: bots stop oscillating at towers (`approach`), siege to the footprint edge, no
    repeated halt (B9 part 2).
  - `5ebfab1`: a camp-mob kill counts toward minion veterancy (DEC-165).
  - `a83bf85`: minions reach a tower's fort walls (`Footprint`); a chase closes on its target's
    own blocked ground; bots follow an enemy into a tower (DEC-185, DEC-189).
  - `7352ddd`: stuck chasers path round (`StuckSystem`, `ChaseWatch`); one tower health pool;
    Stronghold `Footprint`; lane minion leash +15 % (DEC-185, DEC-193).
  - Docs step (uncommitted): architecture 18 (status note, MS-36 field names, §3.2 pipeline,
    §3.3, §3.4, §5.2, §6.1, §7, §7.1, §9), 11 (§3, §4.2, §4.3, §6, §10), 07 (§1, §3, §6, §13),
    03 (`camp-cleared` payload), 05 (`add` modifiers), 10 (§9) and 12 (§2, camps) brought in line
    with the code, with the DEC rows of PR #75 cited. The minion plan is left for after #75,
    which rewrites the same table lines (M6 row: camps wake at the countdown's end, DEC-167; §3:
    this branch removes the bot last-leg stand-in).
- Checks run: `npm run check` → exit 0 (log `check-followups-docs.log` in the audit's
  runner-reports): "All matched files use Prettier code style!"; core "Tests 1147 passed (1147)";
  client "Tests 1754 passed (1754)"; "✓ built in 273ms"; "Documentation check passed."; "exit 0".
  This line was filled in after that run (docs-only); `prettier --check` and `docs:check` were
  re-run on it.
- Next step: architecture critic, ponytail, then the PR into phase/3 after #75 merges.

### 2026-11-05 — Phase 3 / minion-stack follow-ups, critic round 1 fixes — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: every should-fix and nit of the two round-1 critics (critic A on the minion-stack
  follow-ups, critic B on the tower-access commits), with the owner rulings DEC-217 (13), (14),
  (16) and DEC-219 (b), (c) cited at the values. The previous entry's "Docs step (uncommitted)" is
  commit `e3eb9dc`. One line per commit:
  - `9d566c6`: `VeterancySystem.gainLevels` is private and the one way kills level a minion
    (DEC-168); `Veterancy.recordKill` only counts. Veterancy test titles and victims fixed.
  - `89eb9aa`: `BUFF_TOWER_KIND` in `StructureSystem.constants.ts`; `passes` TSDoc.
  - `97a0f30`: bot navigation split out of `BotLeaves` into `ai/BotMovement.ts`.
  - `77b44d7`: the leash decision parts are built once per controller (critic A BTD 4).
  - `707ae2e`: `StuckWindow` in `ChaseWatch.types.ts`; options objects for `ChaseWatch.observe`
    and `WorldObjectStore`.
  - `adc71d7`: one outline rule (`EntityStore.outlineOf`) and one aim rule
    (`EntityStore.aimPointOf`) for reach, stuck detection and the chase; a chase of a map object
    now aims at its outline, where reach is measured (critic B BTD 1).
  - `52850de`: fort boxes read once when the match is built and injected into `PathingSystem`
    (`PathingWorld`), so a tower that falls before the first chase keeps its box.
  - `eb8f844`: comment lines over 100 characters re-wrapped.
  - `93dbe93`: `STUCK_DETECTION.maxPlansPerTick` (8, TUNE: a cost cap) caps the stuck A\* plans a
    tick (11 §6); a unit past it keeps a plan due (`ChaseWatch.isPlanDue`).
  - `6be1094`: the B8 test checks breakability comes from the given definitions; a test pins
    veteran × rallied at ×1.365 (DEC-219 (c)).
  - `4444ed0`: DEC-217 (13), (16) and DEC-219 (b), (c) cited in code; `Footprint` TSDoc.
  - `df98c17`: architecture 02, 07, 10, 11 and 18 brought in line with the code.
- Left out on purpose (the orchestrator sends them to `INBOX.md`): one health pool decided by the
  body's `isBlocking` (critic B BTD 3), the dead-fort nav-cell test (DEC-217 (12) changes it), and
  the other better-than-design items. DEC-217 (12), (15), (17) are for a later branch.
- Checks run: `npm run check` at `df98c17` → exit 0 (log `check-followups-r1fix.log` in the
  audit's runner-reports): "All matched files use Prettier code style!"; core "Tests 1155 passed
  (1155)"; client "Tests 1754 passed (1754)"; "✓ built in 253ms"; "Documentation check passed.";
  "exit 0". Each new test was seen red with its fix broken on purpose. This line was filled in
  after that run (docs-only); `prettier --check` and `docs:check` were re-run on it.
- Next step: critic re-check of this round, ponytail, then the PR into phase/3 after #75 merges.

## 2026-11-05 · Phase 3 · fix/minion-stack-followups · critic r2 + ponytail r2 fixes

- What: 11 §6 says `StuckSystem` is a second A\* consumer outside the decision budget (cap
  `STUCK_DETECTION.maxPlansPerTick`, upgrade path a round-robin cursor); 11 §4.3 notes
  `ghostFirstWaveTicks` is already in ticks; 18 lists a map object's cells as ground that never
  holds a chase; stuck-detection comment says "progress toward what it heads for" (DEC-217 (14));
  `Veterancy` TSDoc and its cap test comment say other level sources go through `VeterancySystem`;
  "critic A BTD 4" became "DEC-219 (d)"; `EntityStore.aimPointOf` returns the outline, `'centre'`
  or `null`, so `isInReach` and `PathingSystem` do not look the outline up twice; one shared
  `Fort` test stand-in in `systems/__fixtures__/Fort.ts`; `BotMovement.approach` inlined into
  `moveTo`.
- Checks: `npm run check` after the last edit → exit 0: core "Tests 1155 passed (1155)"; client "Tests 1754 passed (1754)"; "✓ built in 299ms"; "Documentation check passed.". Two earlier runs hit 60 s test timeouts while the host load average was 35 (other agents' test runs); the same files passed alone and in the third full run.
- Next step: critic r3 on this diff, then PR.

### 2026-11-06 — Phase 3 / minion-stack follow-ups, merge of phase/3 (PR #71) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2dc2b35` (phase/3 (PR #71)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/minion-stack-followups.check.log`): EXIT=0, core
  1155 passed, client 1754 passed, docs check passed.
- Next step: push.

### 2026-11-06 — Phase 3 / minion-stack follow-ups, critic round 3 fixes — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: critic round 3 (the owner's last loop) on `ebedddb..7bc53a9`: APPROVE, 0
  blockers, 2 should-fix, 7 nits (`critic-followups-r3.md` in the audit's runner-reports). All
  fixed in `53c2bd6` and `c01edc8`: 11 §10 names `BotMovement.moveTo`; `edgeOf`'s TSDoc says it
  returns `to` with no grid; 11 §4.3 and §5 wording; the r2 entry points to 11 §4.3; `isInReach`
  checks before it aims; `StuckSystem` tests `aimPointOf` against `null`; the Fort fixture's
  context type uses `Vec2` and `Polygon`; long comment lines re-wrapped. A test now pins what
  `aimPointOf` returns; two breaks turned it red (a copied outline; `[]` for `'centre'`).
- Checks run: `npm run check` at `c01edc8` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/minion-stack-followups.check2.log`):
  EXIT=0, core 1155 passed, client 1754 passed, docs check passed.
- Next step: open the PR into phase/3 after #75; merge this head into the heal, chevron and
  tower-ruins branches.

### 2026-11-05 — Phase 3 / face the hit spot (DEC-216 (11)) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` (`ebedddb`, owner-approved) as `d56980f`,
  which brings `EntityStore.outlineOf` and `aimPointOf`. Conflicts: `EntityStore.ts` (kept the
  aim rule, with this branch's allocation-free `distance` and its "no `Transform`" TSDoc case),
  `StateHasher.test.ts` (kept both new tests), the `DefaultSystemPipeline` TSDoc (both sentences),
  this file (every entry); a duplicate `Transform` import in `DefaultSystemPipeline.test.ts`
  was dropped. Then `925c08d`: `CombatSystem` turns an attacker in reach toward `aimPointOf`,
  so a unit attacking a building faces the outline point nearest it, not the centre, and a unit
  target's centre as before (DEC-216 (11)); one aim rule serves reach, chase and facing. The
  map-object facing test now attacks a long wall off-centre, and a new test attacks a fort
  `Footprint`; both were red (facing `(0.991, -0.132)` and `(0.981, -0.196)`, the centre
  directions) with the old centre `lookAt` put back, green when restored. Architecture 04 §3
  states the rule.
- Checks run: `npm run check` → `exit 0`: "All matched files use Prettier code style!"; core
  "Tests 1182 passed (1182)"; client "Tests 1771 passed (1771)"; "✓ built in 238ms";
  "Documentation check passed." This entry was added after that run (docs-only).
- Next step: critic and ponytail on PR #79, then push.

### 2026-11-06 — Phase 3 / unit facing chevron, DEC-220 — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `7bc53a9` as `8ce35b0`
  (`aimPointOf` returns the outline, `'centre'` or `null`). Conflicts: `EntityStore.isInReach`
  (the `'centre'` branch with this branch's allocation-free `distance`),
  `DefaultSystemPipeline.test.ts` (the shared `Fort` fixture, this branch's `Transform` import),
  this file (both entries, the merged side first). Then the owner's answers of 2026-11-06:
  `e1bc618` `EntityStore.facingPointOf`: an attacker inside a building's outline faces its
  centre, else the aim point; reach and chase keep `aimPointOf` (DEC-220 (1)); the
  inside-footprint `CombatSystem` test from before `925c08d` is back with the centre expectation.
  `92ff77e`, `999bd86`: `GuardRoster`, 04 §3 and `INBOX.md` cite DEC-216 (6) for tower guards
  and DEC-220 (2) for camp mobs; 04 §3 rewrapped. `7da91f1`: `PathingSystem` turns a guard at
  its post with nothing to chase to face outward again (DEC-220 (3)); `state/guardOutward.ts`
  holds the one outward rule that `GuardRoster` also uses. `a72561f`, `a380b19`: ponytail cuts
  (shorter `INITIAL_FACING` doc, flat ternary in `MatchWorld.startFacing`; `SpawnContextReader`
  checks a finite numeric `x` and `y` and drops the cast). `8716c98`: 04 §3 states DEC-220 (1)
  and (3). Each new or changed behaviour test was red with the production code broken on purpose
  and green when restored.
- Checks run: `npm run check` at `8716c98` → `EXIT=0` (log `check-chevron-dec220.log` in
  `eternalus-agent-work/playtest-2026-11-04/`): "All matched files use Prettier code style!";
  core "Tests 1185 passed (1185)"; client "Tests 1771 passed (1771)"; "✓ built in 304ms";
  "Documentation check passed." This entry was added after that run (docs-only); `prettier` and
  `docs:check` were re-run on it.
- Next step: critic and ponytail re-check of this round on PR #79; DEC-220 (4) (start-facing
  port in `EntityFactory`, guard-plan `facesOutward` data) goes to a later tidy PR.

### 2026-11-07 — Phase 3 / unit facing chevron, merge of fix/minion-stack-followups (critic r3 fixes, PR #85) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `8c9b99f2` at `8c9b99f2` (fix/minion-stack-followups (critic r3 fixes, PR #85)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/unit-facing-chevron.8c9b99f2.check.log`): EXIT=0, core
  1185 passed, client 1771 passed, docs check passed.
- Next step: push.

### 2026-11-07 — Phase 3 / unit facing chevron, merge of feat/local-minimap (PR #79 base) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `feat/local-minimap` at `1b5ca57c` (its phase/3 PR #71 merge, the base of
  PR #79). Only `docs/plan/PROGRESS.md` conflicted: git aligned two merge entries of the same shape,
  so it was resolved by hand. The one entry only the local-minimap side had is placed first in the
  block; no line of either side is lost (`git diff` against both parents shows only additions).
- Checks run: the merge changes only this file against `e4a5fca5`, whose `npm run check` passed
  (log `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/unit-facing-chevron.8c9b99f2.check.log`:
  EXIT=0, core 1185 passed, client 1771 passed). `prettier --check` and `docs:check` passed here.
- Next step: critic on the DEC-220 work, then push.

### 2026-11-07 — Phase 3 / unit facing chevron, DEC-220 critic r1 fixes — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: the critic on the DEC-220 work (`git diff 8ce35b0 a83268c`, a new review cycle
  for the new owner ruling; report `eternalus-agent-work/playtest-2026-11-04/critic-chevron-dec220-r1.md`)
  gave CHANGES NEEDED, 0 blockers, 2 should-fix, 4 nits. Fixed in `2e47594`: a stunned guard
  (`cannot-move`) at its post no longer turns outward (DEC-216 (7)); a test pins that a guard at
  its post that chases keeps its facing; `guardOutward` has its co-located test. `d9834dd`: 04 §3
  (stunned guard keeps its facing), 18 §7 (one line: `PathingSystem` turns a guard outward at its
  post, pointing to 04 §3; doc 18's owner is told in the PR), INBOX item: does a fort's court
  count as inside the building (DEC-220 (1))?, plus the critic's better-than-design items. Not
  done: the `fix(core)` scope of `a380b19` (it would rewrite history).
- Fail-first: dropping the `cannot-move` check turned "does not turn a stunned guard at its post
  (DEC-216 (7))" red; dropping `!context.isChasing` turned "does not turn a guard outward at its
  post while it chases a target" red; reversing `guardOutward` turned its test and the DEC-220 (3)
  test red (each "expected … to deeply equal …"). Restored after each.
- Checks run: `npm run check` at `d9834dd` (log
  `eternalus-agent-work/playtest-2026-11-04/check-chevron-dec220-r1fix.log`): "All matched files
  use Prettier code style!"; core "Tests 1188 passed (1188)"; client "Tests 1771 passed (1771)";
  "✓ built in 245ms"; "Documentation check passed."; EXIT=0. This entry was added after it.
- Next step: merge phase/3 `ed101458` (PR #80; conflicts in `WorldObjectStore` and `geometry.ts`)
  through the follow-ups, then push; retarget PR #79 to phase/3 after #77 and #85 merge.

### 2026-11-08 — Phase 3 / unit facing chevron, merge of feat/local-minimap after #64 (PR #79 base) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `feat/local-minimap` at `bf4a53ae` (PR #77 with #76 `f2574a90`, which
  carries phase/3 `b02ef47e` with PR #64 capture points) in `d760cb16`. Conflicts kept both sides:
  `EntityFactory.types` (`facing` and `area`), `StateHasher` (Capturable and ChaseWatch imports),
  `DefaultSystemPipeline` (imports; class TSDoc lists stuck detection, capture points and the
  DEC-192 note in array order), 03 (snapshot transform with `facing`, `area`, `capture`), 04
  (facing rules; #64's re-laid entity table with this branch's Transform row), this file (every
  entry of both sides). Test fixtures take `facing` and `area`/`capture`: `MatchBridge.test`,
  `CapturePointView.test`, `facingChevron.test`.
- Critic: `architecture-reviewer` on `git show --remerge-diff d760cb16` (report
  `eternalus-agent-work/playtest-2026-11-04/critic-chevron-merge-bf4a53ae.md`): APPROVE, no findings.
- Checks run: `npm run check` at `d760cb16` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/unit-facing-chevron.bf4a53ae.check.log`):
  EXIT=0; core "Tests 1407 passed (1407)"; client "Tests 1806 passed (1806)"; "Documentation
  check passed.". This entry was added after it.
- Next step: push; retarget PR #79 to phase/3 after #77 merges.

### 2026-11-09 — Phase 3 / unit facing chevron, owner answers (DEC-226) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: the owner's answers on decision page 2 and in the question dialog (verbatim in
  `eternalus-agent-work/playtest-2026-11-04/OWNER-ANSWERS-2026-11-09.md`) are recorded as the
  batch DEC-225 to DEC-227 in the owner decisions log. The batch text is the same as on #86 and
  `feat/tower-ruins-and-routes`. DEC-226: Q-I (A), keep as built: a fort's court is outside every
  outline, so a unit there faces the spot it damages. The chevron critic's items (2) to (4) are
  approved for the tidy PR. DEC-226 is cited in architecture 04 §3 and in the
  `EntityStore.facingPointOf` TSDoc. The chevron INBOX item is ticked with its answer. Only
  comments and docs change.
- Checks run: `npm run check` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/unit-facing-chevron.dec226.check.log`):
  EXIT=0; core "Tests 1407 passed (1407)"; client "Tests 1806 passed (1806)"; "Documentation
  check passed.".
- Next step: push (script); merge after #85, then rebase-free merge of phase/3 if it moves.

### 2026-11-08 — Phase 3 / minion-stack follow-ups, merge of phase/3 (PRs #75, #74, #78) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `85b67816` (#75, #74, #78) in
  `33037572`, resolved as the chevron merge `f115e35b` was (critic APPROVE): one countdown-end
  helper, `config/countdownTicks` (DEC-170), so `state/countdownEndTick` and its test go and their
  assertions move to `countdownTicks.test.ts`; `GameState` keeps #74's phase listener plus
  `AllyDamageTally` (DEC-171); `DefaultSystemPipeline` and `Simulation` take #74's options object
  plus this branch's injected `structures`; PROGRESS keeps every entry of both sides. With #75 on
  the branch, two doc edits the follow-ups report left for later:
  `minion-system-plan.md` M6 row says camps spawn and wake when the match countdown ends
  (DEC-167, no camp cooldown of their own), and its §3 stand-in "a bot's last leg to a structure
  goes straight at it" is removed (bots take A\* to the footprint edge since `67fb042`/`a83bf85`).
  02, 17 and the glossary name the pipeline file `DefaultSystemPipeline.ts`, as it is spelled.
- Checks run: `npm run check` on `33037572` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/minion-stack-followups.85b67816.check.log`):
  EXIT=0, core 1319 passed, client 1769 passed. After the doc edits (log
  `merge-2026-11-07/minion-stack-followups.docs-2026-11-08.check.log`): EXIT=0, core
  "Tests 1319 passed (1319)", client "Tests 1769 passed (1769)", "Documentation check passed.".
- Next step: critic on the merge and the doc commit, then push; merge the new head into
  `feat/out-of-combat-heal` (#86).

### 2026-11-08 — Phase 3 / minion-stack follow-ups, merge of phase/3 (PR #64) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `b02ef47e` (#64 capture points) in
  `42463596`. Conflicts kept both sides: `StateHasher` hashes `Capturable` and `ChaseWatch`;
  `DefaultSystemPipeline` imports the fort-box types and `CaptureSystem`, and its TSDoc names stuck
  detection and capture points (after death, before the match director); PROGRESS keeps every
  entry. Doc 18 §3 and the minion plan's §3 stand-in no longer say `CaptureSystem` is off the phase
  branch; checkpoint defenders are still not built.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/minion-stack-followups.b02ef47e.check.log`):
  EXIT=0, core "Tests 1372 passed (1372)", client "Tests 1778 passed (1778)", "Documentation check
  passed.".
- Next step: critic, push; merge this head into `feat/out-of-combat-heal` (#86).

### 2026-11-08 — Phase 3 / minion-stack follow-ups, merge of phase/3 after #76 and #77 — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged phase/3 at `120653b2` (PR #76 as `6c1c3272`, PR #77 as `120653b2`) in
  `13a6cbbb`. Conflicts: 17 (`last-reviewed` only) and this file (phase/3's file plus this
  branch's appended entries; no-loss guard: no line of either side or the base missing). 07
  auto-merged. No code file changed on both sides.
- Critic: `architecture-reviewer` on `git show --remerge-diff 13a6cbbb` (report
  `eternalus-agent-work/playtest-2026-11-04/critic-85-86-merge-120653b2.md`): APPROVE, no
  blocker or should-fix; one nit on phase/3's own text, left as is.
- Checks run: `npm run check` at `13a6cbbb` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/minion-stack-followups.120653b2.check.log`):
  EXIT=0; core "Tests 1374 passed (1374)"; client "Tests 1799 passed (1799)"; "Documentation
  check passed.". This entry was added after it.
- Next step: push; PR #86 merges this head.

### 2026-11-05 — Phase 3 / tower ruins and gate reach (DEC-217 (12), (15), (17)) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: on `feat/tower-ruins-and-routes` (from `fix/minion-stack-followups` at
  `ebedddb`), DEC-217 (12) with DEC-219 (a), and DEC-217 (17). DEC-217 (15) is not built (see
  below). One line per commit:
  - `af76b90`: reach to a gate is measured to its polygon (`hasMapFootprint` on the gate,
    DEC-217 (17)); the gate's map object does not block, so the gate keeps its own health
    (DEC-217 (13)); the new content flag `hasFortBox` keeps a gate's box out of the chase rule's
    fort boxes (towers and the palace keep theirs, DEC-217 (16)).
  - `6ae13ac`: a lane tower's fort walls are each their own `wall` map object `partOf` the tower;
    when the tower dies, its own object and the wall that took the killing hit fall (none when
    the keep was nearer the killer), and each other wall stands as teamless scenery at half a
    wall's health (`RUINED_FORT_WALL_DEFINITION`, TUNE, DEC-217 (12), DEC-219 (a)) and blocks
    until it falls on its own. The grid reopens what fell, the court's ground included.
  - `b0053f9`: architecture 07 (Implementation status) and 18 (status note, §5.2) for the above.
  - `a4a76df`: the ruined-wall fraction is module-private (knip).
- Not built: DEC-217 (15), the routes out of a standing tower's court. A grid-only fix (court
  ground that A\* may cross, a way out through the doorways for mobs and guards) works on 2 m test
  cells, but on the 5 m nav cells almost every cell inside a court touches a wall or the keep, so
  A\* still snaps a unit there to the open ground behind the nearest wall. The work in progress is
  saved as a patch and a stash (`eternalus-agent-work/tower-ruins-and-routes/`); the options go to
  the orchestrator.
- Checks run: `npm run check` at `a4a76df` → exit 0 (log `check-final.log` in
  `eternalus-agent-work/tower-ruins-and-routes/`): "All matched files use Prettier code style!";
  core "Tests 1163 passed (1163)"; client "Tests 1754 passed (1754)"; "✓ built in 581ms";
  "Documentation check passed."; "check exit 0". Each new test was seen red with its fix broken
  on purpose. This line was filled in after that run (docs-only); `prettier --check` and
  `docs:check` were re-run on it.
- Next step: an owner or orchestrator decision on (15), then the critic, ponytail and the PR
  after `fix/minion-stack-followups` and #75 merge.

### 2026-11-10 — Phase 3 / tower ruins, critic round 1 rework (DEC-227, DEC-235) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: the commits since the branch merged `fix/minion-stack-followups` (`6609b56f`),
  one line each, then the critic round 1 rework (critic report
  `eternalus-agent-work/tower-ruins-and-routes/critic-r1.md`):
  - `60636558`: decisions-log batch 2026-11-09 (DEC-225 to DEC-227), as on #86 and #79.
  - `19e10fd9`: a lane tower's 4 corner towers are fort walls too, 11 pieces (DEC-227 (Q-C)).
    Seen red: `MapObjectBuilder.test` on the old builder.
  - `7b1d20f3`: navigation cells 2.5 m, from 5 m (DEC-227 (Q-A)). Seen red: the Stronghold
    step-out test with `pathSnapCells` 10.
  - `b2091978`: units in a lane tower's court leave by its doorways (DEC-217 (15)). No break was
    recorded at commit time; on the rework tree, A\* without court ground turns 8 court tests red
    and a `courtMove` that always stays turns 3 red.
  - `0725607f`, `654f959a`, `2f47bc6a`: lane tower forts kept apart (DEC-227), its INBOX answer and
    architecture 06, 07, 10 and 18.
  - Rework, `1639a2a7` (B5, S1, S2), `62ff2387` (B2, B3), `d375ec6c` (nits), `32ad4437` (B1, B4,
    S4, S5), `8f76fd07` (architecture docs), `523d0039` (DEC-235, INBOX): S1, S2 and B5 (`map/fortInWorld.ts`: the fort in world units; tower
    spacing scales with the world and throws for any two towers too close; a court match refuses
    nav cells as thick as the thinnest fort wall); B2 and B3 (`WorldObjectStore` keeps identity and
    destroyed state; `state/StructureRuins.ts` is the ruin rule, run by `MapDestructionSystem`,
    which also reopens the grid; `MatchWorld.build`/`reopen` own the stamping rule); B1 and B4 (an
    exit field in `AStarPathfinder`, reset by `WorldMap.version`; one search loop); S5 (the court
    rule applies on court ground or a wall cell beside it, `WorldMap.isCourtSideAt`, not on the
    palace); S4 (horde member, waypoint and palace-guard court tests); nits N1 to N6, N9, N10;
    ponytail cuts 1 to 4; docs 06, 07, 10 §9, 18; DEC-235 and its INBOX entry.
- Red-first: every new test was seen red with its rule broken on purpose; the breaks are listed in
  `eternalus-agent-work/tower-ruins-and-routes/red-first-rework-session2.md` and, for Part A,
  in the 2026-11-10 handoff (unscaled spacing, no throw, unscaled wall, never-throw).
- Checks run: `npm run check` on the rework tree before these commits (log
  `eternalus-agent-work/tower-ruins-and-routes/check-rework.log`, branch line
  `feat/tower-ruins-and-routes`): "All matched files use Prettier code style!"; core "Tests 1426
  passed (1426)"; client "Tests 1799 passed (1799)"; "✓ built in 260ms"; "Documentation check
  passed."; "check exit 0". The first run failed Prettier on two files (line breaks only, fixed).
  This entry was added after it (docs-only); `prettier --check` and `docs:check` re-run on it.
- Next step: critic round 2 on the rework (base `2f47bc6a`), ponytail review, re-check, then the
  PR (base `fix/minion-stack-followups`, or phase/3 once #85 merges).

### 2026-11-05 — Phase 3 / out-of-combat healing, owner answers DEC-215 — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: the owner-approved merge of `fix/minion-stack-followups` (`ebedddb`) into this
  branch (`e3903e0`; one conflict, the `DefaultSystemPipeline` TSDoc: both sides' system lists
  kept), then DEC-215 (amends DEC-188) built on what `322df60` built:
  - `07d0dd0`: `systems/HealingZones.ts`, one strategy per `HealingZoneShape`. `fort-box` is the
    box round a lane tower's fort walls (its `Footprint` box), court and gateways in (4).
    `stronghold-interior` is what the shield arc and the cliffs enclose less the ground of the
    shield's wall segments, gates and turrets: on the wall, on a turret and the turret tips past
    the ends of the arc are outside (2), (5). No overlap rule: a test over the generated maps for
    1, 3, 5 and 7 lanes checks that no two zones overlap (1); the "largest bonus counts" test
    went with the rule. Only hits on the Stronghold itself count as an attack on it (2), and a
    unit is in a zone by its centre point (3): each has a test. Zone shapes renamed
    (`fort-outline` → `fort-box`, `shield-enclosure` → `stronghold-interior`); DEC-215 (2) cited
    at `structureQuietSeconds`.
  - `5f4c76e`: architecture 04 §5 (healing content, zone shapes, no-overlap property), 18 §3.2
    (`OutOfCombatHealingSystem` in the pipeline), `balancing.md` (healing values and zones) and
    the minion plan §3 stand-in "nothing heals a retreated bot" (built).
- Fail-first: each new test was seen red with its rule broken on purpose, then restored: the
  322df60 Stronghold zone (shield ground in) → the walls, gates and turrets tests (both teams)
  and the on-the-wall system test red; a fort box 400 m wider → the overlap test red for 1, 3, 5
  and 7 lanes; the court only (box less the wall thickness) → the gateway tests red; any hit on
  the structure's team counted → the shield-hit test red; the body's edge counted (+0.4 m) → the
  centre-point test red.
- Found, not built: the generated map overlaps the forts of two towers of one kind on a lane
  (`spawnTowersPerLane` or `buffTowersPerLane` ≥ 2: boxes 32 m wide, towers 28 to 38 m apart);
  the default (1 + 1) is clear. No Legend heal source exists in core yet, so DEC-215 (1)
  stacking is "nothing blocks it": this heal only adds to health and heals do not reset combat.
- Checks run: `npm run check` at `5f4c76e` → exit 0: "All matched files use Prettier code
  style!"; core "Tests 1191 passed (1191)"; client "Tests 1754 passed (1754)"; "✓ built in
  259ms"; "Documentation check passed.". This entry was added after that run (docs-only);
  `prettier --check` and `docs:check` were re-run on it.
- Next step: owner answers to the open questions (blocked hits on an unbreakable structure;
  gates of the Stronghold shield), then the critic and ponytail gate, then the PR.

### 2026-11-06 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (r2 fixes, phase/3 PR #71) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `e10bcb9d` (fix/minion-stack-followups (r2 fixes, phase/3 PR #71)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-06/out-of-combat-heal.check.log`): EXIT=0, core
  1191 passed, client 1754 passed, docs check passed.
- Next step: push.

### 2026-11-07 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (critic r3 fixes, PR #85) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `8c9b99f2` at `8c9b99f2` (fix/minion-stack-followups (critic r3 fixes, PR #85)). Only `docs/plan/PROGRESS.md` conflicted
  (both sides appended entries); every entry is kept, the merged-in side's first. No line of either
  side was removed (`git diff` against both parents shows only additions).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/out-of-combat-heal.8c9b99f2.check.log`): EXIT=0, core
  1191 passed, client 1754 passed, docs check passed.
- Next step: push.

### 2026-11-07 — Phase 3 / out-of-combat healing, critic r1 fixes — sholtzman + Claude Code

- Branch: `feat/out-of-combat-heal`, from `568298b`. Critic r1 report:
  `eternalus-agent-work/playtest-2026-11-04/critic-heal-r1.md` (1 blocker, 3 should-fix, 6 nits).
- Not recorded before (critic nit): DEC-188 r1 `2855104` (2 % of max health a second after 10 s
  without dealing or taking damage; +10 points near a quiet friendly spawner or buff tower) and
  r2 `322df60` (Stronghold +15 points; one zone strategy per shape; `map/strongholdEnclosure.ts`
  and `outerFace` in `map/wallRing.ts`).
- What was done:
  - `595b80e` (blocker): the combat clocks leave the system's private Maps for a new `CombatClock`
    component (last tick the entity dealt or took damage, last tick it took damage). The
    `damage-applied` handler adds it lazily (as `StuckSystem` adds `ChaseWatch`): target both
    ticks, attacker the active tick. `StateHasher` appends `combat-clock` only when present. The
    `entity-removed` listener went: `Entity.retire` clears every component, and each
    `EntityStore.add` caller adds a new entity from `EntityFactory.create` with a fresh id.
  - `66a7922`: two INBOX items, the heal rules Q-D to Q-H and the critic's better-than-design
    items (2) to (6), for owner sign-off (DEC-139).
  - `76eee31`: architecture 04 `paths:` cover `OutOfCombatHealingSystem*` and `HealingZones*`.
  - `498c816`: `spawnMapStructures` gives a `Footprint` where `Simulation.spawnStructures` does
    (`hasMapFootprint`); new Simulation test on a generated map: a hurt unit in its own fort's
    gateway heals at the base plus fort-box rate, both read from content.
  - `907ecb7`: `structureBonuses` keyed by `StructureKind`, looked up only for `Structure`
    entities; `Simulation.healing.test` reads `config.tickRate` and `NORMAL_BOT`; the shield-hit
    `WorldObjectStore` setup moved to the fixture `state/__fixtures__/spawnWorldObjects.ts`.
  - `b09bae3`: 06 shield-arc section names `strongholdEnclosure` and `outerFace`; the phase 3
    plan's bot-heal remark points to DEC-188 and `OutOfCombatHealingSystem`.
- Fail-first (each break restored after; red test, then its message):
  - clock hash line cut to `['combat-clock']` → "StateHasher > changes with a combat clock and
    with each of its ticks (DEC-188)": "expected 3782004600 not to be 3782004600".
  - attacker's `recordDealt` call dropped → "OutOfCombatHealingSystem > restarts the delay when
    the unit deals damage": "expected 0.09999999999999432 to be +0".
  - `recordHurt` no longer sets the hurt tick → 5 red, among them "CombatClock > moves both clocks
    when the entity takes damage" ("expected +0 to be 40") and "OutOfCombatHealingSystem > keeps
    each fight in a CombatClock: …" ("expected [ 7, +0 ] to deeply equal [ 7, 7 ]").
  - `fort-box` `contains` always false → "Simulation with out-of-combat healing (DEC-188) > heals
    a hurt unit in its own team's fort box at the fort-box rate (generated map, DEC-215 (4))":
    "expected 0.06666666666666998 to be close to 0.4000000000000001".
- Goldens: no recorded hash changed. `diagnostics/replay.test.ts` (`WANDER_SEED_7`) and
  `map/MapGenerator.test.ts` pass unchanged.
- Checks run: `npm run check:quick` → exit 0 (also on every commit hook). `npx vitest run` on 18
  touched and neighbouring core files → "Tests 187 passed (187)"; `MapGenerator` and
  `CombatClock` → "Tests 64 passed (64)". `npm run docs:check` → "Documentation check passed.".
  `npx prettier --check` on changed files → "All matched files use Prettier code style!". The full
  `npm run check` was not run here (the orchestrator runs it).
- Open for the owner: Q-D to Q-H (INBOX, each stays as built until answered) and the critic's
  better-than-design items (2) to (6).
- Not done: `phase/3` moved to `ed101458` (#80 merged) and conflicts with this branch in
  `WorldObjectStore` and `geometry.ts`; not merged here, by instruction.
- Next step: critic r2.

### 2026-11-07 — Phase 3 / out-of-combat healing, critic r2, phase/3 merge, gate — sholtzman + Claude Code

- Branch: `feat/out-of-combat-heal`. Critic r2 on `git diff 568298b ee1cf34`:
  `eternalus-agent-work/playtest-2026-11-04/critic-heal-r2.md`: APPROVE, 0 blockers, 1
  should-fix, 5 nits. Its own run of every `npm run check` step at `ee1cf34`: exit 0, core "Tests
  1197 passed (1197)", client "Tests 1754 passed (1754)".
- What was done:
  - `e9ed6f4`: the 124-character TSDoc line rewrapped; braces on the two-line attacker `if`; the
    generated-map fort-box test steps past both the heal delay and the structure quiet time; the
    `spawnWorldObjects` TSDoc says it passes no `owners` (a fort object is its own entity there).
  - `dfce925`: architecture 04 names `CombatClock` (the should-fix); `last-reviewed` 2026-11-07 on
    04, 06 and the phase 3 plan; INBOX heal better-than-design item gains critic r2 items (7) to
    (10).
  - `3e8466b`: merge of `fix/minion-stack-followups` at `a5cf4e5` (phase/3 `ed10145`, #80, with
    the reviewed resolution), no conflicts.
- Fail-first (fort-box test): with `structureQuietSeconds` set to 20 on purpose, the old test was
  red ("expected 0.06666666666666998 to be close to 0.4000000000000001") and the new one passed;
  the value was restored.
- Ponytail r2 on `git diff 568298b dfce925`
  (`eternalus-agent-work/playtest-2026-11-04/ponytail-heal-r2.md`): no cuts. Ponytail r1's one
  candidate (`HealingZone.outline`, read only by the zone-overlap test) is kept: that test checks
  the DEC-215 (1) no-overlap property and reads it.
- Checks run: `npm run check` at `3e8466b` → `EXIT=0`: core "Tests 1199 passed (1199)", client
  "Tests 1754 passed (1754)", "Documentation check passed." This entry was added after that run
  (docs-only).
- Next step: open the PR (base `fix/minion-stack-followups` until #85 merges, then
  `phase/3-sprint-3-work`); owner answers Q-D to Q-H and items (2) to (10).

### 2026-11-08 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (phase/3 PRs #75, #74, #78) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `3962ff8b` (it carries phase/3
  `85b67816`) in `8b26d77b`. `DefaultSystemPipeline` keeps both new systems: out-of-combat
  healing, death, the match director, then invariants. The minion plan's §3 loses the "nothing
  heals a retreated bot" stand-in, as #75 asked for when this branch merges, and the "last leg"
  row (#85). `Simulation.healing.test` slots take `pilot: 'bot'` (#74's `RosterSlot`). Doc 18's
  pipeline positions name `MatchDirectorSystem` after `DeathSystem`, as the code runs it (#74 did
  not add it there).
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/out-of-combat-heal.3962ff8b.check.log`):
  EXIT=0, core "Tests 1361 passed (1361)", client "Tests 1769 passed (1769)", "Documentation check
  passed.".
- Next step: critic, then push after #85; retarget #86 to phase/3 once #85 merges.

### 2026-11-08 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (phase/3 PR #64) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `8c5febc4` (it carries phase/3
  `b02ef47e`, #64 capture points) in `835b6cc5`. `DefaultSystemPipeline`'s TSDoc lists out-of-combat
  healing, death, capture points, the match director, then invariants, as the array runs them;
  PROGRESS keeps every entry. Doc 18's pipeline positions add `CaptureSystem` after
  `DeathSystem`.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/out-of-combat-heal.8c5febc4.check.log`):
  EXIT=0, core "Tests 1414 passed (1414)", client "Tests 1778 passed (1778)", "Documentation check
  passed.".
- Next step: critic, push after #85; retarget #86 to phase/3 once #85 merges.

### 2026-11-08 — Phase 3 / out-of-combat healing, critic on the #64 merge — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: critic on `835b6cc5` + `57a68305`: APPROVE, 0 blockers, 0 should-fix
  (`eternalus-agent-work/playtest-2026-11-04/critic-heal-merge-8c5febc4.md`). Nit applied:
  `HealingZones`' Stronghold interior uses #64's `isPointInAnyPolygon` (same expression). The
  better-than-design item (one fort geometry for the heal `fort-box` and the capture court) is
  INBOX item (11) under the heal branch's list, for the owner.
- Checks run: `npm run check` (log
  `merge-2026-11-07/out-of-combat-heal.anypolygon.check.log`): EXIT=0, core "Tests 1414 passed
  (1414)", client "Tests 1778 passed (1778)", "Documentation check passed.".
- Next step: push after #85; retarget #86 to phase/3 once #85 merges.

### 2026-11-08 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (phase/3 after #76 and #77) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `13a6cbbb` (phase/3 `120653b2`, PRs #76
  and #77) in `d1c7177d`. Conflicts: 04 and 06 (`last-reviewed` only). PROGRESS, INBOX, 04 and
  06 auto-merged: phase/3's minimap text and this branch's heal text are in different hunks. No
  code file changed on both sides. Then merged #85's progress entry `3fd51ab6` in `96867f11` (only
  this file; every line of both sides kept).
- Critic: `architecture-reviewer` on `git show --remerge-diff d1c7177d` (report
  `eternalus-agent-work/playtest-2026-11-04/critic-85-86-merge-120653b2.md`): APPROVE, no
  findings.
- Checks run: `npm run check` at `d1c7177d` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/out-of-combat-heal.120653b2.check.log`):
  EXIT=0; core "Tests 1416 passed (1416)"; client "Tests 1799 passed (1799)"; "Documentation
  check passed.". `96867f11` and this entry change only this file.
- Next step: push; retarget PR #86 to phase/3 after #85 merges.

### 2026-11-09 — Phase 3 / out-of-combat healing, owner answers (DEC-225) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: the owner's answers on decision page 2 and in the question dialog (verbatim in
  `eternalus-agent-work/playtest-2026-11-04/OWNER-ANSWERS-2026-11-09.md`) are recorded as the
  batch DEC-225 to DEC-227 in the owner decisions log. The same batch text goes on #79 and on
  `feat/tower-ruins-and-routes`, so the merges stay clean. DEC-225: Q-D, Q-F, Q-G and Q-H stay as built. Q-E
  ("only the area inside the stronghold ... at least half the entity, as other areas are also
  done") is the centre-point rule that every zone and capture use, so the code does not change.
  Heal tidy items (2) to (11) are approved for the tidy PR; (11) is the "One source" fort
  geometry. DEC-225 is cited in the `HealingZones`, `OutOfCombatHealingSystem` and
  `outOfCombatHealing.types` TSDoc, in architecture 04 (heal paragraph) and 06 (Stronghold
  enclosure), and in `balancing.md`. The two heal INBOX items are ticked with their answers.
  Only comments and docs change.
- Checks run: `npm run check` (log
  `eternalus-agent-work/playtest-2026-11-04/merge-2026-11-07/out-of-combat-heal.dec225.check.log`):
  EXIT=0; core "Tests 1416 passed (1416)"; client "Tests 1799 passed (1799)"; "Documentation
  check passed.".
- Next step: push after #85; retarget PR #86 to phase/3 after #85 merges.

### 2026-11-09 — Phase 3 / minion-stack follow-ups, PR #85 review: a chaser inside an outline holds (DEC-234) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: Gurshaan's change request on #85 ("Minions already inside a building's attackable
  outline keep walking toward its boundary, although combat considers them in reach.") was real:
  `isInReach` counted an attacker inside the outline as in reach, but `PathingSystem`'s chase
  aimed at the nearest edge. `EntityStore.aimPointOf` now gives the attacker's own position when
  it stands inside the outline and returns what it aimed at as a tag (`AimedAt`), so the inside
  test runs once and reach, chase and stuck detection read one point. New test in
  `PathingSystem.chase.test.ts` ("holds a chaser that stands inside its target's outline …"); it
  failed before the fix with heading `{ x: -1, y: 0 }`. `EntityStore.test.ts` pins the inside aim
  and the tags. Doc 18 §5, `PathingSystem` and `Footprint` TSDoc state the hold; DEC-234 records
  it.
- Critic: `architecture-reviewer` on `9b776ed5`: APPROVE, no blocker; two should-fix (this entry;
  an `aimPointOf` unit test) and four nits, all applied; its better-than-design item (the `AimedAt`
  tag) built here under the owner's no-tech-debt rule (DEC-223), recorded as DEC-234.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-2.log`): EXIT=0, core "Tests 1375 passed
  (1375)", client "Tests 1799 passed (1799)", "Documentation check passed.".
- Next step: push; merge this head into `feat/out-of-combat-heal` (#86) and
  `feat/unit-facing-chevron` (#79, where `facingPointOf` reads the `'inside'` tag); reply on #85,
  #86 and #79.

### 2026-11-09 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (PR #85 review fix, DEC-234) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `a049db6d` (the #85 review fix: a chaser
  inside its target's outline holds; `EntityStore.aimPointOf` returns an `AimedAt` tag; DEC-234).
  Code merged cleanly. Only PROGRESS and the decisions log conflicted (both sides appended); both
  sides kept, the DEC-234 batch first in the log (newest batch first). `git diff` against both
  parents shows no removed line in either file.
- Checks run: `npm run check` on the merge (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge.log`): EXIT=0, core "Tests 1417
  passed (1417)", client "Tests 1799 passed (1799)", "Documentation check passed.". This entry
  was added after that run (docs-only); `prettier --check` and `docs:check` were re-run on it.
- Next step: push; reply on #86.

### 2026-11-09 — Phase 3 / unit facing chevron, merge of fix/minion-stack-followups (PR #85 review fix, DEC-234) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `a049db6d` (the #85 review fix: a chaser
  inside its target's outline holds; `EntityStore.aimPointOf` returns an `AimedAt` tag; DEC-234).
  Conflicts: the `aimPointOf` TSDoc (#85's text, naming `facingPointOf`), the
  `DefaultSystemPipeline` TSDoc (this branch's DEC-192 sentence kept), architecture 02 (#85's
  side: `DefaultSystemPipeline.ts`), 18 (`last-reviewed`), PROGRESS and the decisions log (both
  sides kept; the DEC-234 batch first, newest batch first). `facingPointOf` now reads the
  `'inside'` tag instead of testing the outline itself. Its TSDoc and architecture 04 §3 say an
  inside attacker's aim point is where it stands (DEC-234); 04 no longer says that reach and chase
  measure to the outline edge from inside.
- Fail-first: with the `'inside'` branch of `facingPointOf` turned off, `EntityStore.test.ts`
  "faces the aim point from outside an outline and the centre from inside it (DEC-220 (1))"
  failed with `expected { x: 11, y: 4 } to deeply equal { x: 15, y: +0 }`; restored, green.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge.log`): EXIT=0, core "Tests 1408
  passed (1408)", client "Tests 1806 passed (1806)", "Documentation check passed.". The first run
  failed on Prettier (one doubled blank line from the conflict resolution), fixed before this run.
- Next step: critic on the merge (`git show --remerge-diff`); push; reply on #79.

### 2026-11-10 — Phase 3 / minion-stack follow-ups, critic on the DEC-234 follow-ups; owner confirms DEC-234 — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: `architecture-reviewer` on `9b776ed5..a049db6d`: APPROVE, one should-fix and four
  nits. Should-fix: DEC-234 reads the owner's DEC-220 (1) words, and only he can settle that. He
  confirmed the reading through the question dialog on 2026-11-10 ("Yes, hold inside"); the
  DEC-234 row cites it. Nits applied: `AimedAt` drops `null` and `aimPointOf` returns
  `AimedAt | null`, as the other queries do; 18 §5.2 no longer cites itself; the row cites
  DEC-219 (d). From the critic of the #79 merge: 07's status note says a chase holds inside the
  outlines (DEC-234). Rejected: naming `feat/capture-scoring` next to the DEC-223 citation (a DEC
  ID is stable, and a branch name in a dated record ages).
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-3.log`): EXIT=0, core "Tests 1375
  passed (1375)", client "Tests 1799 passed (1799)", "Documentation check passed.".
- Next step: merge into `feat/out-of-combat-heal` (#86) and `feat/unit-facing-chevron` (#79);
  push; reply on #85, #86 and #79.

### 2026-11-10 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (DEC-234 confirmed) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `ceb79a2e` (the owner confirms DEC-234;
  `AimedAt` drops `null`; 07, 18 and the DEC-234 row edits). Only PROGRESS conflicted: both sides
  kept; `git diff` against both parents shows no removed line.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-2.log`): EXIT=0, core "Tests 1417
  passed (1417)", client "Tests 1799 passed (1799)", "Documentation check passed.".
- Next step: push; reply on #86.

### 2026-11-10 — Phase 3 / unit facing chevron, merge of fix/minion-stack-followups (DEC-234 confirmed) and critic of the merge — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: `architecture-reviewer` on the merge `34165a18`: APPROVE, no blocker
  (`facingPointOf` gives #79's result for every `AimedAt` value; every hunk keeps both sides; its
  mutations turned two tests red). Applied: its should-fix, an `INBOX.md` line under the DEC-226
  answer that DEC-234 already did DEC-226 (2), so the tidy PR builds no helper; its nits, 04 §3
  splits the inside-facing and inside-holding sentences and is re-wrapped to 100 columns. Then
  merged `fix/minion-stack-followups` at `ceb79a2e` (the owner confirms DEC-234; `AimedAt` drops
  `null`; 07, 18 and the DEC-234 row edits). Only PROGRESS conflicted: both sides kept.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-2.log`): EXIT=0, core "Tests 1408
  passed (1408)", client "Tests 1806 passed (1806)", "Documentation check passed.".
- Next step: push; reply on #79.

### 2026-11-10 — Phase 3 / minion-stack follow-ups, merge of phase/3 (#73, main) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: PR #85 showed "conflicting" against `phase/3-sprint-3-work`, so GitHub ran no CI
  on `ceb79a2e`. Merged `origin/phase/3-sprint-3-work` at `8d2404c8` (#73 CodeRabbit config, and
  `main` with #32). Conflicts: architecture 03 and the decisions log (`last-reviewed`; the later
  date kept), the decisions log batches (the DEC-234 batch above phase/3's DEC-224 batch, newest
  batch first) and PROGRESS (both sides kept, phase/3's entries first). `git diff` against both
  parents shows no removed line except the older `last-reviewed` date.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-4.log`): EXIT=0, core "Tests 1379
  passed (1379)", client "Tests 1800 passed (1800)", "Documentation check passed.".
- Next step: merge into #86 and #79; push; reply on #85, #86 and #79 when CI is green.

### 2026-11-10 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (phase/3 with #73 and main) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `2f100e87`, which merges
  `phase/3-sprint-3-work` at `8d2404c8` (#73, `main`). Only the decisions log (this branch's
  DEC-225 to DEC-227 batch above phase/3's DEC-224 batch, newest first) and PROGRESS conflicted;
  both sides kept, and `git diff` against both parents shows no removed line.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-3.log`): EXIT=0, core "Tests
  1421 passed (1421)", client "Tests 1800 passed (1800)", "Documentation check passed.".
- Next step: push; reply on #86 when CI is green.

### 2026-11-10 — Phase 3 / unit facing chevron, merge of fix/minion-stack-followups (phase/3 with #73 and main) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: PR #79 showed "conflicting" against `phase/3-sprint-3-work`, so GitHub ran no CI
  on `e9001c76`. Merged `fix/minion-stack-followups` at `2f100e87`, which merges phase/3 at
  `8d2404c8` (#73, `main`, and #87/#88 before them). Conflicts: architecture 03 (the
  `EntitySnapshot` groups: this branch's `facing` and phase/3's `progression` both kept),
  `INBOX.md` (this branch's chevron items and phase/3's #69 critic item both kept), the decisions
  log (this branch's DEC-225 to DEC-227 batch above phase/3's DEC-224 batch, newest first) and
  PROGRESS (both sides kept). Against #85's side the merge differs only by this branch's own edits
  to 03 (facing as a unit vector, facings lerped). The first check run failed on `tsc -b`: three
  tests of this branch predate phase/3's #88 (`GameState.snapshot` takes the level curves,
  `EntitySnapshot` has `progression`). `DevSpawnHandler.test.ts` and `GameState.test.ts` now pass
  the curves as their neighbouring tests do; `facingChevron.test.ts` gives `progression: null`.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-3.log`): EXIT=0, core "Tests
  1412 passed (1412)", client "Tests 1807 passed (1807)", "Documentation check passed.".
- Next step: push; reply on #79 when CI is green.

### 2026-11-09 — Phase 3 / combat sprint: world health bars (DEC-195) — feat/combat-health-bars — sholtzman + Claude Code

- What was done: a unit's world health bar is hidden from its spawn until the unit takes damage
  or deals damage to a living unit (not a map object or structure), then shows until it dies
  (DEC-195, the owner's brief of 2026-11-09 and his dialog answers). Enemies (camps included)
  fill red, allies green; the player's own Legend has none (the HUD shows it); towers and the
  Stronghold wait for the structure-views task. `game/HealthBarVisibility` reads
  `damage-applied` and `entity-died` through `Simulation.on` (as `SoundView`, 08 §6) and gives
  `EntityLayer` one injected rule, `healthBarOf(entity)` → `'ally' | 'enemy' | null`
  (`views/EntityLayer.types.ts`); the layer draws the bars after all entities, colours by side in
  `entityViews.constants.ts` (`HEALTH_BAR_*`, `TUNE` placeholders). `Match` builds it, observes
  each snapshot and destroys it. `Match.lifecycle.test.ts`: "subscribes to nothing" became
  "subscribes exactly to damage-applied and entity-died and drops each". Docs: DEC-195 row (first
  of the abilities block DEC-195..209, grep of all refs, worktrees, agent-work and handoffs found
  it unused), architecture 08 §8 names the rule's home.
- Tests fail first: commit 1 — break 1 (an attacker counts on any target) 2 red, break 2 (death
  keeps the bar) 1 red, break 3 (layer draws no bars) 2 red. Commit 2 (sides) — break 1 (every
  bar on the enemy side) 2 red, break 2 (player not excluded) 2 red (incl. the whole-match test),
  break 3 (layer ignores the side colour) 1 red; restored 16/16 green.
- Checks run: `npm run check` (log `eternalus-agent-work/combat-health-bars/check-2.log`):
  exit 0, Prettier passed, core `Tests 1298 passed (1298)`, client `Tests 1810 passed (1810)`,
  docs check passed. The first run (`check-1.log`) failed one test: commit 1 left
  `SessionController.endToEnd.test.ts` asserting the match subscribes to nothing; it now asserts
  each of the two subscriptions is dropped exactly once (`[1, 1]`; a break that skips
  `healthBars.destroy()` turns it red).
- Next step: pre-PR gate (architecture-reviewer, /ponytail-review), push, PR into
  `phase/3-sprint-3-work`; then task 2, the HUD aether bar.

### 2026-11-09 — Phase 3 / combat sprint: health bars critic round 1 rework — feat/combat-health-bars — sholtzman + Claude Code

- What was done: architecture-reviewer round 1 said REWORK. Blocker fixed: the player's team was
  derived again from every snapshot, so after the player's Legend died (removed from the
  snapshot) every ally bar turned red; `HealthBarVisibility` now keeps the team from the first
  snapshot that has the player. Clears on `entity-removed` (every removal cause, after the tick's
  last hit) instead of `entity-died`. Better-than-design item 1 built (owner rule 2026-11-09,
  best architectural outcome now): `views/HealthBarView.ts` (+ `.types.ts`, `.constants.ts`)
  draws the bar; `EntityLayer` keeps the after-all-entities pass; `HealthBarRule` port in
  `EntityLayer.types.ts`. Ponytail cut: `views/rectangle.ts` shared with `CapturePointView`
  (its private copy deleted). 08 `paths` and the README row name `HealthBarVisibility.ts`.
  Item 2 (inject a snapshot getter instead of `observe`) not built: `Match` already pushes each
  new snapshot to its collaborators after a step (`bridge.afterTick`, `roofs.playerAt`), and a
  getter needs snapshot-identity caching to avoid a scan per hit.
- Tests fail first: break A (team derived each tick) 1 red; break B (clear on `entity-died`
  only) 2 red; restored 11/11. Client `src/game` 677 passed; `check:quick` passed.
- Checks run: full `npm run check` not yet run on this commit.
- Next step: full check, critic round 2 on this diff, push, PR into `phase/3-sprint-3-work`.

### 2026-11-09 — Phase 3 / combat sprint: health bars critic round 2 — feat/combat-health-bars — sholtzman + Claude Code

- What was done: round-1 nits (commit `918e85d8`): `EntityLayer.test` bar geometry computed from
  `HEALTH_BAR_*`; new `HealthBarView.test.ts` covers the no-health / no-place guard;
  `Match.lifecycle.test.ts` lists which subscription each unsubscribe drops (`dropped`), not a
  count. Then architecture-reviewer round 2 on `743e1fef..918e85d8`: **APPROVE**, no blockers,
  all 8 round-1 findings resolved; BTD-2 rejection upheld. Its nits, all applied: N1 the "late hit"
  test now emits `entity-died`, a hit, then `entity-removed`; N2 `left` → `filled` in
  `HealthBarView`; N3 bar geometry asserts moved to `HealthBarView.test.ts` (`EntityLayer.test`
  keeps order, colour, after-all-units and "centred over its unit"); N4 architecture README
  `last-reviewed` bumped; N5 this entry. Optional future item (not built, no consumer yet): when
  structure bars come (DEC-195 (4)), let each `EntityView` give the bar's anchor so
  `HealthBarView` needs no family branch.
- Tests fail first: guard break (`health` or `transform` check dropped) 1 red each; no-gap break
  1 red (`EntityLayer.test`, then `HealthBarView.test`); destroy dropping one handle twice 1 red
  (the old count assert stayed green); clear on `entity-died` only 3 red (incl. N1's test);
  bar off-centre 2 red; restored, client `src/game` 681 passed.
- Checks run: `npm run check` at `918e85d8` (log `eternalus-agent-work/combat-health-bars/check-3.log`):
  exit 0, core `Tests 1298 passed (1298)`, client `Tests 1814 passed (1814)`, docs check passed.
  Final run after the round-2 nits: see `check-4.log`.
- Next step: push, PR into `phase/3-sprint-3-work`; then task 2, the HUD aether bar (owner
  2026-11-09: bar only, no regen, OQ-56 stays open), stacked on `feat/hud-level-xp`.

### 2026-11-10 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / phase/3 with main (#73, CodeRabbit config) merge — feat/match-scoring — sholtzman + Claude Code

- What: merged `phase/3-sprint-3-work` (`8d2404c8`, phase/3 with main (#73, CodeRabbit config)) into this branch (`221d365d`).
  Conflict: this file (both, in date order). Config and docs only: `git diff --stat 7ddc20e0 221d365d`
  lists only .coderabbit.yaml, INBOX.md, docs/decisions/0018-coderabbit-runs-the-pr-review-skill.md, docs/plan/PROGRESS.md.
- Checks run: `npx prettier --check` on `INBOX.md`, `.coderabbit.yaml`, this file and ADR 0018 →
  "All matched files use Prettier code style!"; `npm run docs:check` → "Documentation check
  passed." The full check of `7ddc20e0` (an entry above) holds for the code.
- Next step: merge this head into GL-5 and GL-15, then GL-5 into GL-16; push all four.

### 2026-11-10 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 with phase/3 after #73 merge — feat/capture-scoring — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`c711f2e0`, GL-4 with phase/3 after #73) into this branch (`0cc3277c`).
  Conflict: this file (both, in date order). Config and docs only: `git diff --stat 6bd828be 0cc3277c`
  lists only .coderabbit.yaml, INBOX.md, docs/decisions/0018-coderabbit-runs-the-pr-review-skill.md, docs/plan/PROGRESS.md.
- Checks run: `npx prettier --check` on `INBOX.md`, `.coderabbit.yaml`, this file and ADR 0018 →
  "All matched files use Prettier code style!"; `npm run docs:check` → "Documentation check
  passed." The full check of `6bd828be` (an entry above) holds for the code.
- Next step: push; PR #95 waits for review.

### 2026-11-10 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 with phase/3 after #73 merge — feat/results-flow — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`c711f2e0`, GL-4 with phase/3 after #73) into this branch (`ca455106`).
  Conflict: this file (both, in date order). Config and docs only: `git diff --stat 392ad70e ca455106`
  lists only .coderabbit.yaml, INBOX.md, docs/decisions/0018-coderabbit-runs-the-pr-review-skill.md, docs/plan/PROGRESS.md.
- Checks run: `npx prettier --check` on `INBOX.md`, `.coderabbit.yaml`, this file and ADR 0018 →
  "All matched files use Prettier code style!"; `npm run docs:check` → "Documentation check
  passed." The full check of `392ad70e` (an entry above) holds for the code.
- Next step: merge this head into GL-16 (`refactor/map-feature-link`); push.

### 2026-11-10 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-5 with phase/3 after #73 merge — refactor/map-feature-link — sholtzman + Claude Code

- What: merged `feat/results-flow` (`9e1f2468`, GL-5 with phase/3 after #73) into this branch (`1337af7e`).
  Conflict: this file (both, in date order). Config and docs only: `git diff --stat 76d04cff 1337af7e`
  lists only .coderabbit.yaml, INBOX.md, docs/decisions/0018-coderabbit-runs-the-pr-review-skill.md, docs/plan/PROGRESS.md.
- Checks run: `npx prettier --check` on `INBOX.md`, `.coderabbit.yaml`, this file and ADR 0018 →
  "All matched files use Prettier code style!"; `npm run docs:check` → "Documentation check
  passed." The full check of `76d04cff` (an entry above) holds for the code.
- Next step: push; the GL-16 PR opens after GL-5 merges (DEC-231).

### 2026-11-10 — Phase 3 / combat sprint: merge phase/3 into the health bars PR (#89) — feat/combat-health-bars — sholtzman + Claude Code

- What was done: #87, #88, #73 and a merge of `main` moved phase/3 to `8d2404c8` and left #89
  conflicting in `PROGRESS.md` and the owner decisions log only. This branch merged `8d2404c8`.
  `PROGRESS.md` keeps phase/3's entries, then this branch's three. The decisions log keeps every
  row: the 2026-11-09 HUD batch (DEC-224) above the 2026-11-09 health bars batch (DEC-195), newest
  number first. #88 made `EntitySnapshot.progression` required, so this branch's two new test
  snapshots (`HealthBarVisibility.test.ts`, `HealthBarView.test.ts`) gain `progression: null`,
  as the other view tests have; `tsc -b` failed on both before.
- Checks run: Prettier on both files passed; `npm run docs:check` passed; full `npm run check`
  exit 0: core `Tests 1302 passed (1302)`, client `Tests 1817 passed (1817)`, `Documentation check
passed.` (`eternalus-agent-work/combat-health-bars/check-5.log`).
- Next step: push, then merge #89 into phase/3 once CI is green.

### 2026-11-11 — Phase 3 / minion-stack follow-ups, merge of phase/3 (#89) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: #89 (world health bars) merged into `phase/3-sprint-3-work` as `c560b578`, so
  PR #85 showed "conflicting" again and GitHub ran no CI on `2f100e87`. Merged
  `origin/phase/3-sprint-3-work` at `c560b578`. One conflict: PROGRESS (both sides kept, this
  branch's entries first). The decisions log merged without a conflict; its batches stay newest
  first (DEC-234, DEC-224, DEC-195).
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-5.log`): EXIT=0, core "Tests 1379
  passed (1379)", client "Tests 1817 passed (1817)", "Documentation check passed.".
- Next step: merge into #86 and #79; push; reply on #85, #86 and #79 when CI is green.

### 2026-11-09 — Phase 3 / combat sprint: live HUD aether bar (DEC-230) — feat/hud-aether-bar — sholtzman + Claude Code

- What was done: owner answers 2026-11-09 (DEC-230): the aether bar only, no regeneration until
  the first ability spends aether (OQ-56 stays open); the design call delegated ("choose the best
  long-term design with the least tech-debt"), so every Legend's `EntitySnapshot` carries an
  `aether` group (`current`, `max`) for every entity with `Aether`, as health and DEC-224's
  `progression` do. `GameState.snapshotOf` fills it; `MatchBridge` copies it into the HUD
  player's `aether` and `maxAether`; the existing `AetherBar`/`ResourceBar` show it. Every
  hand-built `EntitySnapshot` in the tests gains `aether: null`. Docs: DEC-230 batch, 03 §5
  sketch and §12 status, 05 §15 sketch comment and §18 status, 13 §10 status, INBOX HC-F6 status
  line, OQ-56's Decision cell. Branch stacked on `feat/hud-level-xp` (PR #88, `27319382`).
- Tests fail first: break 1 (snapshot leaves `aether` null) 3 red (the caster test, the
  structuredClone test, the Warrior spawn test); break 2 (`current` and `max` swapped) 1 red;
  break 3 (`MatchBridge` leaves aether null) 1 red; restored green.
- Checks run: `check:quick` passed; full `npm run check` in
  `eternalus-agent-work/hud-aether-bar/check-1.log`.
- Next step: critic, ponytail review, push, PR into `phase/3-sprint-3-work` after #88.

### 2026-11-09 — Phase 3 / combat sprint: aether critic's better-than-design items built (DEC-232) — feat/hud-aether-bar — sholtzman + Claude Code

- What was done: the owner's answer to critic round 1's two better-than-design items ("A only if
  there is an assurance that B will be done in the near-future. no tech-debt if possible, when
  possible."); no plan schedules them, so both are built here (DEC-232). (A) 05 §15's
  `PlayerSnapshot` holds only `entityId` and the ability `slots`; the Legend's definition, health,
  aether, level, XP and status effects stay in its `EntitySnapshot` groups and `MatchBridge` joins
  them by id (docs and TSDoc only: core has no `Snapshot.player` yet, and the bridge already
  joins). The XP-ring comments move from 05 §15 to 03 §5's `progression` group. (B)
  `state/EntitySnapshotter.ts` builds each `EntitySnapshot`; `GameState.snapshot()` uses it
  (`GameState.ts` 338 → 286 lines), and 03 §5 names it as the piece `SnapshotSystem` uses. Docs:
  DEC-232 batch, 03 §5 and status, 05 §15 and §18 status, 13 §5 (`hud-state` sketch, slice
  types) and §10 status, INBOX HC-F6 line, `hud.types.ts` and `MatchBridge` TSDoc.
- Correction to the entry above: critic round 1 left OQ-56's Decision cell blank
  (`12-open-questions.md` is back to its base content), so "OQ-56's Decision cell" there is not
  in the branch.
- Tests fail first (`EntitySnapshotter.test.ts`): break 1 (`checkpoints` from the zone, not the
  constructor) 1 red; break 2 (`mapObjectId` key always present) 1 red; break 3 (`area` always
  null) 1 red; restored byte-identical, green. `GameState.test.ts` unchanged and green.
- Checks run: `npm run check` passed (exit 0): Prettier passed, core `Tests 1305 passed (1305)`,
  client `Tests 1801 passed (1801)`, docs check passed
  (`eternalus-agent-work/hud-aether-bar/check-2.log`).
- Critic round 2 (architecture-reviewer, `14c8365d..cb45cd6d`): APPROVE WITH NOTES, no blockers;
  the move is the old behaviour. Fixed: the stale phase-4 plan note (aether and level do not wait
  for `Snapshot.player`), 03 §5 wording (a new group changes `EntitySnapshotter` and the type,
  never `GameState`), forward pointers to DEC-232 in the DEC-224 and DEC-230 rows, the
  `ProgressionSnapshot` citation (03 §5), the `mapObjectId` note in the `EntitySnapshotter` TSDoc,
  this entry's check result. Better-than-design: none (a projector registry and one snapshotter per
  `GameState` were weighed and rejected). Ponytail: one optional cut (a function instead of the
  class, about 8 lines) not applied, because 03 §5 names the class (DEC-232).
- Next step: final check, push, PR after #88.

### 2026-11-09 — Phase 3 / combat sprint: merge phase/3 (#87) into the aether PR (#92) — feat/hud-aether-bar — sholtzman + Claude Code

- What was done: #87 merged into phase/3 (`86b4fc04`) and left #92 conflicting in `PROGRESS.md`
  only. This branch merged `86b4fc04`. It kept phase/3's merge entry and then this branch's two
  aether entries. `INBOX.md` merged cleanly. The merge brings in docs only.
- Checks run: Prettier on `PROGRESS.md` passed; `npm run docs:check` passed; the pre-commit
  `check:quick` passed. CI runs the full `npm run check` on the pushed head.
- Next step: push, then merge #92 into phase/3 once CI is green.

### 2026-11-10 — Phase 3 / combat sprint: merge phase/3 (#73, main) into the aether PR (#92) — feat/hud-aether-bar — sholtzman + Claude Code

- What was done: #73 and a merge of `main` moved phase/3 to `8d2404c8` and left #92 conflicting
  in `PROGRESS.md` only. This branch merged `8d2404c8`. It kept phase/3's two #73 entries and
  then this branch's entries. The merge brings in `.coderabbit.yaml`, the ADR 0018 note and
  `PROGRESS.md` only.
- Checks run: Prettier on `PROGRESS.md` passed; `npm run docs:check` passed; the pre-commit
  `check:quick` runs on commit. CI runs the full `npm run check` on the pushed head.
- Next step: push, then merge #92 into phase/3 once CI is green.

### 2026-11-11 — Game loop plan (Phase 3 sprint 3.5, pulled forward) / GL-4 with GL-5 (#94) merge — feat/capture-scoring — sholtzman + Claude Code

- What: merged `feat/match-scoring` (`7df92530`, GL-4 after #94 merged GL-5 into it) into this
  branch (`87c2b605`); the owner chose to collapse the game-loop stack into GL-4. Conflicts: the
  game-loop plan §7 table (this branch's GL-15 and GL-17 rows, GL-5's GL-3 and GL-16 rows), the
  owner decisions log (DEC-223 batch above DEC-222), this file (date order) and 07's
  `last-reviewed` (the later date). Semantic fix: GL-5's client `matchResultFixtures.ts`
  (`NO_SCORE`) gains GL-15's `TeamStats` fields `capturesHeldTicks` and `checkpointsReached`
  (typecheck failed without them).
- Checks run: `npm run check` on `87c2b605` → Prettier "All matched files use Prettier code
  style!"; core "Test Files 241 passed (241)", "Tests 1394 passed (1394)"; client "Test Files 278
  passed (278)", "Tests 1861 passed (1861)"; build "✓ built in 322ms"; "Documentation check
  passed."; exit 0. Log: `eternalus-agent-work/game-loop-plan/gl15-merge-gl5-check-2026-11-11.log`.
- Next step: push; the owner merges #95 into GL-4, then GL-4 takes phase/3 (#89) once.

### 2026-11-11 — Phase 3 / combat sprint: merge phase/3 (#89) into the aether PR (#92) — feat/hud-aether-bar — sholtzman + Claude Code

- What was done: #89 (world health bars) merged into phase/3 (`c560b578`) and left #92
  conflicting in `PROGRESS.md` only. This branch merged `c560b578` and kept phase/3's entries,
  then this branch's. This branch makes `EntitySnapshot.aether` required (DEC-230), so #89's two
  test snapshots (`HealthBarVisibility.test.ts`, `HealthBarView.test.ts`) gain `aether: null`, as
  the other view tests have; `tsc -b` failed on both before.
- Checks run: full `npm run check` exit 0: core `Tests 1305 passed (1305)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.`
  (`eternalus-agent-work/hud-aether-bar/check-3.log`).
- Next step: push; CodeRabbit re-review after the owner's sign-off comment; merge into phase/3.

### 2026-11-09 — Phase 3 / sprint 3 work: PR A1, zones as guard homes — feat/zone-guard-homes — Aryan Walanj + Claude Code

- Owner decisions for the capture point mini-boss (Aryan Walanj, assigned owner, 2026-11-09):
  1. It never respawns: once per match.
  2. Interim: it spawns 120 s after the countdown ends, a `TUNE` placeholder until the quarter
     mark and the match timeline (reference 04, 07 §7).
  3. Interim: capture keeps today's behaviour, the boss counting as neutral presence and draining
     a held point (no `CaptureSystem` change), until the zone-lock PR (`lockedBy`, 07 §7).
     Decisions 2 and 3 are interim stand-ins, not design changes: reference 04 is not amended and no
     DEC row is added. Both are logged in `INBOX.md`, due before the zone-lock PR.
- What was done (PR A1 only; the boss content is PR A2 on its own branch): `GuardRoster` takes a
  `Structure` or a `Zone` as a home, with home radius 0 for a zone, and a home without `Health`
  counts as standing. `SpawnSystem` counts zones among its homes, so `validate()` checks zone
  plans, and rejects an activation a negative or non-finite time after the countdown.
  `Simulation` spawns zones right after the structures, before the pipeline is built. Guard plans
  take two discriminated unions: `activation` is `{ at: 'match-start' }` or
  `{ at: 'countdown-end', delaySeconds }` (camps use 0), and `respawn` is
  `{ kind: 'each' | 'group', seconds }` or `{ kind: 'never' }`, so `never` needs no respawn time.
  `GuardWithinLeashInvariant` TSDoc, docs 18 §7.1, 07 §6 and the 15 §3 invariant row updated.
- Tests: a zone home's post lands on its `ZoneArea` and off a blocking keep, home radius 0, and
  is filled; a `never` post stays empty and emits no `camp-cleared`; the delayed activation fills
  on tick countdown end + 120 s and not one tick before; the same zone run twice gives the same
  `StateHasher` hash; `SpawnSystem` rejects a zone plan naming an unknown mob and an activation
  delay of -1, `NaN` or `Infinity`.
- Critic (architecture-reviewer, base `86b4fc04`): PASS WITH NOTES, no blockers, 14 findings.
  Owner sign-off: (1) decisions 2 and 3 are interim (above); (2) the second timed-spawn path
  (guard-plan delay beside `MatchTimeline`) and (3) one plan per home, with mates by `homeId`, are
  accepted as interim and logged in `INBOX.md`, with the one-plan-per-home note added to 18 §7.1;
  fixed now: (4) `NaN`/`Infinity` tests, (6) a stale `SpawnSystem` comment, (8) over-long TSDoc
  lines, (12) 18 §7.1 states the posts-on-the-floor rule as content checked by tests and the
  spawn order as an invariant, (10) the discriminated unions above. Deferred: (5) a
  `Simulation`-level zone guard test, as A2's acceptance test. Skipped: (9) a respawn policy
  table. For the PR description and the squash: (7) entity ids of map objects and Legends shift by
  the zone count, so replays recorded before this branch with id-naming commands do not
  reproduce; (13) the TSDoc commit's type; (14) no phase-3 checkbox is ticked (groundwork).
- Checks run: the first `npm run check` failed one test, `Simulation.bots.test.ts` (the director
  and systems must subscribe before the first `entity-spawned`; zones now spawned earlier emitted
  theirs too soon). Fix: zones still spawn before the pipeline, but their `entity-spawned` events
  are emitted after the roster, in the old order. Second `npm run check`: exit 0, Prettier passed,
  core `Tests 1308 passed (1308)`, client `Tests 1800 passed (1800)`, docs check passed.
  After the critic fixes: the first `npm run check` failed at knip (the two new union types were
  exported but unused; now file-local); the next `npm run check`: exit 0, Prettier passed, core
  `Tests 1310 passed (1310)`, client `Tests 1800 passed (1800)`, docs check passed.
- Ponytail (`/ponytail-review` on the branch diff): verdict Ship, no bugs or risks; ponytail: 2
  nice-to-haves applied, net +5 lines (not net 0: the new `GuardRoster.isHome` with its TSDoc and
  import outweighs the two copies it replaces). (1) The `GuardRoster` class TSDoc is rewrapped
  under 100 columns. (2) `GuardRoster.isHome(entity)` is the one structure-or-zone test, used by
  `layOut` and by `SpawnSystem`'s constructor. Checks: the first `npm run check` timed out three
  slow tests (two in `Simulation.flowFields.test.ts` at 120 s and 60 s, one in `replay.test.ts` at
  20 s), with no wrong results; the two files alone passed (11 tests, 105 s). The next
  `npm run check`: exit 0, Prettier passed, core `Tests 1310 passed (1310)`, client
  `Tests 1800 passed (1800)`, docs check passed.
- Next step: open the PR (gate done: critic, ponytail, re-check); PR A2 adds the mini-boss content on
  its own branch, with the `Simulation`-level zone guard test as its acceptance test.

### 2026-11-11 — Phase 3 / sprint 3 work: boss-spec question, merge phase/3 — feat/zone-guard-homes — Aryan Walanj + Claude Code

- What was done: `INBOX.md` gets one question for Sam: does a teammate's boss spec amend
  reference 04 (capture weights mini-boss 5 / big boss 20 instead of the zone lock, a 10-minute
  Eternal respawn, a flag for the killer instead of the Eternal form, 30 s out-of-combat regen
  against balancing.md's 5%/s in zone)? Nothing is built for it, and no Cathedral or middle-boss
  work is started. Merged `origin/phase/3-sprint-3-work` at `1b25f586`; only this file conflicted
  (both sides appended), and both are kept: phase/3's entries, then this branch's. PR #91's
  corner-camp guard plan is not on phase/3, so nothing was converted to the activation shape.
- Checks run: full `npm run check` exit 0 on the merged tree: core `Tests 1313 passed (1313)`,
  client `Tests 1818 passed (1818)`, `Documentation check passed.`
- Next step: Sam answers the boss-spec question; open the PR A1 PR.

### 2026-11-11 — Phase 3 / sprint 3 work: capture point mini-boss (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: the outer capture points get their mini-boss as content on PR A1's zone guard
  homes. `content/mobs/capturePointBoss.ts` (`capture-point-boss`: `heavy-mob`, `guard`
  controller, `leashed-chase`; balancing.md MiniBoss 8,200 HP, 205 per hit every 1.5 s, 500 XP;
  size and speed as the heavy minion, `TUNE`), its own aggro rule
  (`content/ai/aggro/capturePointBoss.ts`, acquisition 10 m = leash less post gap) and a
  `capture-point` guard plan: 1 boss, leash 35 m (the fort court's inscribed circle), post gap
  25 m, activation 120 s after the countdown (`TUNE` placeholder), never respawns. The Cathedral's
  zone (`cathedral-capture-point`) has no plan. Acceptance test (A1 critic finding 5):
  `Simulation.bosses.test.ts`, seeds 1 and 2, no boss the tick before the delay, then exactly one
  neutral boss on each outer capture point's floor and none on the Cathedral's, with
  `TEST_DEBUG_CONFIG` (throws on any invariant) and no non-INFO log record. Doc 07 §13 status
  note. Not built: moves, regeneration, the zone lock, support mobs, capture weights, team-wide
  rewards, the Cathedral boss.
- Error report `logs/errors/2026-11-11T20-29-51-977Z-error-973e7e32.json` (ResizeObserver loop,
  `client.window`, no match, no tick) is not from this branch (A2), which changed only core and docs; the only
  `ResizeObserver` in the client is `ui/components/useFitFontSize.ts`. Not fixed here.
- Checks run: `npm run check` exit 0: core `Tests 1315 passed (1315)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.`
- Next step: pre-PR gate (critic, ponytail, re-check), then the PR into feat/zone-guard-homes or
  phase/3 once A1 merges.

### 2026-11-11 — Phase 3 / sprint 3 work: capture point mini-boss critic fixes (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: pre-PR critic (architecture-reviewer, base `0e8d7956`): pass with notes, no
  blockers. The owner signed off the findings. (1, 3) Doc 18's implementation status note records
  interim (c), the boss on `GuardController` until sprint 3.6's `BossController`; 11 §10 and 04
  §13 point to it; all three `last-reviewed` bumped; `INBOX.md` capture point mini-boss item gains
  (c). (2) Interim (d) kept, as the corner boss (PR #91): the 500 XP goes to the killer alone, the
  boss takes full damage from minions and gives no team buff; recorded in `INBOX.md` and doc 18.
  (5) `Simulation.bosses.test.ts` injects a 2 s activation delay through the new optional
  `SimulationOptions.guardPlans` (passed to `DefaultSystemPipeline` as `hordes.guards`;
  `GUARD_PLANS` when omitted), same checks; it checks only that the shipped plan activates after
  the countdown, not that its delay is above 0 (round 2 finding 1). (6, 7) Logged in `INBOX.md` as better-than-design follow-ups, no code change. (9) The
  ResizeObserver note above now names this branch. (11) The `MARCHING_ONLY` TSDoc names every
  guard-post mob. Skipped by the owner: 4 (engagement test), 8 (rename). 10 goes in the PR
  description.
- Checks run: `npm run check` exit 0: core `Tests 1315 passed (1315)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.` (knip: one configuration hint, no
  error).
- Next step: ponytail review on the branch diff, re-check, then the PR.

### 2026-11-11 — Phase 3 / sprint 3 work: capture point mini-boss critic round 2 fixes (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: critic round 2 (head `78d7b30d`): pass with notes, no blockers. The owner signed
  off the findings. (1) `guardPlans.test.ts` pins that the shipped capture point plan activates a
  delay above 0 after the countdown; the boss test drops its weaker shipped-plan check. (2) The
  `SimulationOptions.guardPlans` TSDoc says it is not recorded in `ReplaySetup` (tests and tools
  only). (3, 4) Long lines re-wrapped in `hordeMatches.ts` and doc 18; doc 18's implementation
  status date bumped to 2026-11-11. (7) The entry above now says what the boss test checks. (8)
  The `GuardPlanSource` alias is logged in `INBOX.md` as a follow-up, no code change. 5, 6 and 9
  go in the PR description.
- Checks run: `npm run check` exit 0: core `Tests 1316 passed (1316)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.` (knip: one configuration hint, no
  error).
- Next step: ponytail review on the branch diff, re-check, then the PR.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss ponytail cut (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: `/ponytail-review` on the branch diff (`0e8d7956...6293059d`): verdict Ship, one
  nice-to-have. Applied: `Simulation.bosses.test.ts` uses its injected `DELAY_SECONDS` directly
  instead of reading it back from the plan it built and asserting it. ponytail: 1 nice-to-have
  applied, -4 lines. Line edits inside one test, no structural change, so no critic re-check.
- Checks run: `npm run check` exit 0: core `Tests 1316 passed (1316)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.` (knip: one configuration hint, no
  error).
- Next step: open the PR into feat/zone-guard-homes (or phase/3 once A1 merges) with the critic
  verdicts, the ponytail cut and this check output.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss quarter-mark spawn and court aggro (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: (2) The `capture-point` guard plan activates 440 s after the countdown ends: the
  default timeline's `quarter-mark` entry (0.25 × `plannedMatchSeconds`, counted from match start,
  tick 13,500) less the 10 s countdown, since guard plan delays count from the countdown's end.
  Reference 04 cited. `content/` may not import `config/`, so the number is written in
  `guardPlans.ts` and `guardPlans.test.ts` derives it from `createDefaultGameConfig` with
  `timelineMarkTick` and `countdownTicks`. `INBOX.md` interim (a) now keeps only the mechanism
  (guard plan delay instead of `MatchTimeline`). (4) The boss's `acquisitionRadius` and
  `visionRadius` go from 10/12 m to 60 m (the 35 m leash plus the 25 m post gap), so it reacts to
  an enemy anywhere in its court, as the corner boss's aggro was widened (PR #91). TUNE markers
  kept. Doc 07 status note updated.
- Checks run: `npm run check` exit 0: core `Tests 1316 passed (1316)`, client
  `Tests 1818 passed (1818)`, `Documentation check passed.`
- Next step: Part B (support guards, 25% minion damage) on `feat/capture-point-boss-guards`.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss footprint (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: `capture-point-boss` `footprintRadius` 0.8 → 1.2 m (TUNE: 1.5× the heavy minion,
  so it reads as a boss; larger sizes stay for the Cathedral boss). Checked the DEC-144 leash
  tolerance rule: one decision walk (2.8 m/s × 10 ticks / 30 = 0.93 m) plus its farthest stance
  (1.2 + 1.25 Sentinel + 1.5 reach = 3.95 m) is 4.88 m, within the shared 5 m tolerance, so the
  `capture-point` plan's `leashTolerance` is unchanged; the `guardPlans.ts` comment now names the
  boss as the tightest case (about 0.1 m of margin). Checked the post clears the keep: the fort
  keep (`MapFortificationBuilder`, size 88) reaches at most about 22.7 m from the anchor, so a post
  25 m out keeps at least 2.3 m from it, more than the 1.2 m radius.
- Checks run: `npm run check` exit 0, ending `Documentation check passed.`
- Next step: merge into `feat/capture-point-boss-guards` and run the boss tests there.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss support mobs and minion damage share — feat/capture-point-boss-guards — Aryan Walanj + Claude Code

- What was done: (1) The `capture-point` guard plan adds the boss's support mobs (reference 04
  "along with high-power enemy and support mobs"): 2 `heavy-guard` + 4 `light-guard`, a count
  reference 04 does not give, borrowed from balancing.md's checkpoint-2 capture point guard set
  (TUNE). They take the plan's posts on the boss's 25 m ring, its activation (the quarter mark)
  and its `never` respawn (respawning guards needs Sam's sign-off); no guard plan shape change.
  `INBOX.md` interim (e) asks the owner to confirm. (2) The quarter-mark spawn (and (4) the
  court-wide aggro) were done on `feat/capture-point-boss` and come in through its merge.
  (3) `combat/BossMinionDamageStep.ts`, the last of the default damage steps: a hit from a horde member on a mob listed in
  `BOSS_MINION_DAMAGE_TAKEN` (`content/mobs/minionModifiers.ts`, `capture-point-boss: 0.25`, TUNE,
  balancing.md) is cut to that share. The corner boss is not on this branch (`feat/bosses-p3`), so
  it is not listed; adding it is one line there. Interim (d) no longer lists the minion damage.
  Tests: `BossMinionDamageStep.test.ts` (the step alone and through the default `DamagePipeline`:
  a minion's 100 takes 25 off the boss, a Legend's 100 takes 100; guards, Legends and attackerless
  hits are untouched); `Simulation.bosses.test.ts` now builds the real map objects and checks,
  seeds 1 and 2, the boss and every support mob on each outer capture point's floor, none on the
  Cathedral's, none inside a blocking footprint (keep, walls, scenery), with every invariant
  (`no-map-object-overlap`, `guard-within-leash`) run each tick. Docs 05 §9, 07 and 18 status notes.
- Checks run: `npm run check` exit 0 on the third run: core `Tests 1318 passed (1318)`,
  client `Tests 1818 passed (1818)`, `Documentation check passed.` The first two runs failed one
  test, `diagnostics/replay.test.ts` "reproduces 10 seeds x 3,000 ticks …"
  (`Test timed out in 20000ms`, 21.7–25.6 s under the full parallel run); alone it takes about
  4 s on this branch and on its base, the four slowest Simulation test files time the same on both (within 3%), and the
  core suite alone passed, so it is a load-dependent timeout, not a regression. Timeout not
  raised; a flaky-timeout follow-up is for the owner.
- Next step: critic and ponytail on the branch, then the PR into feat/capture-point-boss.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss pre-PR gate fixes (PR A2) — feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: applied the pre-PR gate's should-fix and nits for `93f594d0..f4fc910b` (critic
  PASS WITH NOTES, ponytail Ship). (1) `INBOX.md` asks Sam to sign off the boss's 1.2 m
  footprint (kept). (2) The boss aggro comments say its 60 m range covers the court from its
  post; at the court's edge the far side can be out of range. (3) The `TOLERANCE` comment in
  `guardPlans.ts` works the DEC-144 sum per guard and shows the tightest case, the boss at
  4.88 m. (4) `guardPlans.test.ts` checks that the boss's aggro range (through its `aiProfile`)
  is at least the `capture-point` plan's leash radius plus its post gap. Better-than-design
  items (timeline-mark activation, aggro range derived from the plan) are not taken up.
- Checks run: `npm run check:quick` exit 0; `guardPlans.test.ts` `Tests 3 passed (3)`; prettier
  clean. The full `npm run check` runs after the commit, alone, with the result in the chat report.
- Next step: merge into `feat/capture-point-boss-guards`.

### 2026-11-12 — Phase 3 / sprint 3 work: capture point mini-boss support mobs pre-PR gate fixes — feat/capture-point-boss-guards — Aryan Walanj + Claude Code

- What was done: merged `feat/capture-point-boss` (its gate fixes) and applied the pre-PR gate's
  should-fix and nits for `f4fc910b..df8e309e` (critic PASS WITH NOTES, ponytail Ship).
  (1) `BossMinionDamageStep`'s constructor takes the mob ids and throws on an id that is not a
  mob or a share outside (0, 1]; `defaultDamageSteps.ts` passes `MOB_DEFINITIONS.ids`. New
  `content/mobs/minionModifiers.test.ts` checks every `BOSS_MINION_DAMAGE_TAKEN` key is a mob.
  (2) `BossMinionDamageStep.test.ts` derives the expected damage from the content share and
  tests the constructor's rejections. (3) Doc 05 §9 lists the step as an interim stand-in for
  `damageMultipliers` keyed by `damageClass` and splits the run-on list; docs 05, 07 and 18 name
  `minionModifiers.ts` and the `capture-point` plan in `guardPlans.ts` instead of copying the
  share and the support-mob count. (4) This file: the support-mob entry names item (2), its
  indent is fixed, and it now follows the footprint entry. Better-than-design items and a
  long-run determinism test are not taken up.
- Checks run: `npm run check:quick` and the touched tests before the commit; the full
  `npm run check` runs after the commit, alone, with the result in the chat report.
- Next step: open the PRs with the critic verdicts, ponytail results and check output.

### 2026-11-12 — Phase 3 / sprint 3 work: PR #99 review (claudiodh) fixes — feat/capture-point-boss-guards, merged into feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: addressed claudiodh's request-changes review of PR #99. PR #85 is not merged
  into `origin/phase/3-sprint-3-work` (still at `1b25f586`), so F5 (the aggro rule as a
  `GuardAggroRuleDefinition`) is skipped. (F1) The boss's 500 XP (balancing.md MiniBoss row) is
  paid to every Legend of the killer's playable team, each at most what lifts it 2 levels
  (DEC-237, recorded in the decisions log from the owner's words in Sam's PR #91 review):
  `XP_SOURCES.teamKills`, `Progression.xpToReach`, `ProgressionSystem`'s `team-kill` award, and
  `level-matches-xp` checks the killer's team; the boss's own `xpValue` is 0. (F2) The
  quarter-mark activation was already in place (`43c923b1`, `guardPlans.test.ts` derives it).
  (F8) Zone lock: `CaptureSystem` sets `Capturable.lockedBy` from the zone's guard posts
  (`content/zones/zoneLocks.ts`) and a locked zone's progress does not move (reference 04).
  (F4) `Simulation.bossFight.test.ts`: the boss goes for and hits an enemy Legend in its court,
  chases one leaving the court no farther than its leash, locks its zone, and after a real kill
  (warriors attacking it) never respawns while the zone is then captured;
  `CaptureSystem.lock.test.ts` covers the lock itself. (F6) `content/zones/capturePointCourt.ts`
  derives the leash, post gap (now midway between keep corners and walls, about 29 m) and the
  boss's acquisition and vision radii from the fort in `buildingGeometry.ts`, which now holds the
  keep's divisors too. (F7) `Simulation.types.ts` and doc 15 §7 say `guardPlans` is not in
  `ReplaySetup`. (Nit) One `NO_RESPAWN_TICK` sentinel; the group clear checks the plan's kind.
  (F3) Unchanged; `INBOX.md` interim (c) asks Sam to sign off.
- Checks run: `npm run check:quick` exit 0 after the lint fix; `npm run docs:check` passed; the
  touched suites pass (`Tests 328 passed (328)` and the progression, capture and roster suites).
  The full `npm run check` is left to the human.
- Next step: critic and ponytail review; then the human runs `npm run check` and updates the PR.

### 2026-11-12 — Phase 3 / sprint 3 work: PR #99 review fixes, pre-PR gate notes — feat/capture-point-boss-guards, merged into feat/capture-point-boss — Aryan Walanj + Claude Code

- What was done: the critic (PASS WITH NOTES, no blockers) and ponytail (Ship) reviewed
  `e2490797`. Applied: (1) the capped-reward test is named for what it checks, and a new test
  pays the full 500 XP when two levels need more and nothing to a Legend at the level cap; (2) a
  `shortcut:` comment and `INBOX.md` interim (d) record that a boss killed by a hit from a removed
  Legend pays nobody; (3) `INBOX.md` asks Sam and the owner about four better-than-design items
  (the lock read from state instead of 12 §7's listener, one boss traits block, a typed cap, a
  `GuardStore` query); (5) `CAPTURE_POINT_COURT`'s TSDoc sits on the export; (6) the fight test
  derives the boss count from the map's outer zones and has a 120 s timeout; (7) a long TSDoc line
  is rewrapped; (8) a Legend the cap leaves nothing to pay gets no `xp-gained`. Not taken up:
  (4) `LockedZoneOwnerInvariant` stays open (INBOX interim (b), 07 status); (9) a dead `never`
  post's hashed respawn tick changed with the merged sentinel, to mention in the PR. Ponytail's
  two test-only nice-to-haves are skipped.
- Checks run: `npm run check:quick` via the pre-commit hook; `npm run docs:check` passed;
  `ProgressionSystem.test.ts` `Tests 16 passed (16)`, `Simulation.bossFight.test.ts`
  `Tests 3 passed (3)`. The full `npm run check` is left to the human.
- Next step: the human runs `npm run check` and updates PR #99 with the critic verdict, the
  ponytail result and the check output.

### 2026-11-10 — Phase 3 / sprint 3.1 — feat/status-control-immune (sync) — claudiodh + Claude Code

- What was done: answered SamarjitBhogal's 2026-11-07 review on PR #52. Merged
  `phase/3-sprint-3-work`; conflicts in the status catalogue and its test (both sides' ids kept),
  the `last-reviewed` dates of architecture 05 and more-abilities (the later date kept) and this
  file (both sides kept). `veteran` and `rallied`, new on phase/3, get the now-required
  `polarity: 'buff'`, `controlClass: 'none'` and `onExpire: []`: both only raise damage dealt
  (architecture 18), with no control and no follow-up. The catalogue test pins those three fields.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1309 passed (1309)"; client "Tests 1800
  passed (1800)"; "✓ built in 266ms"; "Documentation check passed."
- Next step: CI on both runners; review; squash-merge.

### 2026-11-11 — Phase 3 / sprint 3.1 — feat/status-control-immune (sync) — claudiodh + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` into this branch for PR #52 (SCRUM-228) (it was CONFLICTING after the phase branch moved). Only `docs/plan/PROGRESS.md` conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1312 passed (1312)"; client "Tests 1818 passed (1818)"; "✓ built in 223ms"; "Documentation check passed."
- Next step: CI on both runners; reviewer re-approval; the team merges.

### 2026-11-10 — Phase 3 / sprint 3.1 — feat/object-pool (sync) — claudiodh + Claude Code

- What was done: answered SamarjitBhogal's 2026-11-07 review blocker on PR #51: merged
  `phase/3-sprint-3-work` (base now phase/3). Only `INBOX.md` and this file conflicted (both sides
  appended); every entry from both sides is kept. No feature code changed.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1311 passed (1311)"; client "Tests 1800
  passed (1800)"; "✓ built in 273ms"; "Documentation check passed."
- Next step: CI on both runners; review; squash-merge.

### 2026-11-11 — Phase 3 / sprint 3.1 — feat/object-pool (sync) — claudiodh + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` into this branch for PR #51 (SCRUM-427) (it was CONFLICTING after the phase branch moved). Only `docs/plan/PROGRESS.md` conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1314 passed (1314)"; client "Tests 1818 passed (1818)"; "✓ built in 225ms"; "Documentation check passed."
- Next step: CI on both runners; reviewer re-approval; the team merges.

### 2026-11-12 — Phase 3 / sprint 3.1 — feat/status-control-immune (sync) — SamarjitBhogal + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` into PR #52 (CONFLICTING after #51 merged).
  Only this file conflicted; every entry from both sides is kept, date-ordered. No code changed.
- Checks run: `npm run check` → `EXIT=0` (Node 24.21.0).
- Next step: squash-merge #52 into phase/3.

### 2026-11-12 — Phase 3 / corner camp boss (interim), PR #91 review (Sam) — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (`3dc9e908`) into this branch; only this
  file conflicted (both sides' entries kept); `structureCatalogue.ts` and doc 07 merged cleanly.
  Answered Sam's review of PR #91 where it does not wait on another PR:
  - "PM-approved" wording replaced by DEC-236 citations (`mobs/cornerBoss.ts`, `guardPlans.ts`,
    doc 07); the 300 s respawn cites DEC-12. The DEC-236 row is added (2026-11-13) to the
    decisions log in a new top batch, "Batch 2026-11-10 (PR #91 review: corner camps)", with
    Sam's words, laid out like PR #99's "PR #91 review: boss kill rewards" batch. DEC-237 is not
    added here (PR #99 adds it).
  - B5: new `Simulation.cornerBoss.test.ts` on a taller two-lane map with one corner camp away
    from the lanes: an enemy Legend 15 m inside the ring loses health within 10 s; a Legend just
    past the leash (leash + camp footprint + 1 m) is not chased (the boss stays within 1 m of its
    post for 10 s and the Legend keeps full health); removing the boss fires `camp-cleared` once
    with the camp's id and the boss is back 300 s later, not one tick sooner. Each test was broken
    once and failed: aggro `acquisitionRadius` 26 → 5 (attack test), `GuardController` leash
    check + 100 m (leash test), `respawnSeconds` 300 → 299 and the `camp-cleared` emit removed
    (respawn test); all restored. The team-reward test waits for B2 (#99).
  - S4: dated implementation status notes citing DEC-236 in docs 11 (§10) and 18; the sprint 3.6
    "Bosses" list in `phase-3-minions-hordes-and-ai.md` gains "Corner boss into the `Boss` family".
  - S2: doc 07's note lists the MiniBoss row's 5%/s regeneration and 25% minion damage cut as not
    built. S2/S3/nit: one `INBOX.md` item for Sam with the new `TUNE` values (footprint, reach,
    speed, acceleration, mass, vision), the "Corner Camp Boss" display name, and the PR body's B2 (`refHealth` multiples) and N4.
  - Nit: forest and corner camps spread one `CAMP_BODY` in `structureCatalogue.ts`.
- Waiting on #99 and #85 (not done): Sam's B2 team-wide XP capped at 2 levels (DEC-237, #99) and its
  test; B3 the aggro rule as `GuardAggroRuleDefinition` with `GUARD_LEASH` (#85); B4 the corner
  camp radius in core content (after #85's `GUARD_LEASH`); S5 the tolerance comments (after #85's
  5.5 m tolerance). S1 (acquisition from the real post) goes with B4.
- Checks run: the critic ran `npm run check` on `5c2fda3e` → `EXIT 0` ("Documentation check passed."). The final run on the post-ponytail tree (the test edits after `5c2fda3e`) was stopped by Claude Code for low system memory, so it has no result yet; the three corner boss tests pass, and eslint and Prettier pass on the changed files.
- Next step: Aryan pushes and re-requests review; then B2–B5 leftovers once #85 and #99 merge.

### 2026-11-10 — Phase 3 / sprint 3.1 — feat/duel-server — claudiodh + Claude Code

- What was done: the online 1v1 Duel along ADR 0016 (draft; built ahead of acceptance by
  claudiodh's call, INBOX DEC-36/37 note). Core seats one human per team
  (`Simulation.humanLegendIdOf`) and exports `findUnitAt`, `PLAYABLE_TEAMS`, `isPlayableTeam`.
  New `packages/protocol` (wire messages, `ClientMessageParser`). New `apps/server`: `ws` gateway
  with per-connection `TokenBucket`, total and per-address connection caps (`ClientAddress` reads
  `X-Forwarded-For` only from a loopback peer), heartbeat, `DuelQueue`, `DuelHost`/`DuelMatch`
  stepping core at 30 TPS, `SeatCommands` (intent → move/stop/attack-target while core's `intent`
  is a stub), `StdoutLogger`, graceful shutdown. Client: `game/engine/net/` transport port
  (recipe R25), `game/duel/` (`DuelSession`, `RemoteSimulation`, `RemoteIntentSender`), `Match`
  driven through a `MatchSimulation` seam, "Duel online" menu entry, queue screen, Victory/Defeat
  and "Opponent left" results. `eslint.config.js` gains import-boundary blocks (owner sign-off
  asked in INBOX). New dependencies, approved by claudiodh: `ws` 8.22.2, `@types/ws` 8.18.2.
- Gate: architecture critic → request-changes, no blockers; every should-fix and nit applied
  (stuck queue on an early `match-ended`, results per own team and reason, connection caps and
  heartbeat, import-boundary lint, types moved to `.types.ts`, shutdown, socket closed on end,
  docs). Ponytail: 2 reuse cuts applied (`findUnitAt` and the team list from core).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1314 passed (1314)"; protocol "Tests 18
  passed (18)"; client "Tests 1861 passed (1861)"; server "Tests 49 passed (49)"; "✓ built in
  219ms"; "Documentation check passed." Smoke: two clients through `tailscale serve` (wss) got
  `match-found` with the same seed and ~85 states each.
- Next step: open the PR into `phase/3-sprint-3-work`; the owner accepts or changes ADR 0016 and
  answers the INBOX interim choices.

### 2026-11-11 — Phase 3 / online Duel — feat/duel-server (Copilot review fixes) — claudiodh + Claude Code

- What was done: answered the five Copilot threads on PR #97. Server: a connection refused by the cap now gets an `error` handler, because a bad frame during the closing handshake would otherwise end the process (P1); `WsConnection` terminates a peer that leaves more than 1 MiB unread, since a client that answers pings but never reads would grow the queue (P2); `WsListener.close()` returns a promise and `main.ts` exits only when the WebSocket sockets and the health server are closed (P2). Client: the Duel publishes the seat as the setup team so the objective and structure selectors work (P2); releasing input (pause, focus loss, hidden tab) also sends a neutral intent, since no tick would send it (P2).
- Tests: `WsListener.test.ts` (new; fails with an unhandled error without the handler, 3 of 3 runs), `WsConnection.test.ts` (slow reader), `SessionController.duel.test.ts` (seat team), `createBrowserDuelMatch.test.ts` (neutral intent on pause).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1320 passed (1320)"; protocol "Tests 18 passed (18)"; client "Tests 1883 passed (1883)"; server "Tests 79 passed (79)"; "Documentation check passed."
- Next step: reviewer re-check; the team merges.

### 2026-11-13 — Phase 3 / sync — feat/duel-server (PR #97) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (3dc9e908, after #51 and #52) into this branch because #97 was CONFLICTING. Only `docs/plan/PROGRESS.md` conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1336 passed (1336)"; protocol "Tests 18 passed (18)"; server "Tests 79 passed (79)"; client "Tests 1883 passed (1883)"; "Documentation check passed."
- Next step: reviewer approval; the team merges.

### 2026-11-11 — Phase 3 / sprint 3: interim Legend respawn (BUG-6, SCRUM-439, plan task GL-12) — fix/legend-respawn — Claude Code

- What was done: a dead Legend came back never, so a human Legend's death stalled the match
  (`DeathSystem` removes every dead entity and `Entity.retire` drops its components). New
  `RespawnSystem` (just before `DeathSystem`) queues each dead Legend of a playable team in
  `state.respawns` (new `RespawnQueue`, hashed by `StateHasher` only while non-empty, so the empty
  hash is unchanged) and, after `LEGEND_RESPAWN_SECONDS` (10 s, `content/progression/legendRespawn.ts`,
  `// TUNE:`, DEC-80), rebuilds the same Legend at its team's Stronghold: same id
  (`EntityFactory.createWithId`, the id counter does not move), level, XP (`Progression.restore`)
  and raised caps, full health and aether, same bot controller; it emits `entity-spawned` and the
  new `legend-respawned`. `MatchWorld.strongholdOf` is shared with `Simulation`. The sovereign is
  not a Legend, so it never returns. `TODO(claudiodh)` in `ProgressionSystem` stays (momentum
  timer); structure XP for a Legend dead at that moment ("pay on respawn", DEC-186) is not built.
  No new invariant (the queue's `add` and the store's duplicate-id check already throw).
  Docs: doc 05 section 18 note, `INBOX.md` item with the three open points.
- Checks run: full `npm run check` exit 0: core `Test Files 237 passed (237)` and
  `Tests 1322 passed (1322)`, client `Tests 1818 passed (1818)`, `Documentation check passed.`
- Next step: critic and ponytail gate, then PR into phase/3; claudiodh's momentum-scaling timer
  replaces the fixed delay.

### 2026-11-13 — Phase 3 / sync — fix/legend-respawn (PR #100) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (3dc9e908, after #51 and #52) into this branch because #100 was CONFLICTING. Only `docs/plan/PROGRESS.md` conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1339 passed (1339)"; client "Tests 1818 passed (1818)"; "Documentation check passed."
- Next step: reviewer approval; the team merges.

### 2026-11-13 — Phase 3 / sprint 3: Copilot review fixes — fix/legend-respawn (PR #100) — Claude Code

- What was done: three Copilot comments, all valid. (1) Unit cap: a returning Legend is not counted while it waits, so spawns can fill its slot. Decision (simplest, in `INBOX.md`): a returning Legend ignores the caps, which gate new spawns only; documented on `RespawnSystem`, pinned by a new test (it passes before and after, since it records the behaviour). (2) Client: `PlayerCommands` kept `lastMove` and `attackTargetId` while the rebuilt Legend had no movement or target, so held input stayed idle; it now resets both when the Legend reappears in the snapshot (new test fails without it). (3) The hash test now compares two states at the same tick with the same entities, only the queue differs (fails when the queue is left out of `StateHasher`).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; client "Tests 1819 passed (1819)"; "Documentation check passed."
- Next step: reviewer approval; the team merges.

### 2026-11-13 — Phase 3 — fix/session-e2e-test-isolation — Claude Code

- What was done: fixed a test-order dependency in `apps/client/src/game/SessionController.endToEnd.test.ts`. The "tick throws" test spies on `Simulation.prototype.step`; the config's `restoreMocks` does not undo it, so when it ran before "screen crashed" every tick threw, the match ended as `match-crashed` first, and the screen-crash intent then reported `screen-crashed`. Fix: `afterEach(() => vi.restoreAllMocks())` in that describe. No assertion changed; no production code changed.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1321 passed (1321)"; client "Tests 1818 passed (1818)"; "Documentation check passed."; the file passes alone (3 runs) and in the suite.
- Next step: review; the team merges.

### 2026-11-12 — Phase 3 / combat sprint: bound key actions, part 1 (BUG-5 / SCRUM-438) — fix/bound-key-actions — Claude Code

- What was done: `camera-zoom-in`, `camera-zoom-out` and `toggle-minimap` now work as `MatchHost`
  one-shot actions (DEC-117). Zoom multiplies by `KEY_ZOOM_STEP` (`MatchHost.constants.ts`,
  `TUNE:`) through `MatchViewControls.zoomBy`, the wheel's path and clamp. The minimap key calls
  `MatchViewControls.toggleMiniMap`: `MiniMapView` stops drawing and answering clicks, and the
  `minimap-visibility` event feeds the new `viewSlice` so `MinimapPanel` hides the ring. Not
  persisted. `toggle-perf-overlay` is left out: no overlay exists. Left for the owner
  (`INBOX.md`): `toggle-developer-menu`, `sprint`, `interact`, `turret-*`, and whether to hide
  them from the bindings screen. Note added to `13-game-interface.md` section 10.
- Checks run: full `npm run check` exit 0: core `Tests 1305 passed (1305)`, client
  `Tests 1824 passed (1824)`, `Documentation check passed.`
- Next step: owner answers the INBOX item; the other bound actions follow with their features.

### 2026-11-13 — Phase 3 / sync — fix/bound-key-actions (PR #101) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (3dc9e908, after #51 and #52) into this branch because #101 was CONFLICTING. Only `docs/plan/PROGRESS.md` conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1321 passed (1321)"; client "Tests 1824 passed (1824)"; "Documentation check passed."
- Next step: reviewer approval; the team merges.

### 2026-11-13 — Phase 3 / combat sprint: bound key actions, review fixes (BUG-5 / SCRUM-438) — fix/bound-key-actions (PR #101) — Claude Code

- What was done: answered the four Copilot comments. `Match.start()` now publishes the minimap's
  visibility, so a Match that replaces a hidden one (`attachViewport`) no longer leaves the store
  and its new `MiniMapView` disagreeing. A minimap toggle while paused repaints one frame
  (`Match.render`, no tick), as the loop is stopped. `MiniMapView.test.ts` now covers that a
  hidden minimap draws nothing. Mouse chords for the zoom and minimap actions are not fixed (a
  mouse path beside the canvas gestures is a new input path); recorded in `INBOX.md` as a known
  limit with the decision it needs.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1321 passed (1321)"; client "Tests 1827 passed (1827)"; "✓ built in 248ms"; "Documentation check passed."
- Next step: reviewer approval; the owner answers the INBOX item.

### 2026-11-13 — Phase 3 / combat sprint: developer menu, slice 1 (BUG-4 / SCRUM-437) — feat/developer-menu — Claude Code

- What was done: `DeveloperMenu` (`ui/hud/`) mounts only when `?dev=1` enabled it and F1
  (`toggle-developer-menu`, a `MatchHost` one-shot action, DEC-117) opened it. New bridge pieces:
  the `dev-command` intent, the `developer-menu` event and `developerMenuSlice`. The game side is
  `DeveloperMenuController`, built by `Match`: it publishes the pickers (the lane minions, the map
  structures that sit on a lane), toggles open, and turns each `dev-command` into one
  `Simulation.enqueueCommand` while the menu is enabled. Controls: spawn mobs (`dev-spawn-mobs`
  with team, mob, count, origin) and remove an entity by id (`dev-remove-entity`). Left out
  (`INBOX.md`): the persisted setting, Legends (FR-097), sim mode (FR-099), the other FR-098/110
  controls, refusals shown in the UI, teleport.
- Checks run: full `npm run check` exit 0: core `Tests 1305 passed (1305)`, client
  `Tests 1846 passed (1846)`, `Documentation check passed.`
- Next step: owner answers the `INBOX.md` item; slice 2 adds `dev-spawn-legend` and the toggles.

### 2026-11-13 — Phase 3 / sync — feat/developer-menu (PR #107) — claudiodh + Claude Code

- What was done: merged `fix/bound-key-actions` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #107 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1321 passed (1321);Tests 1846 passed (1846); "Documentation check passed."
- Next step: reviewer approval; the team merges in stack order.

### 2026-11-13 — Phase 3 / combat sprint: developer menu, slice 2: add and remove Legends (BUG-4 / SCRUM-437) — feat/developer-menu-legends — Claude Code

- What was done: core command `dev-spawn-legend { team, definitionId }` (`DevSpawnLegendHandler`,
  registered in `defaultCommandHandlers.ts`): one bot Legend at its team's Stronghold, bound to the
  Rover controller, refused with `unknown-definition`, `not-a-legend`, `no-stronghold` or
  `cap-exceeded` (`maxLegendsPerTeam`, and the Unit cap). `LegendSpawner` (entities/) is the one Legend check and spawn, shared with `Simulation.spawnRoster`; the Rover controller is passed to the handler by `Simulation`, so `commands/` imports no content. `MatchWorld.strongholdOf` is the one
  Stronghold lookup, now also used by `Simulation.spawnRoster`. Removing a bot Legend reuses
  `dev-remove-entity` (cause `dev-removed`, not FR-105's `developer-menu`: `INBOX.md`). The
  `DeveloperMenu` has an Add Legend section (class picker from the display catalogue's selectable
  classes, the team picker now shared with the mob section, one `dev-spawn-legend` per press).
  Left out (`INBOX.md`): the human Legend and sim mode, a controller picker, other spawn points,
  refusals shown in the UI.
- Checks run: full `npm run check` exit 0: core `Tests 1331 passed (1331)`, client `Tests 1849 passed (1849)`, `Documentation check passed.`
- Next step: slice 3 (`dev-set-controller`, sim mode) after the owner answers the `INBOX.md` item.

### 2026-11-13 — Phase 3 / combat sprint: developer menu, slice 3: sim mode (BUG-4 / SCRUM-437) — feat/developer-menu-sim-mode — Claude Code

- What was done: core `dev-set-controller { entityId, controllerId }` (`DevSetControllerHandler`,
  replaces the `unsupported` route): `human` detaches the Legend's AI binding and brain and seats
  it as the human's (the old human becomes a Rover bot); the Rover's id binds the Rover (on the
  human's Legend: no human). Refused `unknown-entity`, `not-a-legend`, `unknown-controller`.
  `MatchRecord.reseatHuman` is the guarded second writer of `humanLegendId`. Client: the menu has a
  Sim mode section (Remove human, Take control by Legend id); `Match` reads the human Legend from
  each snapshot, so a match with none keeps running (camera idle, HUD player block hidden). Left
  out (`INBOX.md`): spectate UI, controller picker, CLI runner, a verdict in `Simulation`.
- Checks run: full `npm run check` exit 0: core `Tests 1341 passed (1341)`, client `Tests 1852 passed (1852)`, `Documentation check passed.`
- Next step: owner answers the `INBOX.md` item; the remaining FR-098/110 controls.

## 2026-11-13 — Merge feat/developer-menu-legends into sim mode (PR #112)

- Done: merged the Legends slice and the Duel seat model (ADR 0016) into sim mode. `MatchRecord.reseatHuman` now moves the `playerTeam` seat in the per-team seat map; `Match.playerId` reads the Duel's own Legend (`deps.remote`) first, else the snapshot's human, and passes it to the health bars.
- Decision: `dev-set-controller` is refused with `not-supported` when the other team has a human seated (a Duel), with a test. Sim mode stays solo.
- Checks run: full `npm run check` exit 0: core `Tests 1357 passed (1357)`, protocol `18`, client `Tests 1920 passed (1920)`, server `79`, `Documentation check passed.`

### 2026-11-13 — Phase 3 / dependencies — chore/deps-vite-vitest — claudiodh + Claude Code

- What was done: bumped `vite` 8.3.1 → 8.3.8 (`apps/client`, `apps/server`) and `vitest` and `@vitest/coverage-v8` 5.0.2 → 5.1.0 (`apps/client`, `apps/server`, `packages/core`, `packages/protocol`), both non-major, exact versions, installed per workspace with `npm install -D --save-exact` so `package-lock.json` was regenerated by npm (never edited by hand). The lockfile's other changes are only those packages' own dependencies (rolldown 1.2.11 → 1.2.19, postcss, source-map-js 1.2.1 → 1.2.2, tinybench, chai, magic-string, std-env, nanoid, tinyrainbow and their platform bindings). Nothing else was touched: not `eslint`, `typescript-eslint` or `minimatch`, whose suggested audit fixes are downgrades.
- Audit (`npm audit --json`, phase/3 at `9e2516cf`): before 16 findings (13 moderate, 3 high, none critical); after 11 (10 moderate, 1 high, none critical). Cleared: `vite` (high), `source-map-js` (high), `vitest`, `@vitest/mocker` and `@vitest/coverage-v8` (moderate). Remaining: `zod` (high, transitive through tooling) and the `eslint` / `typescript-eslint` / `minimatch` family (moderate).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1336 passed (1336)"; protocol "Tests 18 passed (18)"; client "Tests 1883 passed (1883)"; server "Tests 79 passed (79)"; "Documentation check passed."
- Next step: reviewers approve and merge; the eslint family and `zod` stay open in `INBOX.md`.

### 2026-11-13 — Phase 3 — docs/inbox-audit-and-bugs — Claude Code

- What was done: added three items at the top of "Decisions needed from Sam" in `INBOX.md`: the
  dependency audit (17 findings: 14 moderate, 3 high, none critical; Dependabot alerts unreadable),
  BUG-2 (SCRUM-435, interior walls at 2,000 HP) and BUG-3 (SCRUM-436, minions and obstacles, a
  design change request against DEC-193). Docs only; no code changed.
- Checks run: `npm run docs:check`, `npm run format:check`, then `npm run check` → `EXIT=0`: core "Tests 1321 passed (1321)"; client "Tests 1818 passed (1818)"; "✓ built in 523ms"; "Documentation check passed."
- Next step: Sam answers inline; the agent schedules the upgrade PR and the BUG-2/BUG-3 changes.

### 2026-11-06 — Phase 3 / minion plan MVP gaps — docs/minion-plan-mvp-gaps — SamarjitBhogal + Claude Code

- What was done: audited `phase/3-sprint-3-work` and the open pull requests against the MVP scope
  for the minion system. Minion plan: new §1.2 (the gaps before the MVP, each with who builds it,
  its blocker and the next action); new phase M10 (zone level-up, designed in 07 §7 but scheduled
  nowhere); M6's pull request split into M6 (camps, merged) and M6b (checkpoint defenders, after PR #64); §3
  drops the built "straight-line bots" row and points the Rover and strength-by-distance rows at
  what now unblocks them. `INBOX.md`: one item (zone level-up numbers and OQ-47, the M6 defender
  sign-off, and pushing the unpushed follow-up branches). Stacked on `docs/playtest-rulings`
  (PR #75), which edits the same plan.
- Checks run: `npm run check` passed (format, no-js, lint, typecheck, knip, coverage, build,
  docs:check): core `Tests  1079 passed (1079)`, client `Tests  1754 passed (1754)`,
  `Documentation check passed.` Critic (`architecture-reviewer`): approve, 0 blockers; its three
  minor items and four nits are applied.
- Next step: the owner answers the `INBOX.md` item; M6b and M10 start when PR #64 merges; the
  unit-cap performance check can start now.

### 2026-11-12 — Phase 3 / minion plan MVP gaps (review round) — docs/minion-plan-mvp-gaps — SamarjitBhogal + Claude Code

- What was done: answered claudiodh's review of PR #81. Merged `phase/3-sprint-3-work` (conflicts
  in `INBOX.md` and this file; both sides kept, this branch's entries last). The 2026-11-06 entry
  above is superseded where it says M6b and M10 wait for PR #64 and that the follow-up branches
  are not on `origin`: #64 merged on 2026-11-08, and the branches are PRs #85 and #86 (#83 is the
  perf check). Minion plan §1.2, §3 and the phase table now say so; the push request is dropped;
  the INBOX item is split into three questions; the "Minion M6" item no longer says #64 is open.
  CodeRabbit: the M10 row no longer states the ownership-event handler, same-tick removal and
  DEC-168 superseding 07 §7 as settled; they are INBOX question (1) (c). Merged phase/3 again
  (#52; PROGRESS only).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code style!";
  core "Tests 1314 passed (1314)"; client "Tests 1818 passed (1818)"; "✓ built in 322ms";
  "Documentation check passed."
- Next step: the owner answers the three INBOX items; M6b starts on the defenders sign-off.

### 2026-11-13 — Phase 3 / sync — docs/minion-plan-mvp-gaps (PR #81) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`9e2516cf`, with #97) into PR #81, which was
  CONFLICTING again. Only this file conflicted; both sides kept, this branch's entries last.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1336 passed (1336)"; protocol "Tests 18 passed (18)"; client "Tests 1883
  passed (1883)"; server "Tests 79 passed (79)"; "Documentation check passed."
- Next step: review and merge; then sync the stacked drafts #82, #83 and #84.

### 2026-11-13 — Phase 3 / A\* search area (DEC-243) — refactor/astar-search-area — Sam Holtzman + Claude Code

- What was done: one A\* search is capped by an area of ground, not a count of cells (critic
  BTD1 on PR #98; the owner's "A: follow-up branch now", split from #98 by DEC-242).
  `GameConfig.map.pathMaxSearchArea` (m², default 150000 = 6000 cells of 5 m) replaces
  `pathMaxExpansions`; `AStarLimits.maxSearchArea` replaces `maxExpansions`, and
  `AStarPathfinder` turns it into cells of its own grid once, at construction.
  `validateGameConfig` refuses an area that is not finite or is under one nav cell. The golden
  replay `wanderSeed7` carries the equal area (header notes it; config is not hashed). Docs: 03
  §10 table, 10 §9, 11 §6, DEC-243.
- Red-first: a fixed 5 m cell area in the pathfinder turned the new 2.5 m route test red; the
  validator without the one-cell rule, without the finite check, or with `>` for `>=` turned one
  validation case red each; the factory passing area 0 and the fixture holding 0 turned the
  factory and golden replay tests red. Each restored green
  (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/red-first.md`).
- Checks run: `npm run check` (Node 24.21.0) on a421db26 plus these docs → `EXIT=0`: "All matched
  files use Prettier code style!"; core "Tests 1340 passed (1340)"; protocol "Tests 18 passed
  (18)"; client "Tests 1883 passed (1883)"; server "Tests 79 passed (79)"; "Documentation check
  passed." (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-1.log`).
- Next step: critic and ponytail on the branch; then a PR into `phase/3-sprint-3-work`. When it
  merges and #98 takes phase/3, #98 drops its 24000 and renames its callers of
  `pathMaxExpansions`/`maxExpansions`.

### 2026-11-14 — Phase 3 / A\* search area: pre-PR gate — refactor/astar-search-area — sholtzman + Claude Code

- What was done: the pre-PR gate (ADR 0010). Critic (architecture-reviewer) on
  `76d1007d..0581a90e`: approve, 0 blockers. Fixed in `c8e7ed3d`: the "Safe:" comment on the
  validator's cast, the `MapConfig` TSDoc (the area fixes the reach, not the cost), the DEC-243
  batch clause. Its better-than-design item (`pathSnapCells` is counted in cells too) is an INBOX
  item for the tidy PR (DEC-218), not built. Its nit N3 (a string case for the validator) is
  rejected: the typed case table refuses a string. Ponytail: nothing to cut
  (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/ponytail-review-r1.md`). The
  subject of `0581a90e` ("docs: ...") has no scope; it is not the tip, and a rebase is not
  allowed here, so it stays.
- Checks run: full `npm run check` on `c8e7ed3d`, before this entry (log
  `eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-2.log`): EXIT=0, "All
  matched files use Prettier code style!", core "Tests 1340 passed (1340)", protocol "Tests 18
  passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed.".
- Next step: push; PR against `phase/3-sprint-3-work` (head `76d1007d`). When it merges and #98
  takes phase/3, #98 drops its 24000 and renames its callers of
  `pathMaxExpansions`/`maxExpansions`.

### 2026-11-13 — Phase 3 / corner camp boss (interim), PR #91 re-review (claudiodh) — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (`76d1007d`); only this file conflicted,
  both sides kept. B4 + S1: the corner camp's ring is core content, `CORNER_CAMP_RING`
  (`content/structures/cornerCampRing.ts`, after `capturePointCourt.ts` on
  `feat/capture-point-boss`): radius 22.5 m (the 45 m ring the client drew); the guard plan's
  leash (21.5 m) and post gap, the aggro rule's acquisition and leash radius and the boss's vision
  derive from it. Acquisition and vision go 26 → 25.5 m (ring + the post's 3 m off the centre,
  no longer rounded up). Core exports `CORNER_CAMP_RING` (public API change); `Match` injects the
  ring size into `MapView` (`featureSizes`), since views only `import type` from core;
  `Simulation.mapObjects.test.ts` reads the same value. S-1: the leash test asserts the intruder
  stands inside the boss's acquisition radius from its post. Doc 07's note updated.
- Not done here: B2 (team XP, DEC-237) waits for #99 to merge first and then uses its
  `XP_SOURCES.teamKills`; B3 (#85 types) left as is.
- Note: the merged lockfile lacks the client's `@eternalus/protocol` entry (`npm install` adds it);
  left untouched here for upstream to fix.
- Pre-PR gate: the architecture-reviewer critic approved (no blockers); its better-than-design
  item (the ring radius on the map feature instead of an export plus `featureSizes`; one shared
  camp post gap) is in `INBOX.md`. Ponytail review: ship, no cuts.
- Checks run: `npm run check:quick` passed on the merge; the touched core tests (6 files, 28 tests)
  and client tests (`MapView`, `Match`: 27 tests) pass. `npm run check` not run (Aryan runs it).
- Next step: Aryan runs `npm run check`, pushes and re-requests review; B2 after #99.

### 2026-11-09 — Phase 3 / bug tracker — docs/bug-tracker — SamarjitBhogal + Claude Code

- What was done: added the bug tracker (now `docs/plan/bugs.md`), the bug overview linked to the Jira epic
  SCRUM-433 (Epic 11 – Bugs). Logged BUG-1 to BUG-7 as Tasks SCRUM-434 to SCRUM-440, each
  checked against the spec and decisions first: unit health bars missing; interior walls on
  wall-segment health; minions not attacking props (a design change request, DEC-193); developer
  menu missing (FR-096 to FR-099); bound key actions with no handler; no Legend respawn
  (FR-051); structure health bars (open, deferred to the structure-views task, DEC-195 (4)).
- Checks run: superseded by the 2026-11-12 entry below (the first local run failed on Node 22).
- Next step: see the 2026-11-12 entry.

### 2026-11-12 — Phase 3 / bug tracker (review round) — docs/bug-tracker — SamarjitBhogal + Claude Code

- What was done: answered the PR #96 reviews (swholtzman, claudiodh, CodeRabbit) and the pre-PR
  critic. Merged `phase/3-sprint-3-work` twice (PROGRESS only; both sides kept). Moved the
  tracker to `docs/plan/bugs.md`. BUG-7 is open, deferred to Phase 2 sprint 2.8 (DEC-195 (4));
  no owner ruling said structures have no health. BUG-1 fixed by #89. BUG-4, BUG-5 and BUG-6 name
  the plan items that schedule them. BUG-2 and BUG-3 got `INBOX.md` questions. How to add a
  bug: name the plan item, Jira status first, a Jira status mapping.
- Pre-PR gate: critic (`architecture-reviewer`) request-changes with 2 blockers (this file's
  stale entry, a new conflict) and should-fix rows; all applied except B1 (a `Scheduled`
  status), which is the owner's call. Ponytail: two cuts applied (a repeated rule, a duplicate
  key note).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1321 passed (1321)"; client "Tests 1818 passed (1818)"; "✓ built in
  314ms"; "Documentation check passed."
- Next step: reviewers re-review; the owner answers the BUG-2 and BUG-3 INBOX items.

### 2026-11-14 — Phase 3 / bug tracker (owner answers) — docs/bug-tracker — sholtzman + Claude Code

- What was done: recorded the owner's answers to PR #96 as DEC-247 (BUG-2), DEC-248 (BUG-3,
  amends DEC-193) and DEC-249 (critic B1, a `Scheduled` status); ticked the two `INBOX.md` items.
  `bugs.md`: BUG-4, BUG-6 and BUG-7 are `Scheduled`; BUG-2 and BUG-3 cite their rulings; BUG-4,
  BUG-5 and BUG-6 name the open fix PRs (#100, #101, #107, #109, #112); BUG-5's sprint note names
  the Sentinel's Wrecking Run.
- Pre-PR gate: critic (`architecture-reviewer`) and ponytail on this change; see the PR comment.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1336 passed (1336)"; protocol "Tests 18 passed (18)"; client "Tests 1883
  passed (1883)"; server "Tests 79 passed (79)"; "Documentation check passed."
- Next step: merge PR #96. PR #110 drops or ticks its BUG-2/BUG-3 INBOX questions (answered by
  DEC-247/248). The open fix PRs update their rows. BUG-2 and BUG-3 need a plan item.

### 2026-11-14 — Phase 3 / A\* search area: merge phase/3 (#96) — refactor/astar-search-area — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` `a99c3129` (it adds only the #96 bug tracker, docs only). This file, `INBOX.md` and the owner decisions log (the DEC-247 to DEC-249 batch sits above the DEC-243 batch) conflicted;
  both sides are kept. No code change.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-merge-phase3.log`): core "Tests 1340 passed (1340)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-11 — Phase 3 / minion follow-ups: merge phase/3 (#92) and the CodeRabbit fixes — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged phase/3 `1b25f586` (#89, #92). Fixes from the CodeRabbit review of
  `2f100e87`: `StuckSystem` judges a new target's first gap to that target, not to the old
  waypoint; `camp-cleared` names no killer when the killer's team cannot be read (it left the
  store); two test casts removed (`MinionController.test.ts`, `GuardRoster.test.ts`); 10 §8 says
  `CollisionSystem` runs before `PathingSystem`, as the pipeline and §9 do; the 07 status note
  cites DEC-219 (d) for the fort ruins. Both behaviour tests failed before their fix.
- Rejected: `op` validation in `loadStatusEffects` (the `'mul' | 'add'` union already rejects
  other values in typed content).
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-6.log`).
- Next step: push; owner sign-off comment (DEC-234, `AimedAt`); merge the new head into #86, #79.

### 2026-11-12 — Phase 3 / minion follow-ups: the last two test casts — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: the review of 2026-11-12 names two more `as string[]` casts in
  `GuardRoster.test.ts` (lines 71 and 83). Both now narrow with a throw, like line 186.
- Rejected again: `op` validation in `loadStatusEffects`. The modifier type allows only `'mul'`
  and `'add'`, so the check can never be true (`no-unnecessary-condition` fails the lint), and a
  test for it needs a cast.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-7.log`).
- Next step: push; merge the new head into #86 and #79.

### 2026-11-12 — Phase 3 / minion follow-ups: merge phase/3 (#51, #52) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: phase/3 moved to `3dc9e908` (#51 object pool, #52 status polarity and control
  class) and left this PR conflicting. Merged it. `rallied.ts` keeps #52's `polarity` and
  `controlClass` and this branch's DEC-165 comment. PROGRESS: both sides kept.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-8.log`).
- Next step: push; merge the new head into #86 and #79.

### 2026-11-13 — Phase 3 / minion follow-ups: merge phase/3 (#97) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: phase/3 moved to `9e2516cf` (#97 duel server) before the `3dc9e908` merge was
  pushed, and the PR conflicted again. Merged it. Only PROGRESS conflicted; both sides kept. The
  `rallied.ts` conflict was resolved in the merge before this one (#52's `polarity` and
  `controlClass`, this branch's DEC-165 comment).
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-9.log`).
- Next step: push; merge the new head into #86 and #79.

### 2026-11-13 — Phase 3 / minion follow-ups: merge phase/3 (#81) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: phase/3 moved to `76d1007d` (#81 minion plan MVP gaps, docs only) while the
  `9e2516cf` merge was checked. Merged it. PROGRESS and `minion-system-plan.md` conflicted. The
  plan keeps #81's text with this branch's three edits on top: camps spawn "when the match
  countdown ends (DEC-167)", camps are inert "until the match countdown ends", and the stand-in
  row "A bot's last leg to a structure goes straight at it" stays removed. For the checkpoint
  defenders row and `last-reviewed`, #81's newer wording is kept.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-10.log`).
- Next step: push; merge the new head into #86 and #79.

### 2026-11-13 — Phase 3 / PR #98 split: the geometry helpers — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: split from PR #98 by DEC-242; PR base is `fix/minion-stack-followups` (#85).
  `map/fortInWorld.ts` (`fortInWorld`, byte-identical to #98 without its nav-cell check) now
  serves `map/zoneArea.ts`; `utils/geometry.isPointInRect` serves `PathingSystem.isInsideFort`
  and `doesPolygonOverlapRect`; new `doRectsOverlap` (critic BTD4) serves `MapSceneryBuilder` and
  `StaticCollisionIndex.query`. No rule changes; the capture-zone court is bit-identical at the
  default world size and within one unit in the last place of a float at other sizes (critic
  finding 1). DEC-244. INBOX H1 notes the part built.
- Red-first: one deliberate break per helper turned its tests red, then restored green
  (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/red-first.md`).
- Checks run: full `npm run check` on the tree before the critic's fixes (log
  `eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-3.log`): EXIT=0, core
  "Tests 1388 passed (1388)", client "Tests 1818 passed (1818)", "Documentation check passed.".
  Two earlier runs (`check-1.log`, `check-2.log`) failed on test timeouts only, while several
  worktrees ran checks at once. The run after the fixes and the merge of #85 is in the next entry.
- Next step: PR into #85; `assertFortWallsResolve` and `assertLaneFortsApart` stay on #98.

### 2026-11-13 — Phase 3 / geometry helpers: pre-PR gate and merge of #85 — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: the pre-PR gate (ADR 0010). Critic (architecture-reviewer) on the tree over
  `c09507f6`: approve, 0 blockers. Fixed before the commits `d21feb88` and `314f80eb`:
  `PathingSystem.isInsideFort` passes its point on and builds no object per fort; the DEC-244
  row and the entry above say what is bit-identical and what is within one unit in the last
  place; the decisions log's `last-reviewed`. Its two better-than-design items (the ring boxes
  in `MapSceneryBuilder`; one `fortWall(side)`) are one INBOX item for the tidy PR (DEC-218), not
  built. Ponytail: nothing to cut
  (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/ponytail-review-r1.md`).
  Then this branch merged #85's `2e8df5bc` (phase/3 `76d1007d` with #97 and #81); one conflict,
  in this file, both sides kept.
- Checks run: full `npm run check` with the fixes and the merge in place, before this entry (log
  `eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-4.log`): EXIT=0, core
  "Tests 1419 passed (1419)", protocol "Tests 18 passed (18)", client "Tests 1883 passed
  (1883)", server "Tests 79 passed (79)", "Documentation check passed.".

### 2026-11-13 — Phase 3 / gate reach — feat/gate-reach — sholtzman + Claude Code

- What was done: split from PR #98 (`feat/tower-ruins-and-routes`) by the owner's ruling DEC-242
  (row on #98). The PR base is `fix/minion-stack-followups` (#85), as #98's. It builds DEC-217
  (16) and (17), whose rows are on phase/3: a gate's definition has `hasMapFootprint`, so reach to
  a gate is measured to its polygon, and `hasFortBox` keeps a gate's box out of the chase rule's
  fort boxes. Cherry-picked from #98's `af76b908`; the conflict in
  `DefaultSystemPipeline.test.ts` was resolved with #98's version of the gate test, without its
  ruin parts. Architecture 07 and 18 carry the gate text only.
- Red-first: dropping `hasMapFootprint` from the gate definition turned 2 tests in
  `Simulation.mapObjects.test.ts` red (gate Footprint count; melee reach at a gate). Counting every
  structure as a fort box turned the gate case of the fort-boxes test in
  `DefaultSystemPipeline.test.ts` red (`red-first.md`).
- Checks run: see `eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-1.log`.
- Next step: push; PR against `fix/minion-stack-followups`.

### 2026-11-13 — Phase 3 / gate reach: pre-PR gate and merge of #85 — feat/gate-reach — sholtzman + Claude Code

- What was done: the pre-PR gate (ADR 0010). Critic (architecture-reviewer) on
  `c09507f6..f3ccc334`: approve, 0 blockers. Fixed in `edab6521`: the `Footprint` and
  `EntityStore.outlineOf` TSDoc name the gate; the fort-box test title covers both rows. Its two
  better-than-design items (one field for `hasMapFootprint` and `hasFortBox`; the fort-box fact
  recorded where the `Footprint` is made) are one INBOX item for the tidy PR (DEC-218), not built.
  Ponytail: nothing to cut
  (`eternalus-agent-work/tower-ruins-and-routes/gate-reach/ponytail-review-r1.md`). Then this
  branch merged #85's `2e8df5bc` (phase/3 `76d1007d` with #97 and #81); one conflict, in this
  file, both sides kept.
- Checks run: full `npm run check` with the merge in place, before this entry (log
  `eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-3.log`): EXIT=0, core "Tests
  1417 passed (1417)", protocol "Tests 18 passed (18)", client "Tests 1883 passed (1883)",
  server "Tests 79 passed (79)", "Documentation check passed.".
- Next step: push; PR against `fix/minion-stack-followups` (#85, head `2e8df5bc`).

### 2026-11-10 — Phase 3 / tower ruins, critic round 2 rework (DEC-239) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: the rest of the critic r2 items. SF2: the DEC-235 row names the capture-point
  zones (commit `1639a2a7`'s subject says "heal zones" too). SF3/D1: the generator checks every
  pair of lane tower forts on the map in world units after placement (`assertLaneFortsApart`),
  the per-lane gap check goes, the on-lane check stays; new tests for neighbouring lanes (3200x900,
  7 lanes, 1 + 9 towers) and a band past the lane end. D4: `utils/geometry.isPointInRect`. n2 and
  ponytail cut 4: `FortWall` options object. n4, n5 (`DefaultSystemPipelineOptions.ruinWall`
  from `Simulation`, throws when missing), n8 (`systems` TSDoc). Ponytail cuts 2 and 5. Docs: 06 §3,
  decisions log (DEC-239 row), INBOX (DEC-227 correction, H1 note, DEC-235 pointer, DEC-239 entry).
  Red-first breaks: `eternalus-agent-work/tower-ruins-and-routes/red-first-r2.md`.
- Checks run: `npm run check:quick` on every commit (pre-commit hook); core tests from
  `packages/core` pass. Full `npm run check` not yet run.
- Next step: `npm run check`; critic r3 (last loop); ponytail; PR. Bot A\* finding (below) waits
  on the owner: on 2.5 m cells `pathMaxExpansions` 6000 fails bot routes of about 470 m.

### 2026-11-10 — Phase 3 / tower ruins, bot A\* search cap (DEC-240) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: the owner chose option A for the bot A\* finding (question dialog, DEC-240):
  `GameConfig.map.pathMaxExpansions` goes from 6000 to 24000, so on 2.5 m cells one search covers
  the area 6000 covered on 5 m cells. New test in `map/AStarPathfinder.test.ts`: a route of about
  560 m between two lane tower forts on a generated map with its map objects; red at 6000 and
  12000, green at 24000 (`eternalus-agent-work/tower-ruins-and-routes/red-first-r2.md`). Docs:
  decisions log (DEC-240 batch), INBOX (answered entry; bot path cache request), 03 (source
  column). The first full `npm run check` on the r2 rework failed at `prettier --check` on the
  decisions log: this branch's DEC-239 and DEC-235 edits left two table headers unpadded
  (the file is clean on `a35da809` and on #85's head). Fixed with `prettier --write` on that file
  (8 header and separator lines).
- Checks run: see the next entry or the PR description.
- Next step: `npm run check`; critic r3 (last loop); ponytail; PR.

### 2026-11-10 — Phase 3 / tower ruins, critic round 3 and ponytail r3 (pre-PR gate) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: critic round 3 (last loop; `eternalus-agent-work/tower-ruins-and-routes/critic-r3.md`)
  on `a35da809..9b22c8c7`: APPROVE, no blockers. Fixed in `17d5478f`: SF1 (placement keeps towers
  of one kind a fort box's diagonal apart; towers of different kinds on one lane only must not
  overlap; DEC-239 row and `laneStructures` TSDoc), N2 (`MatchGrid.test` builds its own map),
  N3 (`MatchWorld.matchGrid`), N4 (DEC-240 "follows DEC-227 (Q-A)", 470 m), N5 (touch comment).
  Better-than-design BTD1, BTD3 to BTD5: one INBOX item for a follow-up branch; BTD2 added to the
  bot path cache request. Ponytail r3 (`ponytail-review-r3.md`): one cut (BTD3), not applied (it
  deletes a test; waits in INBOX). The `npm run check` of `9b22c8c7` passed (log
  `check-dec240.log`: EXIT 0, core 1442 tests, client 1800 tests, "Documentation check passed.").
- Checks run: `npm run check` on `17d5478f` with this entry in place (log
  `eternalus-agent-work/tower-ruins-and-routes/check-r3-final.log`): EXIT 0, core "Test Files
  244 passed (244)", "Tests 1442 passed (1442)", client "Tests 1800 passed (1800)",
  "Documentation check passed.".
- Next step: push and open the PR on `fix/minion-stack-followups` (#85, head `2f100e87`).

### 2026-11-11 — Phase 3 / tower ruins: merge #85's round 4 head — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: PR #85 (`fix/minion-stack-followups`, this branch's PR base) moved from
  `2f100e87` to `65c4d436` (merge of phase/3 `1b25f586` with #89 and #92, the CodeRabbit fixes).
  This branch merged `65c4d436`. Four conflicts, all in docs. `PROGRESS.md` and the decisions log
  keep both sides, the base's first; the log's batches stay newest number first (DEC-232, DEC-230,
  then DEC-225 to DEC-227). 07 §status keeps this branch's tower paragraph: #85's interim note
  ("the ruins ... are built on a later branch (DEC-219 (d))") names this branch, which builds them.
  10's `last-reviewed` takes 2026-11-11.
- Checks run: full `npm run check` with this entry in place, merge not yet committed (log
  `eternalus-agent-work/tower-ruins-and-routes/check-merge85-r4.log`): EXIT=0, core "Tests 1447
  passed (1447)", client "Tests 1818 passed (1818)", "Documentation check passed.".
- Next step: push and open the PR on `fix/minion-stack-followups` (#85, head `65c4d436`).

### 2026-11-13 — Phase 3 / tower ruins: PR #98 review response — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: claudiodh requested changes on PR #98 (2026-11-13). This branch merged #85's
  `c09507f6` (`65482701`). The owner asked for a critique of the DEC-239 generator rules
  (`eternalus-agent-work/tower-ruins-and-routes/critic-dec239-rules-2026-11-13.md`): all four are
  within the design. Its one nit is fixed in `fa7808ce`: towers of one kind are spaced by the fort
  box diagonal, `hypot(width, height)`, not `max(width, height) * sqrt(2)` (DEC-227). The owner
  ruled "Split it" (DEC-242, written here): gate reach, the A\* search cap and the geometry
  helpers move to `feat/gate-reach`, `refactor/astar-search-area` and
  `refactor/fort-geometry-helpers`.
- Red-first: "spaces a widened band by the fort box diagonal" failed (1 failed) before the fix.
- Checks run: full `npm run check` on `fa7808ce` (log
  `eternalus-agent-work/tower-ruins-and-routes/check-hypot-fa7808ce.log`): EXIT=0, core "Tests
  1448 passed (1448)", client "Tests 1818 passed (1818)", "Documentation check passed.".
- Next step: the owner's call on the DEC-239 rules (DEC-246), the reply on #98, the BTD3 and BTD5
  branch (DEC-245), and the merge of #85's next head.

### 2026-11-13 — Phase 3 / tower ruins: merge #85's phase/3 head — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: PR #85 (`fix/minion-stack-followups`, this branch's PR base) moved to `2e8df5bc`
  (phase/3 `76d1007d` with #97, the duel server, and #81). This branch merged it. Two conflicts.
  This file keeps both sides, the base's first. `Simulation.ts`: #97 builds the walkability grid
  in `map/MatchPathfinderFactory` with the stamping rule this branch replaced by `MatchGrid`. The
  factory now builds through `MatchGrid.build` and returns `matchGrid` beside `grid` and `paths`;
  `Simulation` uses the factory. So the match and the server's scripted player
  (`apps/server/src/bots/BotNavigatorSource.ts`) read the same ground, courts included. The
  server's copy is built once: it does not reopen a dead tower's ruins.
- Red-first: "stamps a lane tower inside its fort as court ground, as the match does" failed
  (1 failed, 3 passed) with the factory passing no map objects to `MatchGrid.build`
  (`eternalus-agent-work/tower-ruins-and-routes/red-first-r2.md`).
- Checks run: full `npm run check` with the merge in place, before this entry (log
  `eternalus-agent-work/tower-ruins-and-routes/check-merge85-r6.log`): EXIT=0, core "Tests 1480
  passed (1480)", protocol "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server
  "Tests 79 passed (79)", "Documentation check passed.".
- Next step: push; the owner's call on the DEC-239 rules (DEC-246) and the reply on #98.

### 2026-11-14 — Phase 3 / tower ruins: the owner confirms the DEC-239 rules (DEC-246) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: the owner confirmed the four DEC-239 generator rules in the question dialog
  ("Confirm"), after the critique of 2026-11-13 found them within the design. New batch and row
  DEC-246 in the decisions log; a dated line under the INBOX answer. DEC-239's row is not
  changed. The owner also answered "Build now" for the layout band rules on the widened bands:
  that goes on the BTD3 and BTD5 branch (DEC-245). Answers verbatim:
  `eternalus-agent-work/tower-ruins-and-routes/OWNER-ANSWERS-2026-11-14.md`. Docs only.
- Checks run: `npx prettier --check` on the three files and `npm run docs:check`: "All matched
  files use Prettier code style!", "Documentation check passed.". No code changed since the full
  `npm run check` in the entry above (EXIT=0).
- Next step: push (`push-98.sh`); post the reply on #98; build the BTD3 and BTD5 branch with the
  band rules (DEC-245).

### 2026-11-14 — Phase 3 / tower ruins: follow-ups BTD3, BTD5 and the band rules (DEC-245) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: built off `feat/tower-ruins-and-routes` (PR #98), three commits. (BTD3)
  `DefaultSystemPipelineOptions.ruinWall` is required; the run-time throw is gone, and so is the
  one test that asserted only that throw ("refuses a match with map objects but no ruinWall"):
  the type check replaces it (this removal is why the item waited for the owner: "A: follow-up
  branch now", DEC-245). Nine test call sites pass `ruinWall`. No other test was weakened or
  deleted. (BTD5) `MatchGrid` keeps its `definition`; `MatchWorld` takes only the grid. (Band
  rules, "Build now") `map/laneBandRules.ts` holds the one rule set (each band inside [0, 1];
  spawner band ahead of buff band); `validateMapLayout` and `laneTowerSpecs` both use it, the
  latter on the widened bands, with a message naming the cause, lane, tower counts and world
  size. `assertTowersOnLane` is removed. Refused on the default world: 3 lanes, 1 spawner and 6
  buff towers. The "neighbouring lanes" fort test moved to 9 lanes, 1 spawner, 4 buff towers
  (same assertion): its old config now breaks the band rule first. Docs: 03 and 06 each had one
  sentence made false and fixed (06 §3 placement refusal list; 03 `MatchWorld`), `last-reviewed`
  bumped; decisions log batch and DEC-245; INBOX item ticked with a dated answer line.
- Red-first: `eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/red-first.md`
  (typecheck red at 9 call sites; copied definition turns 2 tests red; rule off turns 2 red;
  spawner-ahead rule off turns 2 red).
- Checks run: full `npm run check` (log `.../tower-ruins-followups/check-1.log`): EXIT=0, core
  "Tests 1485 passed (1485)", protocol "Tests 18 passed (18)", client "Tests 1883 passed
  (1883)", server "Tests 79 passed (79)", "Documentation check passed.". Critic and ponytail
  not run (pre-PR gate is for the session that opens the PR).
- Next step: critic and ponytail on this branch, then the PR after #98.
- Correction, 2026-11-14 (critic r1, appended, not an edit): this entry and the DEC-245 row first
  said the 3-lane, 1 spawner, 6 buff config on the default world was "refused only later, as
  forts over each other". False: it generates at `f3f649db`. The band rules were also checked on
  the widened band edges, which can be empty ground, so 406 configs that generated at base were
  refused. Fixed in the next entry.

### 2026-11-14 — Phase 3 / tower ruins: critic round 1 on the follow-ups — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: critic r1 (REQUEST CHANGES, 2 blockers; `eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/critic-r1.md`).
  (B1) `laneTowerSpecs` now runs `brokenLaneBandRules` on the ground the towers occupy (first to
  last tower of each kind; the configured band for a kind with none), so the rules mean: every
  tower on the lane, and the first SpawnerTower ahead of the last BuffTower. Placement
  (`towerBand`, `bandPositions`) is unchanged. (B2, N1) the false "refused only later" text is
  corrected in the DEC-245 row, the test comment and architecture 06 §3; the neighbouring-lane
  test is called "the same kind of assertion". (S1, ponytail 1 and 3) the rule array is typed,
  `half` is computed only when a band widens. (N2) "keeps the definition it was built from" moved
  from the 03 status note to 06 §6. Not built: one shared `Band` type (INBOX item for the tidy PR,
  DEC-218); a getter for `MatchWorld.definition` (rejected, the field stays).
- Probe (`.../tower-ruins-followups/probe/`, seed 1234, 4800 configs: 2 grounds x 5 worlds x
  lanes 1/3/5/7/9 x spawn 1-6 x buff 1-16): accepted at `f3f649db` 922, at the new HEAD 922;
  accepted at base and refused now 0; refused at base and accepted now 0. The new message fires
  on 2280 configs, all refused at base too (696 as forts over each other, 1584 as off the lane):
  it is a clearer message, not a new refusal. Default world, 3 lanes: 1/6 generates, 1/10 is
  refused with the new message.
- Red-first: `.../tower-ruins-followups/red-first.md` section 4.
- Checks run: full `npm run check` (log `.../check-2.log`, run with only the docs and this entry
  uncommitted): EXIT=0, core "Tests 1486 passed (1486)", protocol "Tests 18 passed (18)", client
  "Tests 1883 passed (1883)", server "Tests 79 passed (79)", "Documentation check passed.".
- Next step: critic r2 on the changed lines, then the PR after #98.

### 2026-11-14 — Phase 3 / tower-ruins follow-ups: critic round 2 — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: critic round 2 (architecture-reviewer) on `22dfd48d..48c5d74f`: request changes,
  2 blockers. (1) A kind with no tower used its configured band, so 108 probed configs that
  generate on `f3f649db` were refused (for example the default world, 3 lanes, 0 SpawnerTowers
  and 8 BuffTowers). Now a kind with no tower has no band, and `brokenLaneBandRules` skips a rule
  about a missing band (`LaneBands` in `map/laneBandRules.ts`). (2) The DEC-245 row and a test
  comment said the neighbouring-lane fort test had to move; with the rule on tower positions its
  old config gives the old error again. The test is restored exactly as on `f3f649db`. Also: the
  row's title says "placed towers", not "widened bands"; `laneTowerSpecs` computes the two
  position lists first (no dead fallback). Rejected nit: the message names `laneBands.*`; one
  rule set has one message, and the text before it says the placed towers broke it. The
  correction line above (2026-11-14, under the first entry of this branch) said the
  neighbouring-lane test moved: it did not, in the end.
- Red-first: "generates a lane with no SpawnerTower" and "applies the order rule only when both
  bands are given" failed (2 failed, 77 passed) on `48c5d74f`'s code
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/red-first.md`, section 5).
- Probe: the critic's two scripts (copied to
  `eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/probe/`), base `f3f649db`
  against this tree. Counts 0 to 16 with one kind at 0: 1584 configs, 654 accepted at both, 0
  changed either way, 0 hash differences. Counts 1 to 6 by 1 to 16: 4800 configs, 1156 accepted
  at both, 0 changed either way, 0 hash differences.
- Checks run: full `npm run check` on this tree, before the commit (log
  `eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/check-3.log`): EXIT=0, core
  "Tests 1488 passed (1488)", protocol "Tests 18 passed (18)", client "Tests 1883 passed
  (1883)", server "Tests 79 passed (79)", "Documentation check passed.". This line was added
  after the run; prettier and `docs:check` pass on it.
- Next step: critic round 3 (the last) on this delta; then push and a PR on
  `feat/tower-ruins-and-routes`.

### 2026-11-14 — Phase 3 / tower-ruins follow-ups: pre-PR gate passed — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: critic round 3 (architecture-reviewer) on `48c5d74f..c982e3a0`: approve, 0
  blockers; both round-2 blockers fixed, the rejected message nit accepted. Its own probes, base
  `f3f649db` against `c982e3a0` (three scripts, 11298 configs, seeds 1, 42, 1234 and 987654):
  no config changes between accepted and refused, and no output differs. Ponytail
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/ponytail-review-r1.md`):
  cuts 1 and 3 applied in `f98af117`; cut 2 (a getter for `MatchWorld.definition`) rejected, a
  readonly field beside `grid` is as short. The round-2 fix changed lines, not structure.
  Critic reports: `critic-r1.md`, `critic-r2-r3.md` in the same folder.
- Checks run: the full `npm run check` of the entry above covers the code (`check-3.log`,
  EXIT=0); the commits after it change docs only. `npx prettier --check` and `npm run
docs:check` pass on this entry.
- Next step: push after `feat/tower-ruins-and-routes` (`f3f649db`) is on origin; PR against it.

### 2026-11-14 — Phase 3 / minion follow-ups: merge phase/3 (#96) — fix/minion-stack-followups — sholtzman + Claude Code

- What was done: merged phase/3 `a99c3129` (#96 bug tracker, docs only). This file and the
  owner decisions log conflicted; both sides are kept (the log has the DEC-247 to DEC-249 batch
  above the DEC-234 batch, no DEC number is used twice). No code change.
- Checks run: full `npm run check` exit 0 before this entry was added
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-85-11.log`): core "Tests 1415 passed
  (1415)", protocol "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79
  passed (79)", "Documentation check passed."; then `prettier --check` and `npm run docs:check`
  on this file.
- Next step: push; merge the new head into #86, #79, #98, #119 and #120.

### 2026-11-14 — Phase 3 / geometry helpers: merge #85's #96 head — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` `2129a73e` (PR #85; it adds only the
  merge of phase/3 `a99c3129`, the #96 bug tracker, docs only). This file, `INBOX.md` and the owner decisions log (the DEC-247 to DEC-249 batch sits above the DEC-244 batch) conflicted; both sides are
  kept. No code change.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-merge85-2.log`): core "Tests 1419 passed (1419)", protocol

### 2026-11-14 — Phase 3 / gate reach: merge #85's #96 head — feat/gate-reach — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` `2129a73e` (PR #85; it adds only the
  merge of phase/3 `a99c3129`, the #96 bug tracker, docs only). This file and `INBOX.md` conflicted; both sides are
  kept. No code change.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-merge85-2.log`): core "Tests 1417 passed (1417)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-14 — Phase 3 / tower ruins: merge #85's #96 head — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` `2129a73e` (PR #85; it adds only the
  merge of phase/3 `a99c3129`, the #96 bug tracker, docs only). This file and the owner decisions log (the DEC-247 to DEC-249 batch sits between the DEC-246 and the DEC-242 batch, by date) conflicted; both sides are
  kept. No code change.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge85-r7.log`): core "Tests 1480 passed (1480)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-14 — Phase 3 / tower-ruins follow-ups: merge #98's #96 head — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` `16c7fe2d` (PR #98) (it adds only the #96 bug tracker, docs only). This file and `INBOX.md` conflicted;
  both sides are kept. No code change.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/check-merge98.log`): core "Tests 1488 passed (1488)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-11 — Phase 3 / out-of-combat healing, merge of fix/minion-stack-followups (phase/3 with #89) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `f08d0a39`, which merges
  `phase/3-sprint-3-work` at `c560b578` (#89, world health bars). Only PROGRESS conflicted; both
  sides kept. The decisions log merged without a conflict; its batches stay newest first
  (DEC-234, DEC-225 to DEC-227, DEC-224, DEC-195).
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-4.log`): EXIT=0, core "Tests
  1421 passed (1421)", client "Tests 1817 passed (1817)", "Documentation check passed.".
- Next step: push; tell the reviewer on #86 the head moved when CI is green.

### 2026-11-11 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (phase/3 with #92) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `65c4d436`, which merges phase/3
  `1b25f586` (#92) and fixes the CodeRabbit findings on #85. PROGRESS and the decisions log
  conflicted; both sides kept, batches newest first (DEC-234, DEC-232, DEC-230, DEC-225 to
  DEC-227, DEC-224). No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-5.log`).
- Next step: push; owner sign-off comment (DEC-225 to DEC-227); merge after #85.

### 2026-11-12 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (c09507f6) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `c09507f6` (the last two test casts in
  `GuardRoster.test.ts`). Only PROGRESS conflicted; both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-6.log`).
- Next step: push; merge after #85.

### 2026-11-12 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (phase/3 with #51, #52) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`18c50e9d`), which
  merges phase/3 at `3dc9e908` (#51 object pool, #52 status polarity and control class). Only
  PROGRESS conflicted; both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-7.log`).
- Next step: push; merge after #85.

### 2026-11-13 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (phase/3 with #97) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`9c7194d0`), which
  merges phase/3 at `9e2516cf` (#97 duel server). Only PROGRESS conflicted; both sides kept. No
  code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-8.log`).
- Next step: push; merge after #85.

### 2026-11-13 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (phase/3 with #81) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2e8df5bc`), which
  merges phase/3 at `76d1007d` (#81 minion plan MVP gaps, docs only). PROGRESS and
  `minion-system-plan.md` conflicted. The plan keeps the merged text; this branch's one edit
  stays on top: the stand-in row "Nothing heals a retreated bot" is removed, as the row itself
  asks ("remove this row when it merges"). No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-9.log`).
- Next step: push; merge after #85.

### 2026-11-14 — Phase 3 / out-of-combat healing: merge of fix/minion-stack-followups (phase/3 with #96) — feat/out-of-combat-heal — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2129a73e`), which
  merges phase/3 at `a99c3129` (#96 bug tracker, docs only). Only this file conflicted; both
  sides are kept. No code change.
- Checks run: full `npm run check` exit 0 before this entry was added
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-86-merge-10.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: push; merge after #85.

### 2026-11-11 — Phase 3 / unit facing chevron, merge of fix/minion-stack-followups (phase/3 with #89) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: #89 (world health bars) merged into `phase/3-sprint-3-work` as `c560b578`, so PR
  #79 showed "conflicting" again and GitHub ran no CI on `f09b8099`. Merged
  `fix/minion-stack-followups` at `f08d0a39`, which merges `phase/3-sprint-3-work` at `c560b578`.
  Conflicts: architecture 08 §8 (this branch's facing interpolation text kept, #89's health bar
  bullet after it) and PROGRESS (both sides kept). #89 merged first, so this merge gives #89's test
  literals the `facing` that this branch makes required (`HealthBarView.test.ts`,
  `HealthBarVisibility.test.ts`, one in `EntityLayer.test.ts`), and this branch's two facing tests
  in `EntityLayer.test.ts` pass #89's third constructor argument (`() => null`, no health bars, as
  the tests beside them do); `tsc -b` failed on all of them before.
- Checks run: `npm run check` with this entry in place (log
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-4.log`): EXIT=0, core "Tests
  1412 passed (1412)", client "Tests 1824 passed (1824)", "Documentation check passed.".
- Next step: push; tell the reviewer on #79 the head moved when CI is green.

### 2026-11-11 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (phase/3 with #92) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `65c4d436`, which merges phase/3
  `1b25f586` (#92) and fixes the CodeRabbit findings on #85. #92 moved snapshot building out
  of `GameState` (DEC-232), so the `facing` field now sits in `EntitySnapshotter`; 03 §5
  lists `facing` and `aether`. `facingChevron.test.ts` gains `aether: null` (`tsc -b`
  failed before). PROGRESS and the decisions log: both sides kept, batches newest first.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-5.log`).
- Next step: push; owner sign-off comment (DEC-225 to DEC-227, DEC-226 Q-I); merge after #86.

### 2026-11-12 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (c09507f6) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `fix/minion-stack-followups` at `c09507f6` (the last two test casts in
  `GuardRoster.test.ts`). Only PROGRESS conflicted; both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-6.log`).
- Next step: push; merge after #85.

### 2026-11-12 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (phase/3 with #51, #52) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`18c50e9d`), which
  merges phase/3 at `3dc9e908` (#51 object pool, #52 status polarity and control class). Only
  PROGRESS conflicted; both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-7.log`).
- Next step: push; merge after #85.

### 2026-11-13 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (phase/3 with #97) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`9c7194d0`), which
  merges phase/3 at `9e2516cf` (#97 duel server). Only PROGRESS conflicted; both sides kept. One
  code fix: #97's `apps/server/src/match/SeatCommands.test.ts` builds an `EntitySnapshot` with no
  `facing`, the field this branch adds, so the typecheck failed (TS2741,
  `check-79-merge-8.run1-tsc-fail.log`); the fixture now gives a facing.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-8.log`).
- Next step: push; merge after #85.

### 2026-11-13 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (phase/3 with #81) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2e8df5bc`), which
  merges phase/3 at `76d1007d` (#81 minion plan MVP gaps, docs only). Only PROGRESS conflicted;
  both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-9.log`).
- Next step: push; merge after #85.

### 2026-11-14 — Phase 3 / unit facing chevron: the two review nits on start facing — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: the owner asked for both optional nits of SamarjitBhogal's approval (review of
  2026-11-14). (1) `MatchWorld.startFacing` now returns the `facing` part of a `Placement`
  (empty when there is none), so the three spawn sites (`Simulation.spawnSlot`, `SpawnSystem`,
  `DevSpawnHandler`) spread it and the repeated `...(facing !== undefined && { facing })` is
  gone. Not moved into `EntityFactory`: the factory builds structures and guards too and does
  not know the match world, so a default there would reach spawns that must not get this
  facing. (2) The enemy team comes from `opponentOf` and `isPlayableTeam`
  (`teams/playableTeams`, DEC-171 (C1)) instead of a second `'light'`/`'dark'` test. No behaviour
  change. The existing tests cover all three sites: with the result inverted on purpose, 7 tests
  failed (`MatchWorld`, `SpawnSystem`, `DevSpawnHandler`, `Simulation.bots`, `Simulation.human`).
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-10.log`).
- Next step: push; merge after #85.

### 2026-11-14 — Phase 3 / unit facing chevron: merge of fix/minion-stack-followups (phase/3 with #96) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2129a73e`), which
  merges phase/3 at `a99c3129` (#96 bug tracker, docs only). This file and `INBOX.md`
  conflicted; both sides are kept (#96's BUG-2 and BUG-3 items first, then this branch's two
  chevron items). No code change.
- Checks run: full `npm run check` exit 0 before this entry was added
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-11.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: push; merge after #85 and #86.

### 2026-11-14 — Phase 3 / unit facing chevron: merge of phase/3 (#85, #86) — feat/unit-facing-chevron — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `88f5afd8` (#85 minion stack follow-ups and
  #86 out-of-combat healing merged). Three files conflicted. `04-entity-architecture.md`: both
  sides kept, `last-reviewed` 2026-11-09. `DefaultSystemPipeline.ts`: only the TSDoc conflicted;
  it keeps both sentences (healing after combat, DEC-188; combat after movement, DEC-192). This
  file: rebuilt from phase/3's copy plus the entries only this branch has. No code change.
- Checks run: full `npm run check` exit 0 before this entry was added (core 249 files / 1490
  tests, client 286 / 1890, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-79-merge-12.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: push; merge.

### 2026-11-13 — Phase 3 / GL-4 with GL-5 and GL-15, sync with the Duel — feat/match-scoring (PR #93) — sholtzman + Claude Code

- What was done: PR #95 (GL-15) merged into this branch, so PR #93 now carries GL-4, GL-5 and
  GL-15 (owner decision of 2026-11-11). Merged `phase/3-sprint-3-work` up to `76d1007d` (#89,
  #92, #97 online Duel, #51, #52, #81). The Duel's results join the GL-5 flow (owner-work
  precedence; #97's results screen was an interim one): the bus event `duel-ended` carries the
  Duel's outcome in place of #97's `match-result`; `selectMatchVerdict` reads the match result or
  the Duel's outcome; `ResultsScreen` keeps the GL-5 layout, names an opponent who left and offers
  a rematch only after a local match; the Duel `Match` takes the match observer.
  `ui/screens/resultVerdict.ts` is not kept (its only user was #97's screen; each branch is
  covered by the `ResultsScreen` tests). Critic findings fixed: `ResultsState` ignores
  `start-match` when `SessionContext.canRepeatMatchSetup()` is false (before, a Duel that ended
  while loading made `repeatMatchSetup` throw); new tests for the Duel cases of
  `selectMatchVerdict`, a Duel loop crash reaching the observer, and an opponent leaving over a
  winning verdict, each seen red against a broken production line first. Review findings of
  claudiodh fixed: the `Scoring.pending` comment and the named long comment lines. Doc 13
  (game interface): the event list has `duel-ended`; §2 has the `menu → match-loading` and
  `match-loading → results` edges; §3 and §10 name the Duel's way into results.
- Checks run: `npm run check` → `EXIT=0` on `114fab64` with this entry and the INBOX item in the
  tree: core "Tests 1428 passed (1428)"; protocol "Tests 18 passed (18)"; client "Tests 1957
  passed (1957)"; server "Tests 79 passed (79)"; "Documentation check passed.". Critic (`architecture-reviewer`) on the Duel merge:
  approve, 0 blockers, 0 major; its minors M2 to M5 and nits N1, N3, N4 are applied. Critic on
  that fix delta: approve, 0 blockers, 0 major; its three minors (`repeatMatchSetup` throws without
  a repeatable setup, the `match` row's lost-connection exit, the rematch rule held twice, which
  is INBOX HC-Q57 (4)) and its nits are applied or in HC-Q57. N2 and the better-than-design items
  of both critics wait for the owner (INBOX HC-Q57).
- Next step: the owner answers the open items (the `scoreBook` field, the event name, INBOX
  HC-Q57); claudiodh re-reviews PR #93; then GL-16 merges the new phase branch.

### 2026-11-14 — Phase 3 / GL-4, the Duel in the results flow (INBOX HC-Q57) — feat/match-scoring (PR #93) — sholtzman + Claude Code

- What changed: the owner's answers to INBOX HC-Q57 (DEC-250). Built, after a critic passed
  items (1) to (4): `MatchEnding` in `@eternalus/protocol` is the one type of the server's
  `match-ended` message, `DuelSession`'s `ended` handler and the bus event `duel-ended` (the
  client's `DuelOutcome` and `DuelResult` are gone); the match setup has a `mode` (`'local'` or
  `'duel'`); the session publishes a Duel's setup at its first snapshot, before `match-loading`,
  and `prepareWorld` has one path; `canRepeatSetup` (`bridge/matchSetupRules.ts`) is the one
  rematch rule; `selectMatchVerdict` gives no verdict for a Duel the other player left and takes
  the team from the setup only; `ResultsScreen` reads the new `selectResultsView`. One visible
  change: a Duel that ends while loading now shows its results in the seat's team theme, as a
  Duel that ended in the match does. Also a test from the #89 merge review, not part of HC-Q57:
  `Match.healthBars.test.ts` covers a hit on the first tick (the constructor's `observe` call).
  Scheduled, not built: the match-mode strategy (HC-S7), the Duel's run-on and the loss for a
  player who leaves (with the Duel's own win rules, DEC-36). Docs: architecture 13 §2, §3, §5,
  §10 and 02 (the bridge may import protocol types; `matchSetupRules.ts`).
- Fail-first: each new test was seen red against a broken production line; the list is in
  `eternalus-agent-work/game-loop-plan/gl4-duel-btd-breaks.md` (16 breaks).
- Critics on the delta (`7c372d74..`): `architecture-reviewer` approve, 0 blockers, should-fix S1
  to S3 and nits N1 to N7 applied (N4 in part: the selector keeps the name `selectDuelOutcome`),
  N8 to INBOX; correctness: no bug, its findings 1 to 7 applied; ponytail: findings 3 (the test
  cast) applied through the correctness critic's cast-free form, 1, 2, 4, 5, 6 rejected (the
  rematch case tests the selector's wiring; HC-Q57 (4) asks for the rule in `bridge/` as
  `selectionRules.ts` is; the spawn block belongs to a merged test; the union and the two
  `opponent-left` checks are separate concerns).
- Checks run: `npm run check` → `EXIT=0` on `9c441d7a` (the branch with `phase/3-sprint-3-work`
  merged up to `a99c3129`, #96): core "Tests 1428 passed (1428)"; protocol "Tests 18 passed (18)";
  client "Tests 1972 passed (1972)"; server "Tests 79 passed (79)"; "Documentation check passed.".
  After it, one test title in `ResultsState.test.ts` was reworded (round-2 critic, the only
  finding) and that file re-run: passed. Round-2 critic on the fixes, the records and the merge:
  pass.
- Next step: the owner runs the push script; claudiodh re-reviews PR #93; then GL-16.

### 2026-11-14 — Phase 3 / GL-4: merge phase/3 (#85, #86) — feat/match-scoring (PR #93) — sholtzman + Claude Code

- What was done: phase/3 moved to `88f5afd8` (#85 minion follow-ups, #86 out-of-combat heal) and
  left PR #93 conflicting. Merged it. `Simulation.spawnStructures` takes phase/3's form (the
  structure catalogue as a parameter, a footprint from the feature's map object, the body owners)
  and keeps this branch's `mapFeatureId: id` in the placement. `Simulation.structures.test.ts`
  keeps the imports of both sides. Docs keep both sides: architecture 02 (the `state/` row has
  this branch's `ScoreBook` and `ScoringState.types.ts` and phase/3's `AllyDamageTally`), 03 (the
  event table has both sides' rows), the later `last-reviewed` of 02, 07, 12 and 17, the
  decisions log (the DEC-229 batch above the DEC-225 to DEC-227 batch; no DEC number is used
  twice) and this file (phase/3's entries, then this branch's).
- Checks run: `npm run check` → `EXIT=0` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl4-merge-phase3-88f5afd8-check-2026-11-14.log`): core
  "Tests 1549 passed (1549)"; protocol "Tests 18 passed (18)"; client "Tests 1972 passed
  (1972)"; server "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: the owner runs the push script, then the merge script; GL-16 and
  `feat/duel-leave-victory` merge the new head.

### 2026-11-14 — Phase 3 / GL-4: merge phase/3 (#79) — feat/match-scoring (PR #93) — sholtzman + Claude Code

- What was done: phase/3 moved to `8dc7d962` (#79 unit facing chevron) and left PR #93
  conflicting again. Merged it as `edb00119`. Conflict: this file only (in both regions
  phase/3's entries, then this branch's). Merge fix: `EntitySnapshot.transform.facing` is
  required since #79, so the two snapshot literals this branch added in `MatchBridge.test.ts`
  get `facing: { x: 1, y: 0 }`, as phase/3's own literals in that file do (`tsc -b` named both).
  In `EntitySnapshotter`, `Snapshot.types`, `StateHasher`, `SpawnContextReader` and `Placement`,
  #79's facing and this branch's `mapFeatureId` and scoring merged side by side.
- Checks run: `npm run check` → `EXIT=0` on `edb00119` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl4-merge-phase3-8dc7d962-check-2026-11-14.log`): core
  "Tests 1582 passed (1582)"; protocol "Tests 18 passed (18)"; client "Tests 1979 passed
  (1979)"; server "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: the owner runs the push script, then the merge script; GL-16 and
  `feat/duel-leave-victory` merge phase/3 after #93 merges.

### 2026-11-14 — Phase 3 / CI: job time limit 25 minutes (DEC-254) — chore/ci-timeout — sholtzman + Claude Code

- What was done: the `check` job in `.github/workflows/ci.yml` has `timeout-minutes: 25`
  (was 15), with a comment citing DEC-254. The owner made the `ci.yml` edit himself, because
  `.claude/settings.json` denies agent edits to `.github/workflows/**`. DEC-254 is added to the
  owner decisions log: on one commit of PR #98 the windows-latest job was cancelled at 15
  minutes and its re-run passed in 9.5.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/tower-ruins-and-routes/ci-timeout-check-1.log`); then
  `prettier --check` and `npm run docs:check` on this file. After merging phase/3 at
  `8dc7d962` (#79; only this file conflicted, both sides kept): full `npm run check` exit 0
  (`eternalus-agent-work/tower-ruins-and-routes/ci-timeout-check-merge-8dc7d962.log`). After
  merging phase/3 at `fcc48a7b` (#93; this file and the owner decisions log conflicted, both
  sides kept, this batch above #93's as the log is newest first): full `npm run check` exit 0
  (`eternalus-agent-work/tower-ruins-and-routes/ci-timeout-check-merge-fcc48a7b.log`).
- Next step: a PR into `phase/3-sprint-3-work`.

### 2026-11-15 — Phase 3 / developer menu: typing in text fields (PR #107 review) — feat/developer-menu — claudiodh + Claude Code

- What was done: the developer menu's remove-entity input could not be typed into, because `KeyboardDevice` and the one-shot key table in `MatchHost` prevented the default of every bound key on the window, whatever element had focus. Both now ignore a key event whose target is an input, textarea, select or contentEditable element (`isEditableTarget`). Merged `fix/bound-key-actions` (after its sync with `phase/3-sprint-3-work`); code conflicts in `Match.ts`, `createBrowserMatch.ts` and `events.ts` resolved by keeping both the developer menu and the observer/bridge changes. A TSDoc line in `MatchHost.ts` was re-wrapped.
- Checks run: `npm run check` (result in the PR comment).
- Next step: reviewer re-review.

### 2026-11-15 — Phase 3 / sync — fix/legend-respawn (PR #100) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (80e0ea13) into this branch because #100 was CONFLICTING. Conflicts: `INBOX.md` (both sides kept); `MatchWorld.ts` and its test (both the `strongholdOf` and `startFacing` members kept); `DefaultSystemPipeline.ts` and its test (the out-of-combat healing system and the respawn system both kept, healing first, both before death).

### 2026-11-15 — Phase 3 / developer menu: sync with feat/developer-menu (PR #109) — feat/developer-menu-legends — claudiodh + Claude Code

- What was done: merged `feat/developer-menu` (the text-field key fix and the `phase/3-sprint-3-work` sync) into this branch. Conflicts: `Simulation.ts` (kept `LegendSpawner`; the spawn's start facing, DEC-216 (6), moved into `LegendSpawner.spawn` so the roster and `dev-spawn-legend` both face the enemy Stronghold), `MatchWorld.test.ts` (kept the `strongholdOf` and `startFacing` tests) and `PROGRESS.md` (both sides kept).
- Checks run: `npm run check` (result in the PR).
- Next step: reviewer approval.

### 2026-11-15 — Phase 3 / developer menu: sync with feat/developer-menu-legends (PR #112) — feat/developer-menu-sim-mode — claudiodh + Claude Code

- What was done: merged `feat/developer-menu-legends` (which carries the text-field key fix, so the sim-mode "Legend id" field can be typed into) into this branch. Conflicts: `MatchRecord.test.ts` and `PROGRESS.md` (both sides kept) and `11-game-ai.md` (later `last-reviewed`).
- Checks run: `npm run check` (result in the PR).
- Next step: reviewer approval.

### 2026-11-15 — Phase 3 / sync — fix/session-e2e-test-isolation (PR #111) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (80e0ea13) into this branch because #111 was CONFLICTING. Conflict: `PROGRESS.md` (both sides kept).
- Checks run: `npm run check` → `EXIT=0`.
- Next step: reviewer approval; the team merges.

### 2026-11-12 — Phase 3 / online Duel — feat/duel-rules (stacked on #97) — claudiodh + Claude Code

- What was done: the Duel rules and the organic start flow. Core: `SimulationOptions.duel` (kept in the replay setup), both Legends start in the Cathedral, `DuelRoundSystem` counts a kill and resets both Legends to their start points at full health, `KillCountCondition` ends the match at 10 (`DUEL_RULES`, `// TUNE:`), score in `Snapshot.match.duel`. Protocol: `queue-join` carries a validated `name`, `match-found` carries `opponentName`. Server: the queue keeps names, the match waits 4 s for the VERSUS screen, the countdown is 3 s. Client: name entry screen, VERSUS screen, countdown 3, 2, 1, START and a "3 - 1 (first to 10)" scoreboard on the HUD (`duel-state`); results reuse the existing screen.
- Tests: `Simulation.duel.test.ts` (spawn, kill and reset, win at a target of 2, replay), `KillCountCondition.test.ts`, `duelStartPoints.test.ts`, parser name cases, `DuelQueue`/`DuelGateway`/`DuelMatch` names and VERSUS wait, `DuelSession`, `SessionController.duel.test.ts` (VERSUS then loading), `MatchBridge.test.ts` (score side, countdown numbers), `DuelHud`, `DuelVersusScreen`, `DuelNameScreen`.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; protocol "Tests 29 passed (29)"; client "Tests 1909 passed (1909)"; server "Tests 82 passed (82)"; "Documentation check passed."
- Next step: the owner answers the INBOX items of 2026-11-12 (spawn points, kill credit, name rules, FR-115's inert world); the gate (critic, ponytail) runs before the PR.

### 2026-11-13 — Phase 3 / sync — feat/duel-rules (PR #102) — claudiodh + Claude Code

- What was done: merged `feat/duel-server` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #102 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1356 passed (1356);Tests 29 passed (29);Tests 1909 passed (1909);Tests 82 passed (82); "Documentation check passed."

- Next step: reviewer approval; the team merges in stack order.

### 2026-11-12 — Phase 3 / online Duel — feat/mm-queue-load (SCRUM-432, stacked on #102) — claudiodh + Claude Code

- What was done: matchmaking tests and a queue-load mode for the bots. Tests: double join, join right after leave, leave by a non-queued player, disconnect while queued, forfeit by disconnect, disconnect right before or after a pairing, an even crowd paired once each (`DuelQueue`, `DuelGateway`, `DuelHost`). Bug fixed: a seat that closes while `match-found` is being sent ended the match, but `DuelMatch.start` then still sent to the other seat and scheduled a tick task that never stopped (test in `DuelHost.test.ts` failed before). Bots: `--mode queue --rounds N` (`QueueLoadRun`, `QueueLoadBot`, `QueueLoadChecks`, `QueueLoadSummary`, `percentile`); `OPS_PORT` makes the health port configurable. Numbers are in the capacity note of `multiplayer-and-scalability-plan.md` section 7: 300 bots x 5 rounds, 750 matches, 0 lost, 0 duplicated, time to match p50 about 250 ms, p99 about 5 s; one process starts about 8 Duels per second (map generation); 400 bots hit the 500 connection cap.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; protocol "Tests 29 passed (29)"; client "Tests 1909 passed (1909)"; server "Tests 111 passed (111)"; "Documentation check passed."
- Next step: decide whether Duel creation moves off the main thread or is pre-built (INBOX candidate, owner's call); MP-5 adds ticking matches to the load.

### 2026-11-13 — Phase 3 / sync — feat/mm-queue-load (PR #103) — claudiodh + Claude Code

- What was done: merged `feat/duel-rules` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #103 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1356 passed (1356);Tests 29 passed (29);Tests 1909 passed (1909);Tests 111 passed (111); "Documentation check passed."

- Next step: reviewer approval; the team merges in stack order.

### 2026-11-13 — Phase 3 / online Duel — feat/mm-guest-identity (SCRUM-430, stacked on #103) — claudiodh + Claude Code

- What was done: guest identity, presence and a reconnect window. Protocol: server `welcome {guestId}` (a `randomUUID`, sent on connect and again on a resume), `queue-join` may carry `guestId` (a malformed one is dropped by the parser), new `forfeit` message. Server: `PresenceBook` gives each connection a guest id and reads its state (online, queued, in-match) from the queue and host; a queued or in-match guest that disconnects keeps its slot for `RECONNECT_WINDOW_MS` (10 s), a connection presenting the same id inside the window takes the slot over (`DuelQueue.replace`, `DuelHost.replace`, `DuelMatch.replaceSeat`: the client gets `welcome`, then `queue-waiting` or `match-found` and the next `state`), after it the guest leaves the queue or forfeits; only a held guest can be resumed (the id of a connected guest is ignored); at most `MAX_HELD_GUESTS` guests are held and a match with both seats held ends at once (gate fixes). `DuelGateway` takes an options object. The load bots' light seat now sends `forfeit` instead of only closing. Client: `DuelSession` keeps the id from `welcome` through `PersistenceController` (new `GuestRepository`, `guest` store) and sends it on every join; storage failure only means a new id.
- Tests: `PresenceBook.test.ts` (same id and state back for queued and in-match, window expiry, malformed or unknown id, duplicate id, counts equal open connections), parser id and forfeit cases, gateway forfeit, `DuelSession` (id stored and sent, storage failure), `ServerMessageDecoder`, `PersistenceController` (guest id). Existing gateway disconnect tests now run out the window with `drop()`.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; protocol "Tests 31 passed (31)"; client "Tests 1917 passed (1917)"; server "Tests 124 passed (124)"; "Documentation check passed." Smoke: `npm run duel:bots -- --mode queue --players 20 --rounds 3 --stagger 0` against the production build: 30 matches, 0 lost, 0 duplicated.
- Next step: the owner answers the INBOX item on guest identity (window length, duplicate rule, id storage); the client does not reconnect by itself yet (it ends the Duel as lost), a follow-up wires an automatic rejoin; the gate (critic, ponytail) runs before the PR.

### 2026-11-13 — Phase 3 / sync — feat/mm-guest-identity (PR #104) — claudiodh + Claude Code

- What was done: merged `feat/mm-queue-load` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #104 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1356 passed (1356);Tests 31 passed (31);Tests 1917 passed (1917);Tests 124 passed (124); "Documentation check passed."

- Next step: reviewer approval; the team merges in stack order.

### 2026-11-13 — Phase 3 / online Duel — feat/mm-glicko (SCRUM-431, stacked on #104) — claudiodh + Claude Code

- What was done: Glicko-2 rating and skill-based pairing. `Glicko2` (pure, Glickman's algorithm) and `PlayerRatings` (rating, deviation, volatility, wins, losses, streak, matches by guest id, in memory). `DuelMatch` reports the winner to `onEnded` (a leaver counts as the loser) and `DuelHost` records it. `DuelQueue` holds several waiters and pairs the closest ratings first: allowed gap = `BASE_RATING_GAP` (100) + `GAP_WIDENING_PER_SECOND` (25) x seconds the longer-waiting of the two has waited, unlimited after `QUEUE_TIMEOUT_MS` (30 s), re-checked on each join and every `QUEUE_SWEEP_MS` (1 s). The gateway passes the guest id (`PresenceBook.guestIdOf`). Queue-load check comment updated: bots are all default-rated, so "at most one waits" still holds.
- Tests: `Glicko2.test.ts` (Glickman's worked example: 1464.05, 151.52, 0.05999; RD growth with no games), `PlayerRatings.test.ts`, `DuelQueue.test.ts` (close pairs first, 300 gap widens, everyone pairs within the timeout, leaver never paired, reconnect slot), `DuelHost.test.ts` and `DuelMatch.test.ts` (ratings after win and forfeit).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; protocol "Tests 31 passed (31)"; client "Tests 1917 passed (1917)"; server "Tests 139 passed (139)"; "Documentation check passed."
- Next step: the owner answers the INBOX item on ratings (persistence, rating period, gap numbers); the gate (critic, ponytail) runs before the PR.

### 2026-11-13 — Phase 3 / sync — feat/mm-glicko (PR #105) — claudiodh + Claude Code

- What was done: merged `feat/mm-guest-identity` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #105 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1356 passed (1356);Tests 31 passed (31);Tests 1917 passed (1917);Tests 139 passed (139); "Documentation check passed."

- Next step: reviewer approval; the team merges in stack order.

### 2026-11-13 — Phase 3 / online Duel — chore/server-dockerfile (SCRUM-404, stacked on #105) — claudiodh + Claude Code

- What was done: `apps/server/Dockerfile` and a root `.dockerignore` for the Duel server image. Two stages: the build stage runs `npm ci` for the server workspace and bundles the server with core and protocol into one file; the run stage copies only `ws` (the lockfile-pinned version from the build stage's `npm ci`, nothing fetched from the registry) beside that file, runs as the `node` user, listens on `0.0.0.0:8787` and has a `HEALTHCHECK` on the container's own `/health`. Added a line to `apps/server/AGENTS.md` and an INBOX item on the open deploy choices (the per-IP cap behind a platform proxy, the health check, TLS, the platform).
- Verified: `docker build -f apps/server/Dockerfile -t eternalus-duel .` builds (333 MB), the container reports `healthy`, and `npm run duel:bots -- --url ws://127.0.0.1:18787` finishes a Duel against it ("every check passed"). Not deployed anywhere.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1340 passed (1340)"; protocol "Tests 31 passed (31)"; client "Tests 1917 passed (1917)"; server "Tests 139 passed (139)"; "Documentation check passed."
- Next step: the owner picks the platform (SCRUM-404) and answers the INBOX item on the proxy and the cap; then deploy and run the load test (SCRUM-403).

### 2026-11-13 — Phase 3 / sync — chore/server-dockerfile (PR #106) — claudiodh + Claude Code

- What was done: merged `feat/mm-glicko` into this branch (its base, updated after the sync with `phase/3-sprint-3-work` 3dc9e908) because #106 was CONFLICTING. Only the append-only logs conflicted; both sides' entries are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: Tests 1356 passed (1356);Tests 31 passed (31);Tests 1917 passed (1917);Tests 139 passed (139); "Documentation check passed."
- Next step: reviewer approval; the team merges in stack order.

### 2026-11-13 — Phase 3 / online Duel — chore/server-deploy-units (SCRUM-404, stacked on #106) — claudiodh + Claude Code

- What was done: `apps/server/deploy/` with the two systemd user units that run the Duel server and the static client on a Linux host without a container (`eternalus-duel.service`, `eternalus-client.service`) and a README with the layout, the first install, the redeploy, the check and the proxy note. The units use `%h` and no user, host or machine name; `ExecStart` points at `/usr/bin/node` and says it needs Node 24. A line in `apps/server/AGENTS.md`. No code change.
- Verified: the same units, with a Node 24 path, run the Duel server and the client on the author's machine, and `npm run duel:bots` plays a Duel against it.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1356 passed (1356)"; protocol "Tests 31 passed (31)"; client "Tests 1917 passed (1917)"; server "Tests 139 passed (139)"; "Documentation check passed."
- Next step: the owner picks the platform (SCRUM-404); this folder is the fallback for a self-hosted demo.

### 2026-11-13 — Phase 3 / online Duel — feat/duel-rules (Copilot review fix) — claudiodh + Claude Code

- What was done: answered the Copilot thread on PR #102 (`DuelRoundSystem` clears the heading and target, but the server's `SeatCommands` kept its last movement and target). Valid: a test through `CoreDuelSimulationFactory` (a seat holds a direction, a kill resets both Legends) left the Legend still at its start point. `SeatCommands.reset()` forgets the cached movement and target, and `CoreDuelSimulation` calls it for both seats when the Duel score changes. Core is untouched; no product decision needed.
- Tests: `CoreDuelSimulation.test.ts` (new; fails without the reset), `SeatCommands.test.ts` (held movement and attack queue again after `reset`).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1356 passed (1356)"; protocol "Tests 29 passed (29)"; client "Tests 1909 passed (1909)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: reviewer re-check; the team merges in stack order.

### 2026-11-15 — Phase 3 / sync — feat/duel-rules (PR #102) — claudiodh + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (796131ff) into this branch because #102 was CONFLICTING. Append-only logs keep both sides. Code conflicts: the bridge now has `match-ended`/`duel-ended` (one `MatchEnding`, no team) so the Duel's old `match-result` and `DuelResult.team` are dropped; the Duel's names and scoreboard stay as `versus` and `duelHud` in `matchSlice` (the phase branch's `duel` field is the ending). `StateHasher`, `MatchRecord`, `Simulation` and `DefaultSystemPipeline` take both sides. `kill-count` gets verdict lines (a test requires one per condition). `CoreDuelSimulation.test.ts` walks to the dark Legend and stops, because out-of-combat healing now refills a target the attacker walks away from. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1602 passed (1602)"; protocol "Tests 29 passed (29)"; client "Tests 2005 passed (2005)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: reviewer approval; the team merges in stack order.

### 2026-11-15 — Phase 3 / sync — feat/mm-queue-load (PR #103) — claudiodh + Claude Code

- What was done: merged `feat/duel-rules` (50f26d06, now synced with `phase/3-sprint-3-work`) into this branch. Only `INBOX.md` conflicted; both sides' items are kept. No feature code changed. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1602 passed (1602)"; protocol "Tests 29 passed (29)"; client "Tests 2005 passed (2005)"; server "Tests 113 passed (113)"; "Documentation check passed."
- Next step: reviewer approval; the team merges in stack order.

### 2026-11-15 — Phase 3 / sync and review nits — feat/mm-guest-identity (PR #104) — claudiodh + Claude Code

- What was done: merged `feat/mm-queue-load` (b632a80d) into this branch (conflicts in `INBOX.md`, `domain.types.ts` and `DuelSession.test.ts`: both sides kept). Review nits on #104: `MS_PER_SECOND` now lives once in `apps/server/src/time/time.constants.ts` (the queue, the token bucket, `main.ts` and the bots no longer import it from a sibling's constants); the Dockerfile pins `node:24.21.0-slim` (the root `engines` minimum); the `ponytail:` note on `closestAllowed` says `pairUp` calls it once per pair, so a sweep is O(n^3). No behaviour change. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1602 passed (1602)"; protocol "Tests 31 passed (31)"; client "Tests 2013 passed (2013)"; server "Tests 141 passed (141)"; "Documentation check passed."
- Next step: reviewer re-check; the team merges in stack order.

### 2026-11-13 — Phase 3 / online Duel — feat/duel-player-messaging (stacked on #104) — claudiodh + Claude Code

- What was done: the player is told what the online Duel is doing. The queue screen explains the wait and shows an elapsed timer; the VERSUS screen says "Match found: A VS B. The match starts in a moment." The `pause-menu` key in an online match opens a Leave-the-Duel confirmation (Stay or Leave = `forfeit`; the match does not pause and only Escape works while it is open) and a `beforeunload` guard warns before the tab closes. New server message `opponent-presence` (`disconnected` with the reconnect window, then `reconnected`) from `PresenceBook`, shown in the Duel HUD as a countdown banner. No game numbers or design decisions.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1356 passed (1356)"; protocol "Tests 31 passed (31)"; client "Tests 1942 passed (1942)"; server "Tests 143 passed (143)"; "Documentation check passed."
- Pre-PR gate: critic request-changes (the client `ServerMessageDecoder` dropped `opponent-presence`; `graceMs` optional) → fixed (decoder case + tests, `graceMs` required on `disconnected`); ponytail cuts not applied (one-class rule, existing tests read the getter).
- Next step: reviewer approval; merges in stack order after #104.

### 2026-11-13 — Phase 3 / sprint 3.1 — feat/duel-player-messaging (known gap) — claudiodh + Claude Code

- What was done: closed the PR #118 known gap. `MatchScreen` read `isDuel` from the first
  `duel-state`, so an Escape before it opened the single-player pause menu. New
  `matchSlice.selectors.selectIsDuel` is true from `match-found` on (the VERSUS names) or once a
  scoreboard exists; `MatchScreen` uses it for the Escape key and the unload guard. A slice test
  covers outside, matched and scored.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1356 passed (1356)"; protocol "Tests 31
  passed (31)"; client "Tests 1943 passed (1943)"; server "Tests 143 passed (143)"; "Documentation
  check passed."
- Next step: review; merge after #104.

### 2026-11-15 — Phase 3 / sync — feat/duel-player-messaging (PR #118) — claudiodh + Claude Code

- What was done: merged `feat/mm-guest-identity` (7e4b022a) into this branch. Conflicts: the bridge keeps the new `match-ended` and `duel-ended` events and drops the old `match-result`; the Duel scoreboard is `duelHud` in `matchSlice` next to the ending (`duel`) and this branch's `opponentGraceMs`, so `selectIsDuel` reads `versus` or `duelHud`; the `forfeit-duel` and `continue` intents both stay; `DuelSession` handlers keep `opponentPresence` and take `ended(ending)`; the protocol keeps `opponent-presence` and `match-ended` as `MatchEnding`. Logs keep both sides. No force push.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1602 passed (1602)"; protocol "Tests 31 passed (31)"; client "Tests 2039 passed (2039)"; server "Tests 143 passed (143)"; "Documentation check passed."
- Next step: reviewer approval; the team merges in stack order.

### 2026-11-15 — Phase 3 / sync — chore/deps-vite-vitest (PR #113) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (80e0ea13) into this branch because #113 was CONFLICTING. Conflict: `PROGRESS.md` (both sides kept).
- Checks run: `npm run check` → `EXIT=0`.
- Next step: reviewer approval; the team merges.

### 2026-11-16 — Phase 3 / sprint 3 work: merge phase/3 (`330e969a`) into feat/capture-point-boss (PR #99) — feat/capture-point-boss-merge (local, from `d3dd9822`) — Aryan Walanj + Claude Code

- What was done: claudiodh's re-review of `d3dd9822` asked for the current phase branch to be
  merged. Merged `origin/phase/3-sprint-3-work` at `330e969a`, uncommitted, on a local branch
  (`feat/capture-point-boss` is checked out in another worktree). 17 files conflicted. Code:
  `GuardRoster` takes phase/3's respawn-rule registry, keyed by this branch's `respawn.kind`, with
  `never` as a third rule (`systems/NeverGuardRespawn.ts`, vacates with no respawn tick);
  `NO_RESPAWN_TICK`, `announceCleared` and `GuardRoster.constants.ts` (deleted on phase/3) are
  gone, since `GroupGuardRespawn` owns `camp-cleared`; zone homes (`isHome`, `isStanding`, home
  radius 0, `firstTick`) and phase/3's `isLost` (`team-changed`) are both kept. `guardPlans.ts`
  takes `GUARD_LEASH` and DEC-181's 5.5 m tolerance with this branch's activation and respawn
  objects; the tolerance comment covers the boss under the 10- and 16-tick walks. `SpawnSystem`
  keeps phase/3's local `homes` with `isHome` and the activation check; `CaptureSystem` keeps
  phase/3's `presenceInside` with the zone lock; `Simulation` and its types keep `guardPlans`,
  `duel`, `structures` and the zone announcement after `spawnRoster(…, duelStarts)`. Tests keep
  both sides; phase/3's "keys every plan by a structure definition id" accepts zone ids too;
  `GuardRoster.test.ts` takes `WorldObjectStore`'s options object and drops a duplicate import.
  F5: `content/ai/aggro/capturePointBoss.ts` is a `GuardAggroRuleDefinition` spreading
  `TOWER_GUARD_AGGRO` with the court's acquisition radius. Docs, INBOX and the decisions log keep
  both sides (the 2026-11-10 DEC-237 batch between the 11-13 and 11-09 batches; doc 07 drops
  phase/3's "`lockedBy` is always `null`", which the lock replaces).
- Checks run: the eight boss suites (`Simulation.bossFight`, `Simulation.bosses`,
  `CaptureSystem.lock`, `BossMinionDamageStep`, `capturePointCourt`, `guardPlans`, `GuardRoster`,
  `SpawnSystem.guards`): "Test Files 8 passed (8)", "Tests 48 passed (48)". One `npm run check`:
  format:check, check:no-js, lint, typecheck and knip passed; core "Test Files 1 failed | 266
  passed (267)", "Tests 1 failed | 1636 passed (1637)": `aggroRules.test.ts` "gives each guard
  plan's mobs an acquisition radius of the plan's leash less its post gap (AI56-F4)", expected
  radius 6.144967142003573, received 64.25503285799644 for `capture-point-boss`; protocol "Tests
  29 passed (29)"; Claude Code then stopped the run for low memory during the client tests. Not
  committed.
- Decision (Aryan, 2026-11-16): the boss keeps court-wide aggro (reference 04 "fight anyone
  inside their zone"). `aggroRules.test.ts` scopes AI56-F4 to a plan's ordinary guard rows and
  exempts the boss row; #99's `guardPlans.test.ts` case stays. The court's support mobs get a
  `capture-point-guard` profile (`content/ai/aggro/capturePointGuard.ts`: the court's leash less
  its post gap) through two mob variants, `capture-point-heavy-guard` and
  `capture-point-light-guard`, which the `capture-point` plan now uses. One `NeverGuardRespawn`
  TSDoc names both the capture point boss and the Greater Boss. Doc 07 and an `INBOX.md` line
  ask the AI56-F4 owner to confirm. Critic (architecture-reviewer) on the resolution: PASS WITH
  NOTES, no design violations; its two must-fix items (stage the new files, update this entry)
  are done.
- Final check: `npm run check` (2026-11-16 03:12-03:37) → exit 0: "All matched files use
  Prettier code style!"; core "Test Files 267 passed (267)", "Tests 1637 passed (1637)";
  protocol "Tests 29 passed (29)"; client "Test Files 297 passed (297)", "Tests 2005 passed
  (2005)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 3.09s";
  "Documentation check passed."
- Next step: push `feat/capture-point-boss` and update the PR #99 body.

### 2026-11-07 — Phase 3 / visuals — feat/visuals-and-design — camp artwork

- What was done: replaced corner tents with reference-style ruined stone shrines: worn steps,
  carved pillars, pointed arches, bronze trim and suspended cyan crystals. Lane structures now
  share that architecture, with heavy shields/hammers nearest the home Stronghold and medium
  spear racks/bucklers second; a light bow/quiver variant serves additional distant structures.
  The author confirmed the current two-structure layout should show heavy then medium. Forest
  camps use a distinct woodland circle of standing stones, a broken dolmen, roots, offerings and
  lanterns. Materials and theme order live in content; independent builders preserve mirrored
  geometry and explicit health/destruction ownership. Main-view placeholder glyphs are hidden
  through presentation metadata while minimap markers remain. Counts, anchors, teams, minion
  definitions and spawn rules are unchanged. Updated map presentation documentation and
  inspected rendered design and map sheets from the actual builders/views.
- Checks run: focused geometry, role, ownership and presentation tests passed (21 tests).
  The first full run caught blocked tower deployment; moved lane shrine masonry behind the
  anchor to preserve a clear forecourt. All 8 existing map-object simulation tests then passed,
  including deployment for seeds 1, 2 and 10, without changing assertions. The first client run
  also hit the unchanged roof-toolbar startup timeout. Final npm run check:quick and npm run
  check passed (exit 0), with VITEST_MAX_WORKERS=2 for the final full check: 898 core and 434
  client tests passed, coverage thresholds met, build and docs passed. No timeouts, assertions,
  guardrails or dependencies changed. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: author playtest and visual review. Changes remain uncommitted; no push or PR.

### 2026-11-07 — Phase 3 / visuals — feat/visuals-and-design — fantasy minions

- What was done: added registered weight-specific MinionView figures, preserving the existing
  mob-family fallback. Light scouts carry paired blades, medium foot soldiers a sword and kite
  shield, and broad armored heavies a maul. Light units use silver armor, crests and cyan trim;
  Dark units use dark armor, violet trim, horns and goblin faces. Neutral units use a woodland
  palette. Local polygons are cached per weight and faction, positioned from interpolated draw
  state, and scaled from snapshot radius without changing stats, physical sizes, AI or spawning.
  Existing faction footprints and focus rings remain. Updated the engine presentation docs and
  inspected all six faction/weight combinations rendered through the actual registered views.
  The author clarified to retain the current camp placement and change artwork only; no camp
  coordinates, collision or spawn locations changed in this task.
- Checks run: focused view and fallback tests passed (9 tests), including all existing MobView
  and default registry assertions unchanged. npm run check:quick and npm run check passed
  (exit 0); the full check used VITEST_MAX_WORKERS=2 with original timeouts and coverage limits.
  Core 898/898 and client 440/440 tests passed; formatting, no-JS, lint, typecheck, Knip,
  coverage, build and documentation all passed. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: author playtest and visual review. All current visual work remains uncommitted;
  nothing was pushed and no PR was opened.

### 2026-11-07 — Phase 3 / visuals — feat/visuals-and-design — unit display sizes

- What was done: enlarged minion figure scale from 1.4 to 2 (about 43 percent), preserving
  the light/medium/heavy size hierarchy, and enlarged fallback troop markers. All hero classes
  on both teams, including the player's hero, now share a presentation diameter slightly above
  the largest shipped heavy-minion silhouette. Thinner hero outlines and a close focus ring
  retain readable selection feedback. A view-only radius helper keeps marker painting separate
  from the original snapshots. Hitboxes, stats, camera and minimap scale are unchanged. Updated
  the engine presentation docs and inspected a rendered faction/weight/hero scale comparison.
- Checks run: 14 focused view tests passed. New regressions compare all three troop weights
  against Warrior, Magus and Sentinel for both teams, require a modest hero size margin and
  verify the source snapshots remain unchanged. Existing outline/body expectations were
  updated to the new presentation sizes while retaining their full draw-call assertions.
  npm run check:quick and npm run check passed (exit 0); the full run used
  VITEST_MAX_WORKERS=2 with unchanged timeouts and coverage thresholds. Core 898/898 and
  client 443/443 tests passed; formatting, no-JS, lint, typecheck, Knip, coverage, build and
  documentation all passed. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: author playtest of unit readability at the existing camera scale. Current visual
  work remains uncommitted; nothing was pushed and no PR was opened.

### 2026-11-08 — Phase 3 / visuals — feat/visuals-and-design — biome atmosphere and camp colors

- What was done: made left lane-camp crystals blue, right lane-camp crystals purple and
  corner crystals orange. Widened the follow camera to a 96 by 54 world view. Extended snow
  and volcanic scenery toward the border mountains with layered ground, snow drifts, frozen
  firs, charred trees, shrubs, basalt and volcanic fissures. Added animated molten surfaces
  and local snow, ash, embers and haze while the player follows within the matching biome.
  Weather remains cosmetic and absent from the minimap and overview. Existing placements,
  tree collision footprints, terrain blockers and spawn rules remain intact. Updated map
  and engine design documentation and inspected renders from the actual map views.
- Checks run: npm run check:quick and npm run check passed (exit 0), using
  VITEST_MAX_WORKERS=2 with unchanged timeouts and coverage thresholds. Core 902/902 and
  client 448/448 tests passed. Regressions cover crystal colors, biome decoration and
  preserved footprints, wider camera framing, deterministic weather, edge fading, minimap
  suppression and molten animation culling. Formatting, no-JS, lint, typecheck, Knip,
  coverage, build and documentation passed. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: author playtest of camera framing and biome atmosphere. Changes remain
  uncommitted; nothing was pushed and no PR was opened.

### 2026-11-08 — Phase 3 / visuals — feat/visuals-and-design — controlled knight sprite atlas

- What was done: generated a silver-and-gold pixel knight sheet from the user's character
  reference using the built-in image tool, revised clipped edge frames, and saved the selected
  atlas plus both prompts under client assets. Added measured row crops and foot anchors,
  four-direction walking from actual tick displacement, idle, weapon swings, three ability
  previews and an ultimate preview. Existing configurable slots 1–4 trigger cosmetic playback;
  confirmed player weapon damage triggers attacks, including destructible-tree hits. Pointer
  targeting also accepts living opposing entities. Gameplay damage, physics, radii and ability
  effects remain unchanged. Other heroes retain their views and the player keeps a team ring.
  Added the ResourceController image facade with cached loads, retry after failure, fallback
  rendering and unmount-safe completion. The renderer crops atlas frames with nearest-neighbour
  sampling and preserves their proportions in narrow viewports. Updated engine/resource docs
  and inspected the loaded knight in a running local match.
- Checks run: focused sprite/resource/render/combat tests passed, including a real simulation
  weapon hit against a destructible tree. npm run check:quick and npm run check passed (exit 0),
  using VITEST_MAX_WORKERS=2 without changing timeouts, lint rules or coverage thresholds.
  Formatting, no-JS, lint, typecheck, Knip, coverage, production build and documentation passed.
  Core 902/902 and client 460/460 tests passed. Verbatim final tail:

  ```text
  Checked 116 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: author playtest of WASD movement, left-click combat and ability previews on 1–4.
  Ability previews are presentation only. Changes remain uncommitted; no push or PR was made.

### 2026-11-11 — Phase 3 / PR #90 review fixes — feat/visuals-and-design

- What was done: merged phase/3 at 1b25f586 without committing; resolved the 18 conflicting files. Restored all twelve lane-tower fort footprints (DEC-238) and kept shrine dressing cosmetic. Retained minion figures, display sizes, camera and biome weather; moved tuning to content/constants, shared placement, split painters and cached render geometry. Removed the knight atlas, its loader and animation code because the reference licence remains unestablished; kept Phase 3 resources and targeting. Recorded DEC-238 and added footprint/visual regressions.
- Checks run: npm run check passed (exit 0), with 1,328 core and 1,837 client tests; coverage, build and docs passed. Final npm run check:quick passed (exit 0). Verbatim final tail:

  ```text
  Checked 127 Markdown files under docs/.
  Documentation check passed.
  ```

- Next step: review the uncommitted merge; scoped commit and PR #90 description/pre-PR gate remain with the author.

### 2026-11-11 — Phase 3 / Magus sprites and shared starter kit — feat/visuals-and-design

- What was done: generated Catalyst, Oracle and Heretic atlases from the existing owner-licensed selection art, recorded provenance, and registered them through ResourceController under the human-approved allowance in draft ADR 0026. Selected Magus skins use four-way walking, idle and successful-action animation, with team rings and the existing Legend fallback. Added travelling staff bolts and the approved shared Imbue, Shockwave and Sanctuary effects through deterministic commands, components and strategies. Nova is explicitly a visual preview on slot 4, with no damage, aether cost, cooldown or ultimate expenditure. Added player-only ability snapshots, display names, cooldown readiness and CSS cast feedback. The original knight reference remains unused.
- Checks run: the first full gate passed core coverage (1,332 tests) and exposed client manifest, lifecycle, view-registry and motion-token regressions; repaired these and reran the affected tests. The approved-kit scenarios pass (5 tests), and the final animation/lifecycle regressions pass (27 tests). Manually checked Oracle in the running browser, Imbue aether/cooldown feedback and the Nova preview. Final full-gate result is recorded below when available.
- Next step: finish the full quality gate, then author playtest all three Magus skins. The pending Phase 3 merge and this task's changes remain uncommitted; no push or PR was made.

- Final Magus gate: `npm run check` passed (exit 0): 1,333 core tests and 1,858 client tests, coverage, formatting, no-JS, lint, typecheck, Knip, production build and documentation. Verbatim final tail:

  ```text
  Checked 129 Markdown files under docs/.
  Documentation check passed.
  ```

### 2026-11-12 — Phase 3 / Additional character references and tower dressing — feat/visuals-and-design

- Work in progress: inventoried the five standalone character references and four ZIP archives;
  Gurshaan confirmed permission to use and adapt the supplied art. Generated three knight sheet
  candidates, retained in ignored agent scratch until their character mapping and additional
  asset budget are confirmed. Added cosmetic faction tower sanctums while preserving all fort
  footprints, corner shrines and neutral camp art. No new dependencies or gameplay values.
- Checks: `npm run check:quick` passed. Focused tower, camp and footprint tests passed (12 tests);
  the first two attempts hit sandbox temporary-file errors, resolved by giving the test process
  a workspace-local temporary directory. `npm run docs:check` passed. Full `npm run check` has
  not run for this incomplete task.
- Next: obtain image-to-character mapping, asset-budget approval and whether the Magus ZIPs
  replace character art or only inspire effects; then finish sprite/selection integration,
  presentation effects and the full quality gate. All changes remain uncommitted.

### 2026-11-12 — Phase 3 / Confirmed Legend sprites and reference effects — feat/visuals-and-design

- What was done: confirmed all five reference mappings and the additional asset allowance;
  retained the existing Magus sheets. Added Zealot, Templar, Paladin, Colossus and Bulwark
  atlases through ResourceController, with selected-spec routing, four-way movement, idle,
  real attack feedback and documented class-pool animation previews on the existing bindings.
  Added native-size selection, refraction, mini and roster renditions with the existing arch
  mask. Added Magus fire/radiant/violet ornaments and CSS cast feedback. Recorded exact budgets
  in draft ADR 0027 and attachment hashes in the provenance record. Corrected the blue giant's
  printed credit to Arackhan Wars / Nothing But Dreams with the jsraphael artist link, and
  separated contributor-authorised references from Sam's owner-made art credit.
- Checks: `npm run check:quick` passed. Full `npm run check` passed formatting, no-JS, lint,
  typecheck, Knip and all 1,336 core tests with coverage, then failed five client assertions
  (1,870 client tests passed). Repaired native boxes, replaced obsolete placeholder expectations,
  and corrected attribution; the final focused client run passes 90 tests and fails only the
  unchanged source-provenance assertion. Production build and formatting pass independently.
  Documentation check passes. Browser checked Warrior and Sentinel portraits, Colossus match
  startup, and ability/ultimate preview input; fixed duplicate Legend view registration and
  added its regression test. The task is not done while provenance validation fails.
- Verbatim remaining failure:

  ```text
  FAIL |client| src/data/resources/AssetManifest.test.ts > ASSET_MANIFEST > licenses every entry and names its Figma node or download in its source
  Test Files  1 failed | 13 passed (14)
  Tests  1 failed | 90 passed (91)
  ```

- Next: human supplies original source URLs or approves the proposed structured attachment
  route in draft ADR 0028; that proposal is not implemented and the assertion is not weakened.
  Then finish provenance validation and rerun the full gate. Changes and the pre-existing merge
  remain uncommitted; no push or PR was made.

### 2026-11-13 — Phase 3 / Approved attachment provenance and final sprite gate — feat/visuals-and-design

- What was done: implemented Gurshaan's explicit approval of ADR 0028. All ten portrait/atlas
  entries reference the five original attachments through a shared registry of filenames,
  SHA-256 hashes, permission scope, confirmer, confirmation date and provenance document.
  The manifest gate retains the URL/Figma route and checks attachment metadata against the
  checked-in record; rejection tests cover missing, malformed, unknown and mismatched records.
  Licence, binary integrity, exact byte budgets and per-Legend ownership assertions remain.
  Updated architecture 14 and the guardrails table. This resolves the remaining sprite-task
  blocker without inventing source URLs or changing the artwork or gameplay.
- Checks: `npm run check:quick` passed; the focused provenance/manifest run passed 35 tests.
  Final `npm run check` passed (exit 0): 1,336 core tests and 1,892 client tests, coverage,
  formatting, no-JS, lint, typecheck, Knip, production build and documentation. Verbatim tail:

  ```text
  Checked 132 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: author review/playtest of all five selected skins and Magus effects. The sprite task's
  Definition of done is met. Changes and the pre-existing merge remain uncommitted; no push or
  PR was made. The local preview is restored after the coverage run.

### 2026-11-13 — Phase 3 / Combat sprite isolation and ability presentation — feat/visuals-and-design

- What was done: repaired all 300 Zealot, Templar, Paladin, Colossus and Bulwark poses from
  the existing authorised sources. Source poses are individually isolated before repacking;
  aspect ratios, a shared ground baseline and transparent gutters replace the faulty uniform
  source-grid assumption. Checked all 600 runtime frames across both densities and visually
  inspected labelled contact sheets. Updated manifest hashes and exact byte totals, reducing
  both match downloads within the existing approved allowance. Magus art and selection
  portraits remain unchanged.
- Presentation: longer combat casts take priority over melee-hit feedback. Tick-driven renderer
  strategies add directional blade trails and throws, radiant Fury, rising stone shields,
  fissures, roar waves and a Meteor Fall jump/impact. Cosmetic ground scars retain their cast
  origin and expire with bounded history. Added five character-specific HUD CSS motifs with
  reduced-motion suppression. No gameplay damage, collision, cooldown or balance changes.
  Initial animation observation anchors casts correctly when views attach to a prepared match.
- Checks: `npm run check:quick` passed. Focused animation/asset/HUD checks passed 68 tests;
  match integration passed 30 tests, including the immediate-cast origin regression. Final
  `npm run check` passed (exit 0): 1,336 core and 1,916 client tests, coverage, formatting,
  no-JS, lint, typecheck, Knip, production build and documentation. In-browser Colossus/Meteor
  Fall inspection showed the repaired sprite and ground cracks with no runtime errors.
  Verbatim full-gate tail:

  ```text
  Checked 132 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: author playtest of the five repaired skins and visual-only class-pool previews. Changes
  and the pre-existing merge remain uncommitted; no commit, push or PR was made.

### 2026-11-13 — Phase 3 / PR #90 remaining review fixes — feat/visuals-and-design

- Moved remaining biome ground/tree dimensions into content and selected their painters by
  profile; split mountain painting methods. Registered sprite adapters by playable kind while
  keeping the Legend family fallback. Kept renderer fields before methods and updated docs.
- Pinned complete scenery, collision, tower and camp output against pushed head `2a53e882`
  for seeds 1, 2 and 42. All fingerprints remain unchanged. Sprite binaries, ability kits,
  combat effects and camera constants are untouched. Retained exact reflection arithmetic,
  with a regression demonstrating why direct offset subtraction changes coordinates.
- Checks: `npm run check:quick` passed; focused core/client runs passed 23/43 tests. Full
  `npm run check` passed (exit 0), with 1,340 core and 1,916 client tests, coverage and build.
  Verbatim tail:

  ```text
  Checked 132 Markdown files under docs/.
  Documentation check passed.
  ```

- Next: review the uncommitted follow-up and PR description draft. The required independent
  critic/Ponytail gate remains pending under AGENTS.md; this environment has no Ponytail
  plugin. Existing published history is preserved. No commit, push or PR comment was made.

### 2026-11-17 — Phase 3 / sprint 3.1 — codex/visuals-design-phase3-clean — Gurshaan + Codex

- What was done: audited PR #90 reviews; preserved original source, assets and local fixes in
  recovery copies; prepared code-drawn visuals directly on Phase 3 `af54fe96`. Excluded disputed
  raster assets, asset-policy changes and the parallel ability stack. Retained map fingerprints,
  collision footprints and incoming Phase 3 gameplay. No commit, push or PR message made.
- Checks run: `npm run check` passed (exit 0): 1,665 core, 2,039 client, 29 protocol and 84 server
  tests, coverage, static checks and builds. Verbatim tail: `Checked 128 Markdown files under docs/.`
  `Documentation check passed.` Earlier restricted WebSocket run failed to connect; unchanged
  tests passed with loopback access. Latest-base preservation tests: 6 passed; no snapshots updated.
- Next step: Sam reconfirms DEC-238 as requested in INBOX; complete the independent critic and
  Ponytail gate under AGENTS.md before opening the next PR. Prepared changes remain uncommitted.

### 2026-11-17 — Phase 3 / sprint 3.1 — feat/visuals-and-design — Gurshaan + Codex

- What was done: returned to the original PR #90 branch at the user's request and integrated
  Phase 3 `af54fe96` without committing. Resolved every merge conflict; applied the reviewed
  map/minion fixes on this branch. Disputed assets and the parallel ability implementation stay
  recoverable in the original history and local backups; no replacement branch is required.
- Checks run: resolved source tree matches the tree already verified by `npm run check` (exit 0):
  1,665 core, 2,039 client, 29 protocol and 84 server tests. Verbatim tail:
  `Checked 128 Markdown files under docs/.` / `Documentation check passed.` No source changed
  after that full run; this correction changes only the task record and branch location.
- Next step: review and commit the pending merge/fixes on this original branch when requested;
  owner confirmation and the critic/Ponytail gate remain pending. No commit or push made.

### 2026-11-19 — Phase 3 / sprint 3.1 — feat/visuals-and-design — Codex

- Local attack input now picks Legends and mobs by their drawn body radius. The map snapshots
  round decorative geometry and retain the exact tower, camp and overall collision hashes for
  seeds 1, 2 and 42. Documented the existing camp collision change.
- Checks: 22 focused tests passed. Two core determinism tests timed out on the initial full run,
  then passed in isolation. The full `npm run check` retry with two Vitest workers passed.
  `Checked 128 Markdown files under docs/.` `Documentation check passed.` `EXIT=0`
- Next: confirm the rounded scenery snapshots on Apple Silicon during PR review.

### 2026-11-14 — Phase 3 / GL-16, merge of GL-4 (PR #93) — refactor/map-feature-link — sholtzman + Claude Code

- What changed: merged PR #93's head `f14e2661` (GL-4 with GL-5 and GL-15, and
  `phase/3-sprint-3-work` up to `a99c3129`) into GL-16 as `4f28255a`, so that the hard merge is
  done before #93 lands; once it does, the phase branch adds nothing new here. Resolution:
  `GameState.ts` and `GameState.test.ts` take #93's side whole (#92 moved the snapshot to
  `EntitySnapshotter`); GL-16's change moved with it: `EntitySnapshotter.ts` reads
  `MapFeatureLink` (no `instanceof Structure`, the import is gone) and GL-16's zone test for the
  linked entity is ported to `EntitySnapshotter.test.ts` (the structure case was already there).
  `MatchBridge.test.ts`: the zone fixture gains `aether: null` (a semantic conflict: #92 added the
  field; typecheck caught it). `MatchBridge.ts` merged on its own and keeps both sides (GL-16's
  `byFeature` and `PublishedRoster`, #92's aether in `playerOf`). Docs keep both sides: INBOX,
  PROGRESS, the decisions log (newest batch first); architecture 13 §10 takes GL-16's text with
  "aether and abilities" now "abilities" (aether is live since #92); the game-loop plan has #93's
  table with GL-16's own row (files under `state/EntitySnapshotter.ts`; "PR opens after GL-4
  (#93) merges").
- Fail-first: in `EntitySnapshotter.ts`, the condition `link !== undefined && entity.family ===
"structure"` was broken; the ported test went red ("expected undefined to be
  'capture-point-lane-1'"), then the line was restored (diff against the index clean).
- Checks run: `npm run check` → `EXIT=0` on `4f28255a` (log
  `eternalus-agent-work/game-loop-plan/gl16-merge-93-check-2026-11-15.log`): core "Tests 1433
  passed (1433)"; protocol "Tests 18 passed (18)"; client "Tests 1978 passed (1978)"; server
  "Tests 79 passed (79)"; "Documentation check passed.".
- Next step: pre-PR gate on the GL-16 delta against `f14e2661` (critic, ponytail); the PR opens
  after #93 merges into `phase/3-sprint-3-work`.

### 2026-11-14 — Phase 3 / GL-16, the map-feature invariant and the shared install (DEC-252) — refactor/map-feature-link — sholtzman + Claude Code

- What changed: the owner's answers to the critic round 3 better-than-design items (INBOX HC-Q58,
  DEC-252). `MapFeatureGroupsUniqueInvariant` (`map-feature-groups-unique`, periodic, error)
  flags two entities of one map feature that carry the same group a consumer reads by feature;
  the groups are listed in `MapFeatureGroupsUniqueInvariant.constants.ts`. `EntityFactory.create`
  adds `MapFeatureLink` after `spawn` for any placement with a map feature; `Structure` and
  `Zone` no longer install it, and `SpawnContextReader.mapFeatureId` is gone. Docs: architecture
  04 §3, §6, §13, 15 §3, 13 §10, the game-loop plan's GL-16 row, the decisions log, INBOX
  HC-Q58. Architecture 02 and `packages/core/AGENTS.md`: `diagnostics/` may import
  `components/`, as ten invariants already did.
- Fail-first: (1) the factory's condition set to `=== "never"`: red "Missing component
  \"MapFeatureLink\"" (`EntityFactory.test.ts`) and "expected [ undefined, undefined, undefined ]
  to deeply equal [ 'capture-point-lane-0', …(2) ]" (`Simulation.capture.test.ts`); (2) the
  invariant's `entityIds.length < 2` set to `< 3`: red "expected [] to deeply equal [ { …(5) } ]";
  (3) the invariant bucketing unlinked entities under one feature id: red "expected [ { …(5) } ]
  to deeply equal []". Each restored; `cmp` against the saved copy clean.
- Critic (`architecture-reviewer`, round 4, on `b07c3608..`): approve, 0 blockers. Applied: the
  minor (the constants no longer import `entities/` types) and the nits (unlinked entities with
  a group in the test, the `MapFeatureLink` and `Placement` comments, the `MatchBridge` comment
  and 13 §10 name the check, the plan row's docs list). Its better-than-design item (one exported
  type for the feature-keyed groups, so the bridge can read only the groups the invariant checks)
  waits for the owner. Ponytail on the same delta: no cuts.
- Checks run: `npm run check` → `EXIT=0` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl16-dec252-check-2026-11-14.log`): core "Tests 1434
  passed (1434)"; protocol "Tests 18 passed (18)"; client "Tests 1978 passed (1978)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner answers the critic's better-than-design item; GL-16 merges the new head of
  `feat/match-scoring` (phase/3 at `88f5afd8`); its PR opens after #93 merges.

### 2026-11-14 — Phase 3 / GL-16: merge the new head of feat/match-scoring (#93 with phase/3 at 88f5afd8) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: merged `a74ecc20` (PR #93's local head: `feat/match-scoring` with
  `phase/3-sprint-3-work` at `88f5afd8`, #85 minion follow-ups, #86 out-of-combat heal) into
  this branch as `32d305b2`. Conflicts: `StateHasher.test.ts` keeps the tests of both sides;
  architecture 02 has the rows of both sides, 04 the later `last-reviewed`; the decisions log has
  the DEC-234 batch above the DEC-233 and DEC-231 batches (newest first, no DEC number twice);
  this file has #93's entry, then GL-16's.
- Checks run: `npm run check` → `EXIT=0` on `32d305b2` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl16-merge-a74ecc20-check-2026-11-14.log`): core "Tests
  1555 passed (1555)"; protocol "Tests 18 passed (18)"; client "Tests 1978 passed (1978)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner answers the critic round 4 better-than-design item (one exported type for
  the feature-keyed groups); the PR opens after #93 merges into `phase/3-sprint-3-work`.

### 2026-11-15 — Phase 3 / GL-16: merge phase/3 (#93 merged, #79) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: PR #93 merged into `phase/3-sprint-3-work` as `fcc48a7b` (after #79, unit facing
  chevron, at `8dc7d962`). Merged it into this branch as `3a03c7ce`. Conflicts:
  `StateHasher.test.ts` keeps both sides' tests (the map-feature link, the turn); in
  `MatchBridge.test.ts` this branch's `zoneSnapshot` helper replaces the zone literal, so the
  helper gets the `facing` that #79 makes required; architecture 04 takes #79's facing paragraph
  and its `Transform` invariant ("facing is a unit vector") into this branch's re-padded §3
  table, and the later `last-reviewed`; 15 the later `last-reviewed`; this file phase/3's entry,
  then this branch's.
- Checks run: `npm run check` → `EXIT=0` on `3a03c7ce` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl16-merge-fcc48a7b-check-2026-11-15.log`): core "Tests
  1588 passed (1588)"; protocol "Tests 18 passed (18)"; client "Tests 1985 passed (1985)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner answers the critic round 4 better-than-design item (one exported type for
  the feature-keyed groups); then the PR against `phase/3-sprint-3-work`.

### 2026-11-15 — Phase 3 / GL-16: the feature-keyed groups as one typed contract (DEC-255, DEC-256) — refactor/map-feature-link — sholtzman + Claude Code

- What changed: the owner's answers to the critic round 4 and round 5 better-than-design items
  (INBOX HC-Q59, HC-Q60; DEC-255, DEC-256). Core exports the type `FeatureKeyedGroup`, declared
  in `state/Snapshot.types.ts` beside `EntitySnapshot.mapFeatureId` (`keyof Pick<EntitySnapshot,
'health' | 'capture'>`). The invariant's `FEATURE_GROUPS` stays in
  `MapFeatureGroupsUniqueInvariant.constants.ts` and `satisfies Record<FeatureKeyedGroup,
unknown>`, so a missing or an extra group does not compile. `MatchBridge.byFeature(snapshot,
group)` takes a `FeatureKeyedGroup` instead of a closure, so the client cannot read by feature a
  group the invariant does not check; `boundMaxHealth` becomes `boundHealth` (only `max` is
  read). Docs: architecture 03 §5, 13 §10, 15 §3, the game-loop plan's GL-16 row, the decisions
  log, INBOX HC-Q59 and HC-Q60. Owner words: `eternalus-agent-work/game-loop-plan/`
  `owner-answers-2026-11-15-gl16-r4.md` ("build it") and `-r5.md` ("Type in snapshot
  (Recommended)", with "do whichever YOU assess is better"; the session kept that option over the
  critic's, which also moved the list into `state/`).
- Fail-first (`eternalus-agent-work/game-loop-plan/gl16-dec255-breaks.md`, three sets as the test
  changed form; final set): dropping `capture` from `FEATURE_GROUPS` → TS1360 and the test red;
  adding `aether` → TS2353 and the test red; growing the type alone → TS1360; growing the type
  and loosening `satisfies` to `Partial` → only the test's `expectTypeOf` (TS2344); the bridge
  reading `byFeature(snapshot, 'aether')` → TS2345 in `MatchBridge.ts`. Each restored; `cmp`
  against the saved copies clean.
- Critic (`architecture-reviewer`): round 5 on the DEC-255 delta approve, 0 blockers; applied the
  decisions-log wording on DEC-253, this entry, the `expectTypeOf` test, the `boundHealth` TSDoc;
  its better-than-design item became DEC-256. Round 6 on DEC-256: approve, 0 blockers, 3 nits (two doc nits applied: the plan row names the `index.ts` type export, the 15 §3 source column names DEC-256; the third, the runtime `toEqual`, kept as the test's only runtime assertion). Ponytail on both
  deltas: no cuts.
- Checks run: `npm run check` → `EXIT=0` on the DEC-256 tree before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl16-dec256-check-2026-11-15.log`): core "Tests 1589
  passed (1589)"; protocol "Tests 18 passed (18)"; client "Tests 1985 passed (1985)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the PR against `phase/3-sprint-3-work` (Sam runs the push-and-open script).

### 2026-11-16 — Phase 3 / GL-16: merge phase/3 (#127 merged) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: PR #129's review (request-changes, head `bf024289`) found the branch conflicting
  with `phase/3-sprint-3-work` after #127 (CI time limit, DEC-254) merged as `80e0ea13`. Merged it
  into this branch as `113030be`. Conflicts: this file (phase/3's #127 entry, then this branch's
  entries) and the owner decisions log (both sides kept; newest batch first: DEC-255/256, DEC-254,
  DEC-252, DEC-250). Against either side, both files only gain lines. The worktree needed
  `npm ci` first (its `node_modules` predated the server workspace).
- Checks run: `npm run check` → `EXIT=0` on `113030be` before this entry was added
  (`eternalus-agent-work/game-loop-plan/gl16-merge-80e0ea13-check-2026-11-16.log`): core "Tests
  1589 passed (1589)"; protocol "Tests 18 passed (18)"; client "Tests 1985 passed (1985)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner pushes; PR #129's body names the new base, head and check.

### 2026-11-16 — Phase 3 / GL-16: merge phase/3 (#113, #102 merged) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: before the merge of `80e0ea13` was pushed, phase/3 moved to `330e969a` (#113,
  the Vite and Vitest bump; #102, the Duel rules). Merged it into this branch as `f37cb073`.
  Conflicts: `apps/client/src/game/MatchBridge.ts`, imports only (this branch's
  `FeatureKeyedGroup`, `EntitySnapshot` and `PublishedRoster`, plus #102's `opponentOf`,
  `DuelHudState` and countdown constants; the position-lookup imports this branch removed stay
  removed), and this file (phase/3's entries, then this branch's). `npm ci` for #113's lock file.
  The critic (`architecture-reviewer`) on the merge: approve; the PR's diff against phase/3 is
  GL-16's diff, and nothing #102 adds relies on what GL-16 removed (#102's Duel builds structures
  and zones through `EntityFactory.create`, so they carry `MapFeatureLink`). Its one should-fix
  predates this merge: merge `3a03c7ce` had dropped DEC-192's Transform key methods from
  architecture 04's component table; restored (`moveBy`, `moveTo`, `face(direction)`,
  `lookAt(point)`), a docs-only commit.
- Checks run: `npm run check:quick` → exit 0 after `npm ci`. `npm run check` → `EXIT=0` on
  `f37cb073` (`eternalus-agent-work/game-loop-plan/gl16-merge-330e969a-check-2026-11-16.log`):
  core "Tests 1609 passed (1609)"; protocol "Tests 29 passed (29)"; client "Tests 2011 passed
  (2011)"; server "Tests 84 passed (84)"; "Documentation check passed.". After it only docs
  changed (architecture 04 row, this entry): `prettier --check` and `npm run docs:check` on them.
- Next step: the owner pushes; PR #129's body names the new base, head and check.

### 2026-11-18 — Phase 3 / GL-16: merge phase/3 (#101, #99 merged) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: PR #129 became conflicting again when #101 (zoom and minimap keys) and #99 (the
  capture point mini-boss) merged into phase/3 as `af54fe96`. Merged it into this branch as
  `1ad75212`. Conflicts: `packages/core/src/Simulation.ts` (the `spawnZones` TSDoc only: this
  branch's `MapFeatureLink` sentence plus #99's guard-home and `@returns` text), architecture 04
  and 15 (`last-reviewed`: the newer date kept) and this file (phase/3's entries, then this
  branch's). The critic (`architecture-reviewer`) on the merge: approve, no blocker; #99 joins a
  boss and its guards to their zone by the guard post's home entity id, never by position or by a
  map feature, and its guards and boss carry no `MapFeatureLink`, so `map-feature-groups-unique`
  cannot fire from them; the conflict resolution keeps both sides' changes exactly.
- Checks run: `npm run check:quick` → exit 0. `npm run check` → `EXIT=0` on `1ad75212`
  (`eternalus-agent-work/game-loop-plan/gl16-merge-af54fe96-check-2026-11-18.log`): core "Tests
  1644 passed (1644)"; protocol "Tests 29 passed (29)"; client "Tests 2020 passed (2020)"; server
  "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner pushes (one more phase/3 merge is expected first: the #126 → #121 → #120 →
  #119 chain); PR #129's body names the new base, head and check.

### 2026-11-14 — Phase 3 / the player who stays in a Duel wins (DEC-251) — feat/duel-leave-victory — sholtzman + Claude Code

- What changed: the owner's answer to the open part of INBOX HC-Q57 (DEC-251, "A) yes"). When a
  player leaves a live Duel, the server's `DuelMatch.leave` sends the player who stayed
  `match-ended` with `opponent-left` and that player's team as the winner (it sent `null`).
  `selectMatchVerdict` drops its `opponent-left` branch, so the results screen shows VICTORY with
  "Opponent left." under it (`selectResultsView` keeps the status line). The `MatchEnding.winner`
  TSDoc in `@eternalus/protocol` names the rule. Docs: architecture 13 §3 (screens table), the
  decisions log (DEC-251), INBOX HC-Q57 (ticked). Branch from PR #93's head `f14e2661`; its PR
  opens after #93 merges.
- Fail-first: the four changed tests (`DuelMatch.test.ts`, `selectMatchVerdict.test.ts`,
  `selectResultsView.test.ts`, `ResultsScreen.test.tsx`) were run before the production change and
  were red: "expected { type: 'match-ended', …(2) } to deeply equal …", "expected null to be
  'victory'", "expected { verdict: null, …(2) } to deeply equal { verdict: 'victory', …(2) }",
  "expected 'Match results' to be 'VICTORY'". After the change: server `src/match` 15 passed,
  client bridge, results screen and Duel session tests 229 passed.
- Pre-PR gate: critic (`architecture-reviewer`) approve, 0 blockers; where the rule lives (the
  server names the winner, so `MatchEnding.winner` means one thing for both reasons) confirmed;
  its nit on `matchSlice.test.ts` applied (the `opponent-left` fixture now has the winner the
  server sends); its other nits: the check line is this one, and doc 13 already has
  `last-reviewed: 2026-11-14`. Ponytail: one finding applied, `DuelMatch.leave` uses core's
  `opponentOf` instead of its own ternary.
- Checks run: `npm run check` → `EXIT=0` on `f14e2661` plus this change (diff sha256 prefix
  `b0dcfe0770f077b1`, before this line was written; log
  `eternalus-agent-work/game-loop-plan/duel-leave-victory-check2-2026-11-14.log`): core "Tests
  1428 passed (1428)"; protocol "Tests 18 passed (18)"; client "Tests 1969 passed (1969)" (3
  fewer than #93: two `it.each` blocks for the old no-verdict rule became one test each); server
  "Tests 79 passed (79)"; "Documentation check passed.".
- Next step: the PR, after #93 merges into `phase/3-sprint-3-work` (merge the phase branch in
  first).

### 2026-11-14 — Phase 3 / DEC-251: merge the new head of feat/match-scoring (#93 with phase/3 at 88f5afd8) — feat/duel-leave-victory — sholtzman + Claude Code

- What was done: merged `a74ecc20` (PR #93's local head: `feat/match-scoring` with
  `phase/3-sprint-3-work` at `88f5afd8`, #85 minion follow-ups, #86 out-of-combat heal) into
  this branch as `98edd1bc`. Conflict: this file only (#93's merge entry, then this branch's
  DEC-251 entry). The other files merged without conflict; outside this file the diff against
  `a74ecc20` has the same changed lines as `f14e2661..6107cb17`.
- Checks run: `npm run check` → `EXIT=0` on `98edd1bc` before this entry was added
  (`eternalus-agent-work/game-loop-plan/duel-merge-a74ecc20-check-2026-11-14.log`): core "Tests
  1549 passed (1549)"; protocol "Tests 18 passed (18)"; client "Tests 1969 passed (1969)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the PR, after #93 merges into `phase/3-sprint-3-work` (merge the phase branch in
  first).

### 2026-11-15 — Phase 3 / DEC-251: merge phase/3 (#93 merged, #79) — feat/duel-leave-victory — sholtzman + Claude Code

- What was done: PR #93 merged into `phase/3-sprint-3-work` as `fcc48a7b` (after #79, unit facing
  chevron, at `8dc7d962`). Merged it into this branch as `c5aaf39a`. Conflict: this file only
  (phase/3's #79-merge entry, then this branch's entries). The diff against phase/3 is the
  DEC-251 change and this file's entries only.
- Checks run: `npm run check` → `EXIT=0` on `c5aaf39a` before this entry was added
  (`eternalus-agent-work/game-loop-plan/duel-merge-fcc48a7b-check-2026-11-15.log`): core "Tests
  1582 passed (1582)"; protocol "Tests 18 passed (18)"; client "Tests 1976 passed (1976)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner runs the push script; the PR opens against `phase/3-sprint-3-work`.

### 2026-11-15 — Phase 3 / DEC-251: merge phase/3 (#127 merged) — feat/duel-leave-victory — sholtzman + Claude Code

- What was done: PR #127 (CI job limit, DEC-254) merged into `phase/3-sprint-3-work` as
  `80e0ea13`. Merged it into this branch as `708c9422`. Conflicts: this file (#127's entry, then
  this branch's entries) and the owner decisions log (DEC-254's batch above DEC-251's, newest
  first). First link of the stacked merge chain #126 → #121 → #120 → #119: each later branch merges
  the previous one's head, so each PR merges into phase/3 without conflict when they land in that
  order with merge commits.
- Checks run: `npm run check` → `EXIT=0` on `708c9422` before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-stack-126-708c9422.log`): core "Tests 1582
  passed (1582)"; protocol "Tests 18 passed (18)"; client "Tests 1976 passed (1976)"; server
  "Tests 79 passed (79)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner runs the push script; #126 merges into phase/3 after CI, then #121.

### 2026-11-16 — Phase 3 / DEC-251: merge phase/3 (#113, #102 merged) — feat/duel-leave-victory — sholtzman + Claude Code

- What was done: PR #113 (vite/vitest) and PR #102 (duel rules) merged into
  `phase/3-sprint-3-work` (now `330e969a`) after this branch was pushed at `4a72b5f7`. Merged it
  into this branch as `9d106972`. Conflicts: `apps/server/src/match/DuelMatch.ts` (`leave`) and
  this file. `leave` keeps this branch's DEC-251 rule (the player who stays wins): #102 changed the
  same lines only to use core's `opponentOf`, which this branch already uses; #102's `winner: null`
  was the rule DEC-251 replaced. This file: #102's and #113's entries, then this branch's.
  Rebuilds the first link of the stacked merge chain #126 → #121 → #120 → #119.
- Checks run: `npm ci` (#113 changed dependencies), then `npm run check` → `EXIT=0` on `9d106972`
  before this entry was added (`eternalus-agent-work/tower-ruins-and-routes/check-stack-126-r2.log`):
  core "Tests 1602 passed (1602)"; protocol "Tests 29 passed (29)"; client "Tests 2002 passed
  (2002)"; server "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: the owner runs the push script; #126 merges into phase/3 after CI, then #121.

### 2026-11-14 — Phase 3 / A\* search area: merge phase/3 (#85, #86) — refactor/astar-search-area — sholtzman + Claude Code

- What was done: merged phase/3 `88f5afd8` (#85 and #86). #85 added four uses of the old cap
  name, now `pathMaxSearchArea` / `maxSearchArea`: `ai/BotLeaves.test.ts` (two),
  `ai/BotLegendController.test.ts`, `systems/StuckSystem.test.ts`, and the comment in
  `content/ai/stuckDetection.ts`. Their grids use `navCellSize` 5, so the cap stays 6000 cells.
  Conflicts, both sides kept: architecture 10 §6 (#85's stuck-chase sentence, then the search
  area) and 11 §6 (#85's unit-cap and `StuckSystem` text, with `pathMaxSearchArea` for
  `pathMaxExpansions`), the owner decisions log (the DEC-243 batch above the DEC-234 batch) and
  this file.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-merge-phase3-88f5afd8.log`):
  core "Tests 1461 passed (1461)", protocol "Tests 18 passed (18)", client "Tests 1883 passed
  (1883)", server "Tests 79 passed (79)", "Documentation check passed."; then `prettier --check`
  and `npm run docs:check` with this entry.
- Next step: push.

### 2026-11-14 — Phase 3 / A* search area: merge phase/3 (#79, #93) — refactor/astar-search-area — sholtzman + Claude Code

- What was done: merged phase/3 at `8dc7d962` (#79 unit facing chevron). Only this file
  conflicted; both sides are kept. #79 adds no A* call site, so no new `pathMaxExpansions` or
  `maxExpansions` site needed renaming. No code change on this branch.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-merge-phase3-8dc7d962.log`):
  core "Tests 1494 passed (1494)", protocol "Tests 18 passed (18)", client "Tests 1890 passed
  (1890)", server "Tests 79 passed (79)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
  Then merged phase/3 at `fcc48a7b` (#93 match scoring; only this file conflicted, both sides
  kept): full `npm run check` exit 0 (`eternalus-agent-work/tower-ruins-and-routes/astar-search-area/check-merge-phase3-fcc48a7b.log`): core "Tests 1586 passed (1586)",
  protocol 18, client 1979, server 79, docs passed. #93 adds no A* call site either.
- Next step: push.

### 2026-11-15 — Phase 3 / A\* search area: merge #126 (phase/3 with #127) — refactor/astar-search-area — sholtzman + Claude Code

- What was done: merged PR #126's head `4a72b5f7` (`feat/duel-leave-victory` with phase/3 at
  `80e0ea13`, #127 CI job limit) into this branch as `0a176430`. Conflict: this file only (#127's
  and #126's entries, then this branch's). Second link of the stacked merge chain
  #126 → #121 → #120 → #119: this PR merges into phase/3 without conflict right after #126, with
  merge commits.
- Checks run: `npm run check` → `EXIT=0` on `0a176430` before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-stack-121.log`): core "Tests 1586 passed
  (1586)"; protocol "Tests 18 passed (18)"; client "Tests 1976 passed (1976)"; server "Tests 79
  passed (79)"; "Documentation check passed.". Then `prettier --check` and `npm run docs:check` on
  this file.
- Next step: #120 merges this head; the owner runs the push script; #121 merges after #126.

### 2026-11-16 — Phase 3 / A\* search area: merge #126 again (phase/3 with #113, #102) — refactor/astar-search-area — sholtzman + Claude Code

- What was done: PR #113 and PR #102 merged into phase/3 (`330e969a`) after the stacked chain was
  pushed, so #126 merged phase/3 again (`9dfcadda`). Merged that head into this branch as
  `2abf6414`. Conflict: this file only (#126's new entry, then this branch's).
- Checks run: `npm ci` (#113 changed dependencies), then `npm run check` → `EXIT=0` on `2abf6414`
  before this entry was added (`eternalus-agent-work/tower-ruins-and-routes/check-stack-121-r2.log`):
  core "Tests 1606 passed (1606)"; protocol "Tests 29 passed (29)"; client "Tests 2002 passed
  (2002)"; server "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: #120 merges this head; the owner runs the push script; #121 merges after #126.

### 2026-11-14 — Phase 3 / geometry helpers: merge phase/3 (#85, #86) and retarget — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: #85 and #86 merged into phase/3 (`88f5afd8`), so this PR's base moved from
  `fix/minion-stack-followups` to `phase/3-sprint-3-work` (`gh pr edit --base`) and phase/3
  was merged in. It brings #86 (out-of-combat healing). Only this file conflicted; both sides are
  kept. No code change on this branch.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-merge-phase3-88f5afd8.log`): core "Tests 1461 passed (1461)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-14 — Phase 3 / fort geometry helpers: merge phase/3 (#79, #93) — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: merged phase/3 at `8dc7d962` (#79 unit facing chevron). This file and the
  imports of `PathingSystem.ts` conflicted: both sides are kept (#79's `guardOutward` and
  `SpaceQuery`, this branch's `isPointInRect`). #79's new guard-facing code checks a distance,
  not a rectangle, so none of this branch's helpers apply to it.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-merge-phase3-8dc7d962.log`):
  core "Tests 1494 passed (1494)", protocol "Tests 18 passed (18)", client "Tests 1890 passed
  (1890)", server "Tests 79 passed (79)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
  Then merged phase/3 at `fcc48a7b` (#93 match scoring; only this file conflicted, both sides
  kept): full `npm run check` exit 0 (`eternalus-agent-work/tower-ruins-and-routes/fort-geometry-helpers/check-merge-phase3-fcc48a7b.log`): core "Tests 1586 passed (1586)",
  protocol 18, client 1979, server 79, docs passed. #93 adds no inline rectangle or fort-box test.
- Next step: push.

### 2026-11-15 — Phase 3 / fort geometry helpers: merge #121 (with #126, phase/3 with #127) — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: merged PR #121's head `3181b19c` (`refactor/astar-search-area` with #126 and
  phase/3 at `80e0ea13`) into this branch as `2f8e5f8d`. Conflicts, all add-add, both sides kept
  as whole entries: this file (#127's, #126's and #121's entries, then this branch's), `INBOX.md`
  and the owner decisions log (this branch's critic item and DEC-244 batch on top, newest first).
  Git split this file's conflict through shared lines of two entries, so it was resolved as one
  span (`eternalus-agent-work/tower-ruins-and-routes/resolve-span-both.py`); against each side the
  result removes no lines except the other side's own edits. Third link of the stacked merge chain
  #126 → #121 → #120 → #119.
- Checks run: `npm run check` → `EXIT=0` on `2f8e5f8d` before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-stack-120.log`): core "Tests 1590 passed
  (1590)"; protocol "Tests 18 passed (18)"; client "Tests 1976 passed (1976)"; server "Tests 79
  passed (79)"; "Documentation check passed.". Then `prettier --check` and `npm run docs:check` on
  this file.
- Next step: #119 merges this head; the owner runs the push script; #120 merges after #121.

### 2026-11-16 — Phase 3 / fort geometry helpers: merge #121 again (#126, phase/3 with #113, #102) — refactor/fort-geometry-helpers — sholtzman + Claude Code

- What was done: PR #113 and PR #102 merged into phase/3 (`330e969a`) after the stacked chain was
  pushed; #126 and #121 merged it again. Merged #121's new head `05cf3d4e` into this branch as
  `b221906f`. Conflict: this file only (#121's new entry, then this branch's).
- Checks run: `npm ci` (#113 changed dependencies), then `npm run check` → `EXIT=0` on `b221906f`
  before this entry was added (`eternalus-agent-work/tower-ruins-and-routes/check-stack-120-r2.log`):
  core "Tests 1610 passed (1610)"; protocol "Tests 29 passed (29)"; client "Tests 2002 passed
  (2002)"; server "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: #119 merges this head; the owner runs the push script; #120 merges after #121.

### 2026-11-14 — Phase 3 / gate reach: merge phase/3 (#85, #86) and retarget — feat/gate-reach — sholtzman + Claude Code

- What was done: #85 and #86 merged into phase/3 (`88f5afd8`), so this PR's base moved from
  `fix/minion-stack-followups` to `phase/3-sprint-3-work` (`gh pr edit --base`) and phase/3
  was merged in. It brings #86 (out-of-combat healing). Only this file conflicted; both sides are
  kept. No code change on this branch.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-merge-phase3-88f5afd8.log`): core "Tests 1459 passed (1459)", protocol
  "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed (79)",
  "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry.
- Next step: push.

### 2026-11-14 — Phase 3 / gate reach: merge phase/3 (#79, #93) — feat/gate-reach — sholtzman + Claude Code

- What was done: merged phase/3 at `8dc7d962` (#79 unit facing chevron). Only this file
  conflicted; both sides are kept. No code change on this branch.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-merge-phase3-8dc7d962.log`):
  core "Tests 1492 passed (1492)", protocol "Tests 18 passed (18)", client "Tests 1890 passed
  (1890)", server "Tests 79 passed (79)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
  Then merged phase/3 at `fcc48a7b` (#93 match scoring; only this file conflicted, both sides
  kept): full `npm run check` exit 0 (`eternalus-agent-work/tower-ruins-and-routes/gate-reach/check-merge-phase3-fcc48a7b.log`): core "Tests 1584 passed (1584)",
  protocol 18, client 1979, server 79, docs passed.
- Next step: push.

### 2026-11-15 — Phase 3 / gate reach: merge #120 (with #121, #126, phase/3 with #127) — feat/gate-reach — sholtzman + Claude Code

- What was done: merged PR #120's head `813823ac` (`refactor/fort-geometry-helpers` with #121,
  #126 and phase/3 at `80e0ea13`) into this branch as `f2623841`. Conflicts, all add-add, both
  sides kept as whole entries: this file at three places (#120's entries before this branch's;
  the last place resolved as one span with
  `eternalus-agent-work/tower-ruins-and-routes/resolve-span-both.py`, as git split it through
  shared lines) and `INBOX.md` (this branch's critic item on top). Entry headings: 438 at
  phase/3 `fcc48a7b`, 5 more on this branch, 17 more on #120's head, 460 after the merge. Last
  link of the stacked merge chain #126 → #121 → #120 → #119.
- Checks run: `npm run check` → `EXIT=0` on `f2623841` before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-stack-119.log`): core "Tests 1592 passed
  (1592)"; protocol "Tests 18 passed (18)"; client "Tests 1976 passed (1976)"; server "Tests 79
  passed (79)"; "Documentation check passed.". Then `prettier --check` and `npm run docs:check` on
  this file.
- Next step: the owner runs the push script; after CI, #126, #121, #120 and #119 merge into
  phase/3 in that order with merge commits.

### 2026-11-16 — Phase 3 / gate reach: merge #120 again (#121, #126, phase/3 with #113, #102) — feat/gate-reach — sholtzman + Claude Code

- What was done: PR #113 and PR #102 merged into phase/3 (`330e969a`) after the stacked chain was
  pushed; #126, #121 and #120 merged it again. Merged #120's new head `09566db4` into this branch
  as `c0aa9895`. Conflict: this file only (#120's new entry, then this branch's).
- Checks run: `npm ci` (#113 changed dependencies), then `npm run check` → `EXIT=0` on `c0aa9895`
  before this entry was added (`eternalus-agent-work/tower-ruins-and-routes/check-stack-119-r2.log`):
  core "Tests 1612 passed (1612)"; protocol "Tests 29 passed (29)"; client "Tests 2002 passed
  (2002)"; server "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check`
  and `npm run docs:check` on this file.
- Next step: the owner runs the push script; after CI, #126, #121, #120 and #119 merge into
  phase/3 in that order with merge commits, with no other merge into phase/3 in between.

### 2026-11-19 — Phase 3 / gate reach: stacked chain round 3 on phase/3 af54fe96 (#101, #99) — feat/gate-reach — sholtzman + Claude Code

- What was done: PR #101 and PR #99 merged into phase/3 (`af54fe96`) after round 2 was built.
  Round 3 rebuilds the stacked merge chain #126 → #121 → #120 → #119; each link merges the
  previous link's new head:
  - #126 `feat/duel-leave-victory`: phase/3 `af54fe96` into `9dfcadda` as `c49e2f45`. Conflict:
    this file only (#101's and #99's entries first).
  - #121 `refactor/astar-search-area`: `c49e2f45` into `05cf3d4e` as `49404432`. Conflicts:
    `INBOX.md` and the owner decisions log (add-add, both sides kept, #121's item and batch
    first) and doc 11 `last-reviewed` (later date kept).
  - #120 `refactor/fort-geometry-helpers`: `49404432` into `09566db4` as `0ede127d`. No conflict.
  - #119 (this branch): `0ede127d` into `6c0fd810` as `882a7421`. Conflicts: docs 07 and 18
    `last-reviewed` (later date kept); doc 18's status paragraph merged with both sides' text.
  - Each link's own diff over the previous link is the same as in round 2 (sorted diff lines
    compared), except the `last-reviewed` lines.
- Checks run: the pre-commit `check:quick` passed on each merge commit. The owner chose one full
  check on this branch's tree, which holds all four PRs' code, plus green CI on each head before
  its merge (machine load). `npm run check` → `EXIT=0` on `882a7421` before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-stack-119-r3.log`): core "Tests 1647 passed
  (1647)"; protocol "Tests 29 passed (29)"; client "Tests 2011 passed (2011)"; server "Tests 84
  passed (84)"; "Documentation check passed.". Then `prettier --check` and `npm run docs:check` on
  this file.
- Next step: the owner runs the push script, then the merge script. It merges #126, #121, #120
  and #119 into phase/3 in that order with merge commits, each only with green CI, and stops if
  another PR merges into phase/3 in between.

### 2026-11-17 — Phase 3 / corner camp boss (interim), PR #91 reviews (swholtzman, claudiodh, SamarjitBhogal) — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (`af54fe96`, with #85 and #99) onto the
  local 2026-11-13 commit `3031f88d` (B4, S1, S-1, never pushed). Code resolved onto phase/3's
  shapes: `structureCatalogue.ts` keeps phase/3's literal rows plus a `corner-camp` row; the
  aggro and mob catalogues keep both sides. Docs, `INBOX.md`, this file and the decisions log
  keep both sides; DEC-236 and DEC-237 rows appear once each. B3: `CORNER_BOSS_AGGRO` is a
  `GuardAggroRuleDefinition`, `{ ...CAMP_MOB_AGGRO, id: 'corner-boss', acquisitionRadius }`; the
  `corner-camp` plan uses activation `{ at: 'match-start' }` and respawn
  `{ kind: 'group', seconds: 300 }` (DEC-12; `group`, not the brief's `each`, because only
  `group` emits `camp-cleared` and with one boss both respawn at the same tick). Leash tolerance
  stays 7 m: DEC-181's sum for this boss is about 6.08 m, above the 5.5 m; the comment is fixed
  and `INBOX.md` asks the owner. `corner-boss` joins the AI56-F4 boss exemption as #99's boss
  did. The DEC-181 test no longer counts a neutral home's mobs as targets of a neutral guard
  (neutral units are allies); without that, the 1.5 m corner boss pushed the capture point
  boss's sum to 5.69 m. B2: `xpValue: 0` and a `corner-boss` row in `XP_SOURCES.teamKills`,
  `{ xp: 500, maxLevels: 2 }` (DEC-237); `Simulation.cornerBoss.test.ts` kills the boss for real and checks
  every light Legend is paid and ends at level 3, the dark Legend gets nothing, `camp-cleared`
  fires once, and the boss returns to its post 300 s later. B4/S1: `cornerCampRing.ts` reads
  `GUARD_LEASH.postGap`. Docs 05 and 07 updated.
- Break once: (1) `teamKills` `maxLevels` 3 → the real-kill test fails (levels 4, expected 3);
  it first passed because it read the cap from the same content, so it now pins DEC-237's 2.
  (2) corner `leashTolerance` 6 → the DEC-181 test fails for `corner-boss`. (3) `corner-boss`
  out of `BOSS_MOBS` → AI56-F4 fails (25.5 vs 19.5). (4) the leash 5 m longer → S-1 fails.
  (5) acquisition 1 m short → `cornerCampRing.test.ts` fails. (6) the ring's `radius` 2 →
  `Simulation.mapObjects` fails (0 bosses per camp); a 3 m `RADIUS` broke every map test via
  map-object overlap, so this break moves only the radius. (7) `MapView` ignoring
  `featureSizes` → its ring test fails. Each was restored.
- Pre-PR gate: critic (`architecture-reviewer`) PASS, no blockers; its two should-fix items (the
  tolerance comment's target size, the 7 m tolerance in `INBOX.md`) and two nits (import order,
  doc 05 wrap) applied; better-than-design items (ring radius on the map feature, already in
  `INBOX.md`; read a home's team instead of guessing neutrality in `guardPlans.test.ts`) left for
  sign-off. Ponytail review: ship; one cut applied (`POST_REACH` inlined).
- Checks run: `npm run check` (2026-11-17) → exit 0: "All matched files use Prettier code
  style!"; core "Test Files 269 passed (269)", "Tests 1645 passed (1645)"; protocol "Tests 29
  passed (29)"; client "Test Files 298 passed (298)", "Tests 2015 passed (2015)"; server "Test
  Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 3.14s"; "Documentation check
  passed." This entry was added after that run (docs only).
- Next step: push `feat/bosses-p3`, update the PR #91 body, re-request review.

### 2026-11-19 — Phase 3 / corner camp boss (interim), PR #91 B6 (SamarjitBhogal) — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: B6, the corner boss now sees its whole ring. On a generated map the camp's own
  objects push the boss's post away from the camp, so the old acquisition radius (ring radius +
  camp footprint + post gap, 25.5 m) missed an intruder inside the ring on the far side.
  `CORNER_CAMP_RING.acquisitionRadius` is now the ring's diameter (`2 * RADIUS`, 45 m);
  `GuardController` still only takes targets inside the leash from home, so the boss ignores
  everyone outside the ring. New `Simulation.cornerBossRing.test.ts` puts an enemy Legend inside
  the ring straight across the camp from the post on a generated map and checks the boss leaves
  its post; `cornerCampRing.test.ts` pins the diameter. `Match.test.ts` checks every corner
  camp's ring is drawn at `2 × CORNER_CAMP_RING.radius` (S1). `structureCatalogue.ts` shares one
  `CAMP_BODY` across the forest and corner camp rows. Docs 07, the phase 3 plan's sprint 3.6
  boss item (the gap: `leashed-chase` steers straight and stops on the camp's objects) and
  `INBOX.md` (45 m vision) updated.
- Checks run: `npm run check` (2026-11-19, run by the human) → exit 1 only on two timeouts in
  files this change does not touch: core "Tests 2 failed | 1644 passed (1646)",
  `Simulation.duel.test.ts` "Test timed out in 60000ms" and `Simulation.flowFields.test.ts`
  "Test timed out in 120000ms"; client "Tests 2016 passed (2016)"; server "Tests 84 passed
  (84)". Both files then passed alone: "Test Files 2 passed (2)", "Tests 11 passed (11)". Not
  re-run; CI runs it on push.
- Next step: watch CI on `feat/bosses-p3`, post the B6 reply to Sam, update the PR #91 body.

### 2026-11-19 — Phase 3 / merge phase/3 (#119, #120, #121, #126) into feat/bosses-p3 — feat/bosses-p3 — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (`d85bc2f5`) into `feat/bosses-p3`. Only
  `INBOX.md`, this file and the owner decisions log conflicted; both sides kept (phase/3's first,
  then this branch's), decision batches newest first, every DEC row once.
- Checks run: `npx prettier --write` on the three files; `npm run docs:check`. npm run check:
  pending, run by Aryan.
- Next step: Aryan runs `npm run check`, then pushes.

### 2026-11-12 — Phase 3 / minion follow-ups: content durations become ticks at load (DEC-241) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: five loaders (`loadAggroRules`, `loadStuckDetection`, `loadMinionVeterancy`,
  `loadSpawnWaves`, `loadGuardPlans`) turn seconds into ticks once; `LeashBehaviour`,
  `StuckSystem`, `VeterancySystem`, `SpawnSystem` and `GuardRoster` read ticks.
  `TickRate.roundToTicks` keeps 0 s at 0 ticks. Wave timing is checked in the loader, now for
  every authored wave, not only for the spawners on the map. Branch cut from #85's head.
- Critics: correctness PASS (a 9000-tick match hashes the same as the base for seeds 1 and 2);
  its aura-cadence test gap is closed (the new assertion failed under a mutation). Ponytail: the
  repeated `ScheduledWave.everyTicks` is removed.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-2.log`).
- Next step: open the PR after #85 merges into phase/3.

### 2026-11-12 — Phase 3 / content durations at load (DEC-241): merge of fix/minion-stack-followups (phase/3 with #51, #52) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`18c50e9d`), which
  merges phase/3 at `3dc9e908` (#51 object pool, #52 status polarity and control class). Only
  PROGRESS conflicted; both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-3.log`).
- Next step: pre-PR gate; open the PR after #85 merges into phase/3.

### 2026-11-12 — Phase 3 / content durations at load (DEC-241): pre-PR critic — refactor/durations-at-load — sholtzman + Claude Code

- What was done: the `architecture-reviewer` critic read `18c50e9d..131f5008`: no blockers. Built
  its better-than-design item 1: `loadAggroRules`, `loadStuckDetection`, `loadMinionVeterancy`
  and `loadGuardPlans` now reject a time that is negative or not finite, through one helper
  (`content/assertValidSeconds.ts`), as `loadSpawnWaves` already did for waves. The four new
  tests failed first ("expected function to throw an error, but it didn't"). The loaders and
  `ai.types.ts` now cite architecture 03 §8 (the rule) instead of §11. Rejected item 2 (derive
  the loaded types with a mapped type): it hides the per-field TSDoc for about 60 lines saved.
  Not changed: the same §11 citation in `loadStatusEffects`, `loadWeapons` and
  `loadDefaultContent` (not in this branch's diff).
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-4.log`).
- Next step: open the PR after #85 merges into phase/3.

### 2026-11-13 — Phase 3 / content durations at load (DEC-241): merge of fix/minion-stack-followups (phase/3 with #97) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`9c7194d0`), which
  merges phase/3 at `9e2516cf` (#97 duel server). Only PROGRESS conflicted; both sides kept. No
  code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-5.log`).
- Next step: open the PR after #85 merges into phase/3.

### 2026-11-13 — Phase 3 / content durations at load (DEC-241): merge of fix/minion-stack-followups (phase/3 with #81) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2e8df5bc`), which
  merges phase/3 at `76d1007d` (#81 minion plan MVP gaps, docs only). Only PROGRESS conflicted;
  both sides kept. No code conflict.
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-6.log`).
- Next step: open the PR after #85 merges into phase/3.

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): merge of fix/minion-stack-followups (phase/3 with #96) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged the local head of `fix/minion-stack-followups` (`2129a73e`), which
  merges phase/3 at `a99c3129` (#96 bug tracker, docs only). This file and the owner decisions
  log conflicted; both sides are kept (the log has the DEC-247 to DEC-249 batch above the
  DEC-241 batch, no DEC number is used twice). No code change.
- Checks run: full `npm run check` exit 0 before this entry was added
  (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-7.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: open the PR (base phase/3) when #85 merges.

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): merge of phase/3 (#85, #86) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `88f5afd8` (#85 minion stack follow-ups and
  #86 out-of-combat healing merged). Only this file conflicted; it is rebuilt from phase/3's copy
  plus the entries only this branch has. No code conflict. #86 brings a sixth duration that a
  system converts at read time; the next entry moves it to load.
- Checks run: the full `npm run check` ran on this merge together with the next entry's change,
  not on the merge alone (`eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-8.log`).
- Next step: the healing durations at load (next entry).

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): out-of-combat healing durations at load — refactor/durations-at-load — sholtzman + Claude Code

- What was done: #86 converts the healing delay and the structure quiet time from seconds to
  ticks in `OutOfCombatHealingSystem`'s constructor, a sixth reader that DEC-241 covers. The
  content type splits into `AuthoredOutOfCombatHealing` (seconds) and `OutOfCombatHealing`
  (ticks); the new `loadOutOfCombatHealing` converts both once with `roundToTicks` (the same
  rounding #86 used, so no tick value changes) and rejects a negative or non-finite time
  (`assertValidSeconds`). The system reads only ticks. The rates stay per second: DEC-241 covers
  durations only. The DEC-241 row and the healing paragraph of architecture 04 say so. Fail-first
  breaks, each restored after: loader without rounding (1 test red), system delay compared with
  `< 0` (3 red), quiet time `* 3` (4 red).
- Checks run: full `npm run check` exit 0 before this entry was added (core 255 files / 1478
  tests, client 285 / 1883, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-8.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: critic re-check on this change, then open the PR (base phase/3).

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): critic on the healing change, rates per tick — refactor/durations-at-load — sholtzman + Claude Code

- What was done: the `architecture-reviewer` critic read `e67bcc08..55b3861e`: no blockers, three
  nits, two better-than-design items; all five are built. (1) `loadOutOfCombatHealing` also turns
  the two healing rates (`healthFractionPerSecond`, a bonus's `fractionPerSecond`) into per-tick
  values, so `OutOfCombatHealingSystem` keeps no tick rate and sees only ticks (architecture 03
  §10, `packages/core/AGENTS.md`). The division is the same, so no value changes. This replaces
  the previous entry's "the rates stay per second". (2) The loader rejects a rate that is
  negative or not finite; `assertValidSeconds` takes the unit its message prints (`s` or
  `per s`). Nits: a delay of 0 s loads as 0 ticks (test); the DEC-241 row says #86 added the
  sixth reader after the owner's answer; the row no longer reads as a ruling that rates stay per
  second. The loader test now uses its own authored record, not the tuned numbers. `INBOX.md`
  asks the owner to sign off (1) and (2). Ponytail on the delta: nothing to cut. Fail-first
  breaks, each restored after (`cmp`): base rate not divided (14 red), bonus not divided (10),
  delay with the one-tick floor (1), validator ignores NaN and Infinity (3), unit ignored (2),
  rate check removed (1), system base rate doubled (12), system ignores the bonus (8).
- Checks run: full `npm run check` exit 0 before this entry was added (core 255 files / 1481 tests, client 285 / 1883, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-9.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: critic re-check on this change, then open the PR (base phase/3).

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): critic round 2, unit-free check and `TickRate.perTick` — refactor/durations-at-load — sholtzman + Claude Code

- What was done: the critic re-read `55b3861e..3eb2b4f9`: no blockers, three nits, one
  better-than-design item. Built: the check takes any unit, so `assertValidSeconds` is renamed
  `assertNonNegativeFinite` (its parameters are `values` and `value`; the function and its six
  callers are new on this branch); the rate formula is `TickRate.perTick`, next to the time
  formulas, and `loadOutOfCombatHealing` uses it (the same division, so no value changes); the
  DEC-241 row cites `loadDefaultContent` (speed and acceleration) as the precedent for rates per
  tick. Kept: the healing loader checks its times and its rates in two calls, so a bad time hides
  a bad rate in the message (the critic accepted this). Not changed: `loadDefaultContent` still
  divides speed and acceleration by the tick rate itself (outside this branch's diff). Fail-first
  break, restored after (`cmp`): `perTick` divides by one tick more (14 red). `INBOX.md` item
  extended with (3).
- Checks run: full `npm run check` exit 0 before this entry was added (core 255 files / 1482 tests, client 285 / 1883, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-10.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: critic round 3 on this change (last of three), then open the PR (base phase/3).

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): critic round 3, wording — refactor/durations-at-load — sholtzman + Claude Code

- What was done: the critic re-read `3eb2b4f9..de41218b` (round 3, the last of three): approve,
  no blockers, two wording nits, both applied. The `TickRate` class TSDoc says "the formulas the
  content loaders share" (not every loader uses it yet: `loadDefaultContent` divides by the tick
  rate itself); two `assertNonNegativeFinite` test titles say "values", not "times". No code
  change, so no fail-first break.
- Checks run: full `npm run check` exit 0 before this entry was added (core 255 files / 1482 tests, client 285 / 1883, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-11.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: the owner pushes the branch and opens the PR (base phase/3).

### 2026-11-14 — Phase 3 / content durations at load (DEC-241): merge of phase/3 (#79) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `8dc7d962` (#79 unit facing chevron merged
  after PR #125 opened, so #125 conflicted). Three docs conflicted: `INBOX.md` keeps both items;
  architecture 04 keeps this branch's `last-reviewed` (2026-11-14); this file is rebuilt from
  phase/3's copy plus the entries only this branch has. No code conflict: in `GuardRoster`,
  `SpawnSystem`, `Simulation` and `DefaultSystemPipeline` #79 adds only the start facing and
  TSDoc, which do not touch the durations.
- Checks run: full `npm run check` exit 0 on this merge before this entry was added (core 256 files / 1515 tests, client 286 / 1890, server 20 / 79, protocol 1 / 18;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-12.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: the owner pushes the merge to PR #125.

### 2026-11-16 — Phase 3 / content durations at load (DEC-241): merge of phase/3 (#93, #127, #113, #102), PR #125 review fixes, DEC-262 — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `330e969a` (#93 match scoring, #127 CI time
  limit, #113 Vite and Vitest, #102 Duel rules merged after PR #125 opened). Two files conflicted:
  this file (rebuilt from phase/3's copy plus the entries only this branch has) and
  `DefaultSystemPipeline.ts`, which keeps #102's `DuelRoundSystem` line and this branch's
  `loadOutOfCombatHealing(tickRate)`. #102 adds no duration read at run time (its countdown is
  `GameConfig`, outside DEC-241). PR #125 reviews: claudiodh's should-fix, a `loadSpawnWaves`
  test that a wave of a structure kind no map builds is still checked (failed first: with the
  check limited to the shipped kinds, 1 red; restored, `cmp` identical); Samarjit's nit, a
  comment on why `loadSpawnWaves` does not use `assertNonNegativeFinite`. The owner signed off
  DEC-241's better-than-design items and its sixth reader (DEC-262, question dialog): the
  decisions-log row, the DEC-241 row, architecture 04, `assertNonNegativeFinite`,
  `TickRate.perTick` and `loadOutOfCombatHealing` cite it, and the `INBOX.md` item is closed.
- Checks run: full `npm run check` exit 0 before this entry was added (core 267 files / 1628 tests, client 297 / 2005, server 21 / 84, protocol 1 / 29;
  `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-13.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: the owner pushes the merge, posts the sign-off on PR #125 and asks claudiodh to
  review again.

### 2026-11-18 — Phase 3 / content durations at load (DEC-241): merge of phase/3 (#101, #99) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `af54fe96` (#101 bound key actions and #99
  capture point boss, merged after PR #125's last push). #99 changed the guard plan's
  `activation` and `respawn` into tagged forms with two new times in seconds
  (`activation.delaySeconds`, `respawn.seconds`) that `GuardRoster` turned into ticks at run time.
  DEC-241 covers both: `AuthoredGuardPlan` holds the seconds, `loadGuardPlans` turns them into
  `delayTicks` and `ticks` and rejects a negative or non-finite one, and `GuardRoster` reads only
  ticks. #99's delay check moved from `SpawnSystem` to the loader, with its three cases
  (`loadGuardPlans.test.ts`); the `guards` and `guardPlans` options (pipeline, `Simulation`) take
  authored plans and the pipeline loads them; #99's two capture point aggro rules are typed
  `AuthoredGuardAggroRule`. Conflicts: architecture 04 and 11 (`last-reviewed` 2026-11-16; 11
  keeps #99's guard-post boss wording and this branch's load-time text), the decisions log
  (DEC-241's batch above DEC-237's, newest first), this file (phase/3's copy plus the entries only
  this branch has). The new loader tests failed first: with the delay neither converted nor
  checked, 4 red; restored, `cmp` identical, 6 green. Critic (`architecture-reviewer`) on the
  resolution: approve, no blockers; its two wording nits are applied (`SpawnSystem.types.ts`
  `guards` TSDoc names zones; `INBOX.md` names `AuthoredGuardPlan.activation`).
- Checks run: full `npm run check` exit 0 on this merge before this line was added (core 274 files / 1664 tests, protocol 1 / 29, client 298 / 2014, server 21 / 84,
  "Documentation check passed."; `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-14.log`);
  then `prettier --check` and `npm run docs:check` on this file.
- Next step: the owner pushes the merge after the stacked chain #126 → #121 → #120 → #119 lands;
  then phase/3 merges into this branch again before PR #125 merges.

### 2026-11-19 — Phase 3 / content durations at load (DEC-241): merge committed, HC-B9 asked — refactor/durations-at-load — sholtzman + Claude Code

- What was done: committed the merge of phase/3 `af54fe96` (`e04e1a27`; the first try was killed
  for low memory). `INBOX.md` HC-B9 asks the owner to sign off the merge critic's two
  better-than-design items, both older than this PR and not built: one source for the
  countdown-end tick (`SpawnSystem`, `GuardRoster`, `LeashBehaviour`) and `assistWindowSeconds`
  turned into ticks by a loader.
- Checks run: the pre-commit `check:quick` on `e04e1a27`: exit 0; `prettier --check` and
  `npm run docs:check` on this file and `INBOX.md`.
- Next step: as the entry above; HC-B9 waits for the owner.

### 2026-11-19 — Phase 3 / content durations at load (DEC-241): merge of phase/3 (#126, #121, #120, #119) — refactor/durations-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `d85bc2f5` (the stacked chain #126, #121,
  #120, #119). Conflicts: `DefaultSystemPipeline`'s imports (this branch's `loadSpawnWaves`
  beside #119's structure catalogue types; `SPAWN_WAVES` stays unused), the decisions log (the
  two 2026-11-13 batches, DEC-244 and DEC-243, above DEC-241's, newest first) and this file
  (phase/3's copy plus the entries only this branch has). The chain adds no time in seconds, so
  no loader changes. The client has 3 fewer tests: #126 (DEC-251) turned two `it.each` tests
  into one test each.
- Checks run: full `npm run check` exit 0 on this merge before this entry was added (core 275
  files / 1674 tests, protocol 1 / 29, client 298 / 2011, server 21 / 84, "Documentation check
  passed."; `eternalus-agent-work/pr-review-2026-10-29/pr85/check-durations-15.log`); then
  `prettier --check` and `npm run docs:check` on this file.
- Next step: the owner pushes the branch (`push-125-r3.sh`), then merges PR #125.

### 2026-11-20 — Phase 3 / visuals branch sync — feat/visuals-and-design — Codex

- What was done: merged all 74 missing Phase 3 commits through `5a7cc8dc` into the
  existing visuals branch at `50f9a082`. Preserved both sides of the progress history and
  owner-decision log conflicts, including DEC-238. Source changes merged automatically;
  MapSceneryBuilder adopts the shared geometry helpers. Existing visual content and rendering
  files are unchanged, including the map, camps, biomes, weather, unit artwork and camera.
  The character-sprites branch is untouched by this task.
- Checks run: `npm run check:quick` exit 0; 65 focused map/scenery tests passed;
  full `npm run check` exit 0 (core 1,702, client 2,038, protocol 29, server 84;
  3,853 total). Verbatim final output: "Checked 128 Markdown files under docs/.",
  "Documentation check passed." Logs are in the main workspace:
  `.phase3-visuals-quick.log`, `.phase3-visuals-focused.log`, `.phase3-visuals-full.log`.
- Next step: commit and push the verified merge as requested, then confirm PR #90's
  published head and mergeability against Phase 3. Existing review sign-offs remain separate
  from successful merge verification.

### 2026-11-20 — Phase 3 / Duel: Legends start at max level (SCRUM-444) — feat/duel-legend-max-level — claudiodh + Claude Code

- What was done: in a Duel every Legend now enters at its level curve's cap, minions at their
  normal level. `DUEL_RULES.legendsStartAtMaxLevel` (content) is passed by `Simulation` as
  `ProgressionContent.legendsStartAtMaxLevel` only for a Duel; `ProgressionSystem` then raises
  each spawned Legend to the cap with the usual per-level health and aether raises, emitting no
  `xp-gained` or `level-up`. Mobs have no `Progression` and are untouched. Test: `Simulation: a
Duel` > "starts both Legends at max level and spawns minions at their normal level
  (SCRUM-444)" (red with the rule off: level 1, not 50). Architecture 05 §13 and 12 updated;
  `INBOX.md` (DEC-36 item) lists the decisions taken. Max-level Legends have about 4.9 times the
  health against the same damage, so Duel kills take about 3 times as many ticks; the three
  fight tests in `Simulation.duel.test.ts` got a 180 s timeout (`FIGHT_TIMEOUT_MS`), since the
  kill-target test passed the 60 s default under coverage.
- Checks run: full `npm run check` (see the PR).
- Next step: the pre-PR gate (critic, ponytail), then the PR into `phase/3-sprint-3-work`.

### 2026-11-19 — Phase 3 / the match-start countdown overlay (DEC-278) — feat/match-start-countdown — sholtzman + Claude Code

- What was done: built the owner's ruling of 2026-11-19 (DEC-278, written as its own batch in the
  owner decisions log). Core `MatchSnapshot` gains `countdownEndTick` (from config, set in
  `GameState.snapshot()`), so the countdown holds after its `countdown-over` mark has left
  `upcoming`. `MatchBridge` derives the countdown for both modes into `match-clock`
  (`countdown`: 10 to 1 locally, 3 to 1 and START in a Duel, else `null`) and counts match time
  and `match-ended.durationSeconds` from the countdown's end (core's `durationTicks` unchanged).
  New `ui/hud/MatchCountdown` draws it over the whole match screen: a tinted veil, the character
  select's red Cinzel numerals and glow, each number struck in (`--motion-medium`, off under
  reduced motion), no pointer events (DEC-88). `DuelHud` keeps only the score; its countdown
  tests moved to `MatchCountdown.test.tsx`. Architecture 13 §3 and §5 and 03 §12 updated.
  Fail-first: core countdown scenario (`countdownEndTick` missing), 15 `MatchBridge` tests and
  the missing `MatchCountdown` module failed before the build; the first full check then failed
  `motionTokens.test.ts` on the overlay's literal `1s` animation, fixed with the token.
- Checks run: `npm run check` → `EXIT=1` on the first run (client "1 failed | 2020 passed",
  `motionTokens.test.ts`; `eternalus-agent-work/game-loop-plan/check-countdown-2026-11-19.log`).
  After the fix, `npm run check` → `EXIT=0` before this entry was added
  (`eternalus-agent-work/game-loop-plan/check-countdown-2026-11-19-r2.log`): core "Tests 1647
  passed (1647)"; protocol "Tests 29 passed (29)"; client "Tests 2021 passed (2021)"; server
  "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: commit, then the pre-PR gate (critic, ponytail, re-check) and the PR on base
  `phase/3-sprint-3-work`.

### 2026-11-20 — Phase 3 / the match-start countdown: DEC-282 built and recorded, merge of phase/3 (#125) — feat/match-start-countdown — sholtzman + Claude Code

- What was done: built the owner's answers to the DEC-278 critic's round 1 (DEC-282). Core:
  `timelineMarkTick` counts `atFraction` marks from the countdown's end (default marks
  13_800/27_300/40_800); `MatchResult.matchTicks` is the match time and `MatchBridge`'s match
  length reads it; the capture-point checkpoint plan's `delaySeconds` goes from 440 to 450.
  Client: UE-03 (`SettingsController` writes `data-reduce-motion` on `<html>`; every
  reduced-motion rule has its twin), the `uiEnhancements` switch (`data-ui-enhancements`,
  `?dev=1&ui=`), and UE-01 on one shared `Countdown` for the character select and the
  match-start overlay (the strike-in is gone). Docs: the DEC-282 row; architecture 12 §2, §3, §10,
  §12 and 13 §3, §7, §10; plan notes in game-loop-and-results-plan §4.2 and ui-enhancements-plan
  §1; reference 15 CD-48; INBOX Done entry. Merged `origin/phase/3-sprint-3-work` `5a7cc8dc`
  (#125): conflicts only in this file and the decisions log, both sides kept.
- Checks: pre-commit `check:quick` passed on each commit. The full `npm run check` on the merge
  is the next step; its result goes in the next entry.
- Next step: full check, critic round 2, ponytail, re-check, PR on base `phase/3-sprint-3-work`.
  Three owner calls are open on the "Countdown PR Calls" page (win/lose urgency, the overlay's
  10 s line, the UE visual shots and performance check), and HC-B9 (1) on the Owner Calls page.

### 2026-11-20 — Phase 3 / the match-start countdown: live region at the app root (M1), HC-B9 (1), critic round 2 minors — feat/match-start-countdown — sholtzman + Claude Code

- What was done: `94f3aaf8` first fix for DEC-282 (7); `50e0aca2` critic round 2 M1: one polite
  live region at the app root (`ui/components/LiveRegion.tsx`), mounted by `App` outside the
  screen switch, and each countdown portals its line into it (no VoiceOver check yet).
  `61928f1e` HC-B9 (1), DEC-285: core keeps the countdown's end tick once as
  `MatchState.countdownEndTick`; `SpawnSystem`, `GuardRoster`, `LeashBehaviour`, `MatchDirector`
  and the snapshot read it. Critic BTD4 with it: `timelineMarkTick` takes a named `TimelineFrame`.
  Fail-first: the stored tick + 30 turned 35 core tests red across all five readers
  (`eternalus-agent-work/game-loop-plan/hcb9-breaks-2026-11-20.md`). `fe0a08d9` and `dee5850d`:
  critic round 2 m2 (reference 15 CD-49, the overlay), m3 (HC-C1 lists the shots), m5 (INBOX
  450 s), n1, n2, n5, n6. BTD2 and BTD3 are not built (owner call).
- Checks: `npm run check` on `94f3aaf8` → `EXIT=0` (core "Tests 1678 passed (1678)", protocol
  "Tests 29 passed (29)", client "Tests 2065 passed (2065)", server "Tests 84 passed (84)").
  `npm run check` on `dee5850d` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-countdown-2026-11-20-r2.log`): core "Tests 1679
  passed (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2067 passed (2067)"; server
  "Tests 84 passed (84)"; "Documentation check passed.".
- Next step: the UE shots and the rule-7 performance check on a quiet machine
  (`ue-shots-2026-11-20/run.sh`), shots to the owner on the "Countdown PR Calls" page, critic
  round 3, ponytail, re-check, PR on base `phase/3-sprint-3-work`.

### 2026-11-20 — Phase 3 / the match-start countdown: DEC-286, critic round 3 minors, ponytail cut — feat/match-start-countdown — sholtzman + Claude Code

- What was done: `6766cc0c` critic round 2 BTD2 and BTD3, DEC-286 (1) and (2): `UI_ENHANCEMENT_IDS`
  is tied to `UiEnhancementId` by `expectTypeOf`, and the urgent countdown glow spreads the
  countdown glow. This corrects the last entry's "BTD2 and BTD3 are not built (owner call)": they
  were built under the owner's standing rule on better-than-design items (DEC-223, DEC-232).
  Fail-first: `eternalus-agent-work/game-loop-plan/btd23-breaks-2026-11-20.md`. Critic round 3
  approved with no blockers or majors. `177d1ac7` m7 and BTD6, DEC-286 (3): one
  `config/timelineFrameOf` builds the `TimelineFrame`, and `Simulation` hands its
  `countdownEndTick` to `GameState` in a named `GameStateTiming`, so `state/` imports only types
  from `config/` (architecture 02 §3); with it m8 (DEC-285 citations) and n9 (the hasher names
  `countdownEndTick`). `3ad7c70e` m10: `LiveRegion.test.tsx`. `729310b3` m9 (the DEC-286 table
  header), n10, n11 (INBOX Done line) and BTD5, DEC-286 (4): the one-live-region rule in
  architecture 13 §7. Fail-first for m7 and m10: `m7-m10-breaks-2026-11-20.md` (4 breaks red,
  restored). `0494a89e` the one ponytail cut (`ponytail-review-countdown-2026-11-20.md`):
  `MatchBridge.matchSeconds` inlined into `clockOf`.
- Checks: `npm run check` on `0494a89e` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-countdown-2026-11-20-r3.log`): core "Tests 1679
  passed (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2072 passed (2072)"; server
  "Tests 84 passed (84)"; "Documentation check passed.".
- Next step: the UE shots and the rule-7 performance check on a quiet machine
  (`ue-shots-2026-11-20/run.sh`), the screen-reader check (critic A10), the shots to the owner on
  the "Countdown PR Calls" page, then the PR on base `phase/3-sprint-3-work`.

### 2026-11-20 — Phase 3 / the match-start countdown: DEC-299 built, critic rounds 1 and 2 on it — feat/match-start-countdown — sholtzman + Claude Code

- What was done: DEC-299 (owner answers on the "Countdown PR Calls" page): (1) UE-01's 1.08, 1.12
  and 30 % glow kept; (2) the overlay draws the select numeral (64 px) on the select artboard
  (`SelectionStage`) and enlarges it with `scale: calc(216 / 64)`, so the glow grows with it (216 =
  "slightly smaller" read as 10 % below 240, a recommendation, CD-49); (3) rule 7 means one 60 Hz
  frame; (4) the structural tests stand for a screen reader (none was run). Architecture 13 §3
  MatchCountdown row edited (owner's design text). Critic r1 approved (M1, m1-m6, n1-n7 fixed;
  BTD3 built; BTD2 rejected, which r2 accepted; BTD1 is `INBOX.md` HC-B15 with options a/b/c).
  Critic r2 approved, no blockers or majors; R2-m1..m4 and R2-n1..n4 fixed. Rule 7 on the
  DEC-299 tree (`ue-shots-2026-11-20/perf-dec299/`, ue-perf-soak, ui-on and ui-off, CPU ×1 and
  ×4, 3 runs each, HeadlessChrome 158): p95 16.7-16.8 ms, max 16.8 ms, 0 intervals over 33.4 ms;
  3 long tasks per ×4 run, all during page load, on 33bcdcf6 and with every enhancement off too
  (INBOX "Rule 7 frame latency"). Re-shoot: no visible change (`overlay-glow-r2/`). Fail-first:
  `eternalus-agent-work/game-loop-plan/dec299-breaks-2026-11-20.md` (6 breaks red, restored).
  Ponytail: no cuts.
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-countdown-2026-11-20-dec299.log`): core "Tests 1679
  passed (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2076 passed (2076)"; server
  "Tests 84 passed (84)"; "Documentation check passed.". This check line was filled in after
  that run (docs only).
- Next step: push PR #138 (coordinator), owner review; HC-B15 on the Owner Calls page (Sam).

### 2026-11-20 — Phase 3 / tower horde test time limit (DEC-289) — fix/horde-test-timeout — sholtzman + Claude Code

- What was done: the owner's Owner Calls answer of 2026-11-20 ("Raise this one test's cap to
  120 s and log an INBOX item to make the test faster") is DEC-289. `Simulation.mapObjects.test.ts`
  gives its tower horde test ("walks every tower horde out of its tower and on up its lane within
  10 seconds (DEC-133, seed %i)") its own time limit, `HORDE_WALK_TIMEOUT_MS` (120 s); core's
  `testTimeout` (60 s, `packages/core/vitest.config.ts`) is unchanged. On PR #122 (run
  44714237495, attempt 1) seed 1 timed out at 60 s on windows-latest. `INBOX.md` has the request
  "Make the tower horde test faster"; the decisions log has the DEC-289 batch.
- Checks run: a deliberate break (`HORDE_WALK_TIMEOUT_MS = 100`) made all three seeds fail with
  "Test timed out in 100ms", so the argument reaches the test; restored to 120 s. Full
  `npm run check` exit 0 before this entry was added
  (`eternalus-agent-work/horde-test-timeout/check-1.log`): core "Tests 1674 passed (1674)",
  protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server "Tests 84 passed
  (84)", "Documentation check passed."; then `prettier --check` and `npm run docs:check` with this
  entry. Critic (architecture-reviewer): PASS WITH NOTES, no violations, four nits not applied.
- Next step: `/ponytail-review`, then push and open the PR into phase/3.

### 2026-11-17 — Phase 5 / sprint 5.3 — feat/loadout-persistence — claudiodh + Claude Code

- What was done: the persistence half of the `LoadoutScreen` (SCRUM-31, SCRUM-311) that does not wait for the Phase 4 `Loadout` model. `LoadoutDtoV1` (`schemaVersion`, `id`, `profileId`, `classId`, `primaryWeaponId`) and `validateLoadoutDto` (weapon ids checked against an injected set); `LoadoutRepository` (`load`, `loadAll`, `save`; one record per profile and class; reads go through `readOrQuarantine`); the `loadouts` store in the v1 schema. Secondary weapon, passive, artifacts, abilities and the ultimate join with sprint 4.5 as optional fields (DEC-125). Not wired into `PersistenceController` yet: that needs `main.tsx` to inject the weapon ids. The storage port has no scan, so `loadAll` takes the class ids.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1637 passed (1637)"; protocol "Tests 29 passed (29)"; client "Tests 2029 passed (2029)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: the `LoadoutScreen` on `feat/loadout-screen`; wire the repository into `PersistenceController` and `main.tsx`; sprint 4.5 (`Loadout` model, `validateLoadout`, `autoBuild`) is the owner's.

### 2026-11-17 — Phase 5 / sprint 5.3 — feat/loadout-screen — claudiodh + Claude Code

- What was done: the `LoadoutScreen` (SCRUM-31, SCRUM-311) with what exists today, merged with `feat/loadout-persistence`. The screen has a class radio group and a primary-weapon radio group (roving focus, arrows, Home and End), Save and Back, and the slots that wait for the Phase 4 `Loadout` model (secondary weapon, passive, artifacts 1 and 2, abilities 1 to 3, ultimate) as disabled rows. Bridge: a `loadouts` slice, a `save-loadout` intent and a `loadouts` event. Game: `LoadoutController` loads the profile's loadouts through a storage port, repairs a weapon the class does not offer to the class default and reports it, then handles `save-loadout`; it is tested over the real `LoadoutRepository` on `MemoryStorageAdapter` (save, reload, identical loadout).
- Not done: the controller is not wired into `main.tsx` or `SessionController`, and nothing publishes the class options yet. The client's display catalogue knows only each class's start weapon name (`hud.weapon.displayName`), not weapon ids or the weapons a class may take (`allowedClasses`, `uniqueTo` in core `WeaponDefinition`); core does not export them. Until it does, the screen shows "not available yet" and the start weapon, and Save stays disabled. `validateLoadout`, `autoBuild` and the other slots are sprint 4.5.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1637 passed (1637)"; protocol "Tests 29 passed (29)"; client "Tests 2058 passed (2058)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: core exports the weapon options per class in `DisplayContent` (owner's call); `main.tsx` builds `LoadoutRepository` with the known weapon ids and starts `LoadoutController`; then sprint 4.5.

### 2026-11-20 — Phase 5 / sprint 5.3 — feat/loadout-screen — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`; only this file conflicted, both sides kept). Core: `DisplayContent.weapons` and `isWeaponAllowedFor` (reference 07: non-unique weapons are usable by any class), so the client knows which weapons each class may carry. Client: `classLoadoutOptions` builds each class's options, and `main.tsx` starts `LoadoutController` after storage opens; the controller saves through the `PersistenceController` facade (`loadLoadouts`, `saveLoadout`). The Loadout screen now offers Raptor Talons and Wuuthrad to every class and the Staff to the Magus.
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1679 passed (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2060 passed (2060)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: pass the saved loadout into the match setup so the player spawns with it; sprint 4.5 (`Loadout`, `validateLoadout`, `autoBuildLoadout`, run by `EntityFactory`); the IndexedDB adapter. The pre-PR gate (critic, ponytail) has not run.

### 2026-11-20 — Phase 4 sprint 4.5 / Phase 5 sprint 5.3 — feat/loadout-screen (continued) — claudiodh + Claude Code

- What was done: (1) the player spawns with the loadout saved for their class: a human `RosterSlot` carries a core `Loadout`, `SessionController` reads it through the new `playerLoadout` dep (`LoadoutController.loadoutOf`), and `Legend` arms the weapon it names. (2) Core `loadout/` (architecture 05 §12) for the slots content can fill: `LoadoutValidator` with `ContentExistsRule` and `WeaponAllowedRule`, and the public `validateLoadout` (every violation), `autoBuildLoadout`, `repairLoadout` and `loadoutContentOf`. `EntityFactory` takes a `LegendEquipment` and spawns every Legend with a validated loadout, the auto-build replacing an invalid one (logged by `Simulation`) and filling in for bots. (3) Client: `LoadoutController` saves only what `validateLoadout` accepts (logging every violation) and repairs saved loadouts with `repairLoadout` (logged, marked on the screen); the persistence DTO check is shape only. (4) An Auto-build button on the Loadout screen. INBOX: the repair location (sign-off) and the IndexedDB test fake.
- Not done: abilities 1–3, the ultimate, artifacts and the passive (no core content), the secondary weapon (MVP-if-time), in-match loadout changes, and `IndexedDbStorageAdapter` (needs the INBOX fake decision; saved loadouts still last only for the page).
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1700 passed (1700)"; protocol "Tests 29 passed (29)"; client "Tests 2068 passed (2068)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: the pre-PR critic on the branch, then the owner's INBOX answers.

### 2026-11-20 — Phase 4 sprint 4.5 / Phase 5 sprint 5.3 — feat/loadout-screen (pre-PR critic) — claudiodh + Claude Code

- What was done: the pre-PR critic (an independent `architecture-reviewer` subagent, base `5a7cc8dc` docs) asked for changes. One blocker: `entities/` imported `loadout/` at runtime. Four should-fix items: no replay test for a saved loadout, `uniqueTo` not enforced, 02 and core AGENTS doc drift, and weapon choices bypassing `validateLoadout`. Fixed: the spawn decision is `loadout/SpawnLoadoutPolicy`, injected by `Simulation` through a private `LoadoutResolver` port; `WeaponAllowedRule` enforces `uniqueTo` (`isWeaponAllowedFor` removed); a replay test was added; the screen's choices come from `validateLoadout`; `LoadoutRadioGroup` has a test; and the docs were updated. Round 2: approve. Ponytail was not run (the plugin is not available in this session).
- Checks run: `npm run check` on `34428df1` → `EXIT=0`: core "Tests 1704 passed (1704)"; protocol "Tests 29 passed (29)"; client "Tests 2072 passed (2072)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Next step: ponytail in a session with the plugin; the owner's INBOX answers (repair location and the `entities/` type import; the IndexedDB test fake).

### 2026-11-20 — Phase 5 / sprint 5.3 — feat/loadout-indexeddb — claudiodh + Claude Code

- What was done: `IndexedDbStorageAdapter` (SCRUM-31, SCRUM-311) with `idbPromises.ts` and `StorageError`, so saved loadouts and settings survive a reload. `main.tsx` injects `IndexedDbStorageAdapter.inBrowser()` and a `MemoryStorageAdapter` fallback; `PersistenceController.open` warns and falls back when IndexedDB is missing, private, newer or blocked. Architecture 14 §14 updated; four owner questions in `INBOX.md`.
- Not done (user's call): no IndexedDB fake and no contract-suite run against the adapter; 4 plain unit tests only (unavailable path, error mapping, fallback, no-fallback rejection).
- Checks run: see the commit's check log (`npm run check`, EXIT recorded in the hand-off).
- Next step: merge into `feat/loadout-screen`; the owner's INBOX answers (v1 on disk, WARN vs ERROR, blocked wait, degraded status).

### 2026-11-20 — Phase 3 / Duel results: final score, no countdown (SCRUM-449) — feat/duel-results-score — claudiodh + Claude Code

- What was done: the owner's demo feedback (SCRUM-449). VICTORY / DEFEAT and the opponent-left
  victory (DEC-250, DEC-251) were already built; this adds the rest. The Duel's win/lose screen
  shows both players' names with the final kill score ("Ana 10 – Rival 5", own side first) and
  has no countdown: it stays until the player leaves it. `hasResultsCountdown`
  (`bridge/matchSetupRules.ts`) is the one rule, read by `ResultsState` (through
  `SessionContext.hasResultsCountdown`) and `selectResultsView` (new `hasCountdown`, `duelScore`).
  The names and kills were not reliable at the end: the Duel's setup clears `versus`, and
  `duel-state` is throttled, so the winning kill could be missing. `SessionController.endDuel` now
  publishes the names again and the score from the server's last snapshot
  (`game/duel/finalDuelScore.ts`) before `duel-ended`. No protocol or server change (works with a
  server already deployed). Local match results unchanged. Architecture 13 §2 and §3 updated.
- Checks run: full `npm run check` exit 0 (core 275 files / 1674 tests, protocol 1 / 29, client
  298 / 2015, server 21 / 84, "Documentation check passed.").
- Next step: the pre-PR gate (critic, ponytail), then push and open the PR into phase/3; expect
  small conflicts with #118 (`SessionController`, `FakeSessionContext`, `events.ts`) and #138
  (`SessionController`).

### 2026-11-20 — Phase 3 / Duel arena: only the two Legends in a closed Cathedral (SCRUM-445, SCRUM-446, SCRUM-447, SCRUM-450) — feat/duel-arena-only-legends — claudiodh + Claude Code

- What was done: the owner's feedback on the Duel demo of 2026-11-20 (run by claudiodh), recorded
  as Jira SCRUM-445, SCRUM-446, SCRUM-447 and SCRUM-450 within DEC-36 ("the surrounding world is
  deactivated in a Duel"). `DUEL_RULES.arena` (`DuelArenaRules`) holds four switches, each read
  where that part of the world is built: `spawnsMobs` (`DefaultSystemPipeline` leaves out
  `SpawnSystem` in a Duel: no minion, guard or camp unit spawns or respawns), `hasCaptureObjectives`
  (`Simulation` spawns no zones; the client's `ObjectiveTracker` renders nothing in a Duel),
  `hasCathedralGem` (`Simulation` builds no `cathedral` structure; the client's `CrystalStatus`
  renders nothing in a Duel) and `isCathedralClosed` (`MapBuildingInteriorBuilder` marks the four
  Cathedral doorways `isDuelBarrier`, `MapObjectBuilder` makes them walkable indestructible map
  objects, and `match/duelArena.ts` makes them block in such a Duel). Normal matches are
  unchanged. No gem exists on phase/3: open PRs #124 (gem scenery) and #132 (gem body, a
  `cathedral` structure, which this skip already covers) must respect `hasCathedralGem`. Docs:
  architecture 12 (Duel implementation status) and 06 §10.
- Tests: `Simulation.duel.test.ts` "spawns no minions or other mobs, while an ordinary match does
  (SCRUM-445)", "has no capture objectives, while an ordinary match does (SCRUM-446)", "keeps both
  Legends inside the Cathedral, its side entrances closed (SCRUM-450)"; `CrystalStatus.test.tsx`
  "draws no crystal in a Duel, which has no Cathedral crystal (SCRUM-447)". Broken once by setting
  the three core switches to a normal match's values: all three core tests failed (217 mobs, 3
  objectives, the light Legend at x 636.5 west of the west door at 700); passes restored.
- Checks run: full `npm run check` exit 0 with this entry
  (`/tmp/claude-1000/duel-world-check.log`).
- Not done: the Cathedral's interior walls stay breakable (BUG-2), so a Legend could still break
  out through a wall; the closed doorways look the same as open ones. Structures other than the
  gem still run as generated.
- Next step: the critic and ponytail gate (AGENTS.md), then push and open the PR into phase/3.

### 2026-11-18 — Phase 3 / sprint 3 sync — feat/developer-menu — copilot + Copilot Coding Agent

- What was done: merged `origin/phase/3-sprint-3-work` (`af54fe9`) into this branch. Resolved the
  conflicts in `INBOX.md` and this log by retaining both branches' entries, and in `MatchScreen`
  by keeping both `DuelHud` and `DeveloperMenu`.
- Checks run: `npm run check:quick` passed. `npm run check` → `EXIT=0`: core 1,637 tests,
  protocol 29, client 2,043, server 84; both builds and `Documentation check passed.`
- Next step: reviewer re-review of the merged branch.

### 2026-11-20 — Phase 3 / sprint 3 review fixes — feat/developer-menu (PR #107) — claudiodh + Claude Code

- What was done: swholtzman's review of 2026-11-19. B1: core refuses `dev-remove-entity` for a
  Legend in a human seat (`human-legend`; 13 §4, the human only in sim mode), with a handler test
  and a menu-path test; two client tests that removed the player now drop it from the snapshot.
  S1: the mob picker reads `DisplayContent.laneMinions` from the display catalogue (no client
  list). S2: `DeveloperSpawnMobs` and `DeveloperRemoveEntity` split out of `DeveloperPanel`. S3:
  `createBrowserMatch` test for `?dev=1` and F1. N1, N2, N3, N4, N6, N7 fixed; N5 (entity picker)
  and S4 (CI approval) left open.
- Checks run: `npm run check:quick` → exit 0; the touched core and client test files pass.
- Next step: `npm run check`, then the stack merge into #109 and #112; reviewer re-review.

### 2026-11-20 — Phase 3 / sprint 3 review fixes — feat/developer-menu-legends (PR #109) — claudiodh + Claude Code

- What was done: swholtzman's review of 2026-11-19 and the owner ruling DEC-293 ("Small spawn,
  plus `dev-remove-legend` that refuses the human outside sim mode"). `dev-spawn-legend` stays
  `{ team, definitionId }`; `dev-remove-legend { entityId }` refuses a non-Legend and the human's
  Legend outside sim mode (`0bf35c03`). This session: the DEC-293 row, 13 §4 and `mechanics-ideas`
  §9 rows, the 03 and 13 status notes, the INBOX `Decision:` line. **FR-097 is partial**: refusals
  reach only the log, and the removal cause is `dev-removed`, not `developer-menu` (INBOX (c), (f)).
- Checks run: `npm run check` (result in the PR comment).
- Next step: merge into `feat/developer-menu-sim-mode` (#112); reviewer re-review.

### 2026-11-20 — Phase 3 / sprint 3 review fixes — feat/developer-menu-sim-mode (PR #112) — claudiodh + Claude Code

- What was done: merged `feat/developer-menu-legends` (the #107/#109 review fixes, DEC-293);
  sim mode is its own menu section (`DeveloperSimMode`). swholtzman's review of 2026-11-19 and
  DEC-294 ("Keep the swap; update mechanics-ideas §6 in this PR"): B1 refuses a Legend off
  `playerTeam` (`not-player-team`, DEC-173); B2 keeps the swap, with the DEC-294 row and §6
  updated; S1 the human's controller id is `player`, published to the menu with the Rover's; N1
  `human-reseated` moves the scoring rows' `controller`; N2 `opponentOf`; N3 `previousPlayerId`;
  N4 a replay test of a menu-driven sim-mode match. Correction to the 2026-11-13 merge entry of
  this branch: its heading lacks the branch and author, and its "Decision:" on the Duel refusal is
  an agent guard, not an owner decision.
- Checks run: `npm run check` (result in the PR comment).
- Next step: reviewer re-review; the architecture critic's verdict on the seat swap goes in the PR.

### 2026-11-21 — Phase 3 / the match-start countdown: merge of phase/3 (`a3550159`, #140) — feat/match-start-countdown — sholtzman + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `a3550159` (#140, DEC-289: the tower
  horde test's own 120 s limit) into PR #138, which GitHub showed as conflicting. Two conflicts,
  each from entries added at the same place on both sides: this file (both kept, in append order)
  and the decisions log (both kept, newest batch first: the countdown's 2026-11-20 batches, then
  DEC-289, then the countdown's 2026-11-19 batch). No line of either side was lost (`comm` on the
  sorted lines: 0 missing against each parent; the line counts add up). `INBOX.md` and
  `Simulation.mapObjects.test.ts` merged without conflict.
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-138-merge-a3550159.log`): core "Tests 1679 passed
  (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2076 passed (2076)"; server "Tests 84
  passed (84)"; "Documentation check passed.". This check line was filled in after that run (docs
  only).
- Next step: push #138 after the DEC-316 push to #143 (the coordinator); the owner merges #138;
  #143 is then retargeted to `phase/3-sprint-3-work`.

### 2026-11-21 — Phase 3 / the match-start countdown: DEC-312, the numeral in HUD units — refactor/countdown-hud-units — sholtzman + Claude Code

- What was done: DEC-312 (owner pick on HC-B15). (1) Option (c), CSS typed arithmetic: `.match`
  keeps the select numeral (64 px) and sets `scale: calc(var(--stage-scale) * 216 / 64)` with
  `--stage-scale: calc(var(--hud-u) / 1px)`, so the numeral is in HUD units again and the HUD has
  one fit source. `MatchCountdown` no longer draws `SelectionStage`; the veil's grid centres the
  numeral. `SelectionStage` and `useStageScale` are as on `33bcdcf6`. (2) "Sure keep it": an
  `@supports not (scale: calc(1px / 1px))` fallback draws a 216 HUD-unit font; there the glow stays
  at the select size. Architecture 13 §3 MatchCountdown row edited (owner's design text);
  reference 15 CD-49 amended; INBOX HC-B15 done. Critic r1 approved with fixes, no blockers or
  majors (`eternalus-agent-work/game-loop-plan/arch-review-countdown-dec312-r1.md`): m1 (this
  entry), m2 (shots) and n1-n6 fixed; A1-A4 acceptable; BTD-1 (a browser-support line in 13 §7)
  is `INBOX.md` HC-B17. Fail-first: `dec312-breaks-2026-11-20.md` (3 tests red on the old code;
  B1-B6 red, restored). Shots (`ue-shots-2026-11-20/overlay-dec312/`): 10 of 13 byte-identical to
  `2e790fcd`, 3 differ by 1-2 px; the fallback, emulated in Chrome, draws the same glyph box.
  Ponytail: one cut proposed (the fallback's `scale: none`), rejected (it guards a double scale).
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-dec312-2026-11-21.log`): core "Tests 1679 passed
  (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2077 passed (2077)"; server "Tests 84
  passed (84)"; "Documentation check passed.". This check line was filled in after that run (docs
  only).
- Next step: the PR on base `feat/match-start-countdown` (the coordinator pushes), retargeted to
  `phase/3-sprint-3-work` after #138 merges; HC-B17 on the Owner Calls page (Sam).

### 2026-11-21 — Phase 3 / the match-start countdown: DEC-316, the browser-support line — refactor/countdown-hud-units — sholtzman + Claude Code

- What was done: DEC-316 (owner pick on HC-B17, the DEC-312 critic's better-than-design item
  BTD-1): architecture 13 §7 "Styling" gains, in the owner's words, "Browser support is a
  baseline, plus newer CSS behind `@supports` with a fallback, as DEC-312 does" (owner's design
  text). No baseline was named, so no browser versions are listed. Decisions log DEC-316 batch;
  INBOX HC-B17 done. PR #143 CI on `8e0a5ee9` (run 44852631311): ubuntu and windows success. No
  critic run on this delta: one owner-dictated sentence in a doc, no code.
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-dec316-2026-11-21.log`): core "Tests 1679 passed
  (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2077 passed (2077)"; server "Tests 84
  passed (84)"; "Documentation check passed.". This check line was filled in after that run (docs
  only).
- Next step: push to PR #143 (the coordinator), refresh its body; retarget #143 to
  `phase/3-sprint-3-work` after #138 merges.

### 2026-11-21 — Phase 3 / the match-start countdown: merge of #138's head (`ef7bc52a`) — refactor/countdown-hud-units — sholtzman + Claude Code

- What was done: merged `origin/feat/match-start-countdown` at `ef7bc52a` (#138 with phase/3
  `a3550159`, #140, merged in) into PR #143, which GitHub showed as conflicting. One conflict,
  this file: both sides kept, #138's two entries first and this branch's after them, so against
  `ef7bc52a` this branch only appends (`git diff ef7bc52a -- docs/plan/PROGRESS.md` removes no
  line; `comm` on the sorted lines: 0 missing against each parent). The decisions log, `INBOX.md`
  and `Simulation.mapObjects.test.ts` merged without conflict (DEC-316 batch first, then the
  countdown's batches, DEC-289, the 2026-11-19 batch).
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-143-merge-ef7bc52a.log`): core "Tests 1679 passed
  (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2077 passed (2077)"; server "Tests 84
  passed (84)"; "Documentation check passed.". This check line was filled in after that run (docs
  only).
- Next step: push #143 (the coordinator); after #138 merges, retarget #143 to
  `phase/3-sprint-3-work`.

### 2026-11-19 — Phase 3 / harness — chore/stop-hook-changed-files — Claude Code

- What was done: the Stop hook now checks only changed files (DEC-276, owner "B: fix it"). New `scripts/hooks/changedFiles.mjs` (`git status --porcelain -z` parser and check planner) and `changedFiles.test.mjs` (`node --test`, like `scripts/coderabbit/`); `stop-check.mjs` skips on no lintable change, runs full `check:quick` on a lint/type config change, else no-JS + `tsc -b` + ESLint on the changed files; `run()` in `hookInput.mjs` reports `timedOut`, and a timeout exits 2 with its own message. Docs: 16, guardrails, tool-setup, decisions log.
- Test break: removing `.mjs` from the lintable set turned "planChecks lints only the changed source files" red (pass 3, fail 1); restored, pass 4.
- Checks run: `npm run check:quick` (2026-11-19, load average 44, took about 20 min) printed no findings after `> eslint --max-warnings 0 .`, exit 0; `node --test scripts/hooks/changedFiles.test.mjs` → pass 4, fail 0; `npm run docs:check` → "Documentation check passed."; prettier --check → "All matched files use Prettier code style!". Full `npm run check` did not complete under this load: CI is pending.
- Next step: push; add `node --test scripts/hooks/changedFiles.test.mjs` to CI if wanted (not wired here).

### 2026-11-20 — Phase 3 / harness: review fixes, phase/3 merges and full check — chore/stop-hook-changed-files — Claude Code

- What was done: review round 2 (`architecture-reviewer` r2 APPROVE; `routing:critic` correctness HOLDS). `163127d3`: `run()` in `hookInput.mjs` kills the whole process tree on a timeout and on SIGINT, SIGTERM or SIGHUP. `8c5e4356`: the signal test cleans up after a red run. Merged phase/3 twice: `69d96685` (d85bc2f5: #126, #121, #120, #119) and `6e170a2c` (5a7cc8dc: #125); the conflicts were docs only (decisions log, PROGRESS).
- Test break: the signal loop returning `[]` turned the signal test red (pass 2, fail 1) with no orphan process and no temp dir left; restored (shasum cee992e2), 8/8.
- Checks run: `node --test scripts/hooks/changedFiles.test.mjs scripts/hooks/hookInput.test.mjs` → 8/8. Full `npm run check` on `6e170a2c` → exit 0: core 1674 tests, protocol 29, client 2011, server 84 passed; build passed; "Documentation check passed." (knip printed one configuration hint, `Remove from ignoreDependencies`, and passed).
- Next step: push and open the PR against phase/3-sprint-3-work. B and `chore/progress-entry-files` share 8 files: the second to merge needs one more phase/3 merge.

### 2026-11-21 — Phase 3 / harness: merge phase/3 (a3550159, #140) — chore/stop-hook-changed-files — PR-REVIEW-COORDINATION-11 (Claude Code)

- What was done: merged phase/3-sprint-3-work `a3550159` (#140, DEC-289) into PR #135 so it can
  merge again (GitHub showed CONFLICTING). The merge brings only #140's `INBOX.md`, decisions-log
  and `Simulation.mapObjects.test.ts` changes plus its PROGRESS entry. Conflicts were add/add in
  `docs/plan/PROGRESS.md` and the decisions log; both sides kept, phase/3 first, so the log stays
  newest batch first (DEC-289's 2026-11-20 batch above DEC-276's 2026-11-19 batch);
  `last-reviewed` takes 2026-11-20. No hook code changed.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added, at load
  average 25 to 30 (`eternalus-agent-work/stop-hook-merge/check-merge-a3550159.log`): core
  "Tests 1674 passed (1674)", protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)",
  server "Tests 84 passed (84)", "Documentation check passed."; the two hook test files
  (`changedFiles.test.mjs`, `hookInput.test.mjs`) under `node --test`: pass 8, fail 0; then
  `prettier --check` and `npm run docs:check` with this entry.
- Next step: the owner pushes the branch, then merges PR #135; `chore/progress-entry-files`
  (#137) then needs one more phase/3 merge (it shares 8 files with #135).

### 2026-11-21 — Phase 3 / harness: merge phase/3 (34954a45, #138) — chore/stop-hook-changed-files — PR-REVIEW-COORDINATION-13 (Claude Code)

- What was done: merged phase/3-sprint-3-work `34954a45` (#138, the match-start countdown) into
  PR #135 so it can merge again (GitHub showed CONFLICTING). Conflicts were add/add in
  `docs/plan/PROGRESS.md` and the decisions log; both sides kept, phase/3 first (the countdown's
  2026-11-19 batch above DEC-276's 2026-11-19 batch). No line of either side was lost (a line
  multiset check: 0 missing against each parent). `last-reviewed` stays 2026-11-20 on both
  sides. No hook code changed.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/stop-hook-merge/check-merge-34954a45.log`): core "Tests 1679 passed
  (1679)", protocol "Tests 29 passed (29)", client "Tests 2076 passed (2076)", server "Tests 84
  passed (84)", "Documentation check passed."; the two hook test files under `node --test`: pass
  8, fail 0; then `prettier --check` and `npm run docs:check` with this entry.
- Next step: the owner pushes the branch, then merges PR #135; `chore/progress-entry-files`
  (#137) then needs one more phase/3 merge (it shares 8 files with #135).

### 2026-11-21 — Phase 3 / harness: merge phase/3 (2a5058f7, #143) — chore/stop-hook-changed-files — PR-REVIEW-COORDINATION-13 (Claude Code)

- What was done: #143 merged into phase/3 (`2a5058f7`) before the merge of `34954a45` above was
  pushed, so phase/3 is merged once more. The one conflict was add/add in this file; both sides
  kept, phase/3 first. No line of either side was lost (line multiset check: 0 missing against
  each parent). The decisions log (DEC-312, DEC-316) and the rest merged without conflict. No hook
  code changed.
- Checks run: full `npm run check` exit 0 on the merged tree before this check line was filled in
  (`eternalus-agent-work/stop-hook-merge/check-merge-2a5058f7.log`): core "Tests 1679 passed
  (1679)", protocol "Tests 29 passed (29)", client "Tests 2077 passed (2077)", server "Tests 84
  passed (84)", "Documentation check passed."; the two hook test files under `node --test`: pass
  8, fail 0; then `prettier --check` and `npm run docs:check` with this entry.
- Next step: the owner pushes the branch, then merges PR #135; then #137 needs a phase/3 merge.

### 2026-11-14 — Phase 3 / sprint 3 work: the Cathedral gem — feat/cathedral-gem — Aryan Walanj + Claude Code

- What was done: the Cathedral gem (DISC-11) is drawn at the Cathedral's centre as interior
  scenery, presentation only: `cathedralGem()` in `MapBuildingInteriorBuilder` draws the
  `cathedral-interior-gem` diamond from `BUILDING_GEOMETRY.cathedral.gem` (`TUNE` 5 × 8 half
  extents) in `MAP_PALETTE.gemCrystal` (`TUNE` `#9fd3e3`). No entity, collider or map object, so
  nothing can damage it. 07 Implementation status records the interim stand-in and what is not built yet (the
  Cathedral structure and `Spawner`, lightning on attackers, the look over time, the
  summon-greater-boss action). `INBOX.md` asks Sam about the gem's size, colour and visibility,
  and offers the critic's better-than-design split of the Cathedral interior builder.
- Tests: `MapBuildingInteriorBuilder.test.ts` "puts the gem at the centre of the Cathedral,
  inside its roof, as scenery no unit can hit". Broken once by removing the `cathedralGem()`
  call: "AssertionError: expected [] to have a length of 1 but got +0"; passes with it restored.
- Pre-PR gate: critic (`architecture-reviewer`) approved, no blockers; its doc follow-ups are
  applied (07 removal clause, two INBOX items). `/ponytail-review`: no cuts.
- Checks run: npm run check on Aryan's laptop (Node 24.21.0): one run → EXIT=0, "Documentation
  check passed." (count lines lost from scrollback). A second run failed only on timeouts on the
  low-memory laptop: core "Tests 3 failed | 1334 passed (1337)" (Simulation.flowFields.test.ts
  x2, diagnostics/replay.test.ts x1), client "Tests 1 failed | 1882 passed (1883)"
  (createBrowserMatch.replay.test.ts), all "Test timed out", none in files this change touches.
  The same code change on Linux (Node 24.22.3): EXIT=0, core "Tests 1337 passed (1337)",
  protocol "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server "Tests 79 passed
  (79)".
- Next step: Sam answers the gem INBOX item; the Cathedral structure carries the gem as its
  `Spawner` (07 §1, phase 3) and the scenery piece is removed.

### 2026-11-14 — Phase 3 / sprint 3 work: merge phase/3-sprint-3-work into the Cathedral gem — feat/cathedral-gem — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` `88f5afd8` (#86) into
  `feat/cathedral-gem`. Two conflicts resolved: 07 keeps `last-reviewed: 2026-11-14`;
  `PROGRESS.md` keeps both sides, the phase branch's entries first and the gem entry last. No
  code change.
- Checks run: `MapBuildingInteriorBuilder.test.ts` "Tests 2 passed (2)"; `prettier --check` on
  the two resolved files "All matched files use Prettier code style!"; `npm run docs:check`
  "Documentation check passed."
- Next step: push the branch and open the gem PR into `phase/3-sprint-3-work`.

### 2026-11-15 — Phase 3 / sprint 3 work: the Cathedral gem is hittable but unbreakable — feat/cathedral-gem-hittable — Aryan Walanj + Claude Code

- What was done: a neutral `Cathedral` structure stands on the gem (DISC-11): a `cathedral`
  entry in `structureCatalogue.ts` (Camp pattern: `baseHealth` 1, breakability `never`,
  `footprintRadius` `TUNE`, the drawn gem's half-width), `entities/structures/Cathedral.ts` and its
  registry line. A Legend can target it; `BreakabilityStep` blocks every hit from its first tick.
  The `cathedral-interior-gem` scenery stays the only drawing. No lightning, events or new
  system. 07 Implementation status records it; `INBOX.md` holds the 11 lightning questions for
  Sam, the general-vs-gem-only retaliation choice and the critic's catalogue DRY item. The
  structure-list test now lists the Cathedral (`entity-3`).
- Separate commit `6237a6e5` (test only): `Simulation.modifiers.test.ts` (Sam Holtzman's, from
  `855684e0`) waited for a tower to fall with its team's minions on the lane, which depended on
  entity id order: one extra entity (a training dummy, or the Cathedral) made it fail at 900 s
  with every loss at 0 members. Its setup now sends a defending horde to each lane structure under
  a quarter of its health; every assertion is unchanged. It passes on the base code, on the base
  code with one extra entity, and with the Cathedral. Broken once (no enrage on a loss):
  "AssertionError: expected [] to deeply equal [ 'entity-333', 'entity-334', …(6) ]".
- Tests: `Cathedral.test.ts` (unbreakable from construction; on the drawn gem; a Legend's hits
  are all blocked, same hash twice; enemy minions fighting on it never target it). Broken once
  each: unbreakable only for `allied-buff-towers-down` → "expected false to be true"; the
  registry line removed → all 4 fail; the three AI guards removed (unit-only index, neutral
  filter, aggro rank) → "expected [ [ 'entity-44', 'entity-1' ], …(15) ] to deeply equal []".
- Pre-PR gate: critic (`architecture-reviewer`) approved, no blockers; its three test nits are
  applied and its better-than-design items are in `INBOX.md`. `/ponytail-review`: no cuts, so
  `/ponytail` applied nothing.
- Checks run: one `npm run check` → EXIT=0: core "Test Files 250 passed (250)", "Tests 1495
  passed (1495)"; protocol "Tests 18 passed (18)"; client "Tests 1890 passed (1890)"; server
  "Tests 79 passed (79)"; "Documentation check passed." Then `prettier --check` and
  `npm run docs:check` on this file after this line was filled in.
- Next step: Sam answers the lightning item; the gem strike follows on `feat/cathedral-gem-strike`.

### 2026-11-18 — Phase 3 / sprint 3 work: merge phase/3 (`af54fe96`, PR #99) into the Cathedral gem — feat/cathedral-gem — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `af54fe96` (PR #99 merged). Three
  docs conflicted, no code: `INBOX.md` keeps both sides (the two gem items, then phase/3's
  items); `docs/plan/PROGRESS.md` keeps both (phase/3's entries, then this branch's two gem
  entries); doc 07 takes phase/3's `last-reviewed` (2026-11-16). `npm ci` installed phase/3's
  lockfile (vite 8.3.8, vitest 5.1.0, PR #113); no dependency was added.
- Checks run: one `npm run check` (2026-11-18 00:50-01:14) → exit 0: "All matched files use
  Prettier code style!"; core "Test Files 267 passed (267)", "Tests 1638 passed (1638)";
  protocol "Test Files 1 passed (1)", "Tests 29 passed (29)"; client "Test Files 298 passed
  (298)", "Tests 2014 passed (2014)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)";
  "✓ built in 3.15s"; "Documentation check passed."
- Next step: merge this branch up the Cathedral stack (hittable first).

### 2026-11-18 — Phase 3 / sprint 3 work: merge feat/cathedral-gem (phase/3 with PR #99) into the hittable gem — feat/cathedral-gem-hittable — Aryan Walanj + Claude Code

- What was done: merged `feat/cathedral-gem` at `8d5c97c1` (phase/3 at `af54fe96`). Three docs
  conflicted, no code: `INBOX.md` keeps both sides (this branch's lightning, retaliation and
  "never damaged" items, then phase/3's items); `docs/plan/PROGRESS.md` keeps both in date
  order; doc 07 takes the later `last-reviewed` (2026-11-16).
- Checks run: one `npm run check` (2026-11-18 01:49-02:12) → exit 0: "All matched files use
  Prettier code style!"; core "Test Files 268 passed (268)", "Tests 1642 passed (1642)";
  protocol "Test Files 1 passed (1)", "Tests 29 passed (29)"; client "Test Files 298 passed
  (298)", "Tests 2014 passed (2014)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)";
  "✓ built in 3.09s"; "Documentation check passed."
- Next step: merge this branch into `feat/cathedral-gem-strike`.

### 2026-11-21 — Phase 3 / sprint 3 work: the Cathedral gem to DEC-291 and DEC-292 (PRs #124 and #132 as one) — feat/cathedral-gem-hittable — Aryan Walanj + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `54615afa` (`INBOX.md` and this file
  conflicted; both sides kept). Built the owner's rulings DEC-291 and DEC-292, posted on #124 and
  #132 on 2026-11-20. The gem is its own unbreakable body (`CathedralGem`, kind `cathedral-gem`,
  in place of this branch's `Cathedral` structure). `DamagePipeline` emits `damage-blocked`.
  `CathedralGemSystem` answers a blocked hit with an attacker, or a touch, with `gem-shock` (1 s
  stun), `gem-burn` (12 every 0.2 s for 1.2 s, 72 in all) and `gem-warded` (5 s between touch
  strikes), as environment damage, so they hurt neutrals too. The system is off in a Duel.
  `CathedralGemState` (the holder and the glow) is hashed and sent in the snapshot as
  `EntitySnapshot.gem`. `findGemAt` lets the player aim at the gem. `CathedralGemView` draws it
  in the holder's colour, with a purple glow and pulse. The static scenery gem of #124 is
  removed. Added the DEC-291 and DEC-292 rows and closed three `INBOX.md` items, with one new item
  for the three rules DEC-292 leaves open. Docs 03, 04, 07 and 18 are updated. Broke once:
  without the ward, every middle-lane opening minion died on the gem (`Simulation.flowFields`).
  Also broke once: a blocking plinth broke the Cathedral entrance lane and the Duel, so it was
  dropped. The first burn period of 0.25 s was not a whole number of ticks, so it is now 0.2 s.
  Critic (`architecture-reviewer`): FAIL with one blocker (this entry) and should-fixes, all
  applied. Ponytail review: ship; two small cuts applied.
- Checks run: `npm run check` (2026-11-21 17:37-18:04) failed at core `test:coverage`. One failure
  was real (a snapshot fixture without `gem`) and is fixed. The other six were timeouts under
  coverage on this machine. The same steps in order, with core tests on `--maxWorkers=2`
  (2026-11-21 18:15-18:49): format "All matched files use Prettier code style!", `check:no-js`,
  lint, typecheck and knip exit 0; core "Test Files 1 failed | 279 passed (280)", "Tests 1 failed
  | 1697 passed (1698)". The failure was `Simulation.duel.test.ts` "ends the match for the first
  team to reach the kill target", "Test timed out in 60000ms". The same test times out on the base
  (`feat/bosses-p3` at `2398b031`, 69.9 s) on this machine, and the gem system is off in a Duel.
  Protocol "Tests 29 passed (29)"; client "Test Files 304 passed (304)", "Tests 2082 passed
  (2082)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 2.68s";
  "Documentation check passed."
- Next step: CI on the pushed branch decides the Duel timeout. Close #124 in favour of #132. The
  owner answers the three open gem rules in `INBOX.md`.

### 2026-11-15 — Phase 3 / minion plan M6b: checkpoint defenders (DEC-257, DEC-259) — feat/minion-m6b-checkpoint-defenders — SamarjitBhogal + Claude Code

- What was done: the owner answered `INBOX.md` "Minion plan MVP gaps" (1) and (2) in chat
  (DEC-257: leash = the zone's reach, neutral defenders at an unowned point; DEC-258: zone
  level-up counts all three central zones, with balancing.md's numbers and the event-handler
  approach, which unblocks M10). M6b is built: `CHECKPOINT_DEFENDERS` in
  `content/structures/guardPlans.ts` (checkpoint 1: 4 medium; 2: 2 heavy + 4 light, on the tower
  guards' mobs; checkpoint 3's massive mob is MVP-if-time). `SpawnSystem` hears
  `checkpoint-reached` and `GuardRoster.defend` adds the posts, filled on the next tick for the
  point's owner, leashed to the zone's reach and never refilled. While building it, lane hordes
  were found to wake neutral defenders at outer capture points, so the siege soak saw no tower
  fall. The owner ruled that only a push with a Legend present wakes them (DEC-259). The
  capture, capture-scoring and healing soaks remove the defenders as they spawn
  (`__fixtures__/clearCheckpointDefenders.ts`), since those soaks test other rules. Docs: 18 §7.1
  and §10, the minion plan's gap rows, the decisions log, `INBOX.md`.
- Checks run: `npm run check` exit 1. Core "Tests 1589 passed (1589)", protocol 18/18, server
  79/79. Client "Tests 1 failed | 1978 passed (1979)": `WebSocketTransport.test.ts` "ReferenceError:
  CloseEvent is not defined". That test also fails on the unchanged phase/3 code here: local
  Node v22.19.0 has no global `CloseEvent`. No client file is changed.
- Next step: the pre-PR gate (critic, ponytail), then a draft PR into `phase/3-sprint-3-work`;
  then M10 (zone level-up).

### 2026-11-15 — Phase 3 / minion plan M6b: critic rework (DEC-260, DEC-261) — feat/minion-m6b-checkpoint-defenders — SamarjitBhogal + Claude Code

- What was done: the pre-PR critic (`architecture-reviewer`, base `80e0ea13`) found no blockers and
  listed 18 should-fix items and nits. Two of them went to the owner, who ruled: defenders are
  assist mobs of their own (DEC-260: light, medium and heavy assist mobs, with the
  `checkpoint-defender` aggro profile, which takes any enemy inside the leash through
  `LeashRules.acquisitionRadius`), and a point's living defenders despawn when it changes owner
  (DEC-261, `GuardRoster.dismiss`). Also fixed:
  - `SpawnSystem` queues the zone events and handles them on its own pass (03 §4).
  - Defender post ids carry the tick.
  - Posts whose home is gone release through `each` again.
  - Guards are mates only on the same home and team.
  - `TUNE` markers, and a named `GUARD_LEASH.checkpointPostRing`.
  - The roster takes the defenders without a default.
  - `GuardStore` TSDoc.
  - Docs: 07 §7, 03, 18 §7.1, the plan's gap rows (checkpoint-cleared XP, stage gating), the
    decisions log.
  - Tests: validation, despawn, unique ids, the two `GuardController` cases, and a Cathedral soak
    with defenders alive (invariants on, same hash twice).
  - The test fixture now matches the assist mobs by definition id.
  - `INBOX.md` "Minion M6b follow-ups" asks about checkpoint-cleared XP and stage gating, and puts
    two better-than-design items to the owner (a `never` respawn rule; tables keyed by
    capture-point definition).
- Checks run: `npm run check` exit 1. Core "Tests 1595 passed (1595)", protocol 18/18, server
  79/79. Client "Tests 1 failed | 1978 passed (1979)": the same `WebSocketTransport.test.ts`
  `CloseEvent is not defined` failure under local Node v22.19.0. No client file is changed.
- Next step: the critic re-checks, ponytail, then a draft PR.

### 2026-11-20 — Phase 3 / minion plan M6b — feat/minion-m6b-checkpoint-defenders (PR #130 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`; #99 zone guard homes and the boss,
  #125 durations at load) and applied the owner's rulings of 2026-11-20 (PR comment) and the
  2026-11-19 review. DEC-261 changed: a point that changes owner keeps its living defenders; they
  fight the new owner inside the zone and count as presence for their own side. `GuardRoster.dismiss`
  and `SpawnSystem`'s owner-change listener are gone, doc 03 §4 stays as phase/3 has it (S4).
  Merge with #99 (B1, B2, S2): `GuardRoster` is phase/3's, with `defend` and one `addPosts` that
  `layOut` shares; defender posts carry `GuardSlot.checkpoint`, use the `never` rule and are never
  looked up in the home's plan, so they sit beside #99's boss plan on the same zone (the inline
  never-refill branch and `isHomeStanding` are gone). `shouldAcquireAcrossLeash` moved onto the
  guard aggro fields of the loaded and authored types (S5 kept the flag; #99's guards unchanged,
  offered in INBOX). Decisions log: DEC-257 to DEC-261 ordered by ID, signed off with the owner's
  words, DEC-260 records that neutral defenders and forest-camp mobs level (changes DEC-165, not
  built: INBOX "Minion M6b follow-ups" (4)), DEC-261 rewritten, DEC-258's "Approve" added. S3: both
  groups kept as they are. Docs: 07 §7 and 18 §7.1 rewritten for DEC-261 and the coexistence, 18's
  status names the assist mobs (S6), OQ-47 decided (N3). Tests: the DEC-261 unit test now checks
  that defenders stay; a whole-match test shows a captured Cathedral's 10 neutral defenders stay,
  count as presence (`neutral: 10`), kill the 4 dark Legends and pull the point back to neutral,
  the same hash twice; a `Simulation`-level test shows a defender table naming an unknown mob fails
  when the match is built (S1, CodeRabbit 4); the two `as typeof` casts are gone (N1).
- Checks run: `npm run check` (Node 24.21.0) on the merge → `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 1689 passed (1689)"; protocol "Tests 29 passed (29)"; client
  "Tests 2011 passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 625ms"; "Documentation
  check passed." A first run failed #99's `Simulation.bossFight.test.ts` (the zone stayed neutral
  after the boss kill): the new checkpoint defenders now hold it (DEC-261), so that test clears
  them with `clearCheckpointDefenders`, as the other soaks of other rules do.
- Next step: re-request review on PR #130; then PR #131 merges this branch.

### 2026-11-20 — Phase 3 / minion plan M6b — feat/minion-m6b-checkpoint-defenders (critic on the review merge) — SamarjitBhogal + Claude Code

- What was done: the `architecture-reviewer` critic on `5a7cc8dc..e28cc1fd`: **approve**, no
  blockers, 2 should-fix, 5 nits, 4 better-than-design. Applied: N3 (`CheckpointReached.pointId`
  is an `EntityId`). Recorded for the owner in `INBOX.md` "Minion M6b follow-ups": S1 (a
  cap-blocked defender post may fill after an owner change; 18 §7.1 says so) as (6), the
  unbounded defender stacking across owner flips as (7), S2 (`GuardRoster.ts` 332 lines) as (8).
  Left: N1 (a `group` plan on a capture point would sweep defender posts; the plan is `never`),
  N2 (fixture matches the `-assist-mob` suffix), N4 (`instanceof CapturePoint` vs `Capturable`).
- Checks run: `npm run check:quick` by the pre-commit hook; the full check ran on `e28cc1fd`.
- Next step: re-request review on PR #130.

### 2026-11-20 — Phase 3 / minion plan M6b — feat/minion-m6b-checkpoint-defenders (CodeRabbit on `27927e4f`) — SamarjitBhogal + Claude Code

- What was done: CodeRabbit found that `CaptureSystem` emits `checkpoint-reached` before it sets a
  completed capture's new owner in the same pass, while `GuardRoster.defend` read the owner a tick
  later, so such a pass gave the defenders the new owner's team (against DEC-257). `SpawnSystem`
  now queues the owner when the event fires and passes it to `defend`. New test: a checkpoint
  reached, then the owner changed before the next pass, spawns the old owner's defenders (it
  failed before the fix).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1690 passed (1690)"; protocol "Tests 29 passed (29)"; client "Tests 2011
  passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 403ms"; "Documentation check passed."
- Next step: re-request review on PR #130.

### 2026-11-15 — Phase 3 / minion plan M10: zone level-up (DEC-258) — feat/minion-m10-zone-level-up — SamarjitBhogal + Claude Code

- What was done: the owner's answer DEC-258 (recorded on `feat/minion-m6b-checkpoint-defenders`,
  which merges first): every capture point counts, using balancing.md's numbers, applied by an
  ownership-event handler. `content/zones/zoneLevelUp.ts` holds the hold time and the levels.
  `CapturePoint` now carries its lane (from the map feature). `ZoneLevelUpSystem`, which runs after
  `CaptureSystem`, emits `minion-levels-granted` for the owner's hordes spawned on the point's lane
  once the point has been held for the hold time. It takes those levels back on the tick the point
  changes owner, then restarts the clock. `VeterancySystem` applies the event: `Veterancy` keeps
  earned and granted levels apart, a lost level lowers max health (`Health.lowerMax`) and keeps
  one veteran stack per remaining level. Docs: 03 event catalogue, 07 §7, 18 implementation
  status, minion plan gap row.
- Checks run: `npm run check` exit 1. Core "Tests 1591 passed (1591)", protocol 18/18, server
  79/79. Client "Tests 1 failed | 1978 passed (1979)": `WebSocketTransport.test.ts` "CloseEvent is
  not defined" (local Node v22.19.0, as on M6b; no client file changed).
- Next step: the pre-PR gate, then a draft PR that merges after M6b's (#130).

### 2026-11-15 — Phase 3 / minion plan M10: critic rework — feat/minion-m10-zone-level-up — SamarjitBhogal + Claude Code

- What was done: the pre-PR critic (base `80e0ea13`) found one blocker, now fixed: `Veterancy`'s
  earned and granted levels were not hashed. All the zone level-up's lasting state now lives in
  hashed match state: the hold clock is `Capturable.ownedSinceTick` (set by `setOwner(owner,
tick)`), and a minion records the point that granted its levels (`Veterancy.grantedBy`;
  `minion-levels-granted` carries `sourceId`). `ZoneLevelUpSystem` keeps only per-tick queues,
  and on a loss it takes back each granted minion's `granted` levels. 03 §4 records the one
  handler that changes state (`VeterancySystem` on `minion-levels-granted`). New tests: the hash
  over a granted level at the cap; `VeterancySystem` going from level 3 back to 2 with its stacks
  and health; the stack-counting helper now sums stacks; a full-pipeline scenario
  (`Simulation.zoneLevelUp.test.ts`: capture, hold, a dev horde levelled, loss on the same tick,
  the same hash twice). Three better-than-design items went to `INBOX.md`.
- Checks run: `npm run check` exit 1: core "Tests 1595 passed (1595)", protocol 18/18, server 79/79,
  client "Tests 1 failed | 1978 passed (1979)" (the same local-Node `CloseEvent` failure).
- Next step: the critic re-checks, ponytail, then a draft PR after #130.

### 2026-11-20 — Phase 3 / minion plan M10 — feat/minion-m10-zone-level-up (PR #131 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`; conflicts: `Capturable` keeps
  `lockedByValue` and `ownedSinceValue`, the pipeline keeps `CaptureSystem(..., ZONE_LOCKING_MOBS)`
  and adds `ZoneLevelUpSystem`, `loadMinionVeterancy` replaces `MINION_VETERANCY` in the pipeline
  and the level-up test), then merged PR #130 (`27927e4f`), which holds DEC-258 (B1); #130's
  defender test passes the tick to `setOwner`. B1: the scenario test clears the checkpoint
  defenders (`clearCheckpointDefenders`). B2 withdrawn by the owner (2026-11-20): kept as built;
  DEC-279 records the cap ruling and the minion answer in the decisions log; DEC-258's "Approve" is
  on #130's row. S1: two `StateHasher` tests, `ownedSinceTick` and `grantedBy`; dropping either
  hashed field fails its test (checked). Nits: `TickRate.toTicks` for the hold (N4); 03's event
  catalogue has `sourceId` (N1); the M10 plan row says DEC-258 answered it (N2); 07's `paths`
  lists the level-up system and content (N6); `VeterancySystem` TSDoc names the grant path (N7).
  Not done: S2 (`INBOX.md` "Minion M10 better-than-design items" (a)–(c)) still waits for the
  owner; N3's FR-041 citation is an owner call; N5 kept the second `play()` (no assertion dropped).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1704 passed (1704)"; protocol "Tests 29 passed (29)"; client "Tests 2011
  passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 477ms"; "Documentation check passed."
- Next step: re-request review on PR #131 after PR #130.

### 2026-11-21 — Phase 3 / minion plan M10 — feat/minion-m10-zone-level-up (PR #131 review, remaining items) — SamarjitBhogal + Claude Code

- What was done: N5: `Simulation.zoneLevelUp.test.ts` moves the determinism check into its own
  test, and both tests share the first match (`playOnce`), so no single test plays two whole
  matches against core's 60 s `testTimeout`; no assertion dropped. Re-checked the rest of the
  2026-11-19 review against the head: B1, S1, N1, N2, N4, N6, N7 and N8 were applied on
  2026-11-20; B2 was withdrawn by the owner (DEC-279); N3's OQ-47 is decided (DEC-258).
- Still open: S2 (`INBOX.md` "Minion M10 better-than-design items" (a)–(c)) and N3's FR-041
  citation wait for the owner; S3: GitHub shows the PR conflicting with `phase/3-sprint-3-work`
  (not merged here); N9: the PR description should use the template before "Ready for review".
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1706 passed (1706)"; protocol "Tests 29 passed (29)"; client "Tests 2011
  passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 413ms"; "Documentation check passed."
- Next step: merge `phase/3-sprint-3-work` to clear the conflicts, then re-request review.

### 2026-11-21 — Phase 3 / minion plan M10: merge phase/3 (54615afa) — feat/minion-m10-zone-level-up (PR #131) — SamarjitBhogal + Claude Code

- **What:** merged `phase/3-sprint-3-work` at `54615afa` to clear the PR's merge conflict (S3 of the
  2026-11-19 review). Conflicts resolved: doc 03's `last-reviewed` keeps this branch's 2026-11-20;
  the decisions log keeps DEC-279's 2026-11-20 batch above phase/3's 2026-11-19 batches (no
  duplicate IDs); this file keeps both sides. PR description rewritten to the template (N9).
- **Checks:** `npm run check` passes on the merged tree (Node 24.21.0).
- **Next:** re-request review; S2 and N3 wait on the owner (`INBOX.md` "Minion M10 better-than-design items").

### 2026-11-21 — Phase 3 / minion plan M6b: merge phase/3 (54615afa) — feat/minion-m6b-checkpoint-defenders (PR #130) — SamarjitBhogal + Claude Code

- **What:** merged `phase/3-sprint-3-work` at `54615afa` to clear the PR's merge conflict; only
  `docs/plan/PROGRESS.md` conflicted, resolved by keeping both sides. Re-checked the open review
  items: the 2026-11-19 review and the owner's 2026-11-20 rulings are handled by `e28cc1fd`,
  `27927e4f` and `a42b8b77`. Two CodeRabbit threads stay open for the owner, not code: the
  assist-mob display names (covered by DEC-260 in the reviewer's view) and
  `GUARD_LEASH.checkpointPostRing` (`TUNE`, no reference value).
- **Checks:** `npm run check` passes on the merged tree (Node 24.21.0).
- **Next:** re-request review; then PR #131 merges this branch.

### 2026-11-20 — Phase 3 / assist window at load (HC-B9 (2), DEC-285 (2), DEC-287) — refactor/scoring-at-load — sholtzman + Claude Code

- What was done: `content/match/loadScoring.ts` loads `SCORING` once (architecture 03 §8,
  DEC-241): `assistWindowSeconds` becomes `assistWindowTicks` and a negative or non-finite window
  is rejected (DEC-285 (2), the owner's "(2) in a follow-up PR"). `Simulation` passes the loaded
  `ScoringOptions`; `AuthoredScoringOptions` is the seconds form `SCORING` satisfies. Critic round
  1 found two better-than-design items, built under the standing rule as DEC-287: the loader also
  loads the hold minute (`minuteTicks`), so `createDefaultScoringRules` takes no tick rate, and the
  two option types share a private `ScoringBase`. Same conversion as before (`TickRate.toTicks`):
  30 s = 900 ticks, 60 s = 1800 ticks. Docs: architecture 12 §5 and §13, `INBOX.md` HC-B9, the
  DEC-287 row. The DEC-285 row comes with `feat/match-start-countdown`, so this branch merges after
  that PR.
- Checks run: fail-first, recorded: with the assert dropped and a plain `Math.round`, 2 of the 4
  new loader tests red; with a 59 s minute, 4 of 13 (loader and `CaptureHoldRule`) red; each
  restored, `cmp` identical, green. Critic (`architecture-reviewer`): round 1 approve (nits applied,
  BTD-1/BTD-2 built), round 2 approve (nits applied; minor = merge order). `/ponytail-review`:
  "Lean already. Ship." Full `npm run check` exit 0 on the final code before this entry (core 276
  files / 1678 tests, protocol 1 / 29, client 298 / 2011, server 21 / 84, "Documentation check
  passed."; `eternalus-agent-work/scoring-at-load/check-2.log`); then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner pushes and opens the PR to phase/3 after the DEC-278 countdown PR
  (`feat/match-start-countdown`) is open; merge it after that one. HC-B9 is ticked when both are
  on phase/3.

### 2026-11-21 — Phase 3 / assist window at load (DEC-285 (2), DEC-287): merge of phase/3 (#138, #143) — refactor/scoring-at-load — sholtzman + Claude Code

- What was done: merged `phase/3-sprint-3-work` at `2a5058f7` (#138, the DEC-278 countdown, and
  #143) into PR #139. Conflicts, all text: `INBOX.md` HC-B9 (#138's "Answered" bullet kept, its
  "(2) is open" replaced by this branch's "(2) Built" note, and HC-B9 ticked: both parts are
  built), the decisions log (DEC-287's batch below DEC-316's, above the other 2026-11-20 batches,
  newest first) and this file (phase/3's copy plus this branch's entries). The code merged
  without conflict, and no phase/3 caller uses the old `createDefaultScoringRules` signature.
- Checks run: full `npm run check` exit 0 on this merge before this entry was added (core 277
  files / 1683 tests, protocol 1 / 29, client 303 / 2077, server 21 / 84, "Documentation check
  passed."; `eternalus-agent-work/scoring-at-load/check-3.log`); then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner pushes the merge (coordinator checks the script); #139 merges. If #135
  lands first, merge phase/3 once more.

### 2026-11-21 — Phase 3 / assist window at load (DEC-285 (2), DEC-287): merge of phase/3 (#135) — refactor/scoring-at-load — sholtzman + Claude Code

- What was done: #135 (the stop hook, DEC-276) merged into phase/3 (`54615afa`), so phase/3 is
  merged into PR #139 once more. The one conflict was add/add in this file: both sides kept,
  phase/3's copy first and this branch's entries after it (against `54615afa` this file only
  adds lines; a line multiset check: 0 missing against each parent). The decisions log (DEC-276's
  batch from phase/3, DEC-287's batch below the 2026-11-21 batch) and `INBOX.md` (HC-B9 stays
  `[x]`) merged without conflict. #135 changed only hook scripts and docs, so no new caller of
  `createDefaultScoringRules` or `SCORING` arrived.
- Checks run: full `npm run check` exit 0 on this merge before this entry was added
  (core 277 files / 1683 tests, protocol 1 / 29, client 303 / 2077, server 21 / 84,
  "Documentation check passed."; `eternalus-agent-work/scoring-at-load/check-4.log`); then `prettier --check` and
  `npm run docs:check` on this file.
- Next step: the owner pushes the merge (coordinator checks the script); #139 merges.

### 2026-11-21 — Phase 3 / the match-start countdown: Rule 7 frame latency (DEC-299 (3)) — docs/rule7-frame-latency — sholtzman + Claude Code

- What was done: answered the `INBOX.md` request "Rule 7 frame latency" (the owner's "we should
  find out why theres latency"). Measured with the rule-7 `perf.mjs` code plus the raw frame
  stamps, the timer's step and page-load traces (`perf-raw.mjs`); headless Chrome 158.0.8127.36,
  Apple M4 Pro (10 performance and 4 efficiency cores), 24 GB.
  - The 16.8 ms readings are not latency. Chrome rounds `performance.now()` and frame timestamps
    to 0.1 ms, with jitter, in a page that is not cross-origin isolated (step read: 0.0999999 ms),
    so a 16.67 ms frame reads 16.5 to 16.8 ms and the p95 reads 16.8 when more than 5 % land
    there. A blank page with no app code (6 runs) and the HUD harness (`ue-perf-soak`, 12 runs,
    tree `05b89ae3`) read the same spread; mean interval 16.6658 to 16.6663 ms (one HUD ×4 run
    16.7055: one 33.2 ms interval, load 16.9 at its start and 41.3 just after). Cross-origin
    isolated (step 0.005 ms) the blank page reads 16.660 to 16.670 ms. `over16_7` counts
    floating-point noise (16.700000000000728 > 16.7).
  - Missed frames: 2 of 40 ×4 runs on file have an interval over 25 ms (also 33.3 ms in the quiet
    ui-off control, 2026-11-20). Not explained; HC-B22 (new) asks whether rule 7 counts them.
  - Long tasks at ×4 (traces of 8 page loads): the harness entry module, React's first render
    and the first-frame step (React's commit plus harness code), 11.1 to 14.4 ms each at ×1 and
    49.2 to 99.0 ms at ×4, all before the harness is ready, so outside rule 7. On the 50 ms line:
    49.2 and 49.9 ms were not counted. Why the 2026-11-20 06:11 runs counted none is not found:
    the same Chrome build, script, harness, tree and dependencies, and a like load average (1.9
    against 1.5 to 2.3). Replayed in their order (warm-up `hud-soak`, its runs first), 9 runs
    count 0, 1 or 2 (one 0), against 2 or 3 in the 10 ×4 runs warmed up on `ue-perf-soak`: the
    order changes the count; the mechanism is not found.
  - Evidence and tables: `eternalus-agent-work/game-loop-plan/ue-shots-2026-11-20/frame-clock-2026-11-21/NOTE.md`.
  - UI enhancements plan rule 7 (owner's text): the pointer to the request is replaced by the
    reason, a fact found by measurement. `INBOX.md`: the request moves to Done.
  - Critic r1 (`architecture-reviewer`): request changes, no blocker, 1 major (the 06:11 cause was
    stated as found), 5 minor or nit wording fixes, all applied; BTD1 to BTD3 are HC-B22.
- Checks run: `npm run check` → `EXIT=0`
  (`eternalus-agent-work/game-loop-plan/check-rule7-final-2026-11-21.log`): core "Tests 1679
  passed (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2077 passed (2077)"; server
  "Tests 84 passed (84)"; "Documentation check passed.". This check line was filled in after that
  run (docs only).
- Next step: push and open the pull request (the coordinator); HC-B22 waits on the owner.

### 2026-11-21 — Phase 3 / the match-start countdown: merge phase/3 (54615afa, #135) — docs/rule7-frame-latency — GAME-LOOP-AND-POST-GAME-53 (Claude Code)

- What was done: merged `phase/3-sprint-3-work` at `54615afa` (#135, DEC-276) into PR #149. One
  conflict, in this file: both sides only appended entries; #135's five entries come first, then
  this branch's. `INBOX.md` and the UI enhancements plan merged on their own; against `54615afa`
  their diff is the same as the branch's.
- Checks run: `npm run check` → `EXIT=0` on the merged tree
  (`eternalus-agent-work/game-loop-plan/check-149-merge-54615afa.log`): core "Tests 1679 passed
  (1679)"; protocol "Tests 29 passed (29)"; client "Tests 2077 passed (2077)"; server "Tests 84
  passed (84)"; "Documentation check passed.". This check line was filled in after that run (docs
  only).
- Next step: push (the coordinator). If #149 merges before #137, #137's own phase/3 merge takes
  this branch's entries; if #137 merges first, #149 needs one more phase/3 merge.

### 2026-11-20 — Phase 3 / DEC-288: the inside bonus covers forts and houses (DEC-247 (3)) — docs/dec-288-interior-bonus-buildings — sholtzman + Claude Code

- What was done: recorded the owner's answer of 2026-11-20 (Owner Calls page) to DEC-247 (3) as
  DEC-288, in a new top batch of the decisions log (`last-reviewed` 2026-11-20). The DEC-247 row
  keeps its text and gains a closing pointer "(3) answered
  2026-11-20 by DEC-288", as DEC-193 got "Amended 2026-11-13 by DEC-248" (`44fb45fc`).
  `INBOX.md` BUG-2 gains a pointer line; the BUG-2 row of `docs/plan/bugs.md` cites DEC-288
  (`last-reviewed` 2026-11-20). Docs only. Critic (`architecture-reviewer`): request-changes, 2
  should-fix items (this entry's check line, `last-reviewed` on `bugs.md`) and 5 nits; all
  applied. Ponytail: 3 wording cuts (no repeated building list in the DEC-247 pointer), applied.
- Checks run: full `npm run check` exit 0 before the critic fixes
  (`eternalus-agent-work/dec-288/check-1.log`) and again after the critic and ponytail fixes,
  before this line was edited (core 275 files / 1674 tests, protocol 1 / 29, client 298 / 2011,
  server 21 / 84, "Documentation check passed."; `eternalus-agent-work/dec-288/check-2.log`);
  then `prettier --check` and `npm run docs:check` on this file.
- Next step: push the branch and open its PR into `phase/3-sprint-3-work`. BUG-2 is still not
  scheduled.

### 2026-11-20 — Phase 3 / DEC-311: houses get an inside with the map work — docs/dec-288-interior-bonus-buildings — sholtzman + Claude Code

- What was done: recorded the owner's answer of 2026-11-20 (Owner Calls page) to the DEC-288
  follow-up as DEC-311, in the same batch of the decisions log; the DEC-288 row points to it.
  The map work has no plan entry, so `INBOX.md` gains the open item "Map work has no plan entry"
  (bigger forts of DEC-185 (A) and DEC-311 wait for it) instead of a plan item that would pick
  its phase. Docs only.
  Critic (`architecture-reviewer`, delta on `85227ab8`): request-changes, no blockers; 3
  should-fix items (an exact DEC-185 (A) quote, "the inside is not built before the map work",
  this check line) and 5 nits, all applied. Ponytail: 1 cut (DEC-311 no longer repeats the DEC-288 clause), applied.
- Checks run: full `npm run check` exit 0 before the critic fixes (core 275 files / 1674 tests,
  protocol 1 / 29, client 298 / 2011, server 21 / 84, "Documentation check passed.";
  `eternalus-agent-work/dec-288/check-3.log`); after the fixes, which touch Markdown only,
  `prettier --check` and `npm run docs:check` on the four files.
- Next step: the owner pushes the branch (DEC-288 and DEC-311) and answers "Map work has no plan
  entry".

### 2026-11-20 — Phase 3 / DEC-313: the map work goes in the DEC-288 PR — docs/dec-288-interior-bonus-buildings — sholtzman + Claude Code

- What was done: recorded the owner's answer of 2026-11-20 (Owner Calls page) to `INBOX.md`
  "Map work has no plan entry" as DEC-313, in the DEC-288 batch: bigger forts, the fort-overlap
  fix (DEC-227, built on PR #98, taken from there) and the tower visuals go in this branch's PR,
  the buff tower's buff and debuff too if time; walkable houses are post-MVP. DEC-311 gets an
  amendment note, the INBOX item is answered (with the stale overlap premise named), the open
  questions of the work are the new INBOX item "Map work in the DEC-288 PR (DEC-313): open
  questions", `docs/plan/backlog-post-mvp.md` gains the row "Walkable house interiors", and
  BUG-2 says houses are post-MVP. Docs only.
  Critic (`architecture-reviewer`, delta on `eec6f3ca`): request-changes; 1 blocker (prettier
  on the decisions log), 4 should-fix items (the DEC-227 overlap ruling and PR #98 named, the
  owner's tower words kept as said, one INBOX item for the open questions, the "any other
  items?" reply moved out of the DEC row) and 4 nits, all applied except the BUG-2 part of one should-fix (does this PR build the bonus?), which goes to the owner in chat. Round 2: approve after 1 should-fix (name the `balancing.md` "Auras" recommendations) and 3 nits, all applied. Its round-1 claim that the tower glyphs already hide on death was checked and is wrong (`WorldObjectStore.removed` keeps a dead structure's fort); round 2 agrees. Ponytail: 1 cut (a repeated house clause in DEC-313), applied.
- Checks run: full `npm run check` exit 0 after the round-1 fixes (core 275 files / 1674 tests, protocol 1 / 29, client 298 / 2011, server 21 / 84, "Documentation check passed."; `eternalus-agent-work/dec-288/check-4.log`); after the round-2 fixes, which touch Markdown only, `prettier --check .` and `npm run docs:check`.
- Next step: the owner answers the open questions; then the forts and tower visuals are built.

### 2026-11-21 — Phase 3 / DEC-315: the map-work answers — docs/dec-288-interior-bonus-buildings — sholtzman + Claude Code

- What was done: merged phase/3 `a3550159` into this branch (`f4b94bea`; two append conflicts,
  both sides kept). Recorded DEC-315 (the owner's answers of 2026-11-21 to the DEC-313 open
  questions and the `BUG-2-build` card) as a new batch; details in the log row.
  DEC-185 (A) and DEC-313 get amendment notes; the INBOX open-questions item is answered; BUG-2
  is Scheduled. Correction to the DEC-313 entry above: the BUG-2 question did not stay in chat; it
  went to the Owner Calls page as card `BUG-2-build` (the owner's rule: questions go on the page).
  Docs only.
- Checks run: full `npm run check` twice on the same tree. Run 1 (load ~28,
  `eternalus-agent-work/dec-288/check-5.log`): exit 1; core "Tests 3 failed | 1671 passed
  (1674)", all three "Test timed out" (`Simulation.duel.test.ts` ×2 at 60000 ms,
  `diagnostics/replay.test.ts` at 20000 ms); protocol, client and server passed. Run 2 (load
  14-18, `check-6.log`): exit 0; core "Tests 1674 passed (1674)", protocol "Tests 29 passed
  (29)", client "Tests 2011 passed (2011)", server "Tests 84 passed (84)", "Documentation check
  passed.". Critic (`architecture-reviewer`, DEC-315 delta): round 1 request-changes, 1 blocker
  (the DEC-313 amendment sat in a third table cell), 3 should-fix items and 4 nits, all applied;
  its proposed wording for the visuals reading could not be checked, so DEC-315 (5) says only
  that no correction came. Round 2: approve, no findings. Ponytail: 2 wording cuts (the INBOX
  answer and this entry point to the log row), applied. This check line changes only this file:
  `prettier --check` and `npm run docs:check`.
- Next step: push this branch and open its PR; build the map work on `feat/map-work-forts-towers`.

### 2026-11-21 — Phase 3 / DEC-288 PR: merge of phase/3 (`2a5058f7`) — docs/dec-288-interior-bonus-buildings — sholtzman + Claude Code

- What was done: PR #147 was CONFLICTING with phase/3 `2a5058f7`. Merged it into the branch.
  Two conflicts, both sides kept: the decisions log, where both sides added top batches (now
  newest first: DEC-316, DEC-315, DEC-288/311/313, then phase/3's DEC-312 and older batches), and
  this file (phase/3's entries first, then this branch's). A line check against both parents
  found no line lost; the 6 base lines the merge dropped are the ones this branch had changed (the
  DEC-185 amendment, the DEC-247 pointer, the re-padded table).
- Checks run: full `npm run check` exit 0
  (`eternalus-agent-work/dec-288/check-147-merge-2a5058f7.log`): "All matched files use Prettier
  code style!"; core "Tests 1679 passed (1679)", protocol "Tests 29 passed (29)", client "Tests
  2077 passed (2077)", server "Tests 84 passed (84)"; "✓ built in 328ms"; "Documentation check
  passed.". This entry: `prettier --check` and `npm run docs:check`.
- Next step: push; a teammate approves #147.

### 2026-11-21 — Phase 3 / DEC-288 PR: merge of phase/3 (`54615afa`, #135) — docs/dec-288-interior-bonus-buildings — PR-38-HELPER-37 (Claude Code)

- What was done: after #135 merged, PR #147 (head `8e5f7027`) was CONFLICTING with phase/3
  `54615afa`. Merged it into the branch. One conflict, in this file: both sides kept, phase/3's
  entries first, then this branch's, so the branch only appends. The decisions log and `INBOX.md`
  merged without conflict. A diff of this file against both parents shows no removed line.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry
  (`eternalus-agent-work/dec-288/check-147-merge-54615afa.log`): "All matched files use Prettier
  code style!"; core "Tests 1679 passed (1679)", protocol "Tests 29 passed (29)", client "Tests
  2077 passed (2077)", server "Tests 84 passed (84)"; "✓ built in 422ms"; "Documentation check
  passed."; `node --test` on the two hook test files from #135: pass 8, fail 0. This entry:
  `prettier --check` and `npm run docs:check`.
- Next step: push; a teammate approves #147.

### 2026-11-20 — Phase 3 / sprint 3: respawn review round 3 and DEC-295 — fix/legend-respawn (PR #100) — claudiodh + Claude Code

- What was done: answered swholtzman's CHANGES_REQUESTED review and the owner's DEC-295. A dead Legend now waits as itself: `DeathSystem` withdraws it (`EntityStore.withdraw`, not retired), `RespawnQueue` holds the same object and `StateHasher` hashes its fields; on return it gets full health and aether, no statuses, movement or target, faces the enemy Stronghold (S1), and a bot laner re-plans its lane (`assessLanes`). `createWithId` and `Progression.restore` are gone. DEC-186 "pay on respawn" (B1): a waiting Legend is owed its team's structure and boss XP and late kill XP, paid on `legend-respawned` with cause `respawn`, which `level-matches-xp` accepts only for a Legend back this tick. `RespawnSystem` is registered in every match, after the Duel round (a Duel test pins it, S4). Client: `LegendBodies` and `LegendBodyLayer` leave a greyed body where a Legend fell. Docs: DEC-295 row, BUG-6 `Fixed`, the INBOX item moved to Done, this file's #97 entry made whole again (B2). Not done: the design-doc updates of review S3 and N4.
- Checks run: see the final `npm run check` of this round in the PR reply.
- Next step: reviewer re-review; S3 and N4 doc updates.

### 2026-11-20 — Phase 3 / sprint 3: respawn design docs (review S3, N4) — fix/legend-respawn (PR #100) — claudiodh + Claude Code

- What was done: doc 03 §2 says a respawned Legend is the same entity (ids stay never reused) and names `EntityStore.withdraw` beside `remove`; its events table names `RespawnSystem` as an `entity-spawned` emitter and gains the `legend-respawned` row. Doc 18's pipeline positions place `RespawnSystem` (every match, after the Duel round). Doc 05's Implementation status describes the built DEC-295 middle way and DEC-186 pay-on-respawn, and the polling note gives the right reason (N4). The previous entry's checks, at 4c0d3dc8: `npm run check` → `EXIT=0`: core "Tests 1700 passed (1700)"; protocol "Tests 29 passed (29)"; client "Tests 2013 passed (2013)"; server "Tests 84 passed (84)"; "Documentation check passed."
- Checks run: `npm run check` → `EXIT=0`: core "Tests 1700 passed (1700)"; protocol "Tests 29 passed (29)"; client "Tests 2013 passed (2013)"; server "Tests 84 passed (84)"; "Documentation check passed." (docs only: the counts match the previous run.)
- Next step: reviewer re-review; the team merges.

### 2026-11-15 — Phase 3 / sync — docs/inbox-audit-and-bugs (PR #110) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (80e0ea13) into this branch because #110 was CONFLICTING. Conflicts: `INBOX.md` and `PROGRESS.md` (both sides kept).
- Checks run: `npm run check` → `EXIT=0`.
- Next step: reviewer approval; the team merges.

### 2026-11-20 — Phase 3 / review fixes — docs/inbox-audit-and-bugs (PR #110) — claudiodh + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`) into this branch (conflict:
  `INBOX.md`, both sides kept), then fixed the 2026-11-19 review. Corrects the 2026-11-13 entry of
  this branch: BUG-2 and BUG-3 were already answered (DEC-247, DEC-248), so both open items are
  dropped and their file pointers moved under the ticked BUG-2 and BUG-3 items. The dependency
  audit item is rewritten to a fresh `npm audit`: 10 findings (9 moderate, 1 high), `zod` and the
  `eslint` / `typescript-eslint` / `minimatch` family; vite and vitest were fixed by #113.
- Checks run: `npm audit` → `10 vulnerabilities (9 moderate, 1 high)`; `npm run check` → `EXIT=0`.
- Next step: Sam answers the dependency item (upgrade PR, Dependabot alerts); BUG-2 and BUG-3
  are built from DEC-247 and DEC-248 when a plan item schedules them (`docs/plan/bugs.md`).

### 2026-11-20 — Phase 3 / corner camp boss (interim), PR #91 round 3 (SamarjitBhogal) and DEC-296 — feat/bosses-p3 — Aryan + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` (with #125) into `feat/bosses-p3`;
  conflicts in the decisions log (batch 2026-11-11 above batch 2026-11-10 corner camps) and in
  this file (both entries kept). M1: `content/ai/aggro/cornerBoss.ts` satisfies
  `AuthoredGuardAggroRule`, as #125 did for the other aggro rules (needed for the merge to
  typecheck). DEC-296 (the owner's sign-off in Sam's two PR comments of 2026-11-20) recorded in the
  decisions log and cited in place of the `TUNE` marks in `content/mobs/cornerBoss.ts`, the corner
  camp `leashTolerance` 7 in `content/structures/guardPlans.ts` and the ring radius in
  `content/structures/cornerCampRing.ts`; three `INBOX.md` items answered. The boss's mass (12)
  keeps its `TUNE`: DEC-296 says it follows the HC-S12 (d) answer, and phase/3 has no row for it
  yet (DEC-284 answers it on `feat/ability-framework`).
- Follow-ups: B2 and N4 (health and damage as `refHealth` multiples, one shared MiniBoss row) go
  in the HC-B12 PR; the ring radius moves to a `MapFeatureDefinition` field in a follow-up PR;
  the mass follows HC-S12 (d) once its row reaches phase/3.
- Checks run: `npm run check:quick` (pre-commit hook); `npx prettier --write` on the changed
  files. npm run check: pending, run by Aryan.
- Next step: Aryan runs `npm run check`, then pushes.

### 2026-11-20 — Phase 3 / corner camp boss, PR #91 phase merge (#140) — feat/bosses-p3 — Aryan + Claude Code

- What was done: re-read every PR #91 review. All items are addressed at this head except the
  boss's mass, which keeps its `TUNE` (DEC-296: it follows the HC-S12 (d) row, not yet on
  phase/3; Aryan's call to leave it). Merged `origin/phase/3-sprint-3-work` (#140, DEC-289) into
  `feat/bosses-p3`. Conflicts in docs only, both sides kept: the decisions log (both
  2026-11-20 batches, `last-reviewed` 2026-11-20) and this file (both entries).
- Checks run: `npm run check` on the merged tree: format, no-js, lint, typecheck and knip passed;
  tests stopped on 4 timeouts while a second lint run loaded the machine (core
  "Tests 3 failed | 1680 passed (1683)": `replay.test.ts`, `Simulation.duel.test.ts`,
  `Simulation.flowFields.test.ts`; client "Tests 1 failed | 2012 passed (2013)":
  `createBrowserMatch.replay.test.ts`; protocol "Tests 29 passed (29)"). Rerun alone: core
  "Tests 17 passed (17)", client "Tests 1 passed (1)". Then `npm run build` ("✓ built in
  4.86s") and `npm run docs:check` ("Documentation check passed.").
- Next step: Aryan pushes `feat/bosses-p3`; the mass follows HC-S12 (d) once its row reaches phase/3.

### 2026-11-21 — Phase 3 / corner camp boss, PR #91 phase merge (#138, #143) — feat/bosses-p3 — Aryan + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `2a5058f7` (#138, the match-start
  countdown; #143, its HUD units) into `feat/bosses-p3`. Conflicts in docs only, both sides kept:
  the decisions log (phase/3's newer batches above the DEC-296 batch; no DEC id repeated) and this
  file (both entries, in append order). The code merged cleanly; the corner camp keeps
  `activation: { at: 'match-start' }`, so DEC-282's countdown-end change does not touch it.
- Checks run: `npm run check` on the merged tree: format, no-js, lint, typecheck and knip passed;
  protocol "Tests 29 passed (29)", client "Tests 2079 passed (2079)", server "Tests 84 passed
  (84)"; core "Tests 2 failed | 1686 passed (1688)", two timeouts in files this branch does not
  touch (`Simulation.duel.test.ts` "Test timed out in 60000ms", `Simulation.flowFields.test.ts`
  "Test timed out in 120000ms"). Rerun alone: "Tests 11 passed (11)". Then `npm run build`
  ("✓ built in 4.16s") and `npm run docs:check` ("Documentation check passed.").
- Next step: Aryan pushes `feat/bosses-p3`, then asks the three reviewers to re-review PR #91.

### 2026-11-22 — Phase 3 / corner camp boss, PR #91 phase merge (#135) and round 5 — feat/bosses-p3 — Aryan + Claude Code

- What was done: merged `origin/phase/3-sprint-3-work` at `54615afa` (#135, the changed-file
  stop hook) into `feat/bosses-p3`; one conflict, in this file only, both sides kept. Round 5
  (swholtzman): B1, the corner boss's mass is 6, the Sentinel's (DEC-296 (1), HC-S12 (d) as
  DEC-284 (3) records it), and `INBOX.md` notes the capture point boss follows in DEC-284 (3)'s
  PR; nit, the DEC-296 batch intro names the owner's account.
- Checks run: `npm run check` on the merged tree: format, no-js, lint, typecheck and knip passed;
  protocol "Tests 29 passed (29)", client "Tests 2079 passed (2079)", server "Tests 84 passed
  (84)"; core "Tests 2 failed | 1686 passed (1688)", the same two timeouts as on 2026-11-21
  (`Simulation.duel.test.ts` "Test timed out in 60000ms", `Simulation.flowFields.test.ts` "Test
  timed out in 120000ms"). Rerun alone: "Tests 11 passed (11)". Then `npm run build` ("✓ built in
  4.49s") and `npm run docs:check` ("Documentation check passed.").
- Next step: Aryan pushes `feat/bosses-p3` and asks the reviewers to re-review PR #91.

### 2026-11-22 — Phase 3 / sprint 3.6: the gem eruption, the Greater Boss spawn and the mid-game cut-scene — feat/cathedral-eruption-boss — Aryan Walanj + Claude Code

- What was done: cut from PR #132 (`feat/cathedral-gem-hittable` at `53d3b95f`). Ported the gem
  eruption (`e78ef947`) and the Greater Boss spawn (`fdb233e3`) from Aryan's local chain onto #132's
  gem entity; the old strike and blocking commits are superseded by #132 and left out. At mid-game
  the `summon-greater-boss` action erupts the gem (`MatchRecord.eruptGem`, `greater-boss-summoned`),
  outside a Duel. On the next tick `CathedralGemSystem` removes the gem entity and `SpawnSystem`
  spawns one neutral `greater-boss` through a new `gem-eruption` guard plan on the Cathedral capture
  zone (`GuardRoster.activate`, `GuardStore` posts with no first tick), then emits `boss-summoned`.
  The boss is 2.5 m (Aryan), on `GuardController`, leashed to the 25 m centre zone, takes 25% of a
  minion's hit, and has no kill reward yet (DEC-237's 5 levels come with its moves). The guard-plan
  leash test leaves the centre-only boss out of other guards' targets, backed by a map test over
  three seeds. Client: `CathedralCutscene` turns the camera to the Cathedral 1.5 s before the
  eruption, shakes and holds 2.5 s, and `EruptionView` draws a flash and rings (Aryan's design;
  `MatchCamera.focusOn`). Docs 03, 07, 11 and 12 and one `INBOX.md` item for Sam.
  Critic (`architecture-reviewer`): FAIL with three blockers (state changes inside event
  listeners, `entity-removed` emitter row, no PROGRESS entry), all fixed, with should-fixes 4-9;
  re-check PASS. Ponytail review: two findings (a stale type comment, no `Match` test of the
  camera), both fixed.
  Broke once: without the gem removal both eruption tests fail; without the Duel guard the Duel
  test fails.
- Checks run: `npm run check` (2026-11-22 02:24-02:46) exit 1: format "All matched files use
  Prettier code style!", `check:no-js`, lint, typecheck and knip passed; core "Test Files 1 failed
  | 281 passed (282)", "Tests 1 failed | 1718 passed (1719)". The failure was
  `Simulation.modifiers.test.ts` "enrages the lane of a tower lost in play", "Test timed out in
  60000ms" (68 s under coverage); alone it passes in 13 s, and it runs the default 30-minute plan,
  so it never reaches the eruption. Protocol "Tests 29 passed (29)"; client "Test Files 306 passed
  (306)", "Tests 2096 passed (2096)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)".
  Then (02:47-02:59), after the critic's nit and the `INBOX.md` item: core coverage with
  `--maxWorkers=2` "Test Files 282 passed (282)", "Tests 1719 passed (1719)"; lint of the edited
  file exit 0; build "✓ built in 2.63s"; "Documentation check passed."
- Next step: CI on the pushed branch; then PR 2 (`BossController` and the six moves from
  `feat/cathedral-boss-moves`).

### 2026-11-15 — Phase 3 / bug tracker — docs/bug-citadel-side-entrances — SamarjitBhogal + Claude Code

- What was done: logged BUG-8 as Task SCRUM-443 under SCRUM-433 (label `bug`, screenshot
  attached): units spawned inside the Citadel cannot reach its side gates and walk into walls
  until they find the middle exit. Cause not confirmed: the palace walls leave a gap toward each
  gate. The row names the related plan item, M4 Flow fields (Stronghold-to-gate ground).
- Pre-PR gate: critic (`architecture-reviewer`) request-changes, no blockers; its three
  should-fix rows (last-reviewed bump, M4 wording, this checks line) and one nit applied.
  Ponytail: nothing to cut (one table row).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; "Tests 1582 passed (1582)"; client "Tests 1979 passed (1979)"; "✓ built in 350ms";
  "Documentation check passed." Under Node 22 the client test `WebSocketTransport` fails on
  `CloseEvent is not defined` (outside this diff; the repo requires Node 24).
- Next step: assign SCRUM-443; find the blocker between the palace and the side gates.

### 2026-11-20 — Phase 3 / bug tracker — docs/bug-citadel-side-entrances (PR #128 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`) into the branch; the only conflict
  was this file (both sides appended, kept both, the phase entries first). Applied the review nit
  from claudiodh and swholtzman: the BUG-8 row now says the wall-gap test covers the palace oval
  only (`MapPalaceWallsBuilder.test.ts` probes `floorRadiusX/Y`, not the outer oval).
- Checks run: `npm run check` (Node 24.21.0) on the merge → `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 1674 passed (1674)"; protocol "Tests 29 passed (29)";
  client "Tests 2011 passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 377ms";
  "Documentation check passed."
- Next step: re-request review on PR #128.

### 2026-11-07 — Phase 3 / unit-cap performance check (minion plan §1.2) — chore/minion-perf-check — SamarjitBhogal + Claude Code

- What was done: `npm run bench` (`scripts/bench/hordes.mjs`), the headless tick bench of the Phase
  1 plan in a minion form: it loads core through Vite's module runner (Vitest 5 has no `bench`
  API, and Node cannot resolve core's extensionless imports), builds a generated 3-lane match with
  every bot Legend (9 laners and the Rover per team), fills each team to 144 mobs, then to the
  cap, with light-minion hordes at 45% and 55% of every lane so they fight, and times 900 ticks
  after 60 warm-up ticks. It prints p50, p95 and max and asserts no time; it fails only when a
  case cannot be filled. CI runs it as its own step (not part of `npm run check`), as the Phase 1
  item asks; approved by SamarjitBhogal on 2026-11-07. Doc 15 Implementation status,
  the Phase 1 bench item, the plan README metric and the README command list name it.
- Measured (Node 24.21, AMD Ryzen AI 9 HX 370, three runs; these first runs filled 146 mobs per
  team for the 144 case, and a rerun after the critic's exact-fill fix gave p95 11.4 ms at 144 and
  12.1 ms at 290):
  - 144 mobs per team + 10 Legends each: p50 1.9 to 2.7 ms, p95 8.0 to 11.4 ms, max 17.5 to
    19.4 ms.
  - 290 mobs per team (the 300-unit cap with the Legends) + 10 Legends each: p50 2.0 to 2.9 ms,
    p95 8.2 to 12.0 ms, max 18.2 to 26.1 ms.
  - Over the plan's p95 ≤ 8 ms. A one-off probe timing each system and controller (not committed)
    put the spikes in `ai` (p95 10.6 ms, max 24 ms at the cap): the `bot-legend` controller took
    1.2 s of the 900 ticks (0.45 ms per decision, 166 decisions over 2 ms, max 6.9 ms), against
    0.25 s for 76,550 minion decisions. Pathing p95 0.57 ms, the next system 0.23 ms. About 88
    decisions were due per tick at the cap, under `maxDecisionsPerTick` 96 (DEC-181).
- Dependency: `vite` 8.3.1 is now also a root devDependency (the client already had the same
  version), so knip sees the script's import; approved by SamarjitBhogal on 2026-11-07.
- Checks run: `npm run check` passed: core `Tests  1079 passed (1079)`, client
  `Tests  1754 passed (1754)`, `Documentation check passed.`
- Next step: the bot path cache (minion plan §3, M8 stand-in), then re-run `npm run bench`.

### 2026-11-12 — Phase 3 / sync — chore/minion-perf-check — SamarjitBhogal + Claude Code

- What was done: merged `docs/minion-plan-mvp-gaps` (PR #81, which now carries
  `phase/3-sprint-3-work` at `3dc9e908`) into PR #83; it was 166 commits behind and conflicting.
  Append-only logs: both sides kept, this branch's entries last. `INBOX.md`: this branch's
  tick-time item kept, the stale copy of #81's item dropped (#81's refreshed items come in).
  Minion plan §1.2: #81's refreshed rows, with this branch's measured "Unit-cap performance" row.
  Doc 15: the later `last-reviewed`.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1321 passed (1321)"; client "Tests 1818 passed (1818)"; "✓ built in
  307ms"; "Documentation check passed." `npm run bench` on the merged base: 144/team p95 1.46 ms
  (max 2.99), 290/team p95 2.51 ms (max 4.99), both within 8 ms; but only one mob per team died
  in 900 ticks (2026-11-07: hordes fought), so the bench may no longer make the hordes meet.
- Next step: check that the bench's hordes still fight on the new base before quoting these
  numbers; then update the INBOX tick-time item.

### 2026-11-20 — Phase 3 / minion plan §1.2 unit-cap performance — chore/minion-perf-check (PR #83 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`); conflicts in `INBOX.md` and this
  file (kept both), doc 15 `last-reviewed`. Review fixes: root `vite` bumped to 8.3.8 with
  `npm install -D -E` so `npm ci` works after the merge (B3); every bench roster slot has
  `pilot: 'bot'` (B1, DEC-173); timing starts at the first death of a filled mob after the
  countdown, so the 900 timed ticks are a fight (B2); the bench throws when a bot Legend has not
  moved, the hordes never meet or no filled mob dies while timed (S3; checked: without `pilot` it
  throws "10 Legends did not move after the countdown"); the 290 case prints "no target (INBOX
  DEC-137 (1))" (N2); the header says a missed budget exits 0 (N1). Re-measured on an idle machine
  (load 2.7 on 24 threads, Node 24.21.0, AMD Ryzen AI 9 HX 370): 144/team p50 1.78 / p95 3.47 /
  max 4.85 ms, mobs 143/144 → 92/98, contact 588 ticks after the countdown; 290/team p50 2.51 /
  p95 3.44 / max 11.65 ms, mobs 290/289 → 201/212. INBOX item, plan README row, minion plan row
  and doc 15 updated (S2). Not done: S1 (an ADR or DEC row for the CI step and root `vite`, the
  `ci.yml` header and the guardrails table) waits for the owner's call.
- Checks run: `npm run check` (Node 24.21.0) on the merge → `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 1674 passed (1674)"; protocol "Tests 29 passed (29)"; client
  "Tests 2011 passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 521ms"; "Documentation
  check passed."; `npm ci` exit 0 after the `vite` bump; `npm run bench` as above.
- Next step: owner sign-off on the CI step and the dependency (S1); then re-request review.

### 2026-11-21 — Phase 3 / minion plan §1.2 unit-cap performance — chore/minion-perf-check (CodeRabbit on `c554f2d4`) — SamarjitBhogal + Claude Code

- What was done: CodeRabbit's three findings. The plan README row no longer says "met": the run was
  on a non-reference machine and the timed population falls from 144 to about 95 per team, so it
  is pending the reference laptop and the sampling rule. `INBOX.md` asks the owner whether NFR-021
  means the fill or a population held for the whole timed window; the bench header says the window
  is a fight with a falling population. Not changed: the doc 15 status text waits for the owner's
  sign-off, as CodeRabbit asks.
- Checks run: `npm run docs:check` → "Documentation check passed."; `npm run check:quick` by the
  pre-commit hook (only docs and a script comment changed).
- Next step: the owner answers S1 and the sampling question; then re-request review.

### 2026-11-21 — Phase 3 / minion plan §1.2 unit-cap performance — chore/minion-perf-check (PR #83 outstanding review comments) — SamarjitBhogal + Claude Code

- What was done: swept every open review item on PR #83. CodeRabbit's `hordes.mjs` finding: the
  bench now labels its budget column "p95 ≤ 8 ms (combat window)" and prints that the column is
  combat-window evidence, not an NFR-021 pass, until the owner sets the sampling rule (INBOX).
  The two plan README findings were already fixed in `5c276d6d`. Left for the owner: the doc 15
  status-text sign-off (CodeRabbit), S1 (ADR or DEC row for the CI step and root `vite`, the
  `ci.yml` header and guardrails table), the CI-cost / `workflow_dispatch` ruling, the reference
  laptop and the NFR-021 sampling rule. The CI step comment nit (N1) is not changed: `ci.yml` is a
  guardrail config and waits for S1. The PR is CONFLICTING with `phase/3-sprint-3-work` (`54615afa`)
  in this file only; not merged here.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1684 passed (1684)"; protocol "Tests 29 passed (29)"; client "Tests 2011
  passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 413ms"; "Documentation check
  passed." `npm run bench` (Node 24.21.0, loaded machine, not the reference laptop): 144/team p95
  4.58 ms, mobs 143/144 → 92/98; 290/team p95 4.85 ms, 290/289 → 201/212.
- Next step: merge the phase branch (PROGRESS conflict, keep both); owner answers S1 and the
  sampling question; refresh the PR body (N3); then re-request review.

### 2026-11-07 — Phase 3 / minion strength by flow-field distance (M5a stand-in) — feat/minion-strength-flow-field — SamarjitBhogal + Claude Code

- What was done: `MinionStrengthStep` measures a horde member's lane progress `t` by path cost on
  its lane's flow field, as `balancing.md` recommends, instead of along the lane polyline. The step
  reads it through a `LaneProgressOf` port (`combat/` may not import `map/`, 02 §2);
  `LaneFlowFields.progress` implements it through the new `FlowField.progressAt` and `costAt`, and
  `DefaultSystemPipeline` wires it into the damage steps. `t` keeps the polyline's reference
  points, gate to gate (0 at the team's own lane end, 1 at the enemy end), not Stronghold to
  Stronghold as `balancing.md` words it, so the curve's base-stat points keep their meaning. Each
  field stores its own start cell, nudged off cell edges like the goal, so Light and Dark read the
  same progress at mirrored points (tested cell by cell). Off the corridor the step falls back to
  the polyline. The field and the polyline agree within 2% along the generated lanes (largest
  measured 1.4% with 3 lanes, 1.6% with 5; a test holds the bound for both), so the curve's
  balance barely moves. Minion plan: the polyline stand-in row is removed; doc 18
  Implementation status names the port.
- Checks run: `npm run check` passed: core `Tests  1087 passed (1087)`, client
  `Tests  1754 passed (1754)`, `Documentation check passed.`
- Next step: the unit-cap performance check and the bot path cache, on their own branches.

### 2026-11-12 — Phase 3 / sync — feat/minion-strength-flow-field — SamarjitBhogal + Claude Code

- What was done: merged `docs/minion-plan-mvp-gaps` (PR #81, which now carries
  `phase/3-sprint-3-work` at `3dc9e908`) into PR #82; it was 166 commits behind and conflicting.
  Append-only logs: both sides kept, this branch's entries last. Code: `MinionStrengthStep.ts`
  keeps both imports (`LaneProgressOf`, phase/3's `opponentOf`);
  `DefaultSystemPipeline.strength.test.ts` moves to the options-object constructors phase/3
  introduced (same assertions).
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1329 passed (1329)"; client "Tests 1818 passed (1818)"; "✓ built in
  307ms"; "Documentation check passed."
- Next step: review once PR #81 merges.

### 2026-11-20 — Phase 3 / minion plan M5a follow-up — feat/minion-strength-flow-field (PR #82 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`); conflicts resolved as the review's
  B1 trial merge: `defaultDamageSteps.ts` keeps `MinionStrengthStep(MINION_STRENGTH, progressOf)`
  and phase/3's `BossMinionDamageStep`; `DefaultSystemPipeline.ts` keeps both imports; doc 18
  `last-reviewed`; this file kept both sides. Owner ruling DEC-280 (gate to gate, as built)
  recorded in the decisions log (batch 2026-11-20), `balancing.md`'s `t` definition and table
  changed to home gate → enemy gate, and DEC-280 cited in `MinionStrengthStep.ts`, `FlowField.ts`
  and doc 18 (S1). Review nits: `FlowField.start` is required and `costAt` private (N1, N2); the
  2% polyline agreement test also runs on the match grid with the map objects stamped, through a
  `stampedWorld` helper the DEC-121 (d) test now shares (N3); docs 05 and 06 point to the
  progress injection (N4).
- Checks run: `npm run check` (Node 24.21.0) on the merge, every step through `docs:check`
  passed: "All matched files use Prettier code style!"; core "Tests 1684 passed (1684)"; protocol
  "Tests 29 passed (29)"; client "Tests 2011 passed (2011)"; server "Tests 84 passed (84)"; "✓
  built in 483ms"; "Documentation check passed."
- Next step: re-request review on PR #82.

### 2026-11-21 — Phase 3 / minion plan M5a follow-up — feat/minion-strength-flow-field (PR #82 review round 2) — SamarjitBhogal + Claude Code

- What was done: re-checked every open comment on PR #82. The 2026-11-20 round already covered
  S1 (DEC-280), N1–N4 and claudiodh's review; the one item left open, the optional nit to name the
  `-1` cell sentinel, is applied: `FlowField.constants.ts` gains `NO_CELL`, which
  `LaneFlowFields` passes for an off-world `goal` or `start` and `FlowField.progressAt` tests
  against. No behaviour change. CodeRabbit posted no review (rate limited). The branch still
  conflicts with the current `phase/3-sprint-3-work`; left for the owner to merge.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1684 passed (1684)"; protocol "Tests 29 passed (29)"; client "Tests 2011
  passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 376ms"; "Documentation check passed."
- Next step: merge `phase/3-sprint-3-work` into the branch, then re-request review.

### 2026-11-07 — Phase 3 / bot path cache (minion plan §3, M8 stand-in) — feat/minion-bot-path-cache — SamarjitBhogal + Claude Code

- What was done: a bot Legend's brain caches its last A\* search (11 §6): `BotMemory` gains
  `pathGoalX`, `pathGoalY`, `pathStepX`, `pathStepY` (plain numbers, so the cache is hashed and
  replayed like the rest of the memory), and `BotLeaves.moveTo` reuses the cached waypoint without
  a search while the destination stays within the bot's `arrivalDistance` of the cached one, the
  waypoint is not yet reached but still nearer than the destination, and the straight line to it
  is clear. Only a real search is cached: a clear line to the destination caches nothing, so a
  chased enemy is followed where it is now; arriving clears the cache. `PathQuery` gains
  `isLineClear`, which `AStarPathfinder` implements on the `WorldMap`. A search that finds no way
  clears it too. Doc 11 §6 and its Implementation status describe it; the minion plan's
  "A\* again on each blocked decision" stand-in is removed.
- Why: the `npm run bench` of `chore/minion-perf-check` measured tick p95 8 to 12 ms against the
  8 ms target, and a one-off probe (not committed) put almost all of it in the bot laners' A\*
  searches (3,010 searches, 1.9 s of 900 ticks, about one per bot decision).
- Measured with that bench (its exact-fill version) on this branch, three runs, same machine as
  that entry: 144 mobs per team + 10 Legends each: p50 0.7 to 0.9 ms, p95 2.9 to 3.1 ms, max 15.7
  to 17.2 ms; 290 mobs per team + 10 Legends each: p50 1.1 to 1.7 ms, p95 2.9 to 4.1 ms, max 9.7
  to 14.7 ms. The p95 target (≤ 8 ms) now holds at both counts; single ticks still reach 10 to
  17 ms.
- Checks run: `npm run check` passed: core `Tests  1088 passed (1088)`, client
  `Tests  1754 passed (1754)`, `Documentation check passed.`
- Next step: the remaining items of the minion plan §1.2 (M6b and M10 wait for PR #64).

### 2026-11-12 — Phase 3 / sync — feat/minion-bot-path-cache — SamarjitBhogal + Claude Code

- What was done: merged `docs/minion-plan-mvp-gaps` (PR #81, which now carries
  `phase/3-sprint-3-work` at `3dc9e908`) into PR #84; it was 166 commits behind and conflicting.
  Append-only logs: both sides kept, this branch's entries last. Docs 11 and the minion plan:
  the later `last-reviewed` each. No code conflict.
- Checks run: `npm run check` (Node 24.21.0) → `EXIT=0`: "All matched files use Prettier code
  style!"; core "Tests 1330 passed (1330)"; client "Tests 1818 passed (1818)"; "✓ built in
  337ms"; "Documentation check passed."
- Next step: review once PR #81 merges.

### 2026-11-20 — Phase 3 / minion plan M8 follow-up — feat/minion-bot-path-cache (PR #84 review round) — SamarjitBhogal + Claude Code

- What was done: merged `phase/3-sprint-3-work` (`5a7cc8dc`) and ported the cache instead of
  merging text (B1): phase/3 moved `moveTo` into `ai/BotMovement.ts`, so the conflicted files take
  phase/3's side and the cache is re-applied there, after `edgeOf` (the edge point is the cached
  goal). No-way adds `NO_PATH` beside `BotMovement.stop`; arrival clears the cache only when one is
  set, so a halted bot stays allocation-free; `BotMemory`/`BotLeaves.read` keep `isHalted` and the
  four `path*` fields; `NO_PATH` moved to `BotMovement.constants.ts`. Nits: the reuse check tests
  plain numbers and copies into `step` only on success (N1); a cached waypoint is dropped once the
  straight line to the destination opens (N2, one extra line test, new test); INBOX M8 item (2)
  has an update line (N3); the PR body names why `PathQuery.isLineClear` stays a port (N4, doc 11
  status). S1: the `AStarPathfinder` `ponytail:` remark now names the ceiling left (a destination
  moving more than `arrivalDistance` per decision still searches each decision). S3: doc 11 §6 is
  rebuilt from phase/3's text (`pathMaxSearchArea`, the `StuckSystem` sentence) without the "next
  step" note. Deliberate breaks: dropping the line-opened check fails 1 test; returning `true`
  without copying the waypoint fails the reuse test (it now uses a fresh brain, so a leftover
  scratch vector cannot pass it).
- Measured (S2): `npm run bench` from PR #83's fixed script (`chore/minion-perf-check` after its
  2026-11-20 review round) run against this merge, Node 24.21.0, AMD Ryzen AI 9 HX 370, load
  average 13.5 (another check was running, so treat as an upper bound): 144/team p50 1.68 / p95
  2.27 / max 5.55 ms; 290/team p50 3.15 / p95 3.90 / max 6.66 ms. #83 on phase/3 without the
  cache, at load 2.7: 144/team p95 3.47 / max 4.85 ms; 290/team p95 3.44 / max 11.65 ms.
- Checks run: `npm run check` (Node 24.21.0) on the merge → `EXIT=0`: "All matched files use
  Prettier code style!"; core "Tests 1684 passed (1684)"; protocol "Tests 29 passed (29)"; client
  "Tests 2011 passed (2011)"; server "Tests 84 passed (84)"; "✓ built in 528ms"; "Documentation
  check passed." (A first run failed lint on an unbound static method reference; fixed by calling
  it directly.)
- Next step: re-request review on PR #84; #121 is merged, so S3's `pathMaxSearchArea` is in.

### 2026-11-21 — Phase 3 / minion plan M8 follow-up — feat/minion-bot-path-cache (PR #84 review round 2) — SamarjitBhogal + Claude Code

- What was done: re-checked both CHANGES_REQUESTED reviews (claudiodh, swholtzman, both on
  `9cabf9ae`) against the head `3760bcee`; B1, S1, S3 and N1 to N4 were already fixed there. Two
  leftovers fixed in `BotMovement`: `reuseStep` no longer builds a `{ x, y }` object for its line
  test on each moving decision (a `cachedStep` scratch vector, 11 §6 "no allocation in hot paths",
  N1), and the `moveTo` TSDoc names `reuseStep` instead of a method that does not exist. No
  behaviour change; the existing cache tests cover it. CodeRabbit posted no findings (rate
  limited).
- Open: the PR conflicts with `phase/3-sprint-3-work` (`54615afa`) in this file only; not merged
  here. The PR body's "Measured" table, "Merge after #81" and the `fix/minion-stack-followups`
  heads-up are stale (S2, N5): the 2026-11-20 entry holds the current numbers.
- Checks run: `npm run check` (Node 24.21.0), see the PR #84 round-2 report.
- Next step: merge phase/3 (PROGRESS conflict, keep both sides), refresh the PR body, re-request
  review.

### 2026-11-22 — Phase 3 / sprint 3.6: the Greater Boss's BossController and its six moves — feat/greater-boss-moves — Aryan Walanj + Claude Code

- What was done: stacked on `feat/cathedral-eruption-boss` (`c11e168a`). Ported Aryan's local
  `feat/cathedral-boss-controller` and `feat/cathedral-boss-moves` (`803ffc8f` to `3bada812`) as
  their final state: the files they add as they are, the files they change merged by hand onto
  this line (the deferred spawn, the gem entity, the Cathedral capture zone as the boss's home).
  The Greater Boss now runs on `BossController` (11 §4.6): an entrance roar (`boss-entrance`, on
  `SpawnSystem`'s spawn pass), then `roam → telegraph → execute → recover`, its six moves in a
  fixed rotation (slam, sweep, wide sweep, beam, charge, roar) through the interim `boss-move`
  command, `BossMoveCast` and `BossMoveSystem` with one `BossMoveEffect` per shape. Its kill lifts
  the killer's team exactly 5 levels (DEC-237, `XP_SOURCES.teamKills` `{ levels: 5 }`). Its old
  `greater-boss` aggro profile is removed. Docs 03, 05, 07, 10, 11 and 12 and the moves branch's
  `INBOX.md` items for Sam carried over.
  Critic (`architecture-reviewer`): PASS, no blockers; nits applied (the `ponytail:` marker in
  `Movement.pushBy`, doc 10's branch and date, the pipeline order TSDoc). Left for the PR or
  `INBOX.md`: `PathingSystem`'s controller-id opt-out (interim), directional moves aiming where the
  boss last walked (an open question for Sam), and the DRY nits. Ponytail review: ship; one
  nice-to-have (the boss's unused `attack` and `movementStrategy`, already asked in `INBOX.md`).
- Checks run: `npm run check` (2026-11-22 03:28-03:51) exit 1: format "All matched files use
  Prettier code style!", `check:no-js`, lint, typecheck and knip passed; core "Test Files 1 failed
  | 286 passed (287)", "Tests 1 failed | 1772 passed (1773)", the same `Simulation.modifiers.test.ts`
  "enrages the lane of a tower lost in play" timeout ("Test timed out in 60000ms") as on
  `feat/cathedral-eruption-boss`; protocol "Tests 29 passed (29)"; client "Test Files 306 passed
  (306)", "Tests 2096 passed (2096)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)".
  Then (03:53-04:06), after the critic's nits: lint of the edited files exit 0; core coverage with
  `--maxWorkers=2` "Test Files 287 passed (287)", "Tests 1773 passed (1773)"; build exit 0;
  "Documentation check passed."
- Next step: push both branches and open the stacked PRs (the push was blocked for the agent).

### 2026-11-19 — Phase 3 / GL-16: merge phase/3 (#126, #121, #120, #119 merged) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: PR #129 became conflicting again when the stacked chain #126 → #121 → #120 →
  #119 merged into phase/3 as `d85bc2f5`. Merged it into this branch as `93f8de91`. Conflicts, all
  in docs: architecture 03 (`last-reviewed`: the newer date kept), the owner decisions log (both
  2026-11-14 batches kept, DEC-252 then DEC-251) and this file (this branch's entries, then
  phase/3's). No code file conflicted and `package-lock.json` did not change, so no critic ran on
  the merge (the gate asks for one only when code conflicts).
- Checks run: pre-commit `npm run check:quick` on `93f8de91` → passed. `npm run check` → `EXIT=0`
  on `93f8de91` (`eternalus-agent-work/game-loop-plan/check-gl16-merge-d85bc2f5.log`): core
  "Tests 1654 passed (1654)"; protocol "Tests 29 passed (29)"; client "Tests 2017 passed (2017)";
  server "Tests 84 passed (84)"; "Documentation check passed.". Then `prettier --check` and
  `npm run docs:check` on this file. Client tests fell from 2020 (`1ad75212`) to 2017: on phase/3
  itself (`af54fe96..d85bc2f5`), #126 (DEC-251) replaced three parametrised tests (3, 1 and 2
  cases) with one test each; the merge removed none (`git diff 6076ea40 93f8de91` on the client
  test files shows only those three).
- Next step: the owner pushes with `push-gl16-merge-d85bc2f5.sh`; PR #129's body (v6) names the
  new base, head and check.

### 2026-11-20 — Phase 3 / GL-16: merge phase/3 (#125 merged) — refactor/map-feature-link — sholtzman + Claude Code

- What was done: PR #129 became conflicting again when #125 (DEC-241, content durations at load)
  merged into phase/3 as `5a7cc8dc`. Merged it into this branch as `e34152f6`. Conflicts, all in
  docs: architecture 04 and the owner decisions log (`last-reviewed`: the newer date kept), the
  decisions log batches (both kept, newest first: 2026-11-16 DEC-262, then 2026-11-15 DEC-255 and
  DEC-256) and this file (phase/3's entries, then this branch's). No code file conflicted and
  `package-lock.json` did not change, so no critic ran on the merge (the gate asks for one only
  when code conflicts).
- Checks run: pre-commit `npm run check:quick` on `e34152f6` → passed. `npm run check` → `EXIT=0`
  on `e34152f6` (`eternalus-agent-work/game-loop-plan/check-gl16-merge-5a7cc8dc-2026-11-20.log`):
  core "Tests 1681 passed (1681)"; protocol "Tests 29 passed (29)"; client "Tests 2017 passed
  (2017)"; server "Tests 84 passed (84)"; "Documentation check passed.". Core tests rose from 1654
  (`93f8de91`) with #125's tests; the merge deleted no file
  (`git diff --diff-filter=D 564fbf13 e34152f6` is empty).
- Next step: the owner pushes with `push-gl16-merge-5a7cc8dc.sh`; PR #129's body (v7) names the
  new base, head and check.

### 2026-11-19 — Phase 3 / sprint 3 work: land DEC-38 and the DEC-11 weapon clarification — docs/land-dec-38 (from `af54fe96`) — sholtzman + Claude Code

- What was done: the owner asked to land commit `f27a1a17` (2026-10-10, on
  `docs/sprint-2-requirements-and-planning`), which was never pushed: PR #27 merged its parent
  `d971f391`. Its content, re-applied by hand on phase/3 because the decisions table has grown:
  - `13-owner-decisions-log.md`: the DEC-11 row gains the owner's 2026-10-10 chat clarification
    that a loadout also includes a weapon under the existing rules; new row DEC-38 (changeable
    team-based Legend skins, a full-game stretch goal), the number that the log already reserved
    for it ("DEC-38 (Legend skins, `docs/sprint-2-requirements-and-planning`)").
  - `08-loadout.md` pool rule and the Legend team brief: the same weapon sentence.
  - `backlog-post-mvp.md`: a DEC-38 skins row (Jira SCRUM-411).
  - The 2026-10-10 Jira work that `f27a1a17`'s own entry recorded: epics SCRUM-390 (Duel) and
    SCRUM-391 (server and scalability); tasks SCRUM-392…SCRUM-411 and ability subtasks
    SCRUM-412…SCRUM-423, labelled `planning-2026-10-10` (SCRUM-406 is the volatile-crystal
    subtask of SCRUM-178); SCRUM-347/348/349 moved to Done with comments; comments on SCRUM-164,
    SCRUM-290 and SCRUM-160.
- Checks run: `npm run check` (2026-11-19) → exit 0: "All matched files use Prettier code style!"; core "Test Files 267 passed (267)", "Tests 1637 passed (1637)"; protocol "Tests 29 passed (29)"; client "Test Files 298 passed (298)", "Tests 2014 passed (2014)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 431ms"; "Documentation check passed." Critic (architecture-reviewer): PASS WITH NOTES, its three notes fixed (DEC-38 provenance note, this check line, the full Jira record). Ponytail: no cuts.
- Next step: push `docs/land-dec-38`, open the PR into phase/3; it merges after one teammate
  approval and green CI.

### 2026-11-19 — Phase 3 / sprint 3 work: merge phase/3 (`d85bc2f5`) into docs/land-dec-38 (PR #133) — docs/land-dec-38 — sholtzman + Claude Code

- What was done: PR #133 reported a conflict after phase/3 moved from `af54fe96` to `d85bc2f5`.
  Merged `origin/phase/3-sprint-3-work` into the branch. The only conflict was this file; the
  resolution keeps phase/3's entries and appends the DEC-38 entries. The decisions log merged
  without a conflict and keeps one DEC-38 row.
- Checks run: `npm run check` (2026-11-19) → exit 0: "All matched files use Prettier code style!"; core "Test Files 268 passed (268)", "Tests 1647 passed (1647)"; protocol "Tests 29 passed (29)"; client "Test Files 298 passed (298)", "Tests 2011 passed (2011)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 883ms"; "Documentation check passed."
- Next step: push `docs/land-dec-38`; PR #133 merges after one teammate approval and green CI.

### 2026-11-20 — Phase 3 / sprint 3 work: PR #133 review round 1 (merge phase/3 `a3550159`, B1, S1–S5, N1, N2) — docs/land-dec-38 — sholtzman + Claude Code

- What was done: claudiodh's request-changes review on `9669cc66`.
  - B1: merged `origin/phase/3-sprint-3-work` (`a3550159`, after #125 and #140) into the branch.
    Conflicts were this file (phase/3's entries kept, ours appended) and the decisions-log
    frontmatter (phase/3's `last-reviewed`).
  - S1: the DEC-38 quote now reads "[affecting]": the owner typed "effecting" in `f27a1a17`; his
    standing rule is to correct typos, and the brackets mark the edit in a verbatim quote.
  - S2: the DEC-38 row says that Jira SCRUM-411 is a paraphrase of the quote and that the verbatim
    text was recorded in `f27a1a17`.
  - S3: the DEC-38 backlog row is folded into the existing team-skins row (one row per feature).
  - S4, S5: `last-reviewed` bumped on the Legend team brief; `08-loadout.md` (skin row) and
    `10-art-and-lore.md` (skin paragraph) now name DEC-38.
  - N1: the second DEC-11 clarification starts "Also confirmed the same day (the owner's words)".
  - N2: `07-weapons-and-artifacts.md` states that only the class and its subclasses can use its
    unique weapon (DEC-11), which the DEC-11 row now lists under Changes.
- Checks run: `npm run check` (2026-11-20) → exit 0: "All matched files use Prettier code style!"; core "Test Files 275 passed (275)", "Tests 1674 passed (1674)"; protocol "Tests 29 passed (29)"; client "Test Files 298 passed (298)", "Tests 2011 passed (2011)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 458ms"; "Documentation check passed." No critic or ponytail re-run: docs-only fixes the reviewer asked for, and the reviewer re-reviews them.
- Next step: push, reply to the review, re-request review from claudiodh.

### 2026-11-21 — Phase 3 / sprint 3 work: merge phase/3 (`2a5058f7`) into docs/land-dec-38 (PR #133) — docs/land-dec-38 — sholtzman + Claude Code

- What was done: phase/3 moved to `2a5058f7` (#138, #143) before the round-1 push. Merged it into
  the branch. The only conflict was this file: phase/3's entries kept, the DEC-38 entries appended.
  The decisions log merged without a conflict; the DEC-11 and DEC-38 rows are unchanged.
- Checks run: `npm run check` (2026-11-21) → exit 0: "All matched files use Prettier code style!"; core "Test Files 276 passed (276)", "Tests 1679 passed (1679)"; protocol "Tests 29 passed (29)"; client "Test Files 303 passed (303)", "Tests 2077 passed (2077)"; server "Test Files 21 passed (21)", "Tests 84 passed (84)"; "✓ built in 484ms"; "Documentation check passed."
- Next step: push with the review reply; claudiodh re-reviews.

### 2026-11-21 — Phase 3 / sprint 3 work: merge phase/3 (`54615afa`, #135) into docs/land-dec-38 (PR #133) — docs/land-dec-38 — sholtzman + Claude Code

- What was done: #135 merged into phase/3 (`54615afa`) before the round-1 push. Merged it into the
  branch. The only conflict was this file: phase/3's entries kept, the DEC-38 entries appended. No
  line of either side was lost (line multiset check: 0 missing against each parent). The decisions
  log merged without a conflict; the DEC-11 and DEC-38 rows are unchanged.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/cleanup-2026-11-19/check-133-merge-54615afa.log`): "All matched files use
  Prettier code style!"; core "Tests 1679 passed (1679)"; protocol "Tests 29 passed (29)"; client
  "Tests 2077 passed (2077)"; server "Tests 84 passed (84)"; "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
- Next step: push with the review reply; claudiodh re-reviews. After #137 (DEC-277) merges, one
  more phase/3 merge moves these entries into `docs/plan/progress/`.

### 2026-11-14 — Phase 3 / tower ruins: merge phase/3 (#85, #86) and retarget — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: #85 and #86 merged into phase/3 (`88f5afd8`), so this PR's base moved from
  `fix/minion-stack-followups` to `phase/3-sprint-3-work` (`gh pr edit --base`) and phase/3 was
  merged in. Conflicts, both sides kept: `systems/DefaultSystemPipeline.ts` (#86's
  `OUT_OF_COMBAT_HEALING` import kept; the `MAP_FEATURE_DEFINITIONS` import dropped, as this
  branch moved its one use to `StructureRuins`), architecture 06 (`last-reviewed`) and this file.
  One semantic conflict: #86's `state/__fixtures__/spawnMapStructures.ts` copied the old
  `Simulation.spawnStructures` rule (only the map object of the same id), so a lane tower's
  `Footprint` was its own box, not its fort, and two `HealingZones.test.ts` cases failed ("makes a
  spawner-tower's / buff-tower's zone the box round its fort walls"). The fixture now follows this
  branch's rule: the object of the same id and the objects `partOf` it.
- Red first: the two cases failed on the merged tree before the fixture change
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge-phase3-88f5afd8.log`, "Tests 2 failed
  | 1520 passed (1522)").
- Checks run: full `npm run check` exit 0 after the fix and before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge-phase3-88f5afd8-r2.log`): core "Tests
  1522 passed (1522)", protocol "Tests 18 passed (18)", client "Tests 1883 passed (1883)", server
  "Tests 79 passed (79)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push; merge into `refactor/tower-ruins-followups` (#122).

### 2026-11-15 — Phase 3 / tower ruins and routes: merge phase/3 (#79, #93) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `8dc7d962` (#79 unit facing chevron). Conflicts, both sides
  kept: this file; the imports and class TSDoc of `PathingSystem.ts` (#79's guard facing
  paragraph after this branch's court paragraph); `MatchWorld.test.ts` (this branch's reopen
  test and #79's two start-facing tests). Semantic conflict: #79's two tests built `MatchWorld`
  from a `WorldMap`, but this branch's constructor takes a `MatchGrid`
  (`TS2304: Cannot find name 'WorldMap'` after the merge). They now pass
  `MatchGrid.build(map, [], { cellSize: 2, features: {} })`, as this file's first test does: no
  blocking feature, like the `() => false` rule they used. Their assertions are unchanged.
  #79's facing at spawn is for Legends only, so `__fixtures__/spawnMapStructures.ts` still
  follows `Simulation.spawnStructures`.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge-phase3-8dc7d962.log`): core
  "Tests 1555 passed (1555)", protocol "Tests 18 passed (18)", client "Tests 1890 passed
  (1890)", server "Tests 79 passed (79)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
  Then merged phase/3 at `fcc48a7b` (#93 match scoring). Conflicts, both sides kept: this file
  and the owner decisions log (#93's DEC-250 batch above this branch's DEC-246 batch, both of
  2026-11-14, as the higher number is the newer). Semantic: #93 gives each structure its
  `mapFeatureId` in `Simulation.spawnStructures`, and `__fixtures__/spawnMapStructures.ts`, which
  builds structures "the way `Simulation` does", now passes it too. Full `npm run check` exit 0
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge-phase3-fcc48a7b.log`): core
  "Tests 1647 passed (1647)", protocol 18, client 1979, server 79, docs passed.
- Next step: push; then merge this head into `refactor/tower-ruins-followups` (#122).

### 2026-11-14 — Phase 3 / tower-ruins follow-ups: merge #98's phase/3 head — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` `a95efbb0` (PR #98 with phase/3
  `88f5afd8`: #85 and #86, and the `spawnMapStructures` fixture fix for the fort `Footprint`).
  Only this file conflicted; both sides are kept. No code change on this branch.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/check-merge98-a95efbb0.log`):
  core "Tests 1530 passed (1530)", protocol "Tests 18 passed (18)", client "Tests 1883 passed
  (1883)", server "Tests 79 passed (79)", "Documentation check passed."; then `prettier --check`
  and `npm run docs:check` with this entry.
- Next step: push.

### 2026-11-15 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 with #79, #93) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged the local head of `feat/tower-ruins-and-routes` (`3b35621e`), which
  merges phase/3 at `8dc7d962` (#79 unit facing chevron). Conflicts, both sides kept: this file;
  `MatchWorld.ts`, where this branch's one-argument constructor (the map comes from
  `matchGrid.definition`) now also fills #79's Stronghold positions from `this.definition`, and
  #79's `startFacing` stays. Semantic conflicts, found by `tsc`: #79's two start-facing tests
  passed the map as well (`TS2554`), now `new MatchWorld(matchGrid)` as this branch's other
  tests do; #79's DEC-192 pipeline test had no `ruinWall`, which this branch made required
  (`TS2345`), now `RUINED_FORT_WALL_DEFINITION` as every other test in that file. Assertions
  unchanged.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/check-merge98-3b35621e.log`):
  core "Tests 1563 passed (1563)", protocol "Tests 18 passed (18)", client "Tests 1890 passed
  (1890)", server "Tests 79 passed (79)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
  Then merged #98's next head (`d8d89bf7`, phase/3 at `fcc48a7b`, #93 match scoring). Only the
  owner decisions log conflicted: #93's DEC-250 batch above this branch's DEC-245/246 batch,
  both of 2026-11-14, as the higher number is the newer. `tsc` found no API drift. Full
  `npm run check` exit 0
  (`eternalus-agent-work/tower-ruins-and-routes/tower-ruins-followups/check-merge98-d8d89bf7.log`):
  core "Tests 1655 passed (1655)", protocol 18, client 1979, server 79, docs passed.
- Next step: push after #98.

### 2026-11-19 — Phase 3 / tower ruins and routes: merge phase/3 (the DEC-242 split PRs #121, #120, #119 and #127, #113, #102, #101, #99, #126) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `d85bc2f5`. 21 files conflicted (15 code, 6 docs). Rule: this
  branch still held its own copies of the code that DEC-242 split into #119 (gate reach), #120
  (fort geometry helpers) and #121 (A\* search area); for those hunks phase/3's reviewed version
  wins, and this branch's own content (ruins, court routes, 2.5 m cells, fort spacing) stays.
  Code: `fortInWorld.ts` and its test (add/add) keep this branch's version, which is #120's plus
  `assertFortWallsResolve`; `utils/geometry.ts` and its test take #120's (with
  `doRectsOverlap`); `PathingSystem.ts` keeps this branch's `courtMove`/`fortAt`, which already
  use `isPointInRect`; `AStarPathfinder.ts` keeps this branch's `CourtExitField` and #121's cap
  from `maxSearchArea`, and its tests keep both sides; `DefaultSystemPipeline` keeps this
  branch's `ruinWall` (import, `requireRuinWall`, its test) with #99's `GuardPlanDefinition`
  import and #119's test name; the `Simulation.spawnStructures` and `Footprint` TSDoc keep the
  `partOf` objects with #119's gate outline wording; `buildingGeometry.ts` keeps
  `laneTowerSize` (this branch) and #99's keep divisors (the same keep size as before, so the
  golden map hash 4_128_499_639 is unchanged). DEC-243 rename on this branch's own sites:
  `MatchPathfinderFactory`, the two default-config tests and the `LIMITS` tests in
  `AStarPathfinder.test.ts`, and `PathingSystem.court`/`.guards` tests (`maxSearchArea: 40_000`,
  10000 cells of 2 m); `config.map.pathMaxSearchArea` is 150000 m², 24000 cells of 2.5 m, so
  DEC-240's own 24000 is gone (the 2.5 m `pathSnapCells` comment stays). Docs: `INBOX.md` (H1
  note) takes phase/3's DEC-244 text; 03 takes the `pathMaxSearchArea` row (DEC-243) and the later
  `last-reviewed`; the 07 status note has #119's gate-reach bullet, this branch's ruins bullet
  without its gate sentence, and the court-routes bullet; the 18 status note keeps this branch's
  court text and phase/3's A1/A2 and boss interim text; the owner decisions log keeps every
  batch, newest date first and the higher DEC first within a date (244, 243, 242; 240, 239, 237,
  235); this file keeps both sides (one region that git split through shared lines keeps the
  shared tail under each side's last entry). A line count shows this file and the decisions log
  keep every line of both sides.
- Checks run: full `npm run check` exit 0 on the merged tree before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-merge-phase3-d85bc2f5.log`): core
  "Tests 1707 passed (1707)", protocol "Tests 29 passed (29)", client "Tests 2011 passed
  (2011)", server "Tests 84 passed (84)", "Documentation check passed."; then
  `prettier --check` and `npm run docs:check` with this entry.
- Next step: push; claudiodh re-reviews #98; merge this head into `refactor/tower-ruins-followups`
  (#122).

### 2026-11-19 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 `d85bc2f5`) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` at `86d70353` (its merge of phase/3
  `d85bc2f5`: the DEC-242 split PRs #119, #120, #121 and #99, #101, #102, #113, #126, #127) as
  `3293d7c6`. Three files conflicted, all docs; in each both sides added text at the same place:
  `INBOX.md` keeps this branch's BT2 item, then #98's new items; `03-game-model.md` takes the
  later `last-reviewed` (2026-11-14); this file keeps both sides, oldest first. No code
  conflicts. This branch's required `DefaultSystemPipelineOptions.ruinWall` (BTD3) and its
  one-grid `MatchWorld` hold at phase/3's new call sites: every `new DefaultSystemPipeline`
  passes `ruinWall` and every `new MatchWorld` takes one `MatchGrid`. This branch's own diff
  over its base is unchanged by the merge (sorted added and removed lines of `d8d89bf7..c671628b`
  and `86d70353..3293d7c6` compared: only doc 03's base `last-reviewed` and one blank line after
  the BT2 item in `INBOX.md` differ).
- Checks run: `npm ci`, then full `npm run check` exit 0 on the merged tree `1639473a` before
  this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-122-merge-86d70353.log`): core "Tests 1715
  passed (1715)", protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server
  "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push after #98's head `86d70353` is on origin; claudiodh re-reviews #98, then #122.

### 2026-11-20 — Phase 3 / tower ruins and routes: merge phase/3 (#125, content durations at load) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `5a7cc8dc` (#125, DEC-241) as `5502dc94`. Three files
  conflicted. `DefaultSystemPipeline.ts`, imports only: this branch drops the unused
  `MAP_FEATURE_DEFINITIONS` import and phase/3 renames the healing import to
  `loadOutOfCombatHealing`, which the merged file calls; the merged file keeps that one import.
  The owner decisions log keeps every batch, newest date first (DEC-242 2026-11-13, DEC-241
  2026-11-11, DEC-240 and DEC-239 2026-11-10), with phase/3's later `last-reviewed`
  (2026-11-16). This file keeps both sides, phase/3's entries first. A line comparison shows
  both files keep every line of both sides except this branch's older `last-reviewed`.
- Checks run: full `npm run check` exit 0 on the merge commit before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-98-merge-5a7cc8dc.log`): core "Tests 1734
  passed (1734)", protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server
  "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push; claudiodh re-reviews #98; then #122 takes this head.

### 2026-11-20 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 `5a7cc8dc`) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` at `5502dc94` (its merge of phase/3
  `5a7cc8dc`, #125, DEC-241) as `56f68caf`, with no conflicts; then #98's PROGRESS entry
  (`3bc24d27`) as `c3cc2dbf`, where this file keeps both sides, oldest first. This branch's own diff
  over its base is unchanged (sorted added and removed lines of `86d70353..0e6bc844` and
  `5502dc94..56f68caf` are identical), and #125 adds no `DefaultSystemPipeline` or
  `MatchWorld` call site, so this branch's required `ruinWall` (BTD3) and one-grid
  `MatchWorld` need no change.
- Checks run: full `npm run check` exit 0 on `56f68caf`
  (`eternalus-agent-work/tower-ruins-and-routes/check-122-merge-5502dc94.log`): core "Tests 1742
  passed (1742)", protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server
  "Tests 84 passed (84)", "Documentation check passed."; the later merge and this entry change
  only this file: `prettier --check` and `npm run docs:check`.
- Next step: push after #98's head `3bc24d27`; claudiodh re-reviews #98, then #122.

### 2026-11-20 — Phase 3 / tower ruins and routes: merge phase/3 (#140, DEC-289) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `a3550159` (#140, DEC-289, the tower horde test's own 120 s
  time limit). Only this file conflicted: both sides appended entries; it keeps both, phase/3's
  entry first. `Simulation.mapObjects.test.ts`, `INBOX.md` and the owner decisions log merged
  without conflict: `HORDE_WALK_TIMEOUT_MS` is the horde `it.each` argument, and the DEC-289
  batch (2026-11-20) is the newest. `git diff` against each parent shows no removed line in this
  file. This entry is part of the merge commit.
- Checks run: full `npm run check` exit 0 on the merge before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-98-merge-a3550159.log`): core "Tests 1734
  passed (1734)", protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server
  "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push; claudiodh re-reviews #98; #122 takes this head.

### 2026-11-20 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 `a3550159`, #140) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` at `aa01127f` (its merge of phase/3
  `a3550159`, #140, DEC-289). Only this file conflicted: both sides appended entries; it keeps
  this branch's entry for the `5a7cc8dc` merge first, then #98's new entry. `INBOX.md`, the owner
  decisions log and `Simulation.mapObjects.test.ts` merged without conflict. Against `56bcd64b`
  the merge changes only those three files and this one, so no code under test changes. This
  entry is part of the merge commit.
- Checks run: full `npm run check` on the merge before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-122-merge-aa01127f.log`) under load average
  27 to 29 (36 min): core "Tests 1742 passed (1742)", protocol "Tests 29 passed (29)", client
  "Tests 2011 passed (2011)", server "Tests 2 failed | 82 passed (84)", EXIT=1. The two failures
  are `CoreDuelSimulationFactory.test.ts` "Test timed out in 5000ms" (7.5 s and 9.2 s); a re-run
  of the server tests failed the same way (6.8 s and 8.2 s), and the same file with
  `--testTimeout=60000` passed "Tests 2 passed (2)". The server code is the same as on
  `56bcd64b`, whose CI passed on ubuntu and windows. `prettier --check` and `npm run docs:check`
  with this entry. CI on the pushed head is the full check.
- Next step: push after #98's head `aa01127f`; claudiodh re-reviews #98, then #122.

### 2026-11-20 — Phase 3 / map work: DEC-315 forts and towers — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: lane tower forts 32 → 56 m (DEC-315) with every way through a court 2 nav cells
  wide; a tower's radius follows its fort (`LANE_TOWER_FOOTPRINT_RADIUS`). Court ground is routable
  for lane fields as for A\* (`WorldMap.isRoutable`) and no corridor holds a fort's north or south
  wall band, so hordes march through a court by its west and east doorways (`ec319dcf`). Houses,
  camp pieces and lakes keep out of lane forts (`laneFortKeepOuts`, `1bbe97b3`). Docs 06, 07, 10, 18.
- Checks run: full `npm run check` exit 1
  (`eternalus-agent-work/dec-288/map-work-forts-check.log`): format, no-js, lint, typecheck and knip
  pass; core "Tests 14 failed | 1738 passed (1752)", protocol "Tests 29 passed (29)", client "Tests
  2011 passed (2011)", server "Tests 84 passed (84)"; build not reached; `npm run docs:check` →
  "Documentation check passed.". The 14 need decisions: 56 m forts no longer fit 7 lanes (unless
  3200 x 1400), 3 towers of a kind, or 1 + 5 and more buff towers (10 tests), and two time budgets
  (10 s tower exit, 150 s heal and rejoin) are too short for a 56 m fort (4 tests).
- Next step: the coordinator or the owner decides those configs and budgets; then the pre-PR gate.

### 2026-11-21 — Phase 3 / map work: DEC-315 failing tests — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: committed the previous runner's staged docs as they were (`3694cf34`) and merged
  #122's head `ce0ce423` (`668d7e84`; PROGRESS conflict, both sides kept). Root-caused the 14
  failing core tests of the entry before: its "the 14 need decisions" was wrong for 12 of them.
  The tower horde exit test (seeds 1, 2, 10) has no stuck member: a 56 m fort adds 12 m to the walk
  out of it, about 4 s; every member is out from 11.2 s (7.2 s with 32 m forts), so its budget
  goes from 10 s to 12 s, with the evidence in the test. Seeds 1 and 2 gave the same positions
  because map-1's lanes and forts do not change with the seed. 9 generator tests checked another
  rule and hit the fort overlap or a lane band rule first; they get configs where forts fit and the
  same rule decides (7-lane cases 2400 wide, no towers for the gate turret and the 1600 x 1400
  lane tests, fewer BuffTowers for the band, order and neighbouring-lane tests; `21afe8c8`). Two
  tests still fail and need owner calls: "3 towers of each kind" in the default world (56 m forts
  fit at most 2 of each kind there), and the heal-and-rejoin test. That one is no court-routing
  fault and no budget too short for the walk: the horde besieging a tower holds 27 m from its
  centre, beyond a healed bot's 12 m `engageRadius`, so the bot does not fight again until the
  tower falls (153.4 s, budget 150 s).
- Checks run: full `npm run check` exit 1 (`eternalus-agent-work/dec-288/map-work-forts-check-2.log`):
  format, no-js, lint, typecheck and knip pass; core "Tests 2 failed | 1750 passed (1752)" (the
  two above), protocol "Tests 29 passed (29)", client "Tests 2011 passed (2011)", server "Tests
  84 passed (84)"; build not reached. Single-file runs: the tower test file "Tests 3 passed | 18
  skipped (21)" at 12 s, red at 11 s and with a 64 m fort; 5 converted generator tests red under a
  deliberate code break each. This entry: `prettier --check` and `npm run docs:check`.
- Next step: the owner rules on the fort-capacity and healed-bot cards (forts runner report,
  `eternalus-agent-work/dec-288/reports/forts-runner.md`); then the pre-PR gate.

### 2026-11-21 — Phase 3 / map work: critic round 1 fixes on the merged branch — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: one entry for the whole merged branch (critic round 1, S5). Its parts: lane tower
  forts are 56 m and hordes cross a court by its west and east doorways (`ec319dcf`, `1bbe97b3`);
  an attacker inside a building deals ×1.25 to its walls (`4fa2c93e`, DEC-247 (2), DEC-288); a
  fallen tower shows no marker, banner or minimap glyph, and the two tower kinds look different
  (`51d906ed`, `8f005e94`); the BuffTower aura and its ring (`5181f61b`, `1adcc786`), all under
  DEC-315. Critic round 1 (request-changes, 1 blocker) fixes: the aura never applied in a match,
  because `SpaceSystem` indexes only units; `StructureAuraSystem` now reads the emitter's
  `Transform`, with a whole-`Simulation` test (B1). Its six better-than-design items are built
  (DEC-318, `INBOX.md` HC-B21): one `Aura` component and `EntitySnapshot.aura`, a stateless aura
  system, one client `RetiredFeatures` rule fed by `MatchBridge`, camps moved clear of the lane
  forts at generation, each building interior built once with fort wall bands read from the wall
  objects, and a first-tick tower-exit test. Also: a load test of the aura status ids, scattered
  rocks and trees kept off the forts, a gate fall test in `Match`, BUG-2 In progress and new BUG-8
  (a tower horde on blocked ground) in `docs/plan/bugs.md`. Docs 05, 06, 07, 10, 18.
  `MapGenerator` golden hash 3_073_897_995 → 2_379_214_471 (camps and obstacles moved).
- Checks run: full `npm run check` exit 1
  (`eternalus-agent-work/dec-288/check-8.log`): format, no-js, lint, typecheck and knip pass;
  core "Tests 2 failed | 1801 passed (1803)" (the two of the entry before: "3 towers of each
  kind" and the heal-and-rejoin test), protocol "Tests 29 passed (29)", client "Tests 2025 passed
  (2025)", server "Tests 84 passed (84)"; build not reached. Run apart: `npm run build` exit 0,
  `npm run docs:check` → "Documentation check passed.". The run before (`check-7.log`) failed on
  Prettier only (one line wrap in `StructureAuraSystem.test.ts`).
- Next step: critic round 2 and ponytail on the delta from `3e9f7c9d`; the owner rules on the
  Owner Calls cards (fort-map-sizes, bot-defend-tower, aura-radius-origin, inside-bonus-scope)
  and on HC-B21.

### 2026-11-21 — Phase 3 / map work: critic round 2 fixes — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: critic round 2 (approve, 0 blockers) fixes on the delta from `3e9f7c9d`. Its three
  better-than-design items are built (DEC-320, `INBOX.md` HC-B23): a fallen lane tower's banner
  falls with its own fort object, so `MapDecoration.flagOf`, `flagLastOf` and `SceneryView`'s
  `isRetired` check go, with their 2 tests (`SceneryView` "hides a fallen structure's banner and
  keeps the rest of its fort"; `MapPresentationBuilder` "tags a structure fort banner as that
  structure flag, and a capture point banner as no flag"); `Match` feeds `RetiredFeatures` and
  `MatchBridge` only reads it; fort walls carry a typed role (`MapObject.fortWall`) that
  `fortWallBands` reads. Also: `radiusOf` throws for an obstacle choice that is no feature
  definition (R2-N6), `notOutNow` reads `Transform` (R2-N3), a test ties the camp art to
  `CAMP_HALF_EXTENT` (R2-N2), ponytail r2 cuts 1, 2 and 4. Fail-first (R2-S2,
  `eternalus-agent-work/dec-288/aura-breaks.log`): 8 breaks of the aura code each turned its
  tests red (sources read from the neighbour index; dead sources kept; no removal; every status
  stripped; covered aura statuses stripped; an unknown status id in the catalogue; any radius
  accepted; no aura system in the pipeline), and 2 breaks turned the camp-extent test red (tents 1
  unit wider apart; extent y 18 → 17); all green on restore. Docs: 06 §3 step 5 and a dated §10
  section on fallen lane towers (R2-S1, R2-N4, R2-N5), the 03 `aura` group (R2-N7), the camp class
  effect in DEC-318 (BTD4) and HC-B21 (4) (R2-S3), BUG-8 wording. Golden hash unchanged.
- Checks run: full `npm run check` exit 1 (`eternalus-agent-work/dec-288/check-9.log`): format,
  no-js, lint, typecheck and knip pass; core "Tests 2 failed | 1802 passed (1804)" (the same two:
  "keeps every lane tower fort apart with 3 towers of each kind per lane" and "heals a bot that
  retreated hurt back to the rejoin line, and it fights again"), protocol "Tests 29 passed (29)",
  client "Tests 2024 passed (2024)", server "Tests 84 passed (84)"; build not reached. Run apart:
  `npm run build` exit 0, `npm run docs:check` → "Documentation check passed.".
- Next step: critic round 3 (the last loop) on `aa3c117a..HEAD`; the owner rules on the Owner
  Calls cards (fort-map-sizes, bot-defend-tower, aura-radius-origin, inside-bonus-scope,
  camp-class-after-move) and on HC-B21 and HC-B23.

### 2026-11-21 — Phase 3 / map work: critic round 3 nits and better-than-design items — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: critic round 3 (the owner's last loop: approve, 0 blockers, 0 should-fix) follow-ups
  on top of `f44a2ea2`. Nits: TSDoc of `CampLayoutInput.clearance` and `FortWall.role` (R3-N1,
  R3-N2); `fortWallBands` selects by a typed `BAND_ROLES` (R3-N3); a `Match` test drops a gate
  before the first tick and expects it not drawn, which guards the constructor's
  `RetiredFeatures.observe` (R3-N4). Its two better-than-design items are built under the owner's
  standing rule of 2026-11-09 (DEC-321, `INBOX.md` HC-B24): one camp geometry entry
  (`BUILDING_GEOMETRY.camp`) that the camp art reads and the camp clearance box derives from
  (`CAMP_HALF_EXTENT` removed); `MapGenerator.generate` rejects an unknown obstacle choice before
  it builds, for every seed (`radiusOf` is a plain lookup again). The test "rejects a feature that
  names an unknown definition" drops only the Stronghold's definition now, so it still reaches
  `createMapFeature` (assertion unchanged). No 4th critic loop. Fail-first
  (`eternalus-agent-work/dec-288/r3-breaks.log`): the constructor's `observe` removed (new `Match`
  case red); a typo role (`tsc` TS2820); the new obstacle test red before the up-front check, and
  both obstacle tests red with it removed; camp tents drawn 1 unit wider than the entry, and
  `halfExtent.x` without the tents (camp tests red each time); all restored. A scratchpad probe
  found map, scenery and map objects identical before and after the camp change at 18
  configurations. Golden hash unchanged.
- Checks run: full `npm run check` exit 1 (`eternalus-agent-work/dec-288/check-10.log`): format,
  no-js, lint, typecheck and knip pass; core "Tests 2 failed | 1803 passed (1805)" (the same two
  owner-card tests: "keeps every lane tower fort apart with 3 towers of each kind per lane" and
  "heals a bot that retreated hurt back to the rejoin line, and it fights again"), protocol "Tests
  29 passed (29)", client "Tests 2025 passed (2025)", server "Tests 84 passed (84)"; build not
  reached. Run apart (`build-10.log`): `npm run build` exit 0, `npm run docs:check` →
  "Documentation check passed.".
- Next step: the owner rules on the Owner Calls cards (fort-map-sizes, bot-defend-tower,
  aura-radius-origin, inside-bonus-scope, camp-class-after-move) and signs off HC-B21, HC-B23 and
  HC-B24; then push and open the PR (stacked on #122, docs in #147).

### 2026-11-21 — Phase 3 / map work: DEC-323 owner answers built — feat/map-work-forts-towers — sholtzman + Claude Code

- What was done: the owner's three Owner Calls answers of 2026-11-21 (DEC-323), built after the
  last architecture loop. (1) fort-map-sizes: the generator does not change; the "3 towers of each
  kind" test moves to a 2400-wide world, with forts sized by `fortInWorld`. (2) bot-defend-tower:
  the laner tree gets `Defend` after `Fight` and before `Push` (`ai/BotTargeting`, split out of
  `BotLeaves`): the bot defends the nearest of its own lane towers or gate that an enemy within
  `engageRadius` of its box (`LaneStructureEntry.box`, the whole fort) attacks. Engage radii rise
  (`TUNE`): `normal` 12 → 18, `rover` 16 → 24, Rover hunt 20 → 30, lane minion acquisition 5.4 →
  its leash. (3) aura-radius-origin: the BuffTower aura reaches 12 m beyond its fort box
  (`state/outlineBoxOf`, `utils/geometry.distanceSquaredToRect`); `EntitySnapshot.aura` carries
  the box; `StructureView.drawGround` draws a team-coloured field with drifting particles in a
  ground pass under every unit. The two owner-card red tests are green. Routing critics instead of
  a 4th architecture loop: ponytail (cuts and rejections in
  `eternalus-agent-work/dec-288/reports/dec-323-ponytail.md`); correctness r1 (F1, F2, F3, F5, F7,
  F8 fixed; F6 rejected: an ability's range is the guard for a far cast); correctness r2 on the
  `Defend` change (no code defect; F1–F3 test gaps fixed). Fail-first breaks in
  `eternalus-agent-work/dec-288/dec-323-breaks.log` and `dec-323-aura-breaks.log`.
- Checks run: full `npm run check` exit 0 (`eternalus-agent-work/dec-288/check-11.log`): format,
  no-js, lint, typecheck and knip pass; core "Tests 1821 passed (1821)", protocol "Tests 29
  passed (29)", client "Tests 2039 passed (2039)", server "Tests 84 passed (84)"; build passes;
  "Documentation check passed.".
- Next step: the owner rules on inside-bonus-scope and camp-class-after-move and signs off HC-B21,
  HC-B23 and HC-B24; then push and open the PR (stacked on #122, docs in #147).

### 2026-11-21 — Phase 3 / tower ruins and routes: merge phase/3 (#138, #143) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `2a5058f7` (#138 the match-start countdown, #143 its HUD
  units). Only this file conflicted: both sides appended entries; it keeps both, phase/3's entries
  first. `Simulation.ts`, `INBOX.md`, `03-game-model.md` and the owner decisions log merged without
  conflict (the log's batch order is phase/3's). `git diff` against each parent shows no removed
  line in this file. This entry is part of the merge commit.
- Checks run: full `npm run check` exit 0 on the merge before this entry was added, load average
  about 3 (`eternalus-agent-work/tower-ruins-and-routes/check-98-merge-2a5058f7.log`): core
  "Tests 1739 passed (1739)", protocol "Tests 29 passed (29)", client "Tests 2077 passed (2077)",
  server "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push; #122 takes this head. The ubuntu CI time-outs on `aa01127f` and `ce0ce423`
  (server `CoreDuelSimulationFactory` at Vitest's 5 s default, core `Simulation.duel.test.ts` at
  60 s) wait for the owner's answers (Owner Calls cards server-test-timeout and
  core-duel-test-timeout).

### 2026-11-21 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 `2a5058f7`, #138, #143) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` at `a510655a` (its merge of phase/3
  `2a5058f7`, #138 the match-start countdown, #143 its HUD units). Two files conflicted. This file:
  both sides appended entries; it keeps this branch's entry for the `a3550159` merge first, then
  #98's new entry. `docs/architecture/03-game-model.md`: only `last-reviewed`; it takes the later
  date (2026-11-19), and the file is now the same as on #98. `Simulation.ts`, `INBOX.md`, the owner
  decisions log and `objectiveLost.scenario.test.ts` merged without conflict. `git diff` against
  each parent shows no removed line in this file. This entry is part of the merge commit.
- Checks run: full `npm run check` exit 0 on the merge before this entry was added, load average
  about 20 (`eternalus-agent-work/tower-ruins-and-routes/check-122-merge-a510655a.log`): core
  "Tests 1747 passed (1747)", protocol "Tests 29 passed (29)", client "Tests 2077 passed (2077)",
  server "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push after #98's head `a510655a`. The ubuntu CI time-outs wait for the owner's
  answers (Owner Calls cards server-test-timeout and core-duel-test-timeout).

### 2026-11-21 — Phase 3 / tower ruins and routes: merge phase/3 (#135, DEC-276) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: merged phase/3 at `54615afa` (#135, DEC-276, the stop hook checks only changed
  files). Only this file conflicted: both sides appended entries; it keeps both, phase/3's entries
  first. `INBOX.md` and the owner decisions log merged without conflict. `git diff` against each
  parent shows no removed line in this file. This entry is part of the merge commit.
- Checks run: full `npm run check` exit 0 on the merge before this entry was added
  (`eternalus-agent-work/tower-ruins-and-routes/check-98-merge-54615afa.log`): core "Tests 1739
  passed (1739)", protocol "Tests 29 passed (29)", client "Tests 2077 passed (2077)", server
  "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push; #122 takes this head. The ubuntu CI time-outs (server
  `CoreDuelSimulationFactory` at Vitest's 5 s default, core `Simulation.duel.test.ts` at 60 s) wait
  for the owner's answers (Owner Calls cards server-test-timeout and core-duel-test-timeout).

### 2026-11-21 — Phase 3 / tower ruins follow-ups: merge #98's head (phase/3 `54615afa`, #135) — refactor/tower-ruins-followups — sholtzman + Claude Code

- What was done: merged `feat/tower-ruins-and-routes` at `a5b55fa1` (its merge of phase/3
  `54615afa`, #135, DEC-276, the stop hook checks only changed files). Only this file conflicted:
  both sides appended entries; it keeps this branch's entry for the `2a5058f7` merge first, then
  #98's new entries. The owner decisions log merged without conflict. `git diff` against each
  parent shows no removed line in this file. This entry is part of the merge commit.
- Checks run: full `npm run check` exit 0 on the merge before this entry was added, load average
  about 10 (`eternalus-agent-work/tower-ruins-and-routes/check-122-merge-a5b55fa1.log`): core
  "Tests 1747 passed (1747)", protocol "Tests 29 passed (29)", client "Tests 2077 passed (2077)",
  server "Tests 84 passed (84)", "Documentation check passed."; then `prettier --check` and
  `npm run docs:check` with this entry.
- Next step: push after #98's head `a5b55fa1`. The ubuntu CI time-outs wait for the owner's
  answers (Owner Calls cards server-test-timeout and core-duel-test-timeout).

### 2026-11-22 — Phase 3 / tower ruins and routes: the Duel test time limits (DEC-325) — feat/tower-ruins-and-routes — sholtzman + Claude Code

- What was done: DEC-325 (owner, Owner Calls page): `apps/server/vitest.config.ts` gets
  `testTimeout: 60_000` as core and client have; `Simulation.duel.test.ts` "ends the match for the
  first team to reach the kill target" gets its own 120 s (`KILL_TARGET_TIMEOUT_MS`, as DEC-289).
  DEC-325 batch in the decisions log; the `INBOX.md` request "Make the tower horde test faster"
  now covers both slow whole-match tests. Deliberate breaks (each limit set to 1) failed the tests
  with "Test timed out in 1ms", then passed. Critic (`architecture-reviewer`): approve; findings
  applied except a shared constant (the owner asked for the test's own limit, as DEC-289).
- Checks run: `npm run check` → exit 0: core "Tests 1739 passed (1739)", protocol 29, client
  2077, server 84, "Documentation check passed."
  (`eternalus-agent-work/tower-ruins-and-routes/check-98-dec325.log`); then `prettier --check .`
  and `npm run docs:check` with this entry.
- Next step: merge phase/3 after #137 and #139, then #122 takes this head; push when the
  coordinator confirms the owner's final answers (DEC-325 is provisional until then).
