---
title: 'Progress 2026-12-07: refactor/simulation-split review fixes'
description: 'Post-presentation, sholtzman + Claude Code (PLAYER-STACK-FOLD-8): the fixes from the independent PR #176 review (COORD-12) before its merge: doc pointers, one decisions-log header, one new RosterSpawner test case.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: refactor/simulation-split review fixes

Post-presentation · refactor/simulation-split (PR #176) · sholtzman + Claude Code (PLAYER-STACK-FOLD-8)

- What was done: the owner answered COORD-12: "review, fix if needed (he is not around) then
  merge". PR-REVIEW-COORDINATION-84 started an independent review of head `42a0dd05`: approve, no
  blockers. This commit makes the fixes it picked (the commit message lists each one): S1 and S2
  correct `docs/architecture/README.md`, 03 §2 and the `MatchRecord.ts` TSDoc to the code
  (`simulation/**` in the map row; `seatHuman` is "Simulation's `RosterSpawner` only"). S3 adds a
  note to `INBOX.md` HC-S7. N1 adds the third header column to the DEC-385 table. N6 and N7 fix two
  TSDoc lines. N8 splits the `RosterSpawner` "not a Legend" test into an unknown-id case and a real
  non-Legend case (`training-dummy`). The review's follow-ups R1 and R2 are on the `INBOX.md` item
  "two follow-ups of the `simulation/` split", for after the merge. R1 waits for the owner's
  decision on that item. R2 is approved (DEC-225 (4)). The PR's author is away (owner, 2026-12-07),
  so the coordinator gives them to our sessions.
- Checks run: deliberate break for N8: `LegendSpawner.refusal` returned `unknown-definition` for a
  non-Legend kind, and the new case failed; the break was undone. The full `npm run check` ran on
  this commit's tree; its result lines are in the commit message. Critic on the fix diff: approve.
- Next step: the owner picks the merge order on card COORD-14 (the `Simulation.ts` split conflicts
  with #178, #123 and others). PR #176 may get one more base merge before it merges.
