---
title: 'Progress 2026-12-06: chore/ci-windows-timeout-45'
description: 'Post-presentation, sholtzman + Claude Code (WORKFLOW-FIXES-16): the CI check job may run for 45 minutes, not 25 (DEC-459), so the Windows job passes again on phase/post-presentation.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: chore/ci-windows-timeout-45

Post-presentation · chore/ci-windows-timeout-45 · sholtzman + Claude Code (WORKFLOW-FIXES-16)

- What was done: the `check` job in `.github/workflows/ci.yml` has `timeout-minutes: 45` (was 25,
  DEC-254). The owner picked "A: raise the limit to 45 minutes" on card HC-Q168 (DEC-459). On
  `phase/post-presentation` (`dd0abde7`, run 47700336658) the Linux job passed in 17.4 minutes and
  the Windows job was cancelled at 25 minutes in "Tests with coverage thresholds", so no PR could
  merge into the branch. The owner made the `ci.yml` edit himself, because agents may not edit
  `.github/workflows/**`. The decisions log has the DEC-459 row and a note at the end of DEC-254.
  No ADR: the owner calls the change a repair under DEC-352 (card COORD-9, "A: no ADR (a repair,
  as for DEC-254)").
- Checks run: `npm run check` → `EXIT=0` (`Tests 2345 passed (2345)`, `Tests 33 passed (33)`,
  `Tests 2450 passed (2450)`, `Tests 165 passed (165)`, `Documentation check passed.`). After the
  last docs edits: `npx prettier --check` → `All matched files use Prettier code style!` and
  `npm run docs:check` → `Documentation check passed.` Critic: approve. The CI result on both OSes
  is in the PR.
- Next step: the owner merges this PR into `phase/post-presentation` when CI is green on both OSes
  (PR-REVIEW-COORDINATION gives him the line). Then #123 and #150 merge the new base for a new CI
  run, after their move to this base (COORD-8 unstack; owners: their PR sessions).
