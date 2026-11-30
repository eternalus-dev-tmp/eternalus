---
title: 'Progress 2026-11-30: chore/ranged-attacks-fold (step D critic loop 2 nits for #123)'
description: 'Phase 3, #123 step D, COMBAT-WEAPONS-ABILITIES-100 (Claude Code): the critic re-check of the step D critic fixes is READY; its three nits (TSDoc, a design-doc reason, a test comment) are fixed.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: chore/ranged-attacks-fold (step D critic loop 2 nits for #123)

Phase 3 / #123 step D · chore/ranged-attacks-fold (local; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-100)

- What was done: the critic re-check (loop 2 of 3) on `602babeb..b2679e7f` gave `VERDICT: READY`
  with 0 blockers, 0 should-fix and 3 nits. Every finding of loop 1 is fixed, carded for the
  owner or kept as acceptable. The BTD1 refactor keeps the same behaviour for every caller. The
  ponytail review of the same diff found no cut. This commit fixes the 3 nits:
  - R1: the `StructureRuins` member TSDoc says "piece", not "fort wall", because since DEC-408
    the struck piece can be the Stronghold's throne. `died` now says the hit lands on a piece
    unless one of the structure's own objects is nearer, as `wallHitFrom` does.
  - R2: architecture 18 §5.2 and the DEC-436 row say why a target in a closed pocket is not
    covered: on the match map the open ground is larger than the search budget
    (`map.pathMaxSearchArea`). On a small grid the search can cover all of it.
  - R3: the comment on the first assertion of the detour budget test says what it checks (from
    far outside, a search that runs out of budget gives no detour).
- Checks run: prettier on the changed files, `docs:check`, and the detour test file. No code
  changes, only comments and docs. The full `npm run check` on this commit runs after it; its
  result goes in the #123 PR text.
- Next step: the coordinator pushes step D to `feat/ability-framework` (#123) with script 117.
