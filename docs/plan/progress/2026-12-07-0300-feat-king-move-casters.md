---
title: 'Progress 2026-12-07: feat/king-move-casters (DEC-480 parts (2), (5) and (6): King code clean-ups)'
description: 'Phase 3, sholtzman + Claude Code: the move casters move to a neutral content module, the Greater Boss beam and the King snipe share one beam shape, and the King cleave finds its targets through the neighbour index.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/king-move-casters (DEC-480 parts (2), (5) and (6): King code clean-ups)

Phase 3 / post-presentation · feat/king-move-casters (on top of `feat/king-throne-room`, PR #197) ·
sholtzman + Claude Code

- What was done (none of it changes what the player sees):
  - Part (2): `content/ai/moveCasters.ts` lists every move caster (each boss profile, and each
    Sovereign profile with its snipe). `BOSS_MOVES` and `loadBossTelegraphTicks` moved there from
    `content/ai/bosses/bossProfiles.ts`, so boss content no longer imports Sovereign content. The
    test moved with them (`moveCasters.test.ts`). `BOSS_MOVES` keeps its name (critic 81 B2).
  - Part (5): `content/ai/beamShape.ts` holds the one beam shape (30 m × 1.5 m, `range` equal to
    `length`). The Greater Boss beam and the King's snipe spread it and keep their own damage and
    timings.
  - Part (6): `CleaveAttackStrategy` finds the other units through `state.space`, not a scan of
    the store. Reach counts body edge to body edge and the index holds only centres, so the search
    radius is the attack reach plus twice `LARGEST_BODY_RADIUS` (22 m, the Greater Boss outline;
    `content/units/largestBodyRadius.ts`, checked against every unit by its test). The index
    lists units in store order, so the hit order and the state hash stay the same. With no index
    (a match with no map) the cleave hits only its target. Each swing allocates its own search
    buffer, so the strategy keeps no state (architecture 04 §4); only the two Kings cleave.
  - Records: architecture 11 §4.8 (the cleave, the move casters, the beam shape); decisions log
    status line for DEC-480.
- New tests: the strategy hits in store order, not id order (`entity-9` before `entity-10`); in
  a real match, one King swing hits two units in front of him (`Simulation.king.test.ts`).
- Tests that failed first (`eternalus-agent-work/king-178/breaks-prc-91.log` and
  `breaks-prc-92.log`):
  - With the old strategy (a scan of the store), "finds the other units through the neighbour
    index" and "hits only its target with no index" failed.
  - With the search radius cut to reach + `LARGEST_BODY_RADIUS`, "hits a big boss whose body
    outline is in reach while its centre is far" failed.
  - With `LARGEST_BODY_RADIUS` at 21 m, the content test failed for the Greater Boss.
  - With the hits sorted by id text, "hits in store order, not id order" failed.
  - With a plain melee swing in the registry, or a search radius of 0, "hits two units in front
    of him with one swing" failed.
- Checks run: `npm run check` through the gate on this commit's full tree, this entry included
  (`eternalus-agent-work/king-178/check-prc-92.log`). The commit message and the PR body give its
  exit code and test counts. Critic (architecture-reviewer): pass, no blockers; its five
  should-fix items are fixed and re-checked. Ponytail: one buffer per swing taken (critic S1).
- Next step: DEC-480 part (7)(b), (7)(c), (7)(d), (7)(e) (PR D) and parts (3), (4), (7)(a) (PR B).
  Retarget this PR to `feat/king` when PR #197 merges.
