---
title: 'Progress 2026-12-07: feat/loadout-per-legend (DEC-485, the save failure kinds by name)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 types the save failure kind of persistence-status as one union, PersistenceFailureKind, so the compiler checks the save notice lines (owner answer DEC-485, card HC-B84).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/loadout-per-legend (DEC-485, the save failure kinds by name)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-32, MEMORY-CLEANUP-33)

- What was done: the owner answered card HC-B84 with "A: one type for the failure names"
  (DEC-485). Nothing a player sees changes.
  - `bridge/events.ts` declares `PersistenceFailureKind` (`unavailable`, `version`, `blocked`,
    `unknown`). The `detail` of `persistence-status` and of `persistenceSlice` has that type.
  - `game/createPersistence.ts` checks the logged kind against a module-private table of the four
    kinds. A kind outside the type goes on the bus as `null`.
  - `persistence.byCause` in `ui/strings.ts` has `PersistenceFailureKind` as its key type, so a
    mistyped or renamed key is a compile error.
  - Tests: `createPersistence.test.ts` checks that a `version` failure, a `blocked` failure and a
    failure that is not a `StorageError` each give their kind as `detail`.
    `PersistenceNotice.test.tsx` uses the type.
  - Docs: architecture 13 §5 code block and §10 implementation status; `INBOX.md` item "Better
    than design: the save failure kinds by name" closed; DEC-485 batch in the owner decisions log.
- Test failed first: break B6 (the kind check always says no) turned the three new cases red
  (`detail` was `null`). The code was restored, and the tests passed again.
- Checks run: `npm run check` EXIT=0 on tree `a390f446`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2614 passed (2614)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: the pre-PR critic and ponytail review, then one push script to the coordinator.
