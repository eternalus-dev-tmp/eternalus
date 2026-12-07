---
title: 'Progress 2026-12-06: feat/air-cast-rules (DEC-465, DEC-466, DEC-474 and the DEC-467 row for #123)'
description: 'Phase 3, #123, COMBAT-WEAPONS-ABILITIES-102/103 (Claude Code): a gadget and a dash may be cast in the air, and no jump starts while a cast is in progress (Owner Calls v125 answers to HC-Q158, HC-Q159, HC-Q167 and HC-B78).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/air-cast-rules (DEC-465, DEC-466, DEC-474 and the DEC-467 row for #123)

Phase 3 / #123 · feat/air-cast-rules (local, from `85780f6e`; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-102 and -103)

- What was done: the owner's Owner Calls v125 answers to the four #123 cards are built.
  - DEC-466 (HC-Q159): an ability with a step that moves its caster may be cast in the air. The
    effect strategy states it (`AbilityEffect.isCasterMotion`, true for `DashEffect`), and
    `CastValidator.canCastInAir` reads it. Blade Runner dashes in the air and the jump goes on.
    The Fury dash's wind-up ends the jump at once, then the dash runs.
  - DEC-474 (HC-Q167): an ability in a `gadget` slot may be cast in the air (Weapon Swap).
  - DEC-465 (HC-Q158): `JumpSystem` lifts no Legend while one of its casts is in progress
    (`Abilities.castsInProgress`), so a held jump key jumps on the tick the last step fires.
  - DEC-467 (HC-B78): `isFortPiece` is signed off as built; its TSDoc cites the row.
  - Decisions log rows DEC-465, 466, 467 and 474; `INBOX.md` marks the four cards answered. New
    card HC-Q170 (a jump during a dash's slide) is on Owner Calls v127; it does not block #123.
  - Architecture 05 §7 and its Implementation status, 03 §3 (the jump command) and 10's DEC-390
    note state the new rules.
- Tests: the old jump scenario now casts the Sentinel's Slam (Blade Runner is a dash and is
  allowed in the air). New: `CastValidator.test.ts` (a dash and a gadget in the air pass, Slam is
  refused), `JumpSystem.test.ts` (no takeoff with a cast in progress, takeoff on the tick it
  ends), `scenarios/jump.test.ts` (Blade Runner goes its 8 m in the air; same hash for the same
  jump and dash), `scenarios/fury.test.ts` (the Fury dash from the air). The five new tests were
  red before the code. A break of the gadget clause turned `CastValidator.test.ts` red, and the
  file was restored.
- Checks run: the five changed test files (50 tests) and `npm run typecheck` passed; prettier on
  the changed files changed only the padding of the new decisions-log table. The full
  `npm run check` on this commit runs after it; its result goes in the #123 PR text.
- Next step: the critic and ponytail gate, then the coordinator pushes the commit to
  `feat/ability-framework` (#123) with a guarded fast-forward script.
