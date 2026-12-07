---
title: 'Progress 2026-12-06: feat/air-cast-rules (DEC-481 for #123)'
description: 'Phase 3, #123, COMBAT-WEAPONS-ABILITIES-103 (Claude Code): the owner answered HC-Q170 with B, so JumpSystem also refuses a takeoff while forced motion moves the Legend.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/air-cast-rules (DEC-481 for #123)

Phase 3 / #123 · feat/air-cast-rules (local, on top of `5d628c16`; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-103)

- What was done: the owner answered card HC-Q170 on Owner Calls v127 with "B: no jump until the
  dash stops moving (recommended)" (DEC-481). It is built in #123, not as a follow-up, because the
  rule it changes exists only in #123. `JumpSystem` also refuses a takeoff while a push moves the
  Legend (`Movement.isForced`). A dash and a knock-back are the same forced motion, so a knock-back
  also holds the jump, as the card said. A held jump key jumps on the first tick after the push
  stops. Decisions log row DEC-481, `INBOX.md` HC-Q170 answered, and architecture 05 §7, 03 §3 and
  10 updated.
- Tests: `JumpSystem.test.ts` (no takeoff while a push moves the entity, takeoff once it stops) and
  two scenarios in `scenarios/jump.test.ts` (Blade Runner: the jump starts after the 8 m dash;
  Shockwave: the knocked-back Warrior jumps after the 0.25 s push). All three were red with the
  check removed (each on its height or airborne assertion), and the file was restored.
- Checks run: five test files (66 tests) passed; prettier changed only the padding of the new
  decisions-log table. The full `npm run check` runs on this commit; its result goes in the #123
  PR text.
- Next step: the critic and ponytail gate on `85780f6e..` this commit, then the coordinator pushes
  it to `feat/ability-framework` (#123) with a guarded fast-forward script.
