---
title: 'Progress 2026-12-06: feat/boss-brain (base merges, leash test fix, critic loop 1 fixes)'
description: 'Post-presentation, Claude Code (E7-BOSS-BRAIN-14, -15): merge train 1 and phase/post-presentation merged into #187; the full check failed on the leash scenario after DEC-429; the test is fixed and the critic loop 1 items are done.'
audience: [humans, agents]
status: active
owner: sholtzman
last-reviewed: 2026-12-06
tags: [plan, progress, log]
---

# Progress 2026-12-06: feat/boss-brain (base merges, leash test fix, critic loop 1 fixes)

Post-presentation · feat/boss-brain (PR #187, base `phase/post-presentation`) · Claude Code
(E7-BOSS-BRAIN-14, E7-BOSS-BRAIN-15)

- What was done:
  - Merges: `phase/3-sprint-3-work` 966bb087 (merge train 1, 17 conflicts, each kept both sides)
    as 28c517cc, then `phase/post-presentation` dd0abde7 (the LF fix, #195) as 090f2a13.
  - The full check on 090f2a13 failed on one test: the leash scenario in
    `greaterBossSpawn.scenario.test.ts` hit its 90 s cap. Cause: since DEC-429 the boss measures
    reach from its drawn body (about 20 m each side of its centre). A Legend 24 m due west started
    inside the sweep's reach, so the boss swept it out of the zone and never walked out to it.
  - Fix: the Legend starts below and to the left of the centre (where the body is narrower), the pull
    measures the gap from the body (`EntityStore.gapFromBody`), a premise check fails loudly if the
    Legend starts within reach, and the Legend stays out for 60 s (was 10 s). With no leash, the
    boss now beams the Legend from its body and only creeps out while the beam cools; it leaves
    the zone after about 50 s.
  - Critic loop 1 (architecture-reviewer) gave FAIL: the blocker above, three should-fix items and
    nine nits or better-than-design items. Done: doc 03 says `BossMoveHandler` drops the attack
    target and the DEC-429 row lists doc 03 (item 3); this entry (item 4); the brain reads its
    attack target from state (`EntityStore.attackTargetOf`), not a memory copy (item 6); the boss
    phase cue reads the draw state's `frameTick` and `EntityLayer` keeps no second clock (item 7);
    comment, doc 04 `extent`, INBOX wording and line wraps (items 9 to 13). Item 2 (the slam and
    sweeps can hit a player about 20 m outside the zone) is Owner Calls card HC-Q171; the code
    keeps it until the answer. Items 5 and 8 (a scenario for the `stop` branch; `StuckSystem`
    watching the boss) are noted in the PR.
- Checks run: break checks 67, 68, 53n, 54n, 55n and 70 turned the targeted tests red, and each
  file was restored byte for byte. `BossController` unit tests, both boss scenarios and the
  command handler tests pass (16 files, 125 tests); the client view tests pass (31 files, 182
  tests). The full `npm run check` result is in the PR comment.
- Next step: full check, critic loop 2 on this fix, then the push script to the coordinator.
- Added 2026-12-06 (E7-BOSS-BRAIN-16): the owner answered HC-Q171 with A (keep it), DEC-482. The
  decisions log has the row, FR-045 has a note, `INBOX.md` brain item (17) is marked answered, and
  `BossMoveSystem.unitsHit` cites it. No behaviour change.
- Added 2026-12-06 (E7-BOSS-BRAIN-17): critic loop 2 gave PASS with one should-fix and nits.
  Done: the `BossController` class TSDoc says it reads its attack target from state (item 1); the
  leash test's back-out is 90 s, not 60 s, with a note to run the no-leash break again after a
  retune (item 2); "footprint" in its comment (item 3); the cue test gives `time` a value far
  from `frameTick`, so it fails if the cue reads `time` (item 5); line wraps (item 7); the
  DEC-482 row and INBOX (17) give the card's numbers, about 21 m for a slam and 23 m for a sweep
  (item 8); the DEC-429 slam test puts the boss on a 4 m zone and still hits the unit outside it,
  so it pins DEC-482 (item 9); doc 11 says the beam stops at the zone edge and the slam and
  sweeps do not (item 13). Not taken: items 6, 10 and 11 (noted in the PR), item 12 (no history
  rewrite). Break checks 71b, 72 and 73 turned the targeted tests red, and each file was restored
  byte for byte.
- Added 2026-12-07 (E7-BOSS-BRAIN-17): critic loop 3 (the owner's maximum) gave PASS with 5 nits.
  Done: the leash test's comment names the no-leash break; the sweep test also stands on a 4 m
  zone, so DEC-482 is pinned for the sweep (break 74 turned it red); the slam test's title names
  DEC-482; doc 11 cites FR-045 for the beam's zone cut. Not taken: the commit type nit (no
  history rewrite).
