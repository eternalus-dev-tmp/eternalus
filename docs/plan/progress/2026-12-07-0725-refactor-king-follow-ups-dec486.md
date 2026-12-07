---
title: 'Progress 2026-12-07: refactor/king-follow-ups-dec486 (DEC-486: one leash value, the King-in-room invariant, one waypoint helper)'
description: 'Phase 3, sholtzman + Claude Code: a guard post keeps its leash in one LeashArea value that every guard and boss reads, SovereignInRoomInvariant checks that a living King stays in his room, and the bot and the King share one waypoint helper (King PR A critic items B1 to B3).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: refactor/king-follow-ups-dec486 (DEC-486: one leash value, the King-in-room invariant, one waypoint helper)

Phase 3 / post-presentation · refactor/king-follow-ups-dec486 (on top of `feat/king-guard-homes`,
PR #199, which is on `feat/king-throne-room`, PR #197) · sholtzman + Claude Code

- What was done (INBOX HC-B85, DEC-486; nothing the player sees changes): (1) `GuardSlot.leash`
  (`LeashArea`: the anchor's box, its radius and `leashRadius`) replaces `homeBox`, `homeRadius`
  and `leashRadius`; every guard and boss reads it only through `state/guardLeashArea.ts`
  (`GuardController`, `StuckSystem`, `clearGuardPost`, `ringTurns`, `GuardRoster`,
  `GuardWithinLeashInvariant`, `BossController`, `reachInZone`); `homeX`/`homeY` stay as the ring
  centre and the facing point. (2) `SovereignInRoomInvariant` (`sovereign-in-room`, periodic,
  error), with the new content field `SovereignProfileDefinition.roomTolerance` (Monarch 1 m,
  TUNE; a content test checks that it holds one decision's walk) and the runner option
  `sovereigns`. (3) `ai/waypointStep.ts`, used by `BotMovement.moveTo` (with the bot's memory
  cache, format unchanged) and `SovereignController.heading` (his room's box as the area). The
  King has no cache, so his path and the state hashes do not change; his `ponytail:` note stays.
  Turning his cache on needs the five path fields in his memory, read and written as the bot's
  are, and the `cache:` argument. Docs: 18 §7, 11 §4.6, §4.8, §6 and §10, 15 §3, INBOX (HC-B85
  closed, HC-B87 added), decisions log. Red first: `eternalus-agent-work/king-178/`
  `breaks-dec486-97.log` (19 breaks in 22 runs) and `breaks-dec486-98.log` (the leash
  tolerance). State hashes unchanged: 30 hashes of one full match with bots and Kings and 2
  Greater Boss fights are identical before and after (`king-178/dec486-probe/`,
  `after-final.json`, `after-98.json` and `after-98b.json` against `baseline.json`).
- Checks run: `npm run check` on tree 1595e43a (this entry before this edit) → exit 0; core
  `Tests  2439 passed (2439)`, client `2456 passed (2456)`, protocol `33 passed (33)`, server
  `165 passed (165)`, `Documentation check passed.` Critic: two rounds, pass, no blockers.
- Next step: retarget this PR to `feat/king` when PRs #197 and #199 merge. DEC-487 (HC-B86)
  follows in its own PR after #197 to #200.
