---
title: 'Progress 2026-11-30: feat/loadout-per-legend (pre-PR critic fixes)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 fixes the pre-PR critic findings on 224e5df7: the persistence-status event of 13 §5, the save notice through the app live region, Legend descriptions for the proficiency row only, an open INBOX item for the interim icons, and text fixes.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: feat/loadout-per-legend (pre-PR critic fixes)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-27, MEMORY-CLEANUP-28)

- What was done: fixed the findings of the three pre-PR critics (architecture, correctness,
  ponytail) on commit `224e5df7`. No critic found a blocker.
  - Save event (M1). The bus event is now 13 §5's `persistence-status` in place of
    `persistence-degraded`. `createPersistence` emits it once, `degraded`, when storage falls back
    to memory; `detail` is the failure's `StorageError` kind. `persistenceSlice` takes the status
    of each event (`statusChanged`). Only `ready` and `degraded` are built; `opening` waits for
    14 §2's `PersistenceController.status`. Docs 13 and 14 and the DEC-447 row say so.
  - Save notice (C3, C7). The notice sits in the bottom-left corner, so it does not cover the
    select banner title. Its line reaches a screen reader through the app's live region
    (DEC-286 (4)); the notice has no live region of its own.
  - Legend descriptions (m1). A Legend's `detailDescriptions` holds only its weapon proficiency
    row. The 32 ultimate and ability fields were always `null`; PR #123 gives those rows from
    the ability content.
  - Interim icons (M2). The DEC-418 item stays closed, and a new open `INBOX.md` item keeps the
    owner's interim-icons request (DEC-418 (1), DEC-449). It names the rows that show the
    placeholder box: six Vanguard and Sentinel class rows and the eight Legend weapon skill rows.
  - Text (C1, C2, m2, m3, m4, n2, n3, C9, C10, P4). The DEC-445 and DEC-447 headlines give the
    owner's words; placement is asked on cards HC-Q163 and HC-Q165. Doc 14 notes the
    `versionchange` gap. `INBOX.md` (A) and CD-41 name the Magus "5 seconds" text. The Sentinel
    draft links its fear to Mountain Fall. Comments that said "the owner's words" or "the
    owner's list" for reworded text now say "reworded after DEC-63" or "DEC-63's examples, as a
    list". The DEC-431 note in the DEC-356 row has its **Appended** marker. `main.tsx` says why
    the store listens before storage opens. The `InfoPanelDetails` TSDoc names the fifth row.
  - Rejected, with reasons in the PR body: P1, P2, P3, C8 (n5), the C10 spacing item and n4.
  - Test evidence: 7 deliberate breaks (2 for the live region, 3 for the event, 2 for the
    Legend descriptions). Each one turned its test red, and each file was restored.
- Checks run: `npm run check` EXIT=0 on tree `ab520f4b`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2609 passed (2609)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: a critic re-check of this diff (M1 changes the event). When the coordinator says the
  LF fix landed on `phase/post-presentation`, merge it, then send one push script to the
  coordinator.
