---
title: "Progress 2026-12-07: feat/king-throne-room (DEC-461, DEC-484, DEC-480 part (1): the King's throne room is the drawn hall)"
description: 'Phase 3, sholtzman + Claude Code: the throne room follows the drawn hall box (DEC-461), the King keeps one throne point in his ThroneRoom component (DEC-480 (1)), he fights an attacker he can reach (DEC-484) and walks round the throne furniture.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/king-throne-room (DEC-461, DEC-484, DEC-480 part (1): the King's throne room is the drawn hall)

Phase 3 / post-presentation · feat/king-throne-room (on top of `feat/king`, PR #178) · sholtzman + Claude Code

- What was done:
  - DEC-461: the throne room is the box of the drawn hall (`BUILDING_GEOMETRY.palace.throne.room`),
    placed on the map once at match start. The King's zone, the throne-room guards' leash, their
    posts and `GuardWithinLeashInvariant` use that box.
  - DEC-480 part (1) (HC-B77 (1)): the King keeps one throne point and the room in his `ThroneRoom`
    component. His controller and his throne-room guards read them there.
  - DEC-484: the King also takes as his target a unit of another team that attacks him and that he
    can reach, also past a corner of the box. He stands while it is in reach, so he never leaves
    the room.
  - The King walks to the next nav waypoint when the throne furniture blocks the straight line. He
    takes a waypoint only inside the room, and stands when there is no way (an intruder 20 m behind
    the throne is hit).
  - Records: decisions log batch "v126 and v131" (DEC-480, DEC-484) and the DEC-461 cells;
    architecture 07 §6 and §13, 11 §4.8 and §6, 15 §3, 18 §7; `balancing.md`; INBOX (HC-B77
    answered, open item "Build DEC-480: parts (2) to (7)", Done entry, better-than-design item
    HC-B85).
- Tests that failed first (each new test was red before its code):
  - DEC-484: the King did not attack an enemy outside the room, and with only the intruder rule
    changed he missed a unit 0.5 m past the north-east corner.
  - Throne furniture: with no waypoint lines, the real-map test "walks round the throne to an
    intruder 20 m behind it" failed for both teams (no hit in 20 s), and the unit test for the
    waypoint failed.
  - Waypoint in the room (critic round 1, V1): with a stub waypoint 2 m past the front edge, the
    King headed east out of the room.
- Checks run: `npm run check` on tree 71236aee → exit 0; core `Tests  2419 passed (2419)`,
  client `Tests  2456 passed (2456)`, protocol `33 passed (33)`, server `165 passed (165)`,
  `Documentation check passed.` Critic (architecture-reviewer, two rounds): no blockers, pass.
  Ponytail: lean, one optional cut not taken.
- Next step: DEC-480 parts (2) to (7) in PRs B, C and D on top of `feat/king`; one base merge of
  `feat/king` after DEC-459 (PR #196) lands. HC-B85 waits for the owner.
