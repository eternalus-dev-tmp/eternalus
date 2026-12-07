---
title: 'Progress 2026-12-07: feat/king-sovereign-spawner (DEC-480 parts (3), (4) and (7)(a): the King spawner and the match flag)'
description: 'Phase 3, sholtzman + Claude Code: SovereignSpawner builds the Kings on the thrones the map finds, one match flag decides whether a match has Kings, a Stronghold with no wall ring fails the build, and CommandRejectionLog keeps the one-rejection rule.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/king-sovereign-spawner (DEC-480 parts (3), (4) and (7)(a): the King spawner and the match flag)

Phase 3 / post-presentation · feat/king-sovereign-spawner (on top of `feat/king-throne-room`, PR
#197) · sholtzman + Claude Code

- What was done (INBOX "Build DEC-480"; nothing the player sees changes): (3) `thronesOf` (map/)
  and `SovereignSpawner` (entities/) replace `Simulation.spawnSovereigns`; (4)
  `DuelArenaRules.hasSovereigns` and `SimulationOptions.hasSovereigns` (a test option, not in the
  replay; 15 §7) replace the `systems`/`duel` test, and a Stronghold with no wall ring throws
  (N10); 14 test files (11 directly, 3 through the `hordeMatches` fixture) on hand-made maps opt
  out; (7)(a) `CommandRejectionLog`, no summary line. Docs: 12 §2 and
  §13, INBOX, decisions log. Red first: `eternalus-agent-work/king-178/breaks-prb-96.log`.
- Checks run: `npm run check` on tree 0afc3f14 (this entry, before this bullet) → exit 0; core
  `Tests  2425 passed (2425)`, client `2456 passed (2456)`, protocol `33 passed (33)`, server
  `165 passed (165)`, `Documentation check passed.` Critic: two rounds, pass, no blockers. Red
  first for the round-2 tests (B6 to B9): `eternalus-agent-work/king-178/breaks-prb-97.log`.
- Next step: retarget this PR to `feat/king` when PR #197 merges.
