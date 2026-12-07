---
title: 'Progress 2026-12-06: docs/inbox-ci-speed-items'
description: 'Post-presentation, sholtzman + Claude Code (WORKFLOW-FIXES-16): INBOX.md asks the owner to sign off two CI speed items from the DEC-459 critic (HC-B82 slow tests, HC-B83 split CI job).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: docs/inbox-ci-speed-items

Post-presentation · docs/inbox-ci-speed-items · sholtzman + Claude Code (WORKFLOW-FIXES-16)

- What was done: `INBOX.md` has two new "better than the design" items from the critic of the
  DEC-459 PR (#196). HC-B82: find the slowest test files and make them faster. It widens the
  open DEC-289/DEC-325 request for two slow tests. HC-B83: split the CI job on each system into
  a job for every check except the tests and a job for the tests (needs an ADR). Both wait for
  the owner's sign-off. No code, CI or design doc changes.
- Checks run: `npm run check` on the final text (after the critic fixes and the ponytail cut) →
  `EXIT=0` (`Tests  2345 passed (2345)`, `Tests  33 passed (33)`, `Tests  2450 passed (2450)`,
  `Tests  165 passed (165)`, `Documentation check passed.`). Critic: changes needed, no blockers;
  all should-fix items fixed. The CI result on both OSes is in the PR.
- Next step: the owner approves or drops HC-B82 and HC-B83. An approved item gets its own PR;
  HC-B83 gets an ADR first. If both are approved, HC-B82 comes first.
