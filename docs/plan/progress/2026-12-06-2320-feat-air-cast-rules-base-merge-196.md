---
title: 'Progress 2026-12-06: feat/air-cast-rules (base merge after #196 for #123)'
description: 'Phase 3, #123, COMBAT-WEAPONS-ABILITIES-104 (Claude Code): the new base with the 45-minute CI limit (#196, DEC-459) is merged in; architecture 05 §7 gives the CastValidator checks in code order.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/air-cast-rules (base merge after #196 for #123)

Phase 3 / #123 · feat/air-cast-rules (local, on top of `86bc2bf7`; the coordinator pushes it to
`feat/ability-framework`) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-104)

- What was done: the base `phase/post-presentation` at `14cfed0f` (#196 on `85ef0149`) is merged
  in. #196 sets the CI job limit to 45 minutes (DEC-459). CI run 47731396484 on `86bc2bf7` stopped
  at the old 25-minute limit on both operating systems. One conflict: the owner decisions log,
  where both sides added a batch at the top. Both batches are kept, newest first. Architecture
  05 §7 step 2 now gives the `CastValidator` checks in the order of `CastValidator.blockedBy`:
  `casting`, then `cannot-cast` (the status flag, the countdown hold, the caster in the air), then
  cooldown, charge and aether (the COMBAT-ABILITIES-LANE-2-41 nit from the #150 join critic).
- Checks run: the merge result differs from `86bc2bf7` only by the base's lines (`git diff HEAD`);
  no code file changed. The full `npm run check` runs on the final commit; its result goes in the
  #123 PR text.
- Next step: the coordinator pushes the branch to `feat/ability-framework` (#123) with the guarded
  fast-forward script; CI runs with the 45-minute limit; PR-REVIEW-ASSIST-60 checks the new tip.
