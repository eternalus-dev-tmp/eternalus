---
title: 'Progress 2026-11-27: chore/ranged-attacks-fold (fold U5: Step A, U4, U3, #156 and the camp fires)'
description: 'Phase 3, player-stack fold U5, COMBAT-WEAPONS-ABILITIES-84 to -95 (Claude Code): merged Step A (vanguard-kit), U4 (melee-sweeps fold), U3 (class passives) and #156 (Zealot weapon swap) into feat/ranged-attacks, brought the camp fires back (DEC-428), with red-first proofs for the merge fixes and the full check result.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-11-27
tags: [plan, progress, log]
---

# Progress 2026-11-27: chore/ranged-attacks-fold (fold U5: Step A, U4, U3, #156 and the camp fires)

Phase 3 / player-stack fold U5 · chore/ranged-attacks-fold (local; lane A pushes the player
stack) · sholtzman + Claude Code (COMBAT-WEAPONS-ABILITIES-84 to -95)

- What was done: the U5 fold merges four heads into `feat/ranged-attacks` (#159). Each merge
  was resolved on a preview worktree by resolver agents, checked by an `architecture-reviewer`
  critic, then replayed onto the real fold tip by tree diff. The commit message of each merge
  lists every conflict rule, every semantic fix outside the conflicts and every critic finding.
  - `411852bb`: Step A, `feat/vanguard-kit` `d22b2b66`.
  - `2ba9494a`: U4, `chore/melee-sweeps-fold` `805d9669` (#163, #168, U1, #165). Fixes: gem
    hits through `EntityStore.ignoresHits` (ported from lane B), `BotLeaves` test fixtures.
    `30aa35bc` re-records the ability replay checkpoints 350, 400 and 450 (both sides changed
    the hash; the plan is the same on both parents).
  - `08745a70`: U3, `feat/class-passives` `22f04487` (#157, #166, #167). Fix: `LegendReset`
    re-arms the passive on a respawn and a Duel round. The U3 Duel test helper now walks round
    the Cathedral gem (DEC-346).
  - `297b9317`: #156, `feat/zealot-weapon-swap` `3667ab1b`. Fixes: the start weapon of a spec
    (DEC-387) goes into `Loadout`; `weaponSwap.test` uses unarmed towers (DEC-302).
  - `d3acba10`: fixes group 2. `modifiers.test` uses unarmed structures (the U4 armed towers
    outlived the test's one-time defenders). `mapPreservation` re-recorded for U4 trait
    metadata only (`partOf` on palace walls, shot flags on lava and lakes); objects and
    footprints are the same.
  - `06a9797c`: U4 again, `chore/melee-sweeps-fold` `abc03fa0`. It adds
    `chore/wall-turrets-fold` `f8833e7e` (an arc shot lands only on the polygons that a straight
    shot stops on, fold critic S1; fold progress entry 2026-11-27-1640; INBOX HC-B70), the
    `ArcLanding` instance-method fix and the S1 test (U4 critic N3). Two conflicts: INBOX
    (union, HC-B70 before HC-B71) and the `ArcLanding` class TSDoc (theirs' polygon rule plus
    ours' Cathedral gem clause). All other files equal git's auto-merge.
  - `df9caeb6`: the camp fires come back on the new camp art (owner call 10 = A).
    `MapSceneryBuilder.campFire` builds each fire as its own `furniture` object. Its shot flags
    come from `CAMP_FIRE_TRAITS` by camp kind: a forest camp's fire has `canShotsCross` and
    `canLightShots` (DEC-386 (2), DEC-409 (1)); a corner camp's fire has only `canShotsCross`,
    so it lights no arrow from any side. At a corner camp the fire sits on the stone altar,
    which stops arrows (HC-Q139 A, DEC-428). Sizes in `CAMP_FIRE_SIZES`. `mapPreservation`
    re-recorded a second time (the first is `d3acba10`): only the 16 fire objects and their 32
    scenery pieces are new (object dump, seeds 1, 2 and 42).
- Docs edited: INBOX HC-B70 (arrives with U4), HC-B71, HC-B72, HC-B73 (findings and one owner
  question, not built), HC-Q139 (card and answer); decisions log DEC-428; doc 06 dated note
  (camp fires on the new camp art); doc 05
  status notes (passive re-arm, start weapon in `Loadout`, DEC-339 answers); doc 07 gem status
  note; docs 04 and 05 `Loadout` text.
- Checks run (red-first, slot logs in `eternalus-agent-work/abilities/fold-plan/u5/logs/`):
  - U4: `red-first-u4-d.log`: both breaks red (BREAK1_EXIT=1, BREAK2_EXIT=1), both restores
    green, worktree clean. Replay re-record: `regen-replay-d.log`.
  - U3: `red-first-u3-d.log` found the gem break in the Duel helper (restore red);
    `red-first-u3-d2.log` after the fix: without `rearmPassive()` 2 tests red
    (`Simulation.passives.test.ts:98`, `:177`), restored 37 green, replay tests 82 green.
  - #156: `red-first-156-b1-d.log`: with armed towers 2 `weaponSwap` tests red ("killed by
    buff-tower"), restored 3 green. `test-merge-156-d.log`: 21 changed test files green.
  - U5 <- `abc03fa0`: `test-merge-u4f883-d.log`: break of `ArcLanding.isUnder` (aim the shot
    at the body) red (BREAK_EXIT=1, 1 of 4), restored 10 files / 206 tests green. Critic
    `critic-merge-u4f883.md`: READY, 0 blockers.
  - Camp fires: `trial-campfire-4-d.log`: break of the corner fire's flags (it lights shots
    again) turns the four-sides corner test red (`["north"]`) and the MapObjectBuilder test
    red; break of the fire's position (stones 60 units east) turns `isFireAtCentre` false for
    all 16 camps; both restored by checksum. Green set 6 files / 120 tests; whole core suite
    442 files / 3064 tests. Object dump against the old flags: only the 4 corner fires change
    per seed. `test-campfire-nits-d.log`: 4 files / 36 tests after the round-2 wording fixes.
    Critic `critic-campfire.md` BLOCKERS(2) (fixed), `critic-campfire-2.md` READY.
  - Full `npm run check` on `df9caeb6` (PR-REVIEW-90_91-28, `pr-review-164/lane-a-check-df9caeb6.log`):
    EXIT 0. Core 442 files / 3064 tests, client 347 / 2431, protocol 33, server 164. Format,
    no-js, lint, typecheck, knip, coverage, build and docs:check (267 files) pass.
- Next step: the coordinator pushes the player stack in one atomic fast-forward push
  (`feat/wall-turrets`, `feat/melee-sweeps`, `feat/ranged-attacks`, `feat/vanguard-kit`,
  `feat/vanguard-veil-hamstring`). Then step D: merge the frozen merge-train tip into this tip
  for #123 (`feat/ability-framework`), with the DEC-420 (4) build (no ability cast in the air).
