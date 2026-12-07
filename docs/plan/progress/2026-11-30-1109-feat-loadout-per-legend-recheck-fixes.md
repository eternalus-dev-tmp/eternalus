---
title: 'Progress 2026-11-30: feat/loadout-per-legend (critic re-check fixes)'
description: 'Phase 3 / sprint 3, sholtzman + Claude Code: PR #179 fixes the critic re-check items on 10d7e7e4: the PersistenceStatus type moves to bridge/events.ts, the DEC-447 row text, the save notice limit in a short window, and text nits.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-30
tags: [plan, progress, log]
---

# Progress 2026-11-30: feat/loadout-per-legend (critic re-check fixes)

Phase 3 / sprint 3 · feat/loadout-per-legend (PR #179) · sholtzman + Claude Code
(MEMORY-CLEANUP-28, MEMORY-CLEANUP-29)

- What was done: fixed the items of the critic re-check of `224e5df7..10d7e7e4`. The re-check
  found no blocker.
  - Status type (S2). `PersistenceStatus` moves from `bridge/slices/persistenceSlice.ts` into
    `bridge/events.ts`, as 13 §5 says for the `data/` vocabulary. The slice imports it from
    `../events`, as `assetsSlice` and `loadingSlice` import `AssetGroup`. No behaviour changes.
  - DEC-447 row (S1). The row no longer says `role="status"`: the notice has no live region of
    its own. The corner sentence is now two sentences.
  - Notice place (S3). The notice stays in the bottom-left corner until the owner answers card
    HC-Q163. Its CSS comment states the limit: in a window under about 690 px tall, it touches or
    covers the Esc Back prompt by up to ~5 px. These numbers come from the CSS; no render checked
    them. The coordinator added this sentence to card HC-Q163.
  - Text nits. The `PersistenceNotice` TSDoc says that a fallback before the first render can
    mount the live region and its line in one task, so a screen reader may not read the line
    (13 §7). The 10:30 progress entry also names the "DEC-63's examples, as a list" comments.
    Long lines that this PR added in docs 13 and 14 and in the `createPersistence` TSDoc are
    re-wrapped; their words do not change.
- Checks run: `npm run check` EXIT=0 on tree `bce8e763`: core "Tests 2423 passed (2423)", protocol "Tests 33 passed (33)", client "Tests 2609 passed (2609)", server "Tests 165 passed (165)", "Documentation check passed."
- Next step: when the coordinator says the LF fix landed on `phase/post-presentation`, merge it,
  then send one push script to the coordinator.
