---
title: 'Progress 2026-12-07: feat/king-guard-homes (DEC-480 part (7) (b) to (e): guard homes and the camp clear)'
description: 'Phase 3, sholtzman + Claude Code: the guard plans load with their home filled in, a home with two group plans sends camp-cleared once, the guard tests lose their casts, and the extension recipes get R7a for a new entity family.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/king-guard-homes (DEC-480 part (7) (b) to (e): guard homes and the camp clear)

Phase 3 / post-presentation · feat/king-guard-homes (on top of `feat/king-throne-room`, PR #197) ·
sholtzman + Claude Code

- What was done (INBOX "Build DEC-480" (7); nothing the player sees changes): (b) `loadGuardPlans`
  fills each plan's `home`, now required on `GuardPlanDefinition`; (d) a home sends
  `camp-cleared` once, when its last `group` plan clears; (e) one typed helper replaces four
  casts in `SpawnSystem.guards.test.ts`; (c) recipe R7a in architecture 17 (R19 is taken). Docs:
  18 §7 and §7.1, INBOX (HC-B86 added), decisions log. Red first:
  `eternalus-agent-work/king-178/breaks-prd-93.log`.
- Checks run: `npm run check` on tree b2c14d4f (this entry, before this bullet) → exit 0; core
  `Tests  2421 passed (2421)`, client `2456 passed (2456)`, protocol `33 passed (33)`, server
  `165 passed (165)`, `Documentation check passed.` Critic: two rounds, pass, no blockers.
- Next step: the GAME-LOOP-AND-POST-GAME chain builds DEC-480 (3), (4), (7)(a) (PR B). Retarget
  this PR to `feat/king` when PR #197 merges.
