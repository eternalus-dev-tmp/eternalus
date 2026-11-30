---
title: 'Progress 2026-11-30: feat/loadout-per-legend (DEC-443 to DEC-452)'
description: "Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 builds the owner's v112 answers: select-screen text (drafts marked), the Legend's weapon proficiency row, the save notice, and records DEC-431 and DEC-443 to DEC-452."
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: feat/loadout-per-legend (DEC-443 to DEC-452)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-25, MEMORY-CLEANUP-26)

- What was done: built the owner's Owner Calls v112 answers for PR #179.
  - Select-screen text (DEC-443 to DEC-446). Each class and Legend definition has
    `detailDescriptions` beside `detailNames` (one derived type, `DetailDescriptions`). View
    Details shows each row's description under its name. The step panels show names only, as
    their Figma frames do. The Vanguard rows are "Inspire Allies" and "Warriors Calling", the
    Sentinel rows "Mountain Fall" and "Enduring" (DEC-63, DEC-444). Zealot, Templar and Paladin
    show the game document's focus lines (DEC-446). Ten texts are agent drafts, marked
    `// DRAFT (DEC-443)` in the code and listed in `INBOX.md` for Sam.
  - Weapon proficiency (DEC-445). The class row shows a summary. Each Legend has a `proficiency`
    row with its DEC-63 skill. The Legend step panel keeps DEC-65's four rows. View Details draws
    the skill as a fifth row, below a fourth divider.
  - Save notice (DEC-447). When storage falls back to memory, `createPersistence` emits
    `persistence-degraded` from the fallback's `reportError`. The new `persistenceSlice` goes from
    `ready` to `degraded`, and `PersistenceNotice` shows "Your progress will not be saved this
    session" in every session phase but the match.
  - Not built: the names and descriptions of each Legend's ultimate and abilities 1 to 3. PR #123
    fills those rows from the ability content.
  - Records: DEC-431 (sim mode bot pick, cited in `missingRoleChooser.ts`, doc 03 and `INBOX.md`)
    and the DEC-443 to DEC-452 batch in the owner decisions log. Doc 14 §10 (`blocked` falls back
    at once, DEC-448) and §14; doc 13 §10; reference 15 CD-41 and CD-42; doc 02 and
    `apps/client/AGENTS.md` list `game/loadout/` (DEC-452). `INBOX.md`: two items closed, the
    Loadout rulings item keeps only (7) open, and a new item holds the ten drafts and six
    questions (A to F).
  - Test evidence: 25 deliberate breaks (7 for the notice, 18 for the text and the rows). Each
    one turned its test red, and each file was restored.
- Checks run: `npm run check` EXIT=0 on tree `c43450c3`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2608 passed (2608)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: pre-PR critic and ponytail, then a gated re-check. When the coordinator says the LF
  fix landed on `phase/post-presentation`, merge it, then send one push script to the
  coordinator.
