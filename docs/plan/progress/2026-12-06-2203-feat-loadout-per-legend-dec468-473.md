---
title: 'Progress 2026-12-06: feat/loadout-per-legend (owner answers DEC-468 to DEC-473)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 records the owner answers to cards HC-Q161 to HC-Q166, builds the two save-notice texts of 14 §10 (DEC-471), puts 10% in the Enduring text (DEC-473) and rewords the three Magus View Details texts as drafts (DEC-468).'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/loadout-per-legend (owner answers DEC-468 to DEC-473)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-30)

- What was done: recorded Sam's Owner Calls v125 answers to the six cards of this PR (HC-Q161 to
  HC-Q166) as DEC-468 to DEC-473, and built the three that change the game.
  - Save notice per cause (DEC-471, HC-Q164 B). `persistenceSlice` now keeps the `detail` of
    `persistence-status` (the failure's `StorageError` kind) beside the status.
    `PersistenceNotice` shows 14 §10's line for `version` ("Newer data found; update the game")
    and for `blocked` ("Close other tabs and reload"), and DEC-447's line for every other kind.
    The lines are `persistence.byCause` in `ui/strings.ts`. The app's live region gets the same
    line. New tests: the slice keeps `detail`, the bus passes it, and the notice and the live
    region show each line. Four deliberate breaks turned them red (`breaks.md`).
  - Enduring 10% (DEC-473, HC-Q166 B). The Sentinel's Enduring text has "(10% of health
    remaining)", DEC-63's words, marked `TUNE`. No Enduring mechanic is built, so the number is
    in the text only.
  - Magus texts (DEC-468, HC-Q161 A and its note). The three Magus View Details texts are an
    agent's rewording of the Figma texts, with the same facts, marked as DEC-443 drafts.
    `INBOX.md` lists them as drafts (11) to (13), each with its Figma text. The catalogue test
    pins the new Arcane Intellect text.
  - Rows only (DEC-469, DEC-470, DEC-472). Comments at `specs/colossus.ts`, the notice CSS and
    `INFO_PANEL_ROW_COUNT` cite them.
  - Docs. A new batch in the decisions log, with dated appends on the DEC-443, DEC-444, DEC-445
    and DEC-447 rows. Architecture 14 §14 and 13 §10 notes, reference 15 CD-41 and the `INBOX.md`
    draft-text item (questions (A) to (F) are in Done).
- Checks run: `npm run check` EXIT=0 on tree `976cd583`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2611 passed (2611)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: the pre-PR gate on this diff (critic and ponytail), then one push script to the
  coordinator.
