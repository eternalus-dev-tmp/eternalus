---
title: 'Progress 2026-12-07: feat/loadout-per-legend (critic fixes on DEC-468 to DEC-473)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 fixes the pre-PR critic items on a18e4a28: the Figma staff text note, TSDoc lines, the Enduring TUNE comment, a test for the 10%, and the 14 §10 status of a blocked upgrade.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-07
tags: [plan, progress, log]
---

# Progress 2026-12-07: feat/loadout-per-legend (critic fixes on DEC-468 to DEC-473)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-31)

- What was done: the pre-PR gate on `034e2803..a18e4a28`. The critic (architecture-reviewer)
  found no blocker: 2 minor items and 7 nits. Ponytail found 2 small cuts and both were rejected.
  - Staff text (minor). `magus.ts` again says that Figma 148:182 ends with ", ...", so its list
    of staff effects is open. `INBOX.md` draft (12) says the same.
  - Enduring (nits). The `sentinel.ts` comment states DEC-473 as a fact, starts a line with
    `// TUNE:`, and has a `ponytail:` note with the upgrade path. A catalogue test now checks the
    owner's "(10% of health remaining)". One deliberate break turned it red (`breaks.md` B5).
  - TSDoc (nits). The `PersistenceNotice` paragraph is re-wrapped to 100 columns. The slice says
    that `detail` is also `null` when the kind is not known. The `persistence-status` event says
    that the UI shows the line for each kind (DEC-471).
  - Architecture 14 §10 table: the `blocked` row's status column now says `degraded`, as DEC-448
    and the code do.
  - Better than design (minor). A typed list of the failure kinds would let the compiler check the
    notice lines. It changes the 13 §5 code block, so it waits for the owner: a new `INBOX.md`
    item and Owner Calls card HC-B84. Not built.
  - Rejected (nit): the slice state as `BridgeEventMap['persistence-status']`. The
    `PersistenceStatus` export would then have no importer, and knip fails. The slice TSDoc says
    that it mirrors the event.
- Checks run: `npm run check` EXIT=0 on tree `c12ddba7`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2611 passed (2611)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: the final PR body and one push script to the coordinator.
