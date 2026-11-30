---
title: 'Progress 2026-11-30: chore/ranged-attacks-fold (step D critic fixes for #123)'
description: 'Phase 3, #123 step D, COMBAT-WEAPONS-ABILITIES-99 (Claude Code): fixed the step D builds critic findings (detour budget test, route outcome in A*, owner cards, doc and comment fixes), with red-first proofs.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: chore/ranged-attacks-fold (step D critic fixes for #123)

Phase 3 / #123 step D · chore/ranged-attacks-fold (local; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-99)

- What was done: the step D builds critic (`f7c234d8..602babeb`, verdict READY, 5 should-fix,
  10 nits, 3 better-than-design items) is answered in one commit.
  - S1: gadgets (the Zealot's Weapon Swap) are refused in the air too. New owner card HC-Q167,
    built as A.
  - S2: the HC-Q159 card said a "Cannot cast" message shows for the Fury dash in the air. It does
    not (the dash has no HUD slot). Option B ends the jump (HC-Q133). Card text corrected.
  - S3: a new detour test for the budget rule (a walker beside the pocket whose search runs out
    of budget gets no detour); case 4 renamed to the rule it tests.
  - S4: architecture 18 §5.2 and the DEC-436 row state the limit: a target inside a closed
    pocket is not covered. HC-B80 asks the owner about that case.
  - S5: the air check is in the architecture 05 §7 check list.
  - BTD1: `AStarPathfinder` gets a private `route` with a `RouteOutcome` (`found`, `sealed`,
    `none`); the hidden `sealedSearch` field is gone. Same behaviour; no design text names it.
  - BTD2: HC-B79 (exit toward the target), not built, sign-off asked.
  - Nits: DEC-436 row cites 11 §4.2; the Fury dash key is "the `granted` key (Q by default)" in
    core comments and the `GrantedPrompt` example; long TSDoc lines in `StuckSystem.ts` and
    `CastValidator.ts` rewrapped; an `AbilitySystem` test renamed; `StructureRuins` and
    `wallHitFrom` TSDoc name the Stronghold's pieces (DEC-408); HC-Q158 and HC-B78 card wording.
  - Left as acceptable, for the PR text: N5 (`isFortPiece` in `content/maps/`), N7 (files over
    300 lines; the `WorldObjectStore` split is HC-B67), N10 (merge critic N4 and BTD4).
- Checks run (logs in `eternalus-agent-work/abilities/fold-plan/stepD/critic2/logs/`):
  - Break A (`route` answers `sealed` for every failed search): the new budget case red, EXIT=1.
  - Break B (pocket mode ignores `snapCells`): cases 3 and 4 red, EXIT=1.
  - Breaks C and D: cases 1 and 2 red. Every detour test goes red under one break; each restore
    is green.
  - tsc -b, eslint and prettier on the changed files: EXIT=0. Core 494 files, 3512 tests, EXIT=0.
  - Full `npm run check` on 602babeb (before this commit): `CHECK_EXIT=0`. The full check on
    this commit runs after it; its result goes in the #123 PR text.
- Next step: critic re-check on this commit's diff only, then the coordinator pushes step D to
  `feat/ability-framework` (#123). Sam: Owner Calls HC-Q167, HC-B79, HC-B80 (v121) and the
  corrected HC-Q159 (v119).
