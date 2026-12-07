---
title: 'Progress 2026-12-07: feat/loadout-per-legend (DEC-485 critic round 2)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 pins the key type of the save notice lines with a type test, and fixes the wording of the DEC-485 docs and TSDoc (second pre-PR critic round).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/loadout-per-legend (DEC-485 critic round 2)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-34)

- Review of `01df2047` (the typed fallback seam): the second pre-PR critic approved it with no
  blockers. It found 3 minor items and 4 nits. All 7 are fixed here.
- What was done:
  - A new test in `PersistenceNotice.test.tsx` checks that the keys of `persistence.byCause` are
    the `PersistenceFailureKind`s. Before, a change of that key type back to `string` passed
    every check. The test also checks at run time that only `version` and `blocked` have a line
    of their own (DEC-471). The first round did not take this test; the critic showed that the
    owner's card asked for exactly this check, and that `AssetManifest.test.ts` already pins a
    key type the same way.
  - Wording: the 14 §14 note now says that a new `StorageErrorKind` is a compile error in
    `game/createPersistence.ts`, and that a kind with no line shows DEC-447's line. The TSDoc of
    `persistenceSlice`, of the `persistence-status` event, of `PersistenceFailureKind` and of
    `FallbackReport` now match the code. The 13 §5 code block names where the type lives, in
    place of a copy of its members. The `INBOX.md` answer line is wrapped again.
- Tests failed first: break B8 (the key type of the lines back to `string`) failed `tsc -b` with
  TS2344 in the new test. Break B8b (a line for `unknown`) turned 2 tests red. Both were restored,
  and the checks passed again.
- Checks run: `npm run check` EXIT=0 on tree `fc2b1575`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2615 passed (2615)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: one push script to the coordinator.
