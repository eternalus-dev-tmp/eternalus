---
title: 'Progress 2026-11-30: chore/ranged-attacks-fold (step D for #123: new base, DEC-436, DEC-420 (4))'
description: 'Phase 3, #123 step D, COMBAT-WEAPONS-ABILITIES-95 to -98 (Claude Code): merged phase/post-presentation into the ability-framework fold, built DEC-436 (a stuck unit leaves a pocket the nav grid closed round it) and DEC-420 (4) (no ability cast in the air), fixed the merge critic findings, with red-first proofs.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: chore/ranged-attacks-fold (step D for #123: new base, DEC-436, DEC-420 (4))

Phase 3 / #123 step D · chore/ranged-attacks-fold (local; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-95 to -98)

- What was done: step D moves #123 (`feat/ability-framework`) onto the new base
  `phase/post-presentation` and builds the two v112 answers that #123 owns.
  - `f7c234d8`: merge of `phase/post-presentation` `33831e2c` (merge train 1). It stores
    `readme_assignment.md` with LF line ends (the base has CRLF; the fix is PR #195).
  - `6b83719d`: DEC-436. When the stuck rule's search runs out of open ground, it searches again
    from the nearest open cell outside the pocket (`PathQuery.detourWaypoint`, used only by
    `StuckSystem`; `waypoint` is the same for every other caller). The corner boss now gets round
    its camp (`Simulation.cornerBossRing.test.ts` passes).
  - `a62ea8d2`: merge critic fixes. B1: a Stronghold piece is not a lane tower fort piece
    (`content/maps/isFortPiece.ts`, BTD1 = HC-B78). S2: dash tests before and after a wall
    falls. S3: `Movement.endPushes` also clears a waiting push. N1: every fort piece is a ruin.
  - `3667b6ca`: DEC-420 (4). `CastValidator` refuses a cast in the air with `cannot-cast`; an
    attack in the air still hits.
  - This docs commit: DEC-436 row (decisions log), DEC-436 text in architecture 10, 11 and 18,
    DEC-420 (4) clause in architecture 05, key Q for the Fury dash in the docs and comments
    (DEC-420 (7)), small doc fixes from the critic, INBOX HC-B74, HC-B75, HC-B76 (not built,
    sign-off asked), HC-B78 (built, sign-off asked) and HC-Q158, HC-Q159 (DEC-420 (4)
    readings, built as A).
- Checks run (logs in `eternalus-agent-work/abilities/fold-plan/stepD/`):
  - DEC-436 (`dec436/logs/`): break 1 (the stuck rule calls `waypoint` again) EXIT=1, 2 failed;
    break 2 (no pocket skip) EXIT=1, 3 failed; restores proved by `cmp`. Core 493 files, 3504
    tests, EXIT=0.
  - Critic fixes (`critic-fixes/logs/`): `red1.log` 3 failed (B1 `expected 125 to be 100`, S3,
    S2), `red2-s2.log` 1 failed; restore `git diff --exit-code` EXIT=0. Core 493 / 3506, EXIT=0.
  - DEC-420 (4) (`dec420-4/logs/`): without the air check 3 failed, EXIT=1; restored identical.
    Core 494 / 3511, EXIT=0.
  - Merge critic `critic-merge-f7c234d8.md`: BLOCKERS (1), fixed in `a62ea8d2`.
  - Full `npm run check` on the step D tip runs after this commit (slot D log
    `stepD/logs/fullcheck-stepD-d.log`). Its result goes in the #123 PR text.
- Next step: the step D critic and the ponytail review on the builds, then the coordinator pushes
  step D to `feat/ability-framework` (#123). Sam: merge PR #195 and move #123's base to
  `phase/post-presentation`; Owner Calls HC-B74 to HC-B76, HC-B78, HC-Q158, HC-Q159.
