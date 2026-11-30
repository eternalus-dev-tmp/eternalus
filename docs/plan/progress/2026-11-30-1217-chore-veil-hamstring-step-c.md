---
title: 'Progress 2026-11-30: chore/veil-hamstring-step-c (#150 joined to #123 step D)'
description: 'Phase 3, #150 Veil + Hamstring, COMBAT-ABILITIES-LANE-2-38 to -40 (Claude Code): #123 step D tip 85780f6e merged into #150; critic READY; four tests follow the step D rules; HC-B81 asked.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: chore/veil-hamstring-step-c (#150 joined to #123 step D)

Phase 3 / #150 · chore/veil-hamstring-step-c (local; the coordinator pushes it to
`feat/vanguard-veil-hamstring`) · sholtzman + Claude Code (COMBAT-ABILITIES-LANE-2-38 to -40)

- What was done: merged #123's step D tip `85780f6e` into #150 (`d78a3551`), on the pre-resolve
  `fdae7ac1` (51 conflicts, resolved in four groups). The critic (architecture-reviewer) said
  READY with 0 blockers. After the merge, four things follow the step D rules:
  - `Viewer` takes the current player with each snapshot (sim mode can move it) and keeps the
    first team (architecture 08 §8 updated). New test (red before the fix, by the -38 record).
  - `hamstring.test.ts`: the house tests use `NO_AURA_MAP` (a BuffTower aura, DEC-315 (4), made
    24 into 26.4); the palace test pins DEC-344 (4) and DEC-386 (1) with a `DARK_THRONE` piece.
  - `berserk.test.ts`: the hit is Wuuthrad's 90 × the level potency (DEC-380 (2)); 1.5× and
    0.7× stay exact.
  - Greater Boss `leashTolerance` 7 to 7.5 m, because a Berserk Sentinel makes the DEC-181 sum
    7.12 m. Only the check reads it. Sign-off asked: `INBOX.md` HC-B81.
  - Critic S1 (`ProjectileView.draw` takes step D's `void` form) and the ponytail cut
    (`Match.ts`) are applied. Nit N3 (a throne aim) is not added: an aim at the throne is also an
    aim at its floor, so the floor takes the hit (DEC-322 (1)). Nits N4 to N7: no change.
  - Open for the owner: pre-resolve Q3, whether Berserk's 1.2 also speeds the momentum ramp from
    walk to top speed (DEC-382 R5 names only the speed-up rate).
- Checks run: `npm run check` (slot B) on the final code tree `f2f98470`: `CHECK_EXIT=0`; core
  518 files / 3757 tests, client 362 files / 2641 tests, the other packages 35 and 166 tests,
  "Documentation check passed." Only this line changed after that run; `prettier --check` and
  `docs:check` ran again on it.
- Next step: the coordinator pushes #150 and retargets it to `feat/ability-framework`; Sam answers
  HC-B81 and Q3.
