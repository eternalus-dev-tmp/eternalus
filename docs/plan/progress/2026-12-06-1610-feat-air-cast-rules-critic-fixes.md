---
title: 'Progress 2026-12-06: feat/air-cast-rules (critic fixes for #123)'
description: 'Phase 3, #123, COMBAT-WEAPONS-ABILITIES-104 (Claude Code): the critic found the air-cast rules ready; its should-fix and five nits are fixed in comments and docs.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/air-cast-rules (critic fixes for #123)

Phase 3 / #123 · feat/air-cast-rules (local, on top of `a1e022f2`; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-104)

- What was done: the critic (architecture-reviewer) on `85780f6e..a1e022f2` gave the verdict
  READY with no blocker. This commit fixes its findings. The DEC-465 log row now says that DEC-481
  changed it for a dash (the old sentence stays). The `JumpSystem` guard comment cites DEC-465 and
  DEC-481. Architecture 05 §7 and the `isCasterMotion` TSDoc say "a step of its own" and name the
  teleport as the dash's planned variant (05 §3). The touched paragraphs of 03 and 05 are
  re-wrapped to 100 columns. The 10 §12 sentences about casts and jumps are in their own paragraph
  dated 2026-12-06. The DEC-466 row and the Fury scenario cite DEC-420 (5) beside HC-Q133.
- Not changed: `fury.test.ts` is 347 lines (it was over 300 before this branch). The Greater
  Boss knock-back (`Movement.pushBy`) does not hold a jump; HC-B65 closes it after #123. The
  critic's better-than-design item (make `isCasterMotion` required) is rejected: 05 §3 plans no
  motion effect that is not a dash, which is the critic's own condition.
- Checks run: prettier left the changed files unchanged; `npm run docs:check` passed. No behaviour
  changed (comments, a moved test comment and docs only). The full `npm run check` runs on this
  commit; its result goes in the #123 PR text.
- Next step: the coordinator pushes the branch to `feat/ability-framework` (#123) with the guarded
  fast-forward script, and PR-REVIEW-ASSIST-60 checks the new tip.
