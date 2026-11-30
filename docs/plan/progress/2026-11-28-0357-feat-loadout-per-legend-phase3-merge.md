---
title: 'Progress 2026-11-28: feat/loadout-per-legend (merge of phase/3 966bb087, merge train 1)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 takes phase/3 966bb087 (merge train 1, PR #192); how each conflict was resolved and which new phase/3 tests needed the fields of this branch.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-28
tags: [plan, progress, log]
---

# Progress 2026-11-28: feat/loadout-per-legend (merge of phase/3 966bb087, merge train 1)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-24, MEMORY-CLEANUP-25)

- What was done: merge train 1 (PR #192) landed on phase/3 as `966bb087`. This merge commit takes
  `966bb087` into this branch. 27 files had conflicts (33 hunks). The resolutions:
  - Settings: the `hud` group (DEC-410) is a fifth per-group record. `PersistedSettings.hud` is
    required and `GROUP_SPECS` has a `hud` entry. The settings tests now accept a HUD record,
    reject two bad HUD records, and run the missing-group test for `video` and `hud`. Three
    settings fixtures got a `hud` record. `settingsState.types.ts` keeps this branch's version
    (its `Partial` type covers `hud`). Doc 14 lists the five groups and has a new paragraph for
    the `hud` group.
  - `rosterSlots.ts` keeps both the `specId` kit (phase/3) and the human `loadout` (this branch).
    `main.tsx` keeps this branch's imports and calls
    `legendSpriteWidthsOf(displayContent.legends)`.
  - Core: `LegendSpawner.spawn` takes
    `extras: Pick<Placement, 'controller' | 'specId' | 'loadout'>`. `Placement` has `specId`
    and `loadout`, and `Simulation.spawnSlot` passes all three. `SpawnContextReader` keeps
    `loadout()` and `specId()`. The rule list has `DefaultWeaponAllowedRule` and
    `BodyShapeRule`. `StateHasher` hashes the weapon and the boss move. The entity snapshot has
    `Combat` and `Aura`. `StructureView.test.ts` takes the phase/3 version plus `combat: null`.
  - Docs: doc 02, doc 08 and the phase 4 plan take the newer dates. Doc 03 lists the combat and
    the aura snapshot parts. Doc 05 keeps both status items. Its bot sentence now says that a bot
    `RosterSlot` has a `specId` and that the policy ignores it. The owner decisions log keeps the
    DEC-418 batch above the phase/3 batches, with no duplicate DEC IDs. `INBOX.md` keeps the
    items of both sides.
- Changes that were not conflicts: phase/3 added test fixtures and tests that did not have the
  fields of this branch. `combat: null` went into `LegendSprites.test.ts` and
  `__fixtures__/damageSnapshots.ts`. `{ weapons: loadWeapons(..) }` went into six new phase/3
  tests (`BossController`, `BasicAttackLevelStep`, `BodyPartBonusStep`, `BossMoveHandler`,
  `BossMoveSystem`, `DefaultSystemPipeline.levelDamage`).
  The new HUD test in `SettingsController.test.ts` read `loadSettings()` with `?.`. On this
  branch `loadSettings()` returns a `Partial` record and never `null`, so lint refused the `?.`.
  The merge removes it.
- Checks run: `npm run check` on tree `6825eb3b` (run 2): format, lint, typecheck, knip, tests (core "Tests 2419 passed (2419)", protocol "Tests 33 passed (33)", client "Tests 2591 passed (2591)", server "Tests 165 passed (165)") and build passed; `docs:check` refused this entry's H1 (it did not match the title). Run 1 on the same tree timed out on one core scenario test under load (80.7 s, limit 60 s); the file passed alone (13 tests, 47 s). After the H1 fix (tree `142fa087`): `npm run format:check` and `npm run docs:check` EXIT=0, "Documentation check passed."
- Next step: Sam answered the loadout and select-screen cards (DEC-443 to DEC-452). Build the
  select-screen text and the "progress will not be saved" notice, record DEC-431 and DEC-443 to
  DEC-452, then merge the new base `phase/post-presentation` and push through the coordinator.
  ASSIST-59 items (a) and (b) wait for PR #123. PR #179 merges after PR #141.
