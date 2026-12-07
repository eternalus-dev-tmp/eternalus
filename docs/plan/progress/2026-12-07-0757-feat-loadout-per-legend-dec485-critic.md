---
title: 'Progress 2026-12-07: feat/loadout-per-legend (DEC-485 critic round)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 passes the save failure kind typed from the storage fallback, so a new storage failure kind is a compile error (pre-PR critic and ponytail review of the DEC-485 commit).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/loadout-per-legend (DEC-485 critic round)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-33)

- Review of `b88571b3` (DEC-485): the pre-PR critic approved it with no blockers. The critic and
  the ponytail review found the same better way to pass the failure kind.
- What was done:
  - `StorageFallback.reportError` (`data/persistence/FallbackStorageAdapter.types.ts`) now takes
    typed attributes: `kind` is a `StorageErrorKind` or `unknown`. `game/createPersistence.ts`
    sends that kind as `detail`. Its runtime table of kinds and its check are removed.
  - The result: a new storage failure kind that `PersistenceFailureKind` lacks is a compile error.
    Before, it showed the general notice line, and no check failed.
  - The TSDoc of `PersistenceFailureKind` names the kinds that make storage fall back.
  - Docs: the DEC-485 row, the 13 §10 note and the `INBOX.md` answer line describe the typed kind.
    The 14 §14 implementation status note gets an appended DEC-485 sentence.
- Not taken: a shared test fixture for the two `failingAdapter` helpers (no lines saved), and a
  type test for `persistence.byCause` (it guards only against a later edit).
- Tests failed first: break B7a (a new `StorageErrorKind`) failed `tsc -b` in
  `createPersistence.ts`. Break B7 (`detail: null`) turned 4 tests red. Both were restored, and
  the checks passed again.
- Checks run: `npm run check` EXIT=0 on tree `c19a12b7`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2614 passed (2614)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: the critic checks this diff again, then one push script to the coordinator.
