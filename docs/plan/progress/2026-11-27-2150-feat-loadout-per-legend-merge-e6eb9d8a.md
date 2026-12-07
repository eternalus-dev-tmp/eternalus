---
title: 'Progress 2026-11-27: feat/loadout-per-legend (merge of feat/loadout-screen e6eb9d8a)'
description: "Phase 3 / sprint 3, sholtzman + Claude Code: PR #179, merged e6eb9d8a (claudiodh's PR #141 head after its merge of phase/3 74052e2c)."
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-27
tags: [plan, progress, log]
---

# Progress 2026-11-27: feat/loadout-per-legend (merge of feat/loadout-screen e6eb9d8a)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-23)

- What was done: `feat/loadout-screen` (PR #141, the base of this PR) took phase/3 `74052e2c`
  (#160, #186, #146) and is now at `e6eb9d8a`. After that, GitHub showed this PR as conflicting.
  This merge commit takes `e6eb9d8a`. Two docs conflicted. Doc 13's screen table: the result
  takes the base's table (its `ResultsScreen` row has the #146 Duel score) and keeps this
  branch's `selectLoadoutsByLegend` in the `LoadoutScreen` row (DEC-418). The owner decisions
  log: both sides added a 2026-11-27 batch at the top; the result keeps both, the DEC-418 batch
  first, then the DEC-415 batch. A line check found no line of either side lost: each row that
  differs from one side is a row that only the other side changed.
  The cut-scene test fixture that phase/3 added (`CathedralCutscene.test.ts`, #160) did not
  have the `combat` field that this branch added to `EntitySnapshot`. The merge adds
  `combat: null` to it.
- Checks run: `npm run check` EXIT=0 on tree `7420f1cc`: core "Tests 2074 passed (2074)", protocol "Tests 33 passed (33)", client "Tests 2444 passed (2444)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: push through the coordinator after merge train 1 lands. Then merge the new phase/3
  and add DEC-431 (Sam's answer to the two DEC-356 readings). PR #179 merges in train 2, after
  PR #141.
