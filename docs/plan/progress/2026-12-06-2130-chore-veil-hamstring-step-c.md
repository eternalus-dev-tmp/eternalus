---
title: 'Progress 2026-12-06: chore/veil-hamstring-step-c (#150: DEC-478 and DEC-479 rows)'
description: 'Phase 3, #150 Veil + Hamstring, COMBAT-ABILITIES-LANE-2-40 (Claude Code): the owner kept both #150 join items as built (HC-B81, HC-Q169); rows DEC-478 and DEC-479, citations at the values, architecture 05 §18.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: chore/veil-hamstring-step-c (#150: DEC-478 and DEC-479 rows)

Phase 3 / #150 · chore/veil-hamstring-step-c (local; the coordinator pushes it to
`feat/vanguard-veil-hamstring`) · sholtzman + Claude Code (COMBAT-ABILITIES-LANE-2-40)

- What was done: the owner answered the two #150 join cards on Owner Calls v125 (2026-12-06).
  Both keep what is built, so no code behaviour changes.
  - HC-B81 "A: 7.5 m, as built" is DEC-478: the Greater Boss's leash check allows 7.5 m. The
    `guardPlans.ts` comment cites the row in place of the INBOX card.
  - HC-Q169 "A: both parts, as built" is DEC-479: Berserk's 1.2 scales both parts of the
    speed-up. `Momentum.drive` cites the row. Architecture 05 §18 (the `acceleration` stat) now
    says that `Momentum.drive` scales both parts.
  - The decisions log has the new batch. `INBOX.md` moves both cards to Done.
- Checks run: `npm run check` (slot B) on the code tree `0c3c9af5`: `CHECK_EXIT=0`; core 518
  files / 3757 tests, client 362 files / 2641 tests, the other packages 35 and 166 tests,
  "Documentation check passed." Only the last two lines of this entry changed after that run;
  `prettier --check` and `docs:check` ran again on it.
- Next step: #150 is out of GitHub stack 171, and its base is `feat/ability-framework`
  (`85780f6e`); the PR diff is #150 only (checked 2026-12-06). When #123's next tip lands on
  `feat/ability-framework`, #150 merges it.
