# INBOX — product owner ⇄ agent queue

**Protocol.** Sam (product owner + lead architect) writes requests, feedback and decisions in
this file, then says **"file updated"** in chat. The agent reads this file and treats the open
items as its prompt, in order. An item may be removed **only** after the agent has implemented
it and confirmed it is done; it then moves to _Done_ with the date and the commit/PR. Items the
agent cannot finish stay open with a note. Every session starts by reading this file
(`scripts/hooks/session-start.mjs` reports the number of open items).

Format: one checkbox per item. Put decisions under "Decisions", tasks under "Requests",
review comments under "Feedback". Answered decisions are recorded in
`docs/reference/game-design/13-owner-decisions-log.md` and then moved to _Done_ here.

## Decisions needed from Sam

- [ ] **Boss body parts: the built defaults (DEC-381, `feat/boss-hit-area` on PR #160,
      2026-11-27).** You said: build defaults, then ask with options. Built: the Greater Boss's
      body outline (from #161's colossus art) counts for clicks and attack reach. A hit from
      behind (a 120-degree zone) does 15% more damage. A shot to the head does 25% more. When both
      hold, only the larger applies. "Behind" is the side the art shows the boss's back. A bleed
      or burn tick gets no bonus. A melee hit gets no head bonus. Each number is `TUNE` in
      `content/mobs/bodyPartBonus.ts`. Sam answered cards (1) to (7) on 2026-11-27 (DEC-381 row).
      Sam answered cards HC-B60 and HC-B61 on 2026-11-27 (DEC-421): a shot is a head shot when
      its line of flight crosses the head (A, as built), and the boss hits from its whole drawn
      body (B, built).
      Open, for the agents (no answer needed): (a) no projectile deals damage yet. When ranged
      attacks (#148, `feat/ranged-attacks`) and this branch are both on phase/3, the later PR
      passes `{ origin: hit.origin, impactPoint: hit.point }` to `DamagePipeline.apply` in
      `WeaponImpact`, and feeds `CombatHitbox` into #148's `Outline` (B2 below). Until then only
      the tests reach the head bonus. (b) Play test: players now hit the boss from up to about
      20 m (the outline's edge), and the boss hits players up to 1.5 m past the same outline
      (DEC-421; DEC-371 E2 keeps the 1.5 m). (c) The outlines fit the idle art. When
      #161's art lands (Unit 2), check that its other frames draw on the same anchor. (d) Interim
      gap: until #161's view lands (Unit 2), `MobView` draws the boss as a disc of about 3.5 m,
      but clicks and hits count on the outline of about 40 m.
      Better than the design (the branch critic's items B1 to B4; sign-off asked): B1 (built) the
      unit definition has one `bodyShape` (`outline`, `head`) in place of two loose polygons. B2
      (not built; at #148's merge) `CombatHitbox` gives #148's `Outline` its world polygon, its
      bounds and "not walkable", so a shot stops on the body shape, not the circle. B3 (part
      built) a hit's path goes to `DamagePipeline.apply` as one object (`HitPath`); one object
      for the whole hit is not built, because it changes every caller. B4 (built) a hit says
      where it came from (`HitPath.origin`), so the bonus step needs no attacker lookup and no
      status check: a hit without a path gets no bonus. From the pre-PR critic (2026-11-27,
      sign-off asked): B5 (built) `HitPath` lives in `state/` beside `DamageSource`, so the
      `entities/` damage port uses the same type and does not copy it. B6 (built) a content rule
      (`BodyShapeRule`) checks every body shape at load (at least 3 finite corners, the head inside
      the outline), so a bad shape fails at boot, not when the boss spawns in a match. B7 (not
      built; `ponytail:` note) `EntityStore.outlineOf` builds a new body polygon on each call;
      08 §9 says profile first, so it stays until a profile shows the cost. B6 also checks (DEC-421
      critic, built) that the outline holds the whole footprint circle: the boss walks on its
      circle but hits from its outline, so a circle past the outline would stop its chase short of
      its reach. From the DEC-421 critic (2026-11-27, not built, sign-off asked): B8
      `CombatHitbox.gapTo` works out the reach gap in local space, as `isHeadShot` does, so it
      allocates nothing and the mirror rule stays in one class; one `utils/geometry` helper serves
      the same "0 inside, else the nearest edge" pattern in `EntityStore` and a scenario test. B9
      one "reach gap" query on `EntityStore`, used by every chase, so chase and hit share one rule
      (04 §3) and `PathingSystem` needs no boss case; it costs one aim computation per chaser a
      tick (profile first). B10 the reach and aim geometry (`isInReach`, `outlineOf`,
      `aimPointOf`, about 120 lines) moves out of `EntityStore` into its own `state/` class, which
      brings `EntityStore` under 300 lines; a `refactor(core)` change of its own.

- [x] **Minion strength port (PR #82, 2026-11-25): sign off `LaneProgressOf`.** Built: `combat/`
      reads lane progress through a new port, `LaneProgressOf = (laneId, team, position) => number
| null` (`MinionStrengthStep.types.ts`), which `LaneFlowFields.progress` implements and
      `DefaultSystemPipeline` injects. It keeps `combat/` from importing `map/` (core folder
      rules); DEC-280 fixes what it returns (`t` from the home gate, 0, to the enemy gate, 1). No DEC
      names the port itself (CodeRabbit, PR #82). Approve as built, or say what to change. HC-B45
      below asks whether the polyline fallback should become a second implementation of it.
  - **Answered 2026-11-26 by DEC-384** (Owner Calls page v98, with HC-B45 below): "B: accept it,
    and also build the critic's clean-up in this PR". The port is signed off as built.

- [x] **HC-B45 — Better than the design, not built, sign-off asked: minion strength depends only
      on its lane-progress port** (PR #82 critic, 2026-11-22). Today `MinionStrengthStep` knows two
      ways to measure `t`: the injected `LaneProgressOf` (the lane flow field, DEC-280) and a
      built-in fallback to the `LaneRoutes` polyline; `createDefaultDamageSteps`, `DamagePipeline`
      and the step default the port to `null`, so a composition root that forgets to inject falls
      back to the polyline without a sign. Proposal: make the polyline a `LaneProgressOf` too, let
      `DefaultSystemPipeline` compose "field, else polyline", make the parameter required, and test
      the wiring by injection instead of the `vi.mock` in `DefaultSystemPipeline.strength.test.ts`
      (the only `vi.mock` in core). No gameplay number or behaviour changes. Approve (built in its
      own PR) or drop.
  - **Answered 2026-11-26 by DEC-384** (Owner Calls page v98): "B: accept it, and also build the
    critic's clean-up in this PR". PR #82 merged before the build was pushed, so it is built in
    the follow-up PR from `refactor/lane-progress-port`: `LaneRoutes.progress`,
    `DefaultSystemPipeline.laneProgressOf` composes "field, else polyline", the port is required
    (`DamagePipeline` has no default steps), and the wiring test injects fake sources.

- [x] **HC-Q158 — An ability started on the ground, then a jump (DEC-420 (4), #123 step D,
      2026-11-30).** You said a Legend attacks in the air but casts no ability in the air. #123
      builds it: a cast in the air is refused with "Cannot cast". Some abilities have parts that
      come a moment after the press. Built as A: the ability was cast on the ground, so its later
      parts still happen while the Legend is in the air. B: a jump stops the rest of the ability.
      Today no shipped ability meets this case: only the Fury dash has a later part, and its
      wind-up stops a jump from starting. So the answer matters only for later abilities.
      Delayed steps (`delayTicks`) run through `AbilitySystem.advance` and `fireDue`, which do not
      ask `CastValidator.blockedBy` again. Keep A, or say B.
  - **Answered 2026-12-06 by DEC-465** (Owner Calls page v125, a note): "While using an ability,
    the player cannot jump until the ability is complete. This should not apply to abilities that
    result in long-term changes such as a sentinel placing their wall". Built in #123: no jump
    starts while a cast of the Legend still has steps to fire (`JumpSystem`). A placed object
    ends its cast, so it never holds the jump.

- [x] **HC-Q159 — The Fury dash in the air (DEC-420 (4), #123 step D, 2026-11-30).** The Fury
      dash is an ability that the Fury status gives (key Q, DEC-420 (7)). Built as A: in the air,
      pressing Q does nothing, and no message shows (the Fury dash has no slot on the HUD bar).
      B: pressing Q in the air ends the jump at once (the dash's wind-up holds the Legend in
      place, and your HC-Q133 answer ends a jump for that), and then the Legend dashes. The
      granted slot goes through `CastValidator` like every slot; B needs one exception for that
      slot. Keep A, or say B. (Corrected 2026-11-30, Owner Calls v119: the first text said a
      "Cannot cast" message shows. It does not.)
  - **Answered 2026-12-06 by DEC-466** (Owner Calls page v125, a note): "fury dash can be
    activated while in the air. any teleport or dash abilities can also be done while jumping."
    Built in #123: an ability with a dash step may be cast in the air (`CastValidator`), so B
    happens for the Fury dash, and Blade Runner dashes in the air and stays in the air.

- [x] **HC-Q167 — Gadgets in the air (DEC-420 (4), #123 step D critic, 2026-11-30).** You said a
      Legend attacks in the air but casts no ability in the air. #123 also refuses gadgets in the
      air. Today the only gadget is the Zealot's Weapon Swap (key Z). Built as A: in the air, the
      Zealot cannot swap weapons, and the gadget slot shows "Cannot cast". B: gadgets work in the
      air, as the basic attack does; abilities stay refused. Gadgets go through
      `CastValidator.blockedBy` like every slot; B needs one exception for the gadget slots. Keep
      A, or say B.
  - **Answered 2026-12-06 by DEC-474** (Owner Calls page v125): "B: gadgets work in the air".
    Built in #123 (`CastValidator`). The note on the same card ("gadget" to "relic") is DEC-475,
    built in its own PR after #123.

- [x] **HC-Q170 — A jump during a dash (DEC-465, #123, 2026-12-06).** A dash (Blade Runner, the
      Fury dash) moves the Legend for 0.3 s after it starts. Your DEC-465 note says no jump until
      the ability is complete. Built as A: the dash counts as complete when it starts to move the
      Legend, so a held jump key can start a jump during those 0.3 s, and the dash goes on in the
      air. B (recommended): no jump until the dash stops moving the Legend; the same rule also
      holds the jump while an enemy's knock-back moves the Legend. `JumpSystem` reads
      `Abilities.castsInProgress`; a dash's cast ends when its step fires, and the move is
      `Movement.push` forced motion. B is one more check in `JumpSystem` (`Movement.isForced`).
      Keep A, or say B.
  - **Answered 2026-12-06 by DEC-481** (Owner Calls page v127): "B: no jump until the dash stops
    moving (recommended)". Built in #123 (`JumpSystem`); a knock-back also holds the jump.

- [ ] **HC-B74 — Better than the design, not built, sign-off asked: one place removes a fallen
      wall** (#123 step D merge critic, 2026-11-30). No gameplay number or behaviour changes. When
      a tower or a wall falls, two parts of the code remove it: `MapDestructionSystem` opens the
      path grid for `ruins.fallen(id)`, and a `Simulation` listener removes it from the collision
      index by `destroyedIds`. Each part has its own rule for "what fell", and the second part
      works only because it runs after the first. Proposal: give `MapDestructionSystem` a small
      port (`remove(objectId)`) and do both in its one loop over `ruins.fallen`. Approve (built in
      its own PR after #123) or drop.

- [ ] **HC-B75 — Better than the design, not built, sign-off asked: one clock for drawing units**
      (#123 step D merge critic, 2026-11-30). No gameplay number or behaviour changes.
      `EntityDrawState` (`apps/client/src/game/views/EntityView.types.ts`) now has three clocks:
      `tick` (the snapshot tick), `frameTick` (the snapshot tick plus the part-tick, #188) and
      `time` (the previous tick plus interpolation, #98). `tick` is `Math.floor(frameTick)`.
      Proposal: keep one or two clocks and let every view read the same one, so two animations on
      one unit cannot drift apart. It is the same idea as HC-B66 (4) (DEC-458) in a different
      place, so the damage-numbers follow-up PR can do both. Approve or drop.

- [ ] **HC-B76 — Better than the design, not built, sign-off asked: a Duel removes only the
      pieces of the buildings it removes** (#123 step D merge critic, 2026-11-30). No gameplay
      number or behaviour changes. `duelArena.ts` `isKept` drops every object with `partOf` (a
      lane tower's fort walls, the Stronghold's outer walls and throne). This is right today,
      because a Duel removes all of those buildings. If a later Duel map keeps one of them, its
      walls go without a warning. Proposal: drop a piece only when its `partOf` building is one
      the Duel omits (DEC-348). Today the result is the same. Approve (built in its own PR after
      #123) or drop.

- [x] **HC-B78 — Better than the design, built, sign-off asked: one rule for a piece of a lane
      tower's fort** (#123 step D merge critic, 2026-11-30, built in `a62ea8d2`). After the merge,
      a Legend in the Stronghold's outer court got the inside-building bonus (DEC-324) on the
      palace walls; DEC-324 (3) gives it only from inside the palace. Cause: the Stronghold's outer
      walls and throne are now parts of the Stronghold (DEC-386 (1)), and
      `WorldObjectStore.buildInterior` took every part of a building as a fort wall (the merge had
      already fixed the same cause in `InteriorAttackStep.buildingOf`). Built: one named rule,
      `content/maps/isFortPiece.ts` (a part with a fort role), used by both places, so the next
      building with parts cannot cause the same bug. Test: `InteriorAttackStep.test.ts` (outer
      court 100, palace floor 125). Sign off as built, or say "check in each place" (same result
      today).
  - **Answered 2026-12-06 by DEC-467** (Owner Calls page v125): "A: sign off as built". Nothing
    more to build.

- [ ] **HC-B79 — Better than the design, not built, sign-off asked: a unit leaves a closed
      pocket on the side of its target** (#123 step D critic, 2026-11-30). DEC-436 lets a stuck
      unit that the path grid shut in a pocket head out of it first. It takes the nearest open
      cell outside the pocket, so it can leave on a side away from its target (in the test, it
      goes north while the target is east). Proposal: one search that starts from every open cell
      outside the pocket within the snap distance (cost = the distance from the unit). Then the
      unit takes the exit with the shortest way to its target, and every exit is tried, not only
      one. Approve (built in its own PR after #123) or drop.

- [ ] **HC-B80 — Better than the design, not built, sign-off asked: a target inside a closed
      pocket** (#123 step D critic, 2026-11-30). DEC-436 covers a chaser that the path grid shut
      in a pocket. It does not cover the other case: the target stands in such a pocket, and the
      chaser is outside. On the match map the chaser's search runs out of its budget before it
      covers the open ground, so it finds no way and chases straight, as before DEC-436.
      Proposal: when the chaser's search runs out of budget, also search from the target. If the
      target's ground is a small closed pocket, the chaser aims at the nearest open cell outside
      it. Approve (built in its own PR after #123) or drop.

- [ ] **HC-B68 — Better than the design, not built, sign-off asked: three tidy-ups to the
      2-level limit tests (DEC-423)** (critic on `feat/corner-camp-clear-bonus`, 2026-11-27). No
      gameplay number or behaviour changes. (a) One `Progression` method, for example
      `cappedXp(xp, maxLevels, curve)`, holds the level-limit cap; `ProgressionSystem` and both
      level-limit tests in `xpSources.test.ts` call it, so a test cannot drift from the game.
      (b) The DEC-423 test takes each camp and its mini boss from `GUARD_PLANS` instead of naming
      `corner-boss` and `corner-camp`, so a new camp is tested without a test edit. (c)
      Architecture 05 §13 (Progression) states DEC-423 as a design rule: the 2-level limit of a
      mini boss kill includes the camp clear bonus (your design text). Approve all three (built in
      one follow-up PR after the demo), name the ones you want, or drop.

- [ ] **HC-B66 — Better than the design, not built, sign-off asked: five clean-ups around the
      damage numbers** (W5, DEC-410, `feat/damage-numbers` critics, 2026-11-27). No gameplay number
      or behaviour changes. Approve each (built in its own PR) or drop it.
      (1) `Match` repeats "observe after the first snapshot, observe after each step, destroy" for
      the health bars, the damage numbers and the Legend bodies. One `DamageNumbers` collaborator,
      or a `SnapshotObserver` list, removes the repeats and makes `Match.ts` (about 342 lines)
      shorter. (2) Live settings reach a running match two ways: `MatchHost` pushes the key
      bindings on the bus `settings` event, and `Match` pulls `SettingsController.current` for the
      damage numbers. Pick one way for both. (3) Key the badge-kind map on the damage source kind,
      so a later `environment` hazard (lava, camp fire) needs one entry. (4) One frame clock:
      `Match.render` and `DamageBadgeLayer.show` each compute the frame tick; pass it in.
      (5) `SettingsController` owns the rule "Reduce motion setting OR the system's
      `prefers-reduced-motion`"; today the CSS and `matchSettingReaders` each hold it.

Each item below lists only what your 2026-10-09 answer left open, with your answer kept under it.
Reply inline (`Decision: …`).

- [x] **HC-Q48 — Accept ADR 0026, the ability framework's build decisions
      (`feat/ability-framework`, 2026-11-13).** `docs/decisions/0026-ability-framework.md`
      (proposed) records seven decisions
      the framework PR took beyond or against architecture 05, 04 and 10: (1) kits from a class
      pool, with an optional kit per Legend read through `RosterSlot.specId`, which amends ADR 0018
      point 2 ("nothing in the simulation or in a running match reads it"); (2) one
      `CastValidator` for the cast handler, `AbilitySystem`, the HUD snapshot and the bots; (3) an
      ability with no effects is `unavailable`, and a missing strategy stops the boot; (4) forced
      motion instead of impulses for dashes and knock-backs; (5) aether regeneration in its own
      system, with exact amounts; (6) where the two new systems run in the tick; (7) area shapes
      behind a registry, shared with the aim overlay. The code is built on the branch. Accept, or
      name the decisions to change. On acceptance, ADR 0018's Status line gets "amended by 0026".
  - Answered 2026-11-16 (DEC-263): "Accept all seven" (A1a). Done on `feat/ability-framework`:
    ADR 0026 accepted; ADR 0018's Status line names the amendment.
- [x] **HC-B5 — Better than the design, for sign-off: five parts of the ability framework
      (`feat/ability-framework`, 2026-11-13) — sign-off per item.** All five are built.
      (1) **Aether regeneration is its own system.** Design (05 §6): `AbilitySystem` adds
      `aetherRegenPerTick`, a field on `Abilities`. Built: `AetherRegenSystem` refills every
      `Aether` pool right after `AbilitySystem` (ADR 0026 decisions 5 and 6). Better: each class
      has one reason to change, and the rate is computed from the maximum and base aether every
      tick, so it cannot go stale after a level-up or an aura change.
      (2) **A `SlotReadiness` port.** Design (05 §6, §15): `AbilityRuntime.canCast` decides, and
      the snapshot's `isReady` has no stated source. Built: `abilities/CastValidator` is the one
      rule and implements `state/SlotReadiness.types.ts` itself (since HC-B6 (4); first built with
      an adapter, `abilities/CastReadiness`), and `Simulation` gives it to the snapshot and the
      bots (ADR 0026 decision 2). Better: the HUD, the bots, the
      handler and `AbilitySystem` judge a cast by one rule, and the folder import rules hold.
      (3) **Forced motion instead of impulses.** Design (10 §2, 05 §3): every push is an impulse,
      velocity change `J / mass`. Built: `Movement.push` spreads a displacement over a number of
      ticks; a knock-back's distance shrinks with the target's mass, and knock-backs in one tick
      add up (DEC-208; ADR 0026 decision 4). Better: `Movement` re-points its velocity every tick,
      so an impulse would be gone a tick later; a push gives each knock-back an exact distance
      that content tunes.
      (4) **A kit per Legend, read through `specId`.** Design (04 §5, 05 §2): a fixed
      `abilityIds` and `ultimateId` per class; ADR 0018 point 2: the simulation does not read the
      Legend pick. Built: `abilityPool` and `defaultKit` per class, an optional `kit` per Legend
      spec, and `RosterSlot.specId` (DEC-198; ADR 0026 decision 1). Better: DEC-198's "each Legend
      has its own default kit" needs no code per Legend, and a custom loadout later picks from the
      same pool.
      (5) **`HudBlockReason` is core's type.** Before: the client restated 05 §6's reasons in
      `bridge/hud.types.ts` "until core exports it". Built: `HudBlockReason` is core's
      `AbilityRejectReason`, exported from `@eternalus/core`. Better: one list; a new reason (here
      `unavailable`) reaches the HUD with no client edit.
      Where DEC-198, DEC-201 or DEC-208 require it, 04 §5, 05 §2, §3, §6, §7 and 10 §2 already
      say this (each change cites its ruling). Approve all, approve some, or say no; a "no" reworks the
      code and those lines.
  - Answered 2026-11-16 (DEC-263): "Approve all five" (A2a). All five are built on
    `feat/ability-framework`; the design text already says them.
- [x] **HC-B6 — Better than the design, for sign-off: seven more parts of the ability framework,
      from critic round 1 (`feat/ability-framework`, 2026-11-14) — sign-off per item.** All seven
      are built, under your 2026-11-09 rule "pick the best architectural outcome, build it now".
      (1) **A dash stops where walking stops.** First built: the dash was clamped on the 5 m nav
      grid, so a Blade Runner cast beside a wall moved 0 m and still cost aether. Built now:
      `dashReach` uses the radius-aware sweep of `physics/CollisionResolver` through a
      `CollisionQuery` port on `MatchWorld` (ADR 0026 decision 4). The cast and the aim overlay
      use the same function. Critic round 2 (2026-11-14) built three more parts of it: the
      map-bounds rule lives once, inside the resolver (`move` keeps a unit inside the map,
      `reach` cuts a dash at its edge); the `CollisionQuery` port moved from `MatchWorld` to
      `GameState`, beside `space` and `paths`, so `MatchWorld` is map data again; and one
      `CollisionResolver` per match is injected into both `CollisionSystem` and that port, on the
      one index a destroyed object leaves at once (a dash cast the tick after an object breaks
      now goes through, as walking does).
      (2) **A `DashReach` port for the client.** `MatchDeps.dashReach` replaces `dashReach` on the
      `MatchSimulation` pick; the Duel's stub is gone, and the overlay view gets a finished target
      and never calls the simulation.
      (3) **One `Aim` type.** `components/AbilitySlotRuntime.types.ts` holds it and `commands/`
      re-exports it; `CastAim` is deleted, so `state/` no longer imports `commands/`. The
      `commands/` row of `packages/core/AGENTS.md` now names the types of `content/` and
      `components/` it re-exports (critic round 2).
      (4) **One `CastValidator` per match, and it is the `SlotReadiness` port.** The `CastCheck`
      port and `abilities/CastReadiness` are deleted (ADR 0026 decision 2 is rewritten to this). A
      slot's HUD state is judged with no aim (`slotBlockedBy`), not with an invented one.
      (5) **One kit rule.** `kitOf` ("the spec's kit, else the class default") is one core content
      function; `Legend` and the client's kit rows both use it. Legend specs reach `Legend`
      through an injected source, as weapons do.
      (6) **Strategies validate and describe themselves.** Each effect and shape strategy has
      `validate(spec)` and `describe(spec)`; the registry runs them at boot. `loadAbilities` and
      `loadDisplayContent` know no effect or shape kind (05 §3 put `validate` on the strategy; it
      takes no `content` argument, a strategy gets content in its constructor).
      (7) **Ability areas hit buildings by their footprints,** with the geometry basic attacks
      use, not a 0.5 m circle at the centre (DEC-209 (1) now holds for houses, forts and towers).
      Approve all, approve some, or say no; a "no" reworks the code.
  - Answered 2026-11-16 (DEC-263): "Approve all seven" (A3a). All seven are built on
    `feat/ability-framework`; the two `packages/core/AGENTS.md` rows are approved too (A4a).
  - Correction 2026-11-19 (critic on the phase/3 merge of #126, #121, #120, #119): (7) holds for
    the destructible map objects that are entities of their own (`WorldObjectStore`), not for
    towers. A tower owns its fort's map object and has only a structure `Footprint`, so an ability
    area hits it by its collider circle. The question is HC-Q64.
- [x] **HC-B7 — Better than the design, for sign-off: four parts of the ultimate meter
      (`feat/vanguard-kit`, 2026-11-16; DEC-272, DEC-273) — sign-off per item.** All four are
      built, under your 2026-11-09 rule "pick the best architectural outcome, build it now";
      architecture 05 §18 ("Ultimate meter") describes them. The design text of 05 §6, §13 and
      §16 is not changed.
      (1) **The meter's numbers are one record, not a list of rules.** 05 §6 sketches
      `UltimateChargeRule`, a union of `{ on, gain }` rules. Built: one typed record,
      `content/progression/ultimateCharge.ts` (Legend kill, assist, a mob kill per weight class,
      structure damage per 1%, checkpoint, death loss, full meter). Better: each source has one
      named, typed number; the compiler finds a missing one; no code looks a rule up by `on`.
      A new source adds one field and one listener either way.
      (2) **A helper class owned by `ProgressionSystem`.** The meter lives in
      `systems/UltimateCharge.ts`, which `ProgressionSystem` builds and calls after the XP
      (`pay`), as `HealingZones` and `GuardRoster` are helpers of their systems. Better:
      `ProgressionSystem` stays the only writer of `charge` (05 §6) and stays short; the meter's
      rules test alone.
      (3) **Scoring announces assists; the meter does not count them again.** 05 §13 has
      `ProgressionSystem` read `damage-applied` for an assist window. Built: `LegendDeathRule`
      emits a new event, `assist-earned { legendId, victimId }`, for each assist it awards (DEC-79),
      and the meter pays that. Better: one assist rule (DRY); the score table and the meter cannot
      disagree on who assisted. The same edit uses the real event name `checkpoint-reached`
      (05 §13 says `checkpoint-cleared`). Cost: the Legend death rule now gets the event bus and
      has a second role, which 12 §5 does not plan; 12 §13's implementation status records it.
      (4) **The invariant's ledger lives in the match state.** `ultimate-never-fills-passively`
      (05 §16) must compare each meter with its announced changes, but an invariant's `check`
      only reads the state. Built: `state/ChargeLedger` (`GameState.charges`) keeps the charge
      last announced for each entity (from `ultimate-charged` and the ultimate's cast), as
      `AllyDamageTally` keeps ally damage. Better: the invariant stays pure, and the ledger is
      not hashed (it repeats `charge`).
      Approve all, approve some, or say no; a "no" reworks the code.
  - Answered 2026-11-20 (DEC-283): "Approve all four". All four are built on `feat/vanguard-kit`;
    05 §18 says them.
- [x] **HC-B8 — Better than the design, for sign-off: four parts of Fury, and two notes
      (`feat/vanguard-kit`, 2026-11-16; DEC-270, DEC-271) — sign-off per item.** All six are
      built, under your 2026-11-09 rule "pick the best architectural outcome, build it now";
      architecture 05 §18 ("Fury") describes them. The design text of 05 §3, §6, §8 and §15 is not
      changed.
      (1) **A status can carry on-hit steps.** 05 §8 has no on-hit field; 05 §10 plans `onHit`
      for weapons only. Built: a status's optional `onHit` (effect steps, as an ability's), run
      by one class, `abilities/HitEffects`, which the attack strategy calls where each basic
      attack lands (as 05 §10 plans for a weapon's `onHit`), and a new shape `hit`
      (the struck body only, pushed away from the attacker). Better: Fury's knock-back is the
      shipped `knockback` effect unchanged (mass rule, stagger); no Fury code in `CombatSystem`;
      a weapon's `onHit` can use the same class.
      (2) **A status can grant an ability, in its own slot.** 05 §10 plans weapons that grant
      statuses, not statuses that grant actions. Built: an eighth bar slot, `granted` (Space),
      and a slot kind of the same name. The `fury` status fills the slot with `fury-dash` while
      it lasts. When it ends, the slot takes the ability of another active status that grants
      one, or is empty; an invariant, `granted-slot-matches-status`, checks each tick that the
      slot and the statuses agree. Outside Fury the slot is empty, so a cast is refused
      as `empty-slot` and no new restriction is needed; the 1 s between dashes is the slot's
      cooldown, which ends when the slot changes. Better: the dash is an ordinary ability (cost,
      cooldown, checks, bots) and not special Fury code; the next ability a status grants is
      content only.
      (3) **A `buff` step has no area yet (an interim, for your information; no sign-off
      needed).** 05 §3 lists `shape` for `buff`. Built: a buff goes on the caster only. This is
      not better than the design: Imbue's Support variety buffs allies within 6 m
      (`balancing.md`), so the ally shape joins with Imbue in the Magus PR (DEC-196). Every buff
      built before then is on self.
      (4) **A new targeting kind, `heading`.** Built: `fury-dash` aims itself, one metre the way
      the Legend moves, or the way it faces when it stands still (DEC-270); the pointer is
      ignored. Each targeting kind (`self`, `directional`, `heading`) is now a strategy in
      `abilities/targeting/`, which the registry binds to each ability, so no code branches on
      the kind (architecture rule 12). Better: the rule is in one place in core, so bots and
      players dash alike, and the next targeting kind is one class plus one registry line.
      (5) **The granted ability is in the state hash (for your information; no sign-off
      needed).** Built: `StateHasher` hashes the ability a slot holds when it differs from the
      one the slot was built with, as architecture 03 §9 asks. This follows the design.
      (6) **The `abilities/` folder holds targeting strategies too.** `packages/core/AGENTS.md`
      describes `abilities/` as "effect, restriction and shape strategies"; the new
      `abilities/targeting/` folder needs "targeting" added to that row. A change to an AGENTS
      row needs your sign-off (DEC-263 (4)); the row is not changed yet.
      Approve all, approve some, or say no; a "no" reworks the code.
  - Answered 2026-11-20 (DEC-283): "Approve all four, with the AGENTS row". (1), (2) and (4) are
    built on `feat/vanguard-kit`; (6): the `abilities/` row of `packages/core/AGENTS.md` names
    targeting strategies.
- [x] **HC-Q61 — Three Fury questions the documents do not answer (`feat/vanguard-kit`,
      2026-11-16; DEC-270, DEC-271).** Each is built one way now, so nothing waits on the answer.
      (1) **How long does Fury's dash take?** Built: 0.3 s (`content/abilities/furyDash.ts`,
      `TUNE`), Blade Runner's time. Fury's row in `balancing.md` gives no time, and the game doc
      says "Press [button] to dash instantly in any direction". Keep 0.3 s, make it instant (one
      tick), or another time?
      (2) **Does Fury's damage × 1.5 also raise ability damage?** Built: yes. Fury raises the
      Legend's `damageDealt`, which scales all its damage, abilities included; the knock-back
      comes with basic attacks only. The game doc says "Attacks do Nx damage during Fury and apply
      knock-back". Keep (all damage), or basic attacks only?
      (3) **Should the HUD show that Space dashes during Fury?** Built: no. The HUD has no slot
      for the dash (as for the default action); the controls screen lists Space as "Fury dash".
      Add a prompt while Fury lasts, or leave it?
  - Answered 2026-11-20 (DEC-283): (1) "Keep 0.3 s (built)" with a note, settled on the notes page
    as "0.3 s wind-up, then the dash as built", built "Now, in PR 2a, before the freeze": the
    Legend stands still 0.3 s while orange rings close in, then dashes 3 m in 0.3 s. (2) "All
    damage (built)". (3) "Add a prompt while Fury lasts": the HUD shows the bound key and the
    granted ability's name while the `granted` slot holds one.
- [x] **HC-Q62 — How does the client know a cast needs no pointer? (`feat/vanguard-kit`,
      2026-11-16; critic rounds 1 and 2).** (1) Built (B1): the client decides by the slot. A
      press of Space (the `granted` slot) casts at once in both cast modes with the latest pointer
      point, which core ignores (`fury-dash` aims by the Legend's heading). Before the pointer has
      had any world point (the match just started, the pointer never on the canvas), Space queues
      nothing. Option B2, not built: add the targeting kind to `AbilityDisplay` (a public API
      change), so the client decides "needs a pointer" by kind; a future granted ability that
      does need a pointer, or a kit ability that does not (a `self` cast), would then behave
      correctly with no client change. Option B3, not built, **recommended** (round 2): each
      ability's targeting states `usesAim` (false for the heading-aimed dash), published per slot
      in `AbilityDisplay` (also a public API change). The client casts at once when the ability
      does not use the aim, with no slot or kind check, and needs no pointer point. B3 gives the
      client only the one fact it needs, where B2 gives it the whole kind. What `usesAim` decides
      depends on your answer to (2). Keep B1, or build B2 or B3 in this PR?
      (2) **In aim-then-click, does Space show the dash's range overlay first?** Built: no. Space
      dashes at once in both modes (DEC-270: "Space; the direction comes from WASD"). DEC-209 (3)
      says aim-then-click "still shows the range overlay on self-targeted abilities", and the
      reviewer reads that as covering the dash too. If yes, the dash waits for a click in
      aim-then-click, and `usesAim` (B3) only decides what quick cast does with no pointer point.
      Dash at once in both modes (built), or overlay first in aim-then-click?
  - Answered 2026-11-20 (DEC-283): (1) "Publish usesAim per slot" (B3): each targeting strategy
    states `usesAim`, published per slot in `AbilityDisplay`; the client casts at once when it is
    false. (2) "Dash at once in both modes (built)".
- [ ] **HC-Q54 — Derive each class's ability pool from the abilities' `classId`?
      (`feat/ability-framework`; changes DEC-198's shape, not built).** Today `abilityPool` on
      the class lists every ability, and each ability also names its `classId`: two sources, and
      no rule checks that the pool is complete. Deriving the pool removes `abilityPool`,
      `KitInPoolRule` and its test (about 45 lines); an extra approved ability (DEC-11) then joins
      a pool by content alone. Derive it, or keep the explicit list?
- [ ] **HC-Q55 — What does a Duel show for abilities? (`feat/ability-framework`, critic finding
      C6, not changed).** A Duel casts no abilities, but the seat on the snapshot's player team
      still sees its ability slots as ready; the other seat sees none
      (`GameState.snapshot` fills `player` for one Legend only). Hiding `player` in a Duel also
      hides that seat's aether and level data. Options: hide the ability bar in a Duel; send
      `player` per seat once Duels cast abilities; or leave it until then. **Added 2026-11-16
      (critic on the phase/3 merge, which met #102's round reset):** when Duels cast, the round
      reset (`DuelRoundSystem`) must also apply FR-117 (every non-ultimate ability ready; the
      ultimate waits on your answer to plan §9 question 36) and decide aether and shields. It now
      ends a dash or knock-back under way (built, with a test). Better-than-design idea from the
      critic: a list of reset steps (like the scoring rules) instead of one hand-written reset, so
      a new component joins the reset without editing `DuelRoundSystem`. Say whether to build it
      with Duel casting. **Added 2026-11-26 (`feat/vanguard-kit`, #136, critic finding D380-2):**
      Duels cast now, so the reset applies FR-117 as written ("reset to fully cooled down upon
      death"): after a round, the Legend that died has every ability but its ultimate ready. The
      Legend that survived keeps its cooldowns, and both keep their ultimate meters (DEC-295 (1)).
      HC-B52 (1) asks if the survivor's abilities must also be ready (answered 2026-11-27,
      DEC-411 (1): both Legends). Aether, shields and the
      ability bar stay open.
- [ ] **HC-Q56 — Four ideas from critic round 2 and one from round 3, not built: your call
      (`feat/ability-framework`, 2026-11-14).** (1) **Name and home of the display loader.**
      `abilities/loadShippedDisplayContent` is exported as `loadDisplayContent` and wraps
      `content/loadDisplayContent`: two functions with one public name, and `abilities/` holds a
      loader that also checks Legends, specs and the bot roster. The reviewer proposes a
      composition file beside `Simulation.ts` and a distinct inner name. (2) **One `sources`
      object for `EntityFactory`,** which now has five positional parameters. (3) **Drop the
      generic loader types** (`AuthoredAbilityWith`, `AbilityDefinitionWith`, the `loadAbilities`
      overloads, about 25 lines): they exist so the Fake Bolt litmus can load an unlisted effect
      kind with full types; one cast in that test would replace them. (4) **Merge `slotBlockedBy`
      into `blockedBy` with an aim that can be null** (about 12 lines). `CastValidator.blockedBy`
      already takes a null aim; only the `SlotReadiness` port keeps two methods. The session kept
      (3) and (4) as built: (3) is what the litmus proves, and (4) keeps the HUD check apart from
      the cast check. (5) **One subscriber for "a map object is retired"** (critic round 3):
      `Simulation` (marks the object destroyed and takes it out of the collision index) and
      `DefaultSystemPipeline` both listen to `entity-removed` for map objects; one owner of that
      reaction would keep the two from drifting apart. Say which to build.
- [ ] **HC-Q49 — Five tuning values the ability framework uses until you set them (`TUNE`,
      `feat/ability-framework`).** (1) Blade Runner's path width: 1.5 m, the 05 §4 sketch value
      (`content/abilities/bladeRunner.ts`). (2) Blade Runner's end-stun radius: 1.5 m, the same
      sketch value and file. (3) The aura radius for the aether refill: 12 m, `balancing.md`
      "Auras" (`content/abilities/aetherRegen.ts`). (4) Knock-back: travel time 0.25 s, base mass
      1 (the Vanguard's mass), and the formula distance × base mass / max(base mass, target mass)
      (`content/abilities/knockback.ts`); DEC-208 (1) says only that a heavier target moves less.
      With these, a Sentinel (mass 6) moves a sixth of the distance and a Magus (mass 2) half.
      (5) How the refill grows with capacity (DEC-201 (3), "Proceed, mark TUNE"): in the same
      ratio as the maximum aether, so a full refill takes the same time at every level. Keep each
      value, or give yours.
- [ ] **HC-Q50 — Does a right click also cancel an aimed ability? (`feat/ability-framework`).** In
      aim-then-click mode, Esc cancels a selected ability and does not open the pause menu
      (DEC-200, DEC-209 (3)). The branch builds Esc only. Keep Esc only, or add the right mouse
      button as a second way to cancel.
- [ ] **HC-Q51 — Review the kit ability descriptions (`feat/ability-framework`; DEC-199).** The
      Legend panels and View Details now show each kit ability's description from content
      (`packages/core/src/content/abilities/<id>.ts`). Blade Runner, Slam and Shockwave quote the
      game doc's Abilities table. The other nine texts were written in the session and name no
      source; the build plan lists Veil, Fury, Rip & Tear, Berserk, Imbue and Death Ray for your
      review first. Rip & Tear's text now follows DEC-204 and DEC-206 (corrected on this branch,
      `8d230e9a`): enemies under 30% health are knocked back, those at 10% or less die, and
      survivors get Fear. Give the texts you want, or approve them.
- [ ] **HC-Q52 — The Legend specs' `detailNames` ability rows are now unused
      (`feat/ability-framework`).** The kit rows come from the abilities' content (DEC-199), so the
      client no longer reads a spec's `detailNames` (`ultimate`, `ability-1` to `ability-3`). No
      content rule checks them: only the TypeScript type and `legendSpecCatalogue.test.ts` hold
      them (corrected 2026-11-14; this item first said "core still validates them"). The class
      `detailNames` rows are still read. Removing the spec rows (about 28 lines) also removes the
      Oracle names "Severed Accord" and "Unison Ward" (DEC-103), which are in no other content
      file. Remove the spec rows, move those two names into ability content first, or keep the
      rows for another use?
- [ ] **HC-Q53 — Seven readings the framework session took, for you to confirm
      (`feat/ability-framework`; none blocks the PR).** (1) An airborne target can still be
      pushed: DEC-208's stacking is kept over `more-abilities.md` §7, whose `knockup` row says an
      airborne unit cannot "be pushed further". (2) Blade Runner knocks back along the whole path
      (sideways off the dash line) and stuns only at the end (game doc: "knocks back enemies in
      your way and stuns anyone at the end of your path"). (3) A dash's end steps run at cast, at
      the point where the dash will stop, while the caster is still on the way (0.3 s). (4) The
      structure multiplier applies to every target that is not a unit: structures, obstacles and
      map objects (DEC-209 (1)). (5) Ability potency grows linearly:
      amount × (1 + 0.04 × (level − 1)) (`balancing.md`, +4% per level). (6) Inside several allied auras a Legend gets the
      largest refill bonus; bonuses never add up. (7) The default cast mode is quick cast. Keep
      each, or say which to change.
- [ ] **HC-S12 — Scheduled: follow-ups of the ability framework (`feat/ability-framework`,
      2026-11-13).** Already scheduled by your rulings: (a) the ultimate meter, with Fury, in the
      Vanguard PR (DEC-202; phase-4 sprint 4.3); (b) situational bot casting in its own follow-up
      PR: a heal when the bot or nearby allies have low health, a courage ability on first entering
      combat, an execute when an enemy is in range (DEC-205); (c) a page of proposed numbers for the
      seven abilities with no price in `balancing.md`, before they ship (DEC-197); (d) boss masses
      with the boss content (DEC-208 (2)). Not scheduled yet, approve a PR for each or drop it:
      (e) status `onExpire`, which the 0.2 s landing stagger after a knock-up and `control-immune`
      after hard control need (`more-abilities.md` §7; 05 §8); (f) icons for the kit abilities,
      which have none, and new Oracle icons (its Legend panel still shows the old preview icons
      beside the new kit names); (g) the aether cost on the HUD bar (the snapshot carries it); (h)
      a check in the browser of the Legend panels, whose ability bands changed size.
      **Added 2026-11-19 (critic on the phase/3 merge of #99), to (d):** the boss content is now
      here without its weight. `content/mobs/capturePointBoss.ts` has `mass: 3.125` ("as the heavy
      minion"), so a Slam moves the capture point boss about 0.96 m and a Sentinel (mass 6,
      `content/legends/sentinel.ts`) 0.5 m: the mini-boss is lighter than the class DEC-208 (2)
      says it matches. Your "10-12" is on another scale than this repo's (Warrior 1, Sentinel 6).
      Set the mini-boss mass to the Sentinel's (6), to 10-12 on this scale, or to another value?
      The merge does not change it: it is a game-design number, in Aryan Walanj's boss content.
  - Answered 2026-11-20 (DEC-284): (d) "The Sentinel's mass: 6", with the note "middle boss is
    heavier. 10-12. Outer bosses are comparable to Sentinels.", settled on the notes page as "Yes:
    the outer boss gets the Sentinel's mass (6)". The capture point boss gets mass 6 in a
    follow-up PR after the freeze; the middle boss gets its mass in the PR that builds it. (e) to
    (h): "Schedule all four after the freeze", one small PR each or one PR for (f) to (h); the
    `control-immune` part of (e) shipped (94e3c0f1), the 0.2 s landing stagger is still to build.
    Every part of this item is now scheduled (phase 4 plan, sprint 4.2 status of 2026-11-20); it
    stays open until the PRs are built.

- [x] **HC-Q63 — What may `guard-within-leash` allow after a knock-back?
      (`feat/ability-framework`, 2026-11-19; critic on the phase/3 merge, finding 2; reasoning,
      not reproduced).** The invariant (`diagnostics/invariants/GuardWithinLeashInvariant.ts`;
      architecture 15 §3, 18 §7) allows a guard its leash plus `leashTolerance` (5.5 m,
      `content/structures/guardPlans.ts`): one decision's walk plus its farthest stance (DEC-144,
      DEC-181 (H2)), with about 0.06 m of margin for the capture point boss. Forced motion is not
      in that sum. Slam pushes a light guard (mass 0.5, at or under the base mass 1) 3 m and
      Shockwave 2.5 m, and knock-backs on one target in the same tick add up (DEC-208 (3)), so a
      push can move a guard near its limit past it. The match then logs an ERROR (release setting) or throws (test setting,
      `InvariantRunner.constants.ts`). No test or golden replay reaches it today. The gap came with
      the ability framework's knock-back; #99 adds zone guards to it. A larger fixed tolerance does
      not close it, because pushes add up and chain. Options: (A) **recommended:** the guard's post
      keeps how far a push left it past its limit, and the invariant allows that extra distance
      until the guard is back inside (the extra can only shrink as the guard walks home); (B) the
      invariant skips a guard while a push moves it and while it walks home (diagnostics would
      need the controller's state); (C) leave it, and accept false errors after pushes. Doc 18 is
      SamarjitBhogal's. A, B or C? A or B is a follow-up PR (this track takes no new work before
      the freeze).
  - Note 2026-11-19 (`feat/vanguard-kit`, merge critic on the framework merge, finding S2;
    reasoning, not reproduced): Fury makes this gap part of normal play. Its knock-back
    (`content/status-effects/fury.ts`, 1 m at base mass) lands on every basic hit, three hits a
    second for 8 s: 1 m on a light guard, 0.32 m on the capture point boss (mass 3.125), whose
    margin is about 0.06 m. A Vanguard hitting a guard from its home side can push it past its
    leash plus tolerance. With Fury, option C means errors in ordinary matches, not rare ones.
  - Answered 2026-11-20 (DEC-284): (A) "The post keeps the extra distance". Not built; a
    follow-up PR after the freeze.
- [x] **HC-Q64 — Should an ability area hit a structure by its outline, as a basic attack does?
      (`feat/ability-framework`, 2026-11-19; critic on the phase/3 merge of #126, #121, #120,
      #119, finding S1; not built).** A basic attack measures reach to the target's outline: its
      map object's footprints, else its structure `Footprint` (a lane tower's fort and the
      Stronghold's palace, DEC-185; a gate's outline since #119, DEC-217 (17);
      `EntityStore.outlineOf`). An ability area (`abilities/TargetQuery`) uses only map-object
      footprints, and the collider circle for every other body (a gate structure's is 3 m). So a
      melee Legend at a gate's far corner reaches the gate structure with a basic attack, but a
      Slam (4 m) cast from the same point does not hit it. Towers and the Stronghold are the same
      since the framework was built (see the HC-B6 correction). The code change is one line
      (`TargetQuery` reads `outlineOf`), but it changes damage: by DEC-217 (13) "the Stronghold
      palace and the gates keep their own health", so one area cast would then hit the map object
      and the structure. Options: (A) areas use the outline, and one cast may damage both (the
      critic's better-than-design idea: one outline rule for reach, chase and areas); (B) areas
      use the outline, but a cast damages one of the two (say which); (C) keep it as built. With A
      or B, `EntityStore.isInReach` and `utils/circlePolygon.doesDiscReachPolygon` (the same rule
      in two places today) can also become one function (the critic's second idea). A or B is a
      follow-up PR (this track takes no new work before the freeze).
  - Answered 2026-11-20 (DEC-284): (A) "Outline; one cast may damage both". Not built; a
    follow-up PR after the freeze, which can also make `isInReach` and `doesDiscReachPolygon` one
    function.
- [x] **HC-Q65 — What does killing the capture point boss give the killer's ultimate meter?
      (`feat/vanguard-kit`, 2026-11-19; merge critic on the framework merge, finding S1).** The
      merge brought the capture point boss (#99) to the meter. Built: damage to it pays 1 point
      for each 1% of its health (DEC-272 "Boss damage (1 for each 1%) comes with the bosses";
      balancing.md's boss table names the MiniBoss and the Greater Boss), so one Legend that
      deals all of its health fills a full meter. Its kill also pays 1 point, because it is a
      heavy mob and DEC-273 pays a mob kill by weight class. No document prices a boss kill.
      Options: (A) keep the 1 point (built); (B) a boss kill pays nothing, and the boss pays by
      damage only, as a structure does; (C) a boss kill pays its own number (say it). A, B or C?
      B or C is one content line and a test.
  - Answered 2026-11-20 (DEC-283): "Keep 1 point (built)" with the note "killing a boss fills your
    ultimate meter", settled on the notes page as "Yes: the last hit fills the killer's meter".
    Built on `feat/vanguard-kit`: `UltimateChargeDefinition.bossKill` (the capture point boss
    100, `TUNE`), cause `boss-kill`; a heavy lane minion still pays its weight class.
- [x] **HC-B12 — Better than the design, for sign-off: one "is a boss" marker
      (`feat/vanguard-kit`, 2026-11-19; merge critic on the framework merge, idea BTD1; not
      built).** Four lists now name the bosses by mob id: `XP_SOURCES.teamKills` (team-wide XP,
      DEC-237), `BOSS_MINION_DAMAGE_TAKEN` (`content/mobs/minionModifiers.ts`),
      `ZONE_LOCKING_MOBS` (`content/zones/zoneLocks.ts`) and the meter's `bossDamagePerPercent`
      (HC-Q65). A new boss must be added to each, and nothing checks that it is. Better: one boss
      record on the mob's definition (its team XP, minion damage share, zone lock and meter rate),
      or the planned `MiniBoss` and `GreaterBoss` classes (Phase 3 sprint 3.6), which all four
      read. It changes #99's content and the base branch, so it is a follow-up PR, not this one.
      Approve for a follow-up, or keep the lists?
  - Answered 2026-11-20 (DEC-283): "Approve, as a follow-up PR". Not built; one boss record that
    all four lists read, in a follow-up PR.
  - Note 2026-11-20 (PR 2a critic round 4): the meter's `bossKill` (DEC-283 (1)) is a fifth list
    by mob id; the follow-up reads it too. Scheduled with the `Boss` item of Phase 3 sprint 3.6.
  - Note 2026-11-26 (#136 merge critic M136-2): the corner boss from #123 is in
    `XP_SOURCES.teamKills` but in no meter list; HC-Q121 asks whether its kill fills the meter.
    The boss record of this follow-up then holds its meter rates too.
  - Note 2026-11-27 (DEC-412): the corner boss is now in `bossKill` and `bossDamagePerPercent`;
    the boss record takes both lists.
- [ ] **HC-Q66 — Fury's dash wind-up: five readings your answer did not settle
      (`feat/vanguard-kit`, 2026-11-20; DEC-283 (5)).** Built one way and tested; nothing waits on
      the answer. You picked "The Legend stands still 0.3 s while the rings close in, then dashes
      the 3 m in 0.3 s." Built: (1) the dash's way is fixed when Space is pressed (WASD after the
      press does not steer it); (2) "stands still" stops walking only: the Vanguard can still
      attack and cast during the wind-up, and a push (a knock-back) still moves it, so the dash
      starts from where it then stands; (3) Fury ending during the wind-up does not cancel the
      dash; (4) a stun during the wind-up does not cancel it either (no ability can be interrupted
      yet); (5) the 1 s between dashes counts from the press, not from the end of the dash. A death
      or a Duel round reset drops the waiting dash. Keep all five, or name the ones to change?
- [ ] **HC-B14 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: six parts of the Fury wind-up build (`feat/vanguard-kit`, 2026-11-20; critic round 4
      on PR 2a, S4 and S1; its re-check, R1 and R2).** Nothing waits on the answer; each part is
      built and tested.
      (a) **The wind-up is a status plus a delayed step, not `castTicks`.** 05 §2 plans `castTicks`
      ("wind-up before the first step"). Fury's dash instead puts a `fury-windup` status
      (`cannot-move`) on the Legend with a `buff` step and delays the `dash` step by the same
      0.3 s (one number, `FURY_WINDUP_SECONDS` in `content/abilities/furyDash.ts`). Stand-still
      reuses `cannot-move`, and the status is already hashed and snapshotted. Once `castTicks` is
      built there are two ways to wind up: keep `castTicks` in §2, or drop it for this pattern?
      (b) **A waiting cast is plain data.** 05 §4 and §7 keep a live `CastInstance`; the build keeps
      `CastInProgress` (ability id, slot, aim, origin, caster level, cast tick, next step) on the
      caster's `Abilities`, so it is hashed and leaves the match with the caster, and state holds
      no strategies. `AbilitySystem` builds a `CastInstance` only on a tick a step is due.
      (c) **Delays may not decrease along an ability's step list** (a load rule), so list order is
      time order and one index (`nextStep`) is the whole wait state.
      (d) **`EntitySnapshot.statuses` in place of 03 §5's `statusIds`:** each active status's id,
      `ticksActive` and `ticksLeft` (`null` for an entity without `StatusEffects`, DEC-17), because
      the closing rings need the time. 03 §5 now shows it.
      (e) **`DisplayContent.statuses`** (each status's id and display name) is published by
      `loadDisplayContent()`, and the client refuses at boot a status it draws that core does not
      have (ADR 0023: a missed rename fails the checks). A public API addition; HC-Q51's texts can
      use the names.
      (f) **A status-cue registry in the client.** 08 §8 had `EntityLayer` draw `WindupRingsView`
      itself. The build adds `StatusCueRegistry` (status id → `StatusCueView`, filled in
      `game/views/defaultStatusCueRegistry.ts`): `EntityLayer` draws, for each status an entity
      has, the cue registered for it, and `main.tsx` passes the registry's `statusIds` to the boot
      check of (e), so `game/content/` imports no view (02 §3). The next cue is one view and one
      line. 02 §9 and 08 §8 now name it; they revert with the code if you reject (f).
      Also noted, acceptable: only an ability's top-level steps may wait (05 §3 says every spec
      may); no content needs nested delays, and the `Delayed<Step>` type refuses them.
      Keep all six, or name the ones to change?
- [x] **HC-B52 — Three findings from the PR #136 critics after DEC-380: two built, one planned
      (`feat/vanguard-kit`, 2026-11-26; DEC-380 critic D380-2 and D380-9, merge critic M136-5).**
      (1) **After a Duel round, only the Legend that died gets its abilities back (built).**
      FR-117: abilities other than the ultimate "reset to fully cooled down upon death".
      `DuelRoundSystem` now does this for each fallen seat. The survivor keeps its cooldowns, and
      both keep their ultimate meters (DEC-295 (1)). Keep it, or give both Legends their
      abilities back at each round (HC-Q55 has the same note)?
      (2) **One record for the Duel's level and meter rules (built, better than the design).**
      `DUEL_RULES.progression` (`DuelProgressionRules`) holds the max-level start and the
      ultimate's start share, and `ProgressionSystem` reads it as `ProgressionContent.duel`. A
      new Duel progression rule is one more field there: `feat/legend-level-damage` adds
      `hasMatchXp` to it when it merges. 05 §13 and the doc 12 Duel note now name it. Keep it,
      or undo it? Added 2026-11-26 (critic r3 R3-4, better than the design, not built): the
      slice can be made mode-neutral (`ProgressionContent.modeRules`, a `ModeProgressionRules`
      type in `content/progression/`), so a later mode with a start share does not fill a field
      named `duel`. Planned in the branch that merges second and adds `hasMatchXp` (it changes the
      slice anyway and has its own critic); #136 has had its three critic rounds.
      (3) **A Legend's statuses end when it dies (planned, better than the design).** Today
      `LegendReset` removes them without events when the Legend returns, so Fury does not end
      "at death" as its text says, and two places empty the `granted` slot. Better:
      `RespawnSystem` ends the dying Legend's statuses through `StatusEffectApplier` (one
      `endAll`), so each end emits `status-expired`, and `LegendReset` loses its loop and
      `hold(null)`. It touches every death, so it goes in a small follow-up PR after #136, not
      in #136 (DEC-380 (2) must be in the MVP tonight). Build it in that follow-up, or leave it?
  - Answered 2026-11-27 (DEC-411, Owner Calls v103): (1) "B: both Legends": built in #136;
    (2) "A: keep it (built, recommended)"; (3) "A: follow-up PR after #136 (recommended)":
    combat lane A builds it after #136. The R3-4 plan under (2) (a mode-neutral slice) stays
    planned with `hasMatchXp`.
- [x] **HC-Q121 — Does killing the corner boss fill your ultimate meter? (`feat/vanguard-kit`,
      2026-11-26; merge critic M136-2).** You kill the corner boss and your ultimate meter gains
      1 point of 100; the capture point boss fills it. The corner boss came with #123 (DEC-236,
      DEC-296). The meter's boss lists (`content/progression/ultimateCharge.ts`: `bossKill`,
      `bossDamagePerPercent`) name only the capture point boss, so the corner boss counts as a
      heavy camp mob (DEC-273). DEC-283 (1) says "killing a boss fills your ultimate meter".
      Options: (A) like the capture point boss: a kill fills the meter, and each 1% of its
      health gives 1 point; (B) keep it as a heavy camp mob; (C) a kill fills the meter, and
      damage gives nothing. Recommendation: A. No number is added until you answer.
  - Answered 2026-11-27 (DEC-412, Owner Calls v103): "A: like the capture point boss
    (recommended)". Built in #136.
- [x] **HC-Q75 — "veil-held-attack": does the enemy player's attack on a Vanguard who Veils
      survive the Veil? (`feat/vanguard-veil-hamstring`, 2026-11-21; Owner Calls card
      "veil-held-attack"; DEC-266).** DEC-266 says what bots, mobs and turrets do, not the human
      player. Built and tested; nothing waits on the answer. (A) **Kept (built):** while Veil
      lasts, the player's Legend neither faces, hits nor chases the Vanguard; when Veil ends it
      attacks again without a new click, unless the player moved and stopped in between (stopping
      sends `stop`). While the attack is kept, the player's Legend counts as attacking the
      Vanguard, so the Vanguard's allied minions and guards rank it as attacking an ally Legend
      (aggro). (B) **Dropped:** the attack ends when Veil starts, and the player clicks again
      after it. (B) is a small follow-up: the client's `PlayerCommands` and the server's
      `SeatCommands` forget their attack target when it turns hidden and send `stop`. My advice
      is (B): it is the genre norm, and under (A) the Legend runs at the Vanguard the moment Veil
      ends. Every AI controller already drops a Veiled target at its next decision (HC-B19 (3)).
      HC-B19 (6) stays open under either answer, because the systems keep a held target until the
      controller's `stop` arrives. Keep (A), or switch to (B)?
  - Answered 2026-11-22 (DEC-327): neither (A) nor (B). Attacks become isolated events with no
    target (lane A's attack rework, owner calls HC-Q77 and attack-click-hold). An attack area
    that touches the Vanguard after Veil starts ends Veil; a miss leaves the Vanguard hidden.
    Lane A builds the target-free attack; `feat/vanguard-veil-hamstring` makes no code change for
    it, and the held attack (A) goes away with that rework. 05 §18 "Veil" says so.
- [x] **HC-B19 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: five parts of the Veil build (`feat/vanguard-veil-hamstring`, 2026-11-21; pre-PR
      critic rounds 1 and 2), and one more not built.** Nothing waits on the answer; parts (1) to
      (5) are built and tested. The design
      text of 03, 05, 08 and 11 changes only after your sign-off; until then each doc's
      "Implementation status" points to 05 §18, "Veil".
      (1) **A status may end on damage (`endsOnDamage`).** The 05 §8 sketch of a status definition
      has no such field. DEC-267 asks for "one end rule in one place": the field is on the status,
      and `StatusEffectSystem` holds the one rule (a hit marks the status, the system removes it:
      `status-expired`, no `onExpire`). Rejected: an `ends-on-damage` flag, because flags are rules
      on the holder, and this is the status's own life.
      (2) **`EntitySnapshot.isHidden`.** One flag for every viewer, present only while a status
      sets `hidden`, made in core. Rejected: the client reads `statuses` and a "hides" flag per
      status, which puts a game rule in the client (ADR 0016 point 1: core owns visibility).
      03 §5 does not list it yet.
      (3) **`EntityStore.isTargetable` is the one targeting rule.** Alive, and no status sets
      `untargetable`. Perception's hostile queries, the leashed mobs, `attack-target` and the bot
      memory use it, so `ai/` does not read components. `CombatSystem`, `PathingSystem` and
      `StuckSystem` read `isUntargetable` (the status part only): they keep a Veiled target but do
      not hit or chase it, and each AI controller drops it at its next decision (a bot with a
      `stop`). 11 §3 should say that a hostile query keeps only units an enemy may pick (a dead
      unit is left out too). Whether the human player's attack is kept is a separate question
      (HC-Q75).
      (4) **A broken status stops at the hit.** Before, a status a hit broke stayed in force until
      the next tick's pass, so the Vanguard that hit stayed hidden and untargetable for one or two
      ticks. Now `StatusEffects` recomputes without a broken status at once (no flags, no
      modifiers), and a broken status neither ticks nor runs out, so it always ends through the
      break (no `onExpire`); the snapshot's `statuses` leaves it out at once, and only its removal
      and `status-expired` wait for the pass. A status that has already run out when the hit lands
      does not break: it ends by expiry, once. `StateHasher` hashes the pending break.
      (5) **`Viewer` decides what the player sees.** A small `Viewer` in `game/` keeps the
      player's Legend and team (also after the player dies) and gives each entity shown, faded or
      hidden; `Match` injects that rule into `EntityLayer` and `HealthBarVisibility` reads the same
      `Viewer`. Before, `HealthBarVisibility` (the health-bar rule) also held the viewer's team, and
      a team not known yet showed hidden enemies faded. With `Viewer`, an unknown team hides them,
      and the later per-seat filter (multiplayer plan W10) replaces one rule, not view code.
      (6) **Not built, my advice is no: one query for "the held target, while targetable".** The
      round 2 critic noted that `CombatSystem`, `PathingSystem` and `StuckSystem` each check
      `isUntargetable` on their held target, and one `EntityStore` query could hold the rule.
      It would serve all three, with `CombatSystem` keeping its own dead check beside it (a dead
      target clears, a Veiled one stays). The gain is one line in each of three systems, and
      `EntityStore` is already over 300 lines; build it when a fourth caller appears.
      Keep all five, build (6) now, or name the ones to change?
  - Answered 2026-11-22 (DEC-327): (1) replaced by the owner's end rule: the act of hitting ends
    Veil, not the damage. A periodic status tick (a bleed on before Veil) does not end it; any
    other hit dealt or taken does, and so does a debuff from another entity. The field is now
    `endsOnHit` (`StatusEffects.breakOnHit`). (2) to (5) signed off: (2) and (3) "sure sounds
    good", (3) with the note that a basic attack needs no target (lane A's attack rework), (4)
    "sure? if it fits what ive been saying" (it does: a hit ends Veil at once), (5) "yes". (6) got
    no answer and stays not built. Built on `feat/vanguard-veil-hamstring`; 03 §2 and §5, 05 §8,
    08 §8 and 11 §3 now state (1) to (5).
- [x] **HC-Q79 — "veil-no-damage-hit": does a hit that does no damage end Veil? (DEC-327 delta
      critic F1, `feat/vanguard-veil-hamstring`, 2026-11-22; asked on the Owner Calls page, v46).**
      Today a Veiled Vanguard that strikes an enemy wall that cannot break, or tries to stun an
      enemy that cannot be stunned, stays hidden: the hit does nothing (the damage pipeline blocks
      it to 0, or the target refuses the debuff), so no event marks it. Your words in DEC-327: "the
      action of attacking ... not the damage they did itself, but the interaction". (A) Any hit
      that touches something ends Veil, also with no damage (recommended): built with lane A's
      target-free attack rework, which decides contact in one place (one hit event at contact,
      handed to lane A). (B) Only a hit that does something ends Veil, as built now. Until you
      answer, the rule stays as built.
  - Note 2026-11-22 (Hamstring merge critic M1-7; not asked again): the outcome is the same.
    Such a hit still leaves the Vanguard hidden. The reason changed. Lane A's attack rework (PR 2,
    #159) is now in the Hamstring branch, and it drops a sweep, shot or melee hit on a body that
    takes no damage before the damage step. So the game records no hit, and no event marks it
    (rule 2 of `AreaHitQuery`, `ProjectileSystem`, `MeleeAttackStrategy`; DEC-333 (2)). The stun
    case did not change. For (A), the contact goes in `EntityStore.recordHits` or where a shot
    stops on a body that takes no damage.
  - Correction 2026-11-22 (Hamstring merge critic round 2, M2-1): the last sentence of the note
    above is wrong in part. Veil does not end through `EntityStore.recordHits`. It ends when
    `StatusEffectSystem` sees a `damage-applied` or `status-applied` event. Three places drop a
    hit on a body that takes no damage before any record or event: rule 2 of `AreaHitQuery.find`
    (sweeps and ability areas), `MeleeAttackStrategy.attack`, and `ProjectileSystem` (a shot
    stops on such a body). For (A), each of the three places sends one contact event, and
    `StatusEffectSystem` listens to it.
  - Answered 2026-11-23 (DEC-343): (A). Any hit that touches an enemy ends Veil, also when it
    does nothing. Lane A's attack rework builds it. Until then, the rule stays as built. Your
    answer also said that an attack from behind while invisible does critical damage. The game
    has no critical hits and no bonus from behind, so that is not today's rule. The coordinator
    asks you if you want it as a new rule. 05 §8 states (A); 05 §18 states what is built today.
- [x] **HC-B26 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: Hamstring's blade takes its speed, width and range from the blade's own definition
      (`feat/vanguard-hamstring`, 2026-11-22; DEC-268, DEC-269).** Nothing waits on the answer;
      it is built and tested. The player sees no difference: the blade flies at 30 m/s, 0.3 m
      wide, for 12 m (DEC-268, all `TUNE`). The design puts the speed, width and range on the
      ability's step (05 §3, the `projectile` row). The build puts them in one place, the blade's
      projectile definition (`content/projectiles/hamstringBlade.ts`), and the step names it by
      id, as a weapon names its arrow or bolt (DEC-314 (5)). So the blade is tuned in one file,
      and it flies and drops at its range the same way the weapons' shots do. Not built:
      a shot that passes through enemies (`pierce`) or bursts (no ability needs them yet). The
      design text of 05 §3 changes only after your sign-off; until then 05 §18, "Hamstring",
      records the difference. Keep it, or put the numbers back on the step?
  - (2) Also better than the design, not built yet (gate round 1, 2026-11-22): one way to put
    every shot in the match. Today there are two. `ProjectileLauncher.launch` (Hamstring) repeats
    the last five steps of the weapons' `RangedProjectileAttackStrategy`: build the projectile,
    add its payload, steer it, add it, announce it. The two copies must always stay the same. The
    fix: the weapon strategy also launches through the one `ShotLauncher`. The player sees no
    difference. It changes lane A's weapon code (#148), so lane B builds it with lane A after #148
    merges. (A) Build it. (B) Keep the two copies.
    - Note 2026-11-22 (Hamstring merge critic M1-6): (A) also removes a second difference. A
      weapon's shot aims first at the unit it attacks, then at the floor under the aim point.
      Hamstring's blade aims only at the floor under the aim point. A player sees no difference. A
      bot casts the blade at an enemy unit. When that unit and another body touch the blade at the
      same point, the blade can hit the other body; a bot's arrow hits the unit (DEC-317 (8)). (A)
      makes one rule for the target of every shot, with a test. #148 and PR 2 (#159) are now in
      the Hamstring branch; #148 is not merged yet.
  - (3) A reading, sign-off asked: Hamstring does not slow. DEC-269 names 80 damage and 2 bleed
    stacks, and no slow. That matches the "Serrated" variety in `more-abilities.md` §2 ("2 bleed
    stacks, no slow"). The game design (`06-abilities-and-progression.md`, approved with DEC-11)
    says the first enemy hit "bleeds and is slowed", and the base ability in `more-abilities.md`
    §2 is "slowed 1.5 s". (A) No slow, as built. (B) Also slow the enemy for 1.5 s: this needs a
    new `slowed` status and the slow amount from you.
    - Answered by DEC-199 (batch 2026-11-11) and the readings line of batch 2026-11-16: the default kit's Hamstring is the Serrated form,
      "80 damage and 2 bleed stacks, no slow", a reading you did not change. So (A) holds and is
      not asked again. `06-abilities-and-progression.md` now names the Serrated default.
  - (4) Built under your standing rule (DEC-223), sign-off asked (gate round 2, R2-A6,
    2026-11-22): the player sees no difference, and every match hash stays the same. Each shot
    now lists its own hashed fields (`ProjectilePayload.fields`), as a chase watch does
    (`ChaseWatch.fields`). Before, `StateHasher` read them one by one and chose the cast level by
    the impact kind. Keep it?
  - (5) Found, not built (gate round 2, R2-C6; reason corrected in round 3, R3-2; 2026-11-22):
    the player sees no difference today. A `hit` area ("the one body just struck") works only in
    an `onHit` list (a status's or a shot's). Content that puts it on a cast's own step or on a
    dash's path loads without an error and hits nothing. No content does this today; the shape's
    TSDoc and a test say so. The fix is a load-time check of about 15 lines with tests: the step
    walk learns which lists are `onHit` lists, and it passes that to each shape's check, which
    only the `hit` shape reads. It is not built here because round 3 was this branch's last
    critic round (your limit), so new code would ship with no review. Under your standing rule
    (DEC-223) it should not stay open. (A) Build it in lane B's next PR (PR 6, Sentinel Rip &
    Tear, which adds the `cone` shape and goes through the same check) (advised). (B) Leave it,
    as documented.
  - (6) Found, not built (Hamstring merge critic round 2, M2-5; 2026-11-22): the player sees no
    difference. Two places decide if an enemy unit stands on a point: a click on a unit
    (`findUnitAt`, on the screen's data) and an aim at a palace floor or a gate (`AreaHitQuery`,
    on the live game). Each has its own copy of the rule. The copies already disagreed once: a
    Veiled unit blocked an aim at the floor, but not a click (fixed by M1-1, with a test on each
    side). The fix: one rule that both use, with one test. It is not built here because it
    changes lane A's PR 2 code (`AreaHitQuery`; #159 is still open). (A) Build it in lane B's
    next PR, after #159 merges (advised). (B) Keep the two copies; a test on each side keeps them
    the same.
  - Answered 2026-11-23 (DEC-343): (1) kept, as built; 05 §3 now states it. (2) (A): lane B
    builds the one shot launcher with lane A after #148 merges. (4) kept, as built. (5) (A): built
    in lane B's PR 6 (Sentinel Rip & Tear). (6) (A): built in lane B's next PR, after #159 merges.
- [x] **HC-Q107 — Rip & Tear: how wide is the fan in front of the Sentinel? (lane B PR 6,
      `feat/sentinel-kit`, card "PR6 R1 cone" on the Owner Calls page v92, 2026-11-23).**
      Nothing waits on the answer; the build uses (A), marked `TUNE`. The Sentinel claws in a fan
      in front of it, and every enemy in the fan is hit. The fan reaches 3 m past the Sentinel's
      body (`balancing.md`, Rip & Tear row). Nothing gives its width. The weapon arcs (DEC-304)
      are 70° (Bastions) to 160° (Wuuthrad). (A) 90°, a quarter circle (built). (B) 120°.
      (C) 60°. (D) Other (note). Code: `content/abilities/ripAndTear.ts`.
  - Answered 2026-11-26 (DEC-382, R1): (A) 90°, a quarter circle. As built.
- [x] **HC-Q108 — Rip & Tear: do weak enemies (under 30% health) also take double damage, and
      how far are they pushed? (lane B PR 6, card "PR6 R2 low health", 2026-11-23).** Nothing
      waits on the answer; the build uses (A). The balancing row says enemies under 30% health
      "take double and are dragged 1.5 m toward you". DEC-204 changed the drag to a push away and
      added the kill at 10% health or less. It says nothing about the double damage or the push
      distance. Each health check is made when its part of the attack happens, in order: damage,
      then the kill, then the push. So an enemy that the 90 damage takes under 30% is also pushed,
      and an enemy that it takes to 10% or less dies. (A) Double damage (180), pushed 1.5 m away
      (built). (B) Normal damage (90), pushed 1.5 m away. (C) Other (note).
  - Answered 2026-11-26 (DEC-382, R2): (A) double damage (180), pushed 1.5 m away. As built.
- [x] **HC-Q109 — Rip & Tear Fear: do enemies run or cower, and for how long? (lane B PR 6, card
      "PR6 R3 fear", 2026-11-23).** Nothing waits on the answer; the build uses (A). After Rip &
      Tear, every enemy that survives within 3 m of the Sentinel's body is feared. DEC-203: a
      feared unit runs away at half speed or cowers in place, for 2 to 4 s, and the source may
      choose which. The build: the unit runs straight away from the Sentinel for 2 s, and it
      cannot attack or use abilities. A player's own Legend runs too; its move, attack and ability
      keys do nothing for those 2 s. A second Rip & Tear starts a new 2 s; Fear never adds up.
      Sentinels are never feared (DEC-207). (A) Run away for 2 s (built). (B) Run away for 3 s.
      (C) Cower in place for 2 s. (D) Random run or cower, 2 to 4 s. (E) Other (note). Code:
      `content/status-effects/feared.ts`.
  - Answered 2026-11-26 (DEC-382, R3): (D) random run or cower, 2 to 4 s. Built: each Fear draws
    its form and its duration from the match's seeded random numbers (`StatusEffectApplier`;
    `content/status-effects/feared.ts`).
- [x] **HC-Q110 — Shield Wall: where does it stand, and who can break it? (lane B PR 6, card
      "PR6 R4 wall", 2026-11-23).** Nothing waits on the answer; the build uses (A). DEC-330 (7):
      the wall stays until it breaks, each Legend has at most 2, and a third removes the oldest.
      The build: the wall is 4 m long and 1 m thick, at a right angle to the aim, with its middle
      3 m in front of the Sentinel. It has 800 health (`balancing.md`). It blocks walking and
      shots for both teams, attacks from both teams damage it, and it stays when the Sentinel
      dies. If the spot overlaps a wall, a building, the map edge or another Shield Wall (also the
      Sentinel's own oldest one), the cast does not happen and costs nothing. A wall can stand in
      a gate opening. The narrowest gate opening is about 12 m (the middle lane; 18.5 m on the
      side lanes; measured on the seed-1 map). One Sentinel's 2 walls (8 m) cannot close a gate,
      but 2 Sentinels can close the middle gate. `more-abilities.md` says the wall "never blocks a
      gate or a lane fully". (A) As built: both teams can break it, and it may stand in a gate.
      (B) As built, but only the Sentinel's enemies can damage it. (C) As built, but a wall cannot
      be placed in a gate opening. (D) Other (note). Code: `content/abilities/shieldWall.ts`,
      `content/obstacles/shieldWallBarrier.ts`.
  - Answered 2026-11-26 (DEC-382, R4): (A) as built. Both teams can break the wall, and it may
    stand in a gate.
- [x] **HC-Q111 — Berserk: does "speed +20%" mean a higher top speed only? (lane B PR 6, card
      "PR6 R5 berserk speed", 2026-11-23).** Nothing waits on the answer; the build uses (A).
      Berserk lasts 12 s: the Sentinel grows 1.3 times bigger, deals 1.5 times the damage, takes
      30% less damage and gets 20% more speed (`balancing.md`). The Sentinel speeds up very slowly
      (about 50 s to top speed today; Wrecking Run in PR 8 changes this). The build raises only
      the top speed by 20%, so a Sentinel that starts from a stop gains almost nothing in 12 s.
      (A) Top speed +20% only (built). (B) Top speed +20%, and it also speeds up 20% faster.
      (C) Other (note). Code: `content/status-effects/berserk.ts`.
  - Answered 2026-11-26 (DEC-382, R5): (B) top speed +20%, and it also speeds up 20% faster.
    Built: the `acceleration` status stat (`content/status-effects/berserk.ts`, `MovementSystem`).
- [x] **HC-Q112 — Rip & Tear: does the 10% kill also work on towers and the Stronghold? (lane B
      PR 6, card "PR6 R6 execute", 2026-11-23).** Nothing waits on the answer; the build uses
      (A). Rip & Tear kills every enemy in the fan that has 10% health or less (DEC-204). DEC-206
      (1) says the attack applies to "every enemy in the fan", and towers, the Stronghold, gates
      and walls are enemies too. If the kill works on them, a Sentinel finishes any tower or the
      Stronghold at 10% with one cast. The build kills units only: Legends, minions, camp
      monsters and bosses. Buildings still take the normal damage. (A) Units only (built).
      (B) Every enemy in the fan. (C) Other (note). Code: `abilities/effects/ExecuteEffect.ts`
      (`TargetFilter.families`).
  - Answered 2026-11-26 (DEC-382, R6): (A) units only. As built.
- [x] **HC-Q113 — Berserk in a tight space: what happens when the bigger Sentinel does not fit?
      (lane B PR 6, correctness critic round 3, M1, 2026-11-24).** Nothing waits on the answer;
      the build uses (A). Berserk makes the Sentinel 1.3 times as wide: 3.25 m, from 2.5 m.
      Between two rocks or walls less than 3.25 m apart, the bigger body does not fit. Before
      this fix it grew there and stood partly inside a rock, and the game's error check reported
      it. Now the Sentinel keeps its normal size there. Berserk still counts: the damage, the
      damage reduction, the speed and the 12 s all start at the cast. The body grows in the
      first moment the Sentinel has room, for example when it walks out of the gap. (A) Normal
      size until there is room (built, DEC-365 (1)). (B) Move the Sentinel to the nearest free
      ground and grow it there; it can jump a few metres. (C) Grow in place and stand partly
      inside the rock. (D) Other (note). Code: `systems/BodySizeSystem.ts`.
  - Answered 2026-11-26 (DEC-382): Other (note): "cannot activate if there isnt enough space.
    normal size until the user clears the area, then they can activate it. gives small prompt
    saying "not enough space"". Built: the cast is refused with the reason `no-room` and spends
    nothing; the ultimate slot shows "Not enough space" while the reason holds. The DEC-365 (1)
    rule stays as the safety net.
- [ ] **HC-S13 — Scheduled: an online Duel must not send a hidden enemy to a player
      (Samarjit's review of #150, 6026306663, nit 1; lane B PR 6, 2026-11-23).** Nothing to
      answer now. `isHidden` on a snapshot entity only tells the client not to draw the unit
      (`Viewer`, HC-B19 (5)). The snapshot still holds the hidden enemy and its position. In a
      single-player match this is safe. In a server-run Duel, a changed client could show the
      enemy. The multiplayer plan already has the fix: W10 builds the per-seat snapshot and its
      visibility filter in core (ADR 0016 point 1, draft), and the match host (MP-4) sends each
      seat only what core filters. That filter must leave out every enemy that is hidden from the
      seat's team (Veil today, any `hidden` status later). Scheduled with W10; it needs no change
      before a server-run Duel exists.
- [x] **HC-B43 — Better than the design, sign-off asked: nine items from the PR 6 critics
      (lane B PR 6, `feat/sentinel-kit`, pre-PR gate rounds 1 and 2, 2026-11-23;
      COMBAT-ABILITIES-LANE-2-24 and -25).** Nothing blocks the PR. Item (4) changes one design
      line after your yes. (1) Built, recorded as DEC-363: one rule pushes a unit out of the
      walls, and one rule says which units walls stop. A new Shield Wall and a body that grows
      (Berserk) use both; the collision step uses the second. Before, each of the three had its
      own copy, and the copies differed. Say "no" and it goes back. (2) Not
      built: a map object that breaks (a wall segment, a rock) could leave the walls by the same
      path as a placed wall (`RuntimeWalls` and the `terrain-changed` event). Today it has its own
      path, outside PR 6. (A) Keep two paths. (B) One path, in a follow-up PR. (3) Not built: a
      placed wall could carry its owner on the wall itself (a `Summoned` component) in place of
      the match's ledger of who placed what (`SummonLedger`). The ledger is kept: it copies the
      shipped `ChargeLedger`, and the oldest-wall lookup stays one read. (4) Built: Rip & Tear's
      fan is written as a reach past the body edge and an arc in degrees (`{ reach, arcDegrees }`),
      the words of the weapon sweeps (DEC-319, DEC-304). The design text (05 §3) says a radius and
      the cosine of the half angle. With your yes, the 05 §3 line changes to match.
      Round 2 added five items. (5) Built, DEC-364 (1): the guard leash check allows 6 m, not
      5.5 m (your "about 5.5 m" of DEC-181). A Berserk Sentinel is wider, and the old value could
      report a guard that did nothing wrong (5.82 m by the DEC-144 formula). Only the check reads
      the value; play does not change. (6) Built, DEC-364 (2) and DEC-365 (2): a unit under a new
      Shield Wall is never pushed into a rock or another wall next to it. Before, this could
      happen in a narrow pocket. The push does not look for free ground: if the shortest way out
      is closed, the unit stays partly inside the new wall and can walk out.
      (7) Not built, scheduled as HC-S15: when you aim Shield Wall where it cannot stand, the
      outline does not show that the cast will be refused. (8) Not built, kept as it is: the rule
      "which units walls stop" could live on the entity store, so that the overlap check
      (`NoMapObjectOverlapInvariant`) shares it. The check keeps its own, wider rule on purpose:
      it tests the collision code from outside (DEC-364 (3)). (9) Not built, kept as it is: the
      ledger of placed walls could forget a broken wall when it breaks. Today the one reader
      (`SummonEffect`) skips broken walls.
  - Answered 2026-11-26 (DEC-382; Owner Calls v97, the card's words): (1) keep it, as built.
    (2) one path, in a follow-up PR, not in PR 6. (3) store the owner on each wall, after a
    critic pass on the design: built (the `Summoned` component; `SummonLedger` is gone). (4) yes,
    reach and degrees: 05 §3 now says `cone { reach, arcDegrees }`. (5) keep 6 m. (6) keep it,
    and a unit that a push moves into an object takes damage, "balanced; tuneable": built for a
    knock-back and for the push-out under a new Shield Wall, 40 per push, credited to the caster
    (`content/abilities/knockback.ts`, `TUNE`). (7) build it in PR 6 now, red where the wall
    cannot stand: built (HC-S15). (8) the check keeps its own rule. (9) the list forgets a broken
    wall: it falls out of (3).
- [ ] **HC-B69 — Better than the design, not built, sign-off asked: three follow-ups from the
      #150 Step C merge critic (`chore/veil-hamstring-step-c`, 2026-11-27;
      COMBAT-ABILITIES-LANE-2-36, -37).** Nothing blocks the PR. Option A (recommended): build
      all three as follow-up PRs after the stack lands. Option B: keep the code as it is.
      (1) **One rule marks a body that answers a hit it takes no damage from.** The Cathedral gem
      takes no damage, but a hit on it still lands, so the gem strikes the hitter (DEC-292). Other
      bodies that take no damage (a wall before its rule, a forest camp) ignore hits. Today the
      code knows the gem by its own part: the hit rule asks "is this the Cathedral gem?". A
      second such body would need an edit there. A flag on the breakability rule ("a hit on it
      lands") would make it data. Code: `EntityStore.ignoresHits` checks `CathedralGemState`
      (a `ponytail:` comment names the ceiling); DEC-333 has a 2026-11-27 note.
      (2) **A missed swing shows the attack animation too.** The player's Legend sprite plays its
      attack frames only when a weapon hit lands. A swing that hits nothing shows the swing wedge
      but no attack frames, and a shot that misses shows none either. Start the frames when the
      attack starts, hit or miss. Code: `apps/client/src/game/LegendAnimation.ts` listens to
      `damage-applied`; a sweep's start tick is `EntitySnapshot.swing.atTick`.
      (3) **One method draws a Legend's swing wedge.** Today two methods draw it: the plain Legend
      view and the sprite view, and a test keeps it to one wedge. A base method that draws the
      wedge and then calls one overridable "draw the figure" method makes "once" true by design.
      The player sees no change. It waits for the fold, because lane A has the same text (#123
      stack) and a change here now would make the two branches conflict. Code:
      `apps/client/src/game/views/LegendView.ts` (`draw`, `drawBody`),
      `LegendSpriteView.ts` (`draw`); critic round 2 finding N2.
- [x] **HC-B62 — Better than the design, not built, sign-off asked: five follow-ups from the
      PR 6 gate on your answers (lane B PR 6, #175, gate v98 round 1, 2026-11-27;
      COMBAT-ABILITIES-LANE-2-31, -32).** Only (3) changes what the player sees, and only in a rare
      case. Nothing blocks the PR.
      (1) **One place builds "this damage came from this cast".** Five ability steps write the
      same three fields (who cast it, that it is an ability, which ability) when they deal
      damage. One helper would hold them, so a new field (an item, a level) changes one place.
      Three of the five steps are outside PR 6, so this is a follow-up PR after the stack lands.
      Code: `{ attackerId, kind: 'ability', definitionId }` in `DamageEffect`, `ExecuteEffect`,
      `ProjectileEffect`, `KnockbackEffect`, `SummonEffect`.
      (2) **The aim overlay keeps one copy of the Shield Wall outline.** Each step of the aim
      overlay carries the outline core placed, and the overlay copies it into the frame it gives
      the painter. Passing the step to the painter removes the copy. Then the one check of the
      shape's kind in the aim code (`shape?.kind === 'outline'` in
      `apps/client/src/game/AimTargeting.ts`) can move to the painter of that kind too. It changes
      what every aim painter receives, so it is a follow-up PR. Code: `AimStep.placed`,
      `AimFrame.placed` (`apps/client/src/game/views/AimOverlayView.types.ts`).
      (3) **A minion that is still walking out of the building it spawned in takes no push
      damage.** Walls do not stop such a minion yet (DEC-363). Today a knock-back toward a wall
      still deals it the 40 impact damage, although the wall does not stop it. The fix is one
      check in `KnockbackEffect`. It needs one more import for ability code
      (`entities/isCollisionMover`, beside the `entities/unitFamilies` import it has), so the
      import table in 02 §2 and `packages/core/AGENTS.md` gets one line. This is rare, and the
      player sees it only as a missing 40 damage.
      (4) **One test stand-in for the collision rule.** Seven tests write their own stand-in for
      `CollisionQuery`, so each new method of it changes all seven. One `FakeCollisionQuery` class
      beside the port (02 §8) would hold them. Test code only.
      (5) **Named options in place of trailing optional parameters.** `Movement.advance` and
      `StatusEffects.apply` take trailing optional parameters (a scale, a duration, a steering
      form), and some callers pass `undefined` to reach the last one. An options object (`{ durationTicks, steering }`) reads better and
      stays stable when the next field comes.
      Built in PR 6 from the same review, under the standing rule to build the better design now
      (DEC-223, DEC-232); the player sees no change, sign-off asked: (a) the Berserk room check
      asks `Transform.radiusAt` for the grown radius, so it no longer recomputes the built radius
      from the size now. (b) The Berserk room check gets the grown size from the one status rule
      (`StatusEffects.multiplierWith`), not from its own copy. The copy gave a wrong size when
      two statuses both add to the size; no status does that today.
      Options: (A) all five as follow-up PRs after the stack lands, and keep (a) and (b)
      (recommended); (B) only some (name them in the note); (C) none, keep (a) and (b);
      (D) other (note).
  - Answered 2026-11-27 (DEC-426; Owner Calls v108, the card's words): A: build all five as
    follow-up PRs after the stack merges; keep the two built clean-ups (recommended).
- [ ] **HC-S14 — Scheduled: the map-object overlap check does not see placed walls (lane B PR 6,
      `feat/sentinel-kit`, critic N8, 2026-11-23).** Nothing to answer now.
      `NoMapObjectOverlapInvariant` checks that no unit stands inside a map object. It does not
      check a placed wall (a Shield Wall). The summoner pushes every unit out of a new wall, and
      a body grows only where the grown body has room (DEC-365 (1)). A push never moves a unit
      into a map object (DEC-364 (2), DEC-365 (2)). The push does not search for free ground, so
      a unit can stay partly inside the placed wall (10 §12). It can walk out, and a dash that
      starts there can cross the 1 m wall. Scheduled
      with PR 8 (passives), which changes placed walls again (DEC-307: a charging Sentinel stops
      at the wall, 05 §18): the check for placed walls, and a swept first leg for a move that
      starts inside one (the `ponytail` remark on `CollisionResolver`).
- [x] **HC-S15 — Scheduled: the Shield Wall aim outline does not show a refused cast (lane B
      PR 6, `feat/sentinel-kit`, architecture critic round 2, BTD-1, 2026-11-23).** Nothing to
      answer now. The outline shows where the wall will stand. A cast is refused, and spends
      nothing, where the wall would overlap a wall or leave the map; the outline looks the same
      there. The client also repeats core's rule for turning the outline (`placePolygon`).
      Scheduled with lane B PR 7 (the Magus kit, DEC-301): a placement preview from core, as
      `Simulation.dashReach` is for a dash. It returns the placed outline and whether it has
      room (`PlacedWalls.isBlocked`), so there is one turning rule and the overlay can show a
      refused cast. It is not built in PR 6: it adds a port across core and the client, and the
      gate's three critic rounds are used. PR 7 is the next lane B PR, and its placed zone
      (Sanctuary) is a second user of the preview.
  - Built 2026-11-27 in PR 6 (DEC-382, HC-B43 (7) B): core places the outline (`summonPreview`:
    the placed outline and whether the cast is refused there), and the client draws exactly that
    outline, red where the cast is refused. The client keeps no copy of `placePolygon`.
- [x] **HC-Q67 — Combat gaps: build before the presentation (2026-11-27)? In which order?
      (combat audit, COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).**
      Your nine combat questions: 0 of 9 are true today. Evidence and the proposed PRs (two lanes,
      PR 1 to PR 9): https://claude.ai/artifact/F6z1XMJ6ZsDC3EaZGNrXuQ. The feature freeze was
      today (2026-11-20). The nine gaps are about nine PRs. With a critic round and a full check
      per PR, the estimate is 3 to 5 PRs by 2026-11-26 with two sessions in parallel. PR 1 (ranged
      attacks), PR 2 (melee sweeps) and PR 5 (Veil) can start on a branch without this answer;
      nothing merges before it. Proposed order. Lane A (attacks): PR 1 ranged attacks and
      projectiles (staff, bow), PR 2 melee sweeps, PR 3 a weapon per sub-class, PR 4 wall turrets.
      Lane B (abilities): PR 5 Vanguard Veil and Hamstring, PR 6 Sentinel Rip & Tear, Shield Wall,
      Berserk, PR 7 Magus Imbue, Sanctuary, Death Ray. Last: PR 8 passives, PR 9 second weapon and
      swap. Options: (A) build now for combat, two sessions, the order above (recommended): what
      lands by 2026-11-26 is in the demo; the rest continues after the presentation; (B) build
      now, one session, the order above: fewer merge conflicts, about half the output; (C) keep
      the freeze and build all of it after the presentation: the demo shows today's combat, which
      is melee for every class and 4 abilities that cast; (D) other (note). A, B, C or D?
  - Answered 2026-11-20 (DEC-301): "Build now for combat, two sessions, the order above". Lane A
    (this session) builds PR 1 to PR 4; lane B (PR 5 to PR 7) needs its own session.
- [x] **HC-Q68 — Tower orbs with splash damage: which towers shoot, and what? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** No document has
      tower orbs or splash damage. The documents have wall turrets: they fire bolts at one target
      and lead it (MVP requirements FR-027, FR-073). The balancing suggestions give range 14 m,
      150 damage every 5 s, heavy ammo 500 every 10 s against Sentinels, heavy minions and bosses.
      Lane towers (spawner and buff towers) do not attack; their guards defend them. Today nothing
      on the map shoots. The only orb in the design is the Magus artifact Soul Orb (its Cast
      Forward mode is a small turret, after Destiny 2's Arc Soul). Options: (A) build the
      documented wall turrets, with bolts at one target (recommended): MVP in the documents,
      numbers exist, and it reuses PR 1's projectiles (PR 4); (B) lane towers also shoot orbs with
      splash damage: new design, so put the radius, damage, fire rate and which towers in the
      note; built after the turrets; (C) turret bolts deal splash damage: put the splash radius in
      the note; (D) you meant the Magus Soul Orb: an artifact (sprint 4.4), not in this plan yet;
      say in the note if it should be; (E) other (note). A, B, C, D or E?
  - Answered 2026-11-20 (DEC-302): "Lane towers also shoot orbs with splash damage", with a note:
    wall turrets keep their documented bolts (PR 4); lane towers defend themselves with splash orbs
    from their new team-coloured gems, built after the turrets, before the new visuals land. The orb
    numbers (splash radius, damage, fire rate, range) go on a page before the build.
- [x] **HC-Q69 — Weapon swap: which Vanguard sub-classes get a second weapon, and which key
      swaps? (combat audit, COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls
      page).** Today each Legend has one weapon and no swap. Your start-weapon ruling (DEC-57)
      gives a second weapon only to the Zealot: "Raptor talons are starter for Velite with a bow
      as a secondary weapon" (Velite is now Zealot). The loadout document puts a second weapon at
      MVP-if-time: "one weapon is enough for the MVP attack". Free keys today: Q, F, R, X, G (V
      opens View Details). Options: (A) the Zealot only (talons and bow), Q swaps, built last
      (PR 9) (recommended): matches DEC-57; a loadout with a primary and a secondary weapon, one
      swap action, rebindable; (B) every Vanguard sub-class gets one: name the Templar's and the
      Paladin's second weapon in the note; (C) every class can carry two weapons: name the weapons
      in the note; (D) after the presentation (MVP-if-time); (E) other (note). A, B, C, D or E?
  - Answered 2026-11-20 (DEC-303): "Zealot only (talons and bow), Q swaps; built last (PR 9)", with
    a note: the swap is one of the Zealot's two gadget slots, not Q.
- [x] **HC-Q70 — Melee sweep: how wide is each weapon's arc? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** Your ruling
      DEC-184: "A physical weapon (sword, axe) swipes the area in front of the user, with a range
      set by the weapon's reach ... Everything the weapon's area reaches takes damage." Today a
      melee hit damages one target. Each weapon already has its own reach; no arc width is set
      anywhere. The numbers below are a proposal, not from a document. Options: (A) each weapon
      has its own arc in content (recommended): proposed talons 90°, dual blades 100°, great sword
      140°, Wuuthrad 160°, Bastions 70°, staff melee 90°; a bigger weapon sweeps wider and
      further; marked `TUNE`; (B) one arc for every melee weapon (120°): only the reach changes
      with the weapon; (C) other (note). A, B or C?
  - Answered 2026-11-20 (DEC-304): "Each weapon has its own arc in content", with a note: mark
    `TUNE`, test for feel; two arcs for dual-wield weapons is an idea to think about; single arcs
    now. Built in PR 2.
- [x] **HC-Q71 — Reach: the class's number plus the weapon's? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** Your words in the
      combat review on 2026-10-19 (not yet in the decisions log; PR 1 logs them as DEC-300):
      "Reach depends on character + weapon type. Swords 2 m, short blades 1 m, etc.; Warriors
      another 2 m, Sentinels 4 m, Magus 3 m." Open since then: do the two add up? Today reach is
      per weapon: talons 1.5 m, Wuuthrad 1.8 m, staff 1.5 m. Reach counts from the edge of the
      body, so a bigger body already reaches further (body radius: Warrior 0.5 m, Magus 0.75 m,
      Sentinel 1.25 m). Talons, Wuuthrad, Bastions and staff melee have no number in your words;
      the proposal is 1 m, 2 m, 1 m and 1 m. Options: (A) they add, class + weapon (recommended):
      Zealot 3 m, Templar 3 m, Paladin 4 m, Bulwark 6 m, Colossus 5 m, Magus staff melee 4 m; this
      is long, as the Paladin hits 8 body-radii away; (B) the weapon's number only: swords 2 m,
      short blades 1 m for any class, and the class numbers are dropped; body size still adds;
      (C) other (note). A, B or C?
  - Answered 2026-11-20 (DEC-305): "They add: class + weapon", with a note: proposed distances go
    ahead as `TUNE` and may need tuning after user testing (a standing rule). Built in PR 2.
- [x] **HC-Q72 — Staff and bow: how does damage fall off with distance? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** Your words
      (2026-10-19): "Staff range is infinite (think gun) with damage fall-off after 15 m. Bows
      fall off after 50 m." The balancing suggestions give the Magus staff 8 m; your words win
      over them (DEC-300). Open: how fast damage drops and its floor. A shot must also end
      somewhere. The numbers below are a proposal. Options: (A) a straight-line drop to a floor
      (recommended): staff has full damage to 15 m, then drops to 40% at 45 m and stays at 40%
      after that; bow has full damage to 50 m, then drops to 40% at 80 m; a shot flies until it
      hits something or leaves the map; all `TUNE` in content; (B) one step, half damage past 15 m
      (bow 50 m): simpler for players to read, no slope; (C) other (note). A, B or C?
  - Answered 2026-11-20 (DEC-306): "Straight-line drop to a floor", with a note: a staff bolt
    fizzles out into mist after 100 m; an arrow slows down and falls to the ground at its maximum
    distance, with a shadow. Built on `feat/ranged-attacks` (PR 1).
- [x] **HC-Q72 (b) — Staff and bow: placeholder numbers HC-Q72 does not ask about
      (`feat/ranged-attacks`, 2026-11-20; COMBAT-WEAPONS-ABILITIES-37).** HC-Q72 asks how damage
      falls off. PR 1 also needs these numbers, which no document gives. All are `TUNE` in
      content. (1) Firing reach: a bot walks this close before it shoots. Staff 15 m, bow 50 m
      (your full-damage distances). (2) Shot speed: 60 m/s for both (the physics document's sizing
      example; wall-turret bolts are 30 m/s and 24 m/s). (3) Bow damage: 45 every 0.7 s (the
      Warrior basic attack); no document has bow damage. The staff keeps the Magus basic: 40
      every 0.9 s. (4) Range: no cap in a match. A shot flies until it hits something, a wall or
      the map edge (your 2026-10-19 ruling that staff range is infinite, "think gun"). Code goes
      ahead on these numbers; nothing merges before HC-Q67. Options: (A) use these placeholders
      (recommended): change any number in a note; (B) other (note). A or B?
  - Answered 2026-11-20 (DEC-310): "Use these placeholders". Point (4), no range cap, is replaced by
    DEC-306. Built on `feat/ranged-attacks` (PR 1).
- [x] **HC-Q73 — Passives: build before the presentation? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** The passives are
      Sentinel Wrecking Run, Magus Studious and Necromancy (the Vanguard has none yet). Today they
      are names only. The documents disagree: the class table (classes and sub-classes) says MVP;
      the MVP requirements (FR-053), the MVP scope and the loadout document say MVP-if-time.
      Wrecking Run has a rule ("While holding sprint, speed gradually increases to a max of N
      m/s"); Studious and Necromancy have no numbers. Options: (A) MVP-if-time: after the
      abilities (PR 8), Wrecking Run first (recommended): Studious and Necromancy get proposed
      numbers on a page before they are built; (B) build them now, before the abilities; (C) other
      (note). A, B or C?
  - Answered 2026-11-20 (DEC-307): "MVP-if-time: after the abilities (PR 8), Wrecking Run first",
    with a note: momentum exists but needs a physics feel (turns that slide, a Shield Wall-type
    ability that stops a Sentinel, barging through objects and buildings).
  - Built 2026-11-23 (DEC-330, `feat/magus-passives`): Erudition (was Studious) and Necromancy,
    with the owner's numbers; the sub-class sets the passive.
- [x] **HC-Q74 — Magus staff: keep a melee attack when it turns ranged? (combat audit,
      COMBAT-WEAPONS-ABILITIES-35, 2026-11-20; asked on the Owner Calls page).** Your weapon
      ruling (DEC-64): "Mages all have staves, which have ranged attacks (default) and melee
      attacks (TBD how to trigger a different type of attack; likely copying whatever Battlefield
      does on PC for melee attacks)." PR 1 makes the staff's default attack ranged. The melee
      trigger is still open. Options: (A) ranged only for now; staff melee on its own key with PR 9
      (recommended): one attack per click; the melee key (proposed F, rebindable) comes with the
      swap's input work; (B) automatic: melee when the target is close, ranged otherwise: no new
      key; (C) staff melee on its own key now (F), in PR 1: one new input action, rebindable;
      (D) other (note). A, B, C or D?
  - Answered 2026-11-20 (DEC-308): "Ranged only for now; staff melee on its own key with PR 9", with
    a note read as: keep the staff melee and put it on its own rebindable action (default F) now, in
    PR 1 (DEC-308's reading); a per-class "auto-melee on/off" setting comes later. The staff keeps its melee
    attack as its second attack on `feat/ranged-attacks`.
- [x] **HC-B16 — Better than the design, sign-off asked: no projectile pool for now
      (`feat/ranged-attacks`, 2026-11-20; COMBAT-WEAPONS-ABILITIES-37).** Built on
      `feat/ranged-attacks`; nothing waits on the answer. The design says projectiles come from a
      `ProjectilePool` (reused objects, to avoid garbage-collection pauses). The build creates
      each shot new and removes it when it lands. Reasons: (1) an entity's id cannot change, so a
      pool that gives each shot a fresh id needs a change to the entity base class; (2) spawning
      rebuilds every component anyway; (3) each shot already makes new event objects, which DEC-94
      leaves unpooled, so a pool cannot make a shot garbage-free. This is the same "measure first"
      rule DEC-94 used. The pool comes back if the performance soak test (NFR-023) shows pauses
      from projectiles. Options: (A) no pool now; add it if the soak test shows pauses
      (recommended): less code, and the design docs get an implementation-status note; (B) build
      the pool in PR 1, as designed: entity ids become changeable, and more code for no measured
      gain; (C) other (note). A, B or C?
  - Answered 2026-11-20 (DEC-309): "No pool now; add it if the soak test shows pauses". The design
    docs say so with PR 1.
- [ ] **HC-B18 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: six parts of the ranged attacks (`feat/ranged-attacks`, PR 1 critic round 1,
      2026-11-20; COMBAT-WEAPONS-ABILITIES-41).** Built and tested; recorded as DEC-314. Nothing
      waits on you; name a part to change it. (1) One `ProjectileSystem` flies every shot and
      lands it, just before `CombatSystem`; there is no `projectile-hit` event. (2) What a shot
      does where it lands is one class per kind: a weapon's shot now, an ability's shot (the
      Hamstring blade) next, with the same flight. (3) A unit's attacks are held by mode (basic,
      melee, later heavy), one rule per mode. (4) A general speed cap on `Movement` slows a shot
      to its range; an ability can reuse it. (5) A weapon names its shot and its fall-off; the
      shot's flight is its own definition. (6) A shot flies over a walk-on outline (a palace
      floor, a gate's passage) unless it was fired at that entity. Also recorded here, a stand-in
      that PR 2 replaces (scheduled, phase 4 sprint 4.4): the player fires only at a target under
      the cursor, not along the aim (DEC-184).
- [ ] **HC-B20 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: eight more parts of the ranged attacks (`feat/ranged-attacks`, PR 1 critic rounds 2
      and 3, 2026-11-20/21; COMBAT-WEAPONS-ABILITIES-44 to -46).** Built and tested; recorded as
      DEC-317. Nothing
      waits on you; name a part to change it. (1) One line-of-fire check tells whether a shot
      would reach its target now; bots and the combat system both use it, and it uses the same
      contact rule that lands shots, so a fort that is also its own wall reads clear. (2) One
      list of what shots do where they land; a missing kind does not compile. (3) A unit given an
      attack mode it does not have (for example melee on a bow-only unit) refuses the command and
      changes nothing, with no quiet fallback to the basic attack. (4) A unit fires a ranged
      attack only with a clear line, every unit, the player's too (option A); without one it
      faces the target and waits while its controller moves it. Your own Legend too: with its
      target behind a wall it turns to the target and does not shoot, with no on-screen cue,
      until you move it to a clear line. Not chosen: (B) bots only, which needs a hold-fire
      command, or (C) leave shots going into walls and schedule the fix. (5) A body that takes
      no damage now stops only a shot fired at it, as a walk-on floor does; other shots fly on.
      Today this changes only the forest camps: the other such bodies are walk-on or stand in a
      wall that stops the shot anyway. Alternative: only structures that can never be broken
      let shots pass. Added by critic round 3: (6) the "a body just before the wall takes the
      hit" test is one function, which landing and the line-of-fire check both call; (7) every
      attack that fires a projectile gets the line-of-fire check and the content check, not
      only today's ranged strategy; (8) at a Stronghold, each palace wall's outer face lies on
      the edge of the palace floor. A shot fired at the Stronghold that touches the wall and the
      floor at the same point hits the Stronghold, not the wall, as a hit on a fort wall counts
      for its tower (DEC-185). Before, rounding picked one of the two, and a unit could spend
      about 45 s of shots breaking the wall. Alternative: the line-of-fire check reads such a
      wall as in the way, and the unit moves elsewhere or attacks the wall. Not built (reasons
      in the PR body): the ending look as core
      content data (BTD-B), one shared intent rule for the client and the Duel server (BTD-E),
      one reusable "first source with the id" definition lookup for `Simulation` and about ten
      tests (BTD-H).
  - Answered 2026-11-22 for (1) to (8) (Owner Calls v40, DEC-317 addendum): "C: leave shots going
    into walls; schedule (4)", with a note on the weapon model ("I can shoot my bow or my staff at
    a rock if i want"). (4) is replaced: every unit fires without a line-of-fire check, and a bot
    whose shot is blocked drops its lock and moves for a clear shot (scheduled to PR 2 by the
    coordinator under the standing rule). (5) is replaced: a body that takes no damage stops every
    shot and takes no damage. Built in PR 2 (`feat/melee-sweeps`). The AI half of (4) is also
    built there: a bot's line of fire uses the shot's own stop rule (`AreaHitQuery.stopsShot`),
    so a body that takes no damage blocks it. Still open: BTD-B, BTD-E and BTD-H (they were not
    on the card).

- [x] **HC-B25 — A rule the design did not state, built under your standing rule (DEC-223),
      sign-off asked: what a melee sweep passes over (`feat/melee-sweeps`, PR 2, 2026-11-21;
      COMBAT-WEAPONS-ABILITIES-48 and -49).** Built and tested; recorded as DEC-319 (9). Nothing
      waits on you. (A, built) A sweep passes over a walk-on floor (a palace floor, a gate's
      passage) and over a body that takes no damage now (a wall or gate before its rule lets it
      break), unless you lock onto it: the same rule as a shot (DEC-317 (5)). Without it, a
      Legend inside the enemy palace hit the Stronghold on every swing, because the palace floor
      is the Stronghold's outline, and a swing at an unbreakable gate ran Fury's knock-back on it.
      (B) A sweep also hits those bodies: every swing inside an enemy palace damages the
      Stronghold. **Answered 2026-11-21 in chat: "A".** Signed off as built; recorded in DEC-319
      (9).
  - Re-asked 2026-11-21 as HC-Q76: this question did not say that PR 2 removes the player's lock,
    so the 'A' answer was given on incomplete facts. Not Sam's error.

- [x] **HC-Q76 — Correction to HC-B25: with aimed attacks, a player's weapon cannot hit the
      Stronghold, the palace or a gate (`feat/melee-sweeps`, PR 2).** Your "A" on HC-B25 said a
      sweep passes over a walk-on floor or a no-damage body "unless you lock onto it". The
      question did not say that PR 2 also removes the player's lock: the attack button aims, it
      does not lock (DEC-319 (6)). So a player's weapon never damages the enemy Stronghold, the
      palace or a gate, with sweeps or with shots (probe: lock 3-5 hits, aim 0 hits). This also
      breaks DEC-185 (D). Abilities and bots still hit these bodies. Options: (A, recommended)
      aim at it to hit it: a walk-on floor or a no-damage body counts as locked while the aim
      point is on its outline and not on a unit; inside the enemy palace, aiming at a defender
      hits the defender, aiming at bare floor hits the Stronghold too; (B) as A, but only while
      the attacker stands outside that outline; (C) a press on a building locks it (client and
      Duel server only; the attack then follows the building, not the cursor); (D) keep as
      built: weapons never hit these bodies. Answer will be recorded as DEC-322. Asked on Owner
      Calls v35, 2026-11-21, COMBAT-WEAPONS-ABILITIES-50.
  - Answered 2026-11-22 (DEC-322 (1), Owner Calls v40): "A: aim at it to hit it". Reading, from
    the HC-Q78 note ("if a character is standing in a room and sweeps their sword one time, it
    shouldnt bring the roof down on them"): the aim counts only while the attacker stands outside
    the outline (option B's condition). Built in PR 2.

- [x] **HC-Q77 — What the AI counts as "attacking" when the player aims (`feat/melee-sweeps`,
      PR 2).** Minions, tower guards and the leash help call read whom a unit attacks from its
      lock. The player has no lock now, so for the AI the player attacks nobody: guards and
      minions do not turn on a player who attacks their Legend, the leash help call never fires
      for a player, and a player can lead a guard to its leash edge and hit it with no answer.
      Bots still lock. Samarjit owns this AI and will be told. Options: (A, recommended) a unit
      attacks its lock, or each body its last attack hit, until its next attack is due (one
      attack interval; no new number); (B) the unit under the aim point counts as the target
      while the button is held; (C) reuse the scoring record of Legend-on-Legend hits (DEC-132)
      with a new short window (a new TUNE number); covers only Legend attacks on Legends; (D)
      leave it and schedule the fix. Asked on Owner Calls v35, 2026-11-21,
      COMBAT-WEAPONS-ABILITIES-50.
  - Answered 2026-11-22 (DEC-322 (2), Owner Calls v40), note only: the owner's weapon model,
    which ends "Player do attack and hit enemy. Enemy hurt. Enemy fight back. Nearby enemy help
    attacking enemy do attack if nearby enemy not already defending self or attacking someone
    else." Reading: option A (a unit attacks each body its last attack hit, until its next attack
    is due). Built in PR 2. Samarjit: FYI below.

- [x] **HC-Q78 — Better than the design: one hit rule for weapon areas and ability areas
      (`feat/melee-sweeps`, PR 2).** Two pieces of code answer "which bodies does this area
      touch": the weapon sweep and the ability target query. They already disagree: an ability
      tests a tower's fort as a circle, not its outline, and hits a walk-on floor (an ability
      cast inside the enemy palace hits the Stronghold). Lane B's Rip & Tear cone (PR 6) will use
      the same wedge shape as a sweep but the ability rules, so the same wedge hits different
      bodies. Architecture critic, PR 2 round 1. Lane B is changing the ability area code now
      (`AreaShape`, `HitShape` on `feat/vanguard-hamstring`), so building the shared rule in PR 2
      would conflict with that work. Options: (A) one rule, built in PR 2: one area-hit query in
      core for abilities and weapons, with one outline test and the Q76 floor rule; abilities
      change, and lane B must merge it; (B, recommended) the same design, built with the cone
      (lane B PR 6; scheduled, so not deferred debt); (C) keep two rules. Asked on Owner Calls
      v35, 2026-11-21, recommendation changed from A to B in v37, COMBAT-WEAPONS-ABILITIES-50.
  - Answered 2026-11-22 (DEC-322 (3), Owner Calls v40): "A: one rule, build it in PR 2", note
    "Whatever is best architecturally. Also "walk-on floors" shouldnt take damage." Built in PR 2;
    lane B merges it.

- [x] **Owner Calls card `attack-click-hold` — Clicking and holding the attack button
      (`feat/melee-sweeps`, PR 2).** Asked on Owner Calls v40, 2026-11-22. Answered the same day
      (DEC-326 (1)): "C (click during recovery is lost) but holding also keeps attacking ...
      Basically disables the attack button while the attack is attacking and recovering but a
      hold just attacks again if still held when the recovery is done." This is the behaviour
      built in DEC-319 (5) and (6); no change.

- [x] **Owner Calls card `busy-minion-help` — A busy minion and a call for help
      (`feat/melee-sweeps`, PR 2).** Asked on Owner Calls v40, 2026-11-22. Answered the same day
      (DEC-326 (2)): "A: a busy minion finishes its own fight; only minions that are not fighting
      come to help". Built in PR 2 (`LeashBehaviour.engage`).

- [x] **Owner Calls card `busy-minion-building` — Minions hitting a tower: do they come to help?
      (`feat/melee-sweeps`, PR 2).** Asked on Owner Calls v54, 2026-11-22, by
      COMBAT-WEAPONS-ABILITIES-55. Does a minion that hits an enemy tower or Stronghold count as
      "fighting" under DEC-326 (2)? A (built now): no, it leaves the building and helps; only a
      minion that fights a unit stays. B: yes, it keeps hitting the building. The rule also
      reaches guards and forest-camp mobs (DEC-144 (C)). Recorded as a reading in DEC-326 (2).
  - Answered 2026-11-23 (DEC-344 (1), Owner Calls v68): "Yes: hitting a building is not a fight.
    The minion leaves the tower and helps. Only a minion that fights a unit (a minion, a Legend or
    a mob) stays in its fight". This is A, as built; no change.

- [x] **HC-B35 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: the hit record and the takes-no-damage rule move onto `EntityStore`
      (`feat/melee-sweeps`, PR 2, pre-PR gate round 2, 2026-11-22; COMBAT-WEAPONS-ABILITIES-58).**
      Built and tested; recorded as DEC-333. Nothing waits on you. (1) The record of whom a unit
      hit sits on `EntityStore` beside the code that reads it (`recordHits`, `victimsOf`), and
      one function reads a unit's attack speed. A hit counts for the larger of the attack
      interval and the slowed cooldown, so a faster attack (Fury) no longer shortens it and a
      slow does not leave the AI blind. (2) One rule, `EntityStore.takesNoDamage`, says a body
      takes no damage now; the hit rule, shots, the bots' line of fire, the damage step and
      one-target melee all use it. Say "no" to either and it goes back. Two critic items were
      rejected: (R2-A8, rest) injecting `ReachQuery` and `AreaHitQuery` into six classes: they
      are stateless rule objects with no port, the base holds such helpers the same way
      (`BotLeaves.movement = new BotMovement()`), and `stopsShot` stays static; (R2-A10)
      splitting `BotLeaves.ts` (328 lines): a split rewires the bot tree in the last critic
      round, and the leaves are one cohesive set.
      Note 2026-11-27 (merge of `feat/vanguard-kit` into `feat/vanguard-veil-hamstring`, Step
      C): (2) now has two rules. Weapons, shots and ability areas ask `EntityStore.ignoresHits`:
      it is `takesNoDamage`, except that a hit on the Cathedral gem lands (DEC-292).
      `takesNoDamage` stays the rule for the damage step (`BreakabilityStep`) and the bots' line
      of fire (`LineOfFire`). DEC-333 has the same note.
  - Answered 2026-11-23 (DEC-344 (3), Owner Calls v68): "B: sign off, and build the two skipped
    suggestions in a follow-up". (1) and (2) stay. Lane A builds R2-A8 and R2-A10 in its next PR
    after PR 2.

- [x] **HC-B39 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: two more code tidy-ups in the HC-B35 follow-up (`refactor/query-injection`,
      pre-PR gate round 1, 2026-11-23; COMBAT-WEAPONS-ABILITIES-61).** Built and tested;
      recorded as DEC-359. Nothing waits on you. No change for the player. (1) The match makes
      one copy of the rule that finds what an ability hits (`TargetQuery`) and gives it to the
      two places that use it (`HitEffects`, `AbilitySystem`). Before, each made its own copy.
      (2) Each class that uses the shared reach rule or hit rule asks only for the one or two
      functions it calls (`Pick<ReachQuery, ...>`, `Pick<AreaHitQuery, ...>`). Say "no" to
      either and it goes back.
  - Answered 2026-11-26 (Owner Calls v98): "A: sign off both (built) — if a critic agrees". An
    independent critic agreed on both items (2026-11-26). Its should-fix and nits are built
    (DEC-359 addendum 2026-11-26).

- [x] **HC-Q87 — Inside the enemy palace, your weapon never hits the Stronghold
      (`feat/melee-sweeps`, PR 2, critic R2-A2).** Confirm. Your answer to HC-Q76 was "A: aim at
      it to hit it". Your HC-Q78 note says a swing inside a room should not bring the roof down
      on the swinger. So the game does this: when you stand inside the enemy palace, your sword
      and your arrows do not hit the Stronghold. Step outside and aim at the palace, and they
      hit it. Defenders inside are still hit as normal. Options: (A, recommended) keep it as
      built; (B) a weapon also hits the Stronghold from inside the palace when you aim at bare
      floor (the text of option A of HC-Q76). Code names: `AreaHitQuery` rule 1,
      `isOnOutlineFromOutside`; recorded in DEC-322 (1).
  - Answered 2026-11-23 (DEC-344 (4), Owner Calls v68), "Other (note)": "Hitting the walls of the
    stronghold damage hit. Attacking the throne does too. Floors do not count towards the health
    pool, neither does furniture. However, it should be noted that the stronghold is not the
    end-game target; the Emperor is. ... He is not built. Gurshaan or Aryan are supposed to
    handle this." Not built yet: which walls count is asked as HC-Q104 (Owner Calls v71). Lane A
    builds the answer in its own PR on PR 2. Tick this item when that PR is built.
  - Built 2026-11-26 in `feat/palace-stronghold-pool` (DEC-386 (1) addendum and its correction of
    2026-11-26): a hit on an outer wall or on the throne takes the Stronghold's health, also from
    inside the palace. A hit on the palace floor never does, from inside or from outside: the
    floor is the palace map object's, with its own health. The inner ring, the room walls and the
    other furniture keep their own health.

- [x] **HC-Q88 — An ability hit counts as attacking for the AI (`feat/melee-sweeps`, PR 2,
      critic R2-A3).** Confirm. When a Legend hits an enemy with an ability, the AI treats it
      like a basic attack: the enemy's guards and minions turn on that Legend, and a call for
      help can fire. Your Veil note says "whether via basic attack casting or ability casting",
      which supports this. Options: (A, recommended) keep it as built; (B) only a basic attack
      counts. Code names: `CastInstance` records its targets as hits (`EntityStore.recordHits`);
      recorded in DEC-322 (2), correction 2026-11-22.
  - Answered 2026-11-23 (DEC-344 (2), Owner Calls v68): "A: keep it (built): ability hits count
    as attacks". No change.

- [x] **HC-Q104 — Do all the palace walls and the throne share the Stronghold's health?
      (`feat/melee-sweeps` stack, follow-up to HC-Q87, DEC-344 (4)).** Asked on Owner Calls v71,
      2026-11-23, by COMBAT-WEAPONS-ABILITIES-59. Your HC-Q87 note: a hit on the Stronghold's
      walls or its throne damages the Stronghold; floors and furniture do not. Today each palace
      wall has its own health (2,000) and breaks on its own, and the throne is furniture with 100
      health. Options: (A, recommended) every palace wall (outer walls, inner ring, room walls)
      and the throne become part of the Stronghold, as a tower's fort walls are part of the
      tower: a hit on any of them takes the Stronghold's health, and they no longer break on
      their own; (B) only the outer walls and the throne; room walls keep their own health;
      (C) walls keep their own health and also pass the damage on. This changes DEC-217 (13)
      and part of DEC-322 (1). Lane A builds the answer in its own PR on PR 2. Code names:
      `Simulation.spawnStructures` (one body object per structure today), `WorldObjectStore`,
      `AreaHitQuery` rule 1.
  - Answered 2026-11-26 (DEC-386 (1), Owner Calls v98): "B: only the outer walls and the throne;
    room walls keep their own health". The palace's inner ring keeps its own health too (DEC-386
    (1) reading). Lane A builds it in `feat/palace-stronghold-pool`. Tick this item when that
    branch is built.
  - Built 2026-11-26 in `feat/palace-stronghold-pool` (DEC-386 (1) addendum): the outer walls
    and the throne are part of the Stronghold's body (`MapObject.partOf`) and have no health of
    their own; the inner ring and the room walls keep their own health and break on their own.

- [x] **HC-Q122 — After the Stronghold falls, what happens to its outer walls and its throne?
      (`feat/palace-stronghold-pool`, follow-up to HC-Q104, DEC-386 (1); critic r1 Q104-1).**
      Card for Owner Calls v101, 2026-11-26, by COMBAT-WEAPONS-ABILITIES-70 (number from
      PR-REVIEW-COORDINATION-49). The enemy Stronghold falls, and the match goes on: the
      Stronghold is a container, not a win condition (ADR 0021, DEC-71), and the Emperor is the
      target (your HC-Q87 note). Each Stronghold has 58 outer wall pieces and a throne. Built now:
      they all stay standing as ruins for the rest of the match. They block units and shots, and
      nothing can break them. Options: (A) keep that (built); (B) the rule for a lane tower's fort
      (DEC-217 (12), built in PR #98): the piece that took the killing hit falls with the
      Stronghold, and each other piece stands with health of its own and breaks on its own; (C)
      they all fall with the Stronghold. Records: A follows the wall turret answer (DEC-341: the
      pylon "stays as a ruin and blocks"). B follows your fort answer, and DEC-71 says the
      Stronghold's walls "can be destroyed, one segment at a time". No record supports C. No
      recommendation: the records support A and B. If you choose B, say in a note if each piece
      gets half health, as fort walls do. The game keeps A until you answer. Code names:
      `MapObject.partOf`, `WorldObjectStore.removed` (`isRuined`). PR #98's
      `StructureRuins.fallen` reads `partOf` and gives each piece fort tuning, so the #98 merge
      needs a rule per structure definition whatever the answer (DEC-341 merge note).
  - Answered 2026-11-27 (DEC-408, Owner Calls v103): "B: the fort rule: the struck piece
    falls, the others break on their own". It comes with the merge where PR #98
    (`StructureRuins`) meets this branch; the second of the two to reach phase/3 proves it with
    a test. Until then the pieces stay as ruins.

- [ ] **FYI, and one better-than-design item: the Stronghold's fort box
      (`feat/palace-stronghold-pool`, critic r1 Q104-3 and Q104-11, 2026-11-26;
      COMBAT-WEAPONS-ABILITIES-70).** (1) FYI, nothing to decide: the chase rule's fort box of the
      Stronghold (DEC-217 (16), "the Stronghold palace box") is now the box round its outer walls
      and throne, as a lane tower's fort box is the box round its fort. Before HC-Q104 it was the
      box round the palace floor. The box grew by 11 to 14 m on each side, so a unit in the court
      between the palace and the outer walls now counts as inside the fort. A test pins the box
      (`Simulation.strongholdBody.test.ts`). (2) Better than the design, not built: one box does
      two jobs, the quick first test of the Stronghold's outline and its fort box. So the fort box
      moved when the outline grew, and nobody chose it. A separate fort box, built from the
      polygons that the structure's definition names, would keep the two jobs apart. Say "build
      it" and lane A builds it; else nothing changes. Code names: `Footprint.bounds`,
      `DefaultSystemPipeline.fortBoxesOf`, `HealingZones` `fort-box`.

- [ ] **FYI for Samarjit (minion AI owner): three changes to minion AI in PR 2
      (`feat/melee-sweeps`).** Nothing to decide. (1) DEC-326 (2): a minion that is already
      fighting does not leave its fight for a call for help or a better-ranked enemy; only
      minions that are not fighting come to help. (2) DEC-322 (2): a player who hits a unit counts
      as attacking it until the player's next attack is due, so guards and minions answer a
      player's hits (`EntityStore.victimsOf` and `isAttacking`; `attackTargetOf` still gives the
      lock only, and `HordeSystem` keeps reading it). A unit attacks its lock and each other body
      its last attack hit (a union, not "or else"), and an ability's hits count too (DEC-322 (2),
      correction 2026-11-22). A hit counts through the tick the next attack may land (inclusive),
      for the larger of the attack interval and the slowed cooldown (DEC-333 (1)). (3) Rule (1) is in `LeashBehaviour`, so it
      also reaches tower and Stronghold guards, forest-camp mobs and the capture point guards
      (guards follow the minion rules, DEC-144 (C)). A minion that hits its lane objective is not
      "fighting" and still turns to help (Owner Calls card `busy-minion-building`, answered
      2026-11-23: DEC-344 (1)).
      Architecture 18 §6.1 changes to match. Tick this item when Samarjit has read it.

- [x] **HC-Q89 — Shots over lakes and lava rivers (`feat/wall-turrets`, PR 4).** Asked on Owner
      Calls v63, 2026-11-22, from the wall turret work. Can arrows and orbs fly over lakes and
      lava rivers? Built then as option A (they stop there, as at any blocking shape).
  - Answered 2026-11-23 (DEC-345, Owner Calls v68): "B: shots fly over lakes and lava rivers —
    Arrows shot over lava/fire catch fire and apply burn." Built in `feat/shots-over-lava`.

- [x] **HC-Q105 — Does an arrow fly over a camp fire and catch fire? (`feat/shots-over-lava`,
      follow-up to HC-Q89, DEC-345 (3)).** Asked on Owner Calls v71, 2026-11-23, by
      COMBAT-WEAPONS-ABILITIES-59. Your HC-Q89 note: "Arrows shot over lava/fire catch fire and
      apply burn." The only fires on the map are the camp fires in the forest camps. A camp fire
      sits in a ring of stones that blocks units and stops shots, so today an arrow catches fire
      only over a lava river. Options: (A, recommended) shots fly over a camp fire, as over lava,
      and an arrow that crosses one catches fire; units still cannot walk through it; (B) camp
      fires stop shots as today; only lava lights an arrow. Code names: camp fire = furniture
      object `<camp>-fire` (`MapSceneryBuilder`).
  - Updated 2026-11-23 (Owner Calls v83, after pre-PR gate round 1): the burn is now the one in
    the reference table of status effects (`docs/reference/suggestions/more-abilities.md` §7):
    10 damage a second for 3 s. Please also confirm three readings of your HC-Q89 note (built
    this way): (1) only the bow's arrows catch fire; magic orbs, turret bolts and thrown blades
    fly over lava but do not light. (2) A lit arrow stays lit until it lands; flying over a lake
    does not put it out. (3) A lit arrow burns units only; towers and walls take no burn. The
    reference table says buildings take burn too, but buildings have no status effects yet.
  - Answered 2026-11-26 (DEC-386 (2), Owner Calls v98): "A: yes, shots fly over camp fires and
    arrows catch fire there". Built in `feat/shots-over-lava`. The three readings above got no
    note, so they stay as built. The palace kitchen hearths are not camp fires and still stop
    shots (DEC-386 (2)).
  - Correction 2026-11-26 (critic Q105-C-1, C-2; DEC-386 correction): the first build set only the
    flags, so the fire's own body and the forest camp's home still stopped shots; now a shot not
    aimed at them flies over both (HC-Q115, HC-Q116).

- [x] **HC-Q115 — Does an arrow fly over the middle of a camp fire too? (`feat/shots-over-lava`,
      follow-up to HC-Q105, DEC-386 correction 2026-11-26).** Asked on Owner Calls v100,
      2026-11-26, by COMBAT-WEAPONS-ABILITIES-67. Each forest camp has an unseen home at the middle
      of its camp fire. It takes no damage, and a body that takes no damage stopped every shot
      (DEC-317 addendum (5), HC-Q77). Options: (A, built in this rework) an arrow that is not aimed
      at the camp flies over the whole fire, middle included, and catches fire; an arrow aimed at
      the camp still stops there, with no damage; (B) the arrow stops in the middle of the fire, as
      before. Code names: `canShotsFlyOver` on the `forest-camp-*` structure definitions
      (`structureCatalogue.ts`), `Collider.canShotsFlyOver`, `AreaHitQuery.stopsShot`.
  - Answered 2026-11-27 (DEC-409 (1), Owner Calls v103): "A: the arrow flies over the whole
    fire (being built, recommended)". Built as A; nothing changes.

- [x] **HC-Q116 — Do the fires in the palace kitchens also light arrows? (`feat/shots-over-lava`,
      follow-up to HC-Q105).** Asked 2026-11-26 by COMBAT-WEAPONS-ABILITIES-67. Options: (A, today,
      recommended) a kitchen hearth is furniture: it stops arrows and does not light them; (B) a
      hearth works like a camp fire: shots fly over it, and an arrow catches fire there. Note: the
      HC-Q105 card said that the camp fires were the only fires on the map. That was wrong: each
      palace kitchen has a hearth. Not built either way; today's behaviour stays until you answer.
      Code names: `<team>-palace-interior-kitchen-hearth` (`MapPalaceRoomsBuilder`).
  - Answered 2026-11-27 (DEC-409 (2), Owner Calls v103): "if theres a visual "wall" in the
    hearth, then the wall would stop it. if its a bare fire, it makes sense that it would also
    light an arrow." The hearth is a stone block with its fire inside it, so the stone stops
    the arrow. Nothing changes.

- [x] **HC-Q139 — Corner camps: the stone altar sits where the fire goes (`chore/ranged-attacks-fold`,
      follow-up to HC-Q105 and DEC-409, owner call 10).** Card by COMBAT-WEAPONS-ABILITIES-91, 2026-11-27,
      put to the owner by PR-REVIEW-COORDINATION-67 (number from -67). The camp fires come back
      at the centre of every camp on the new camp art. At each of the 4 corner camps, the stone
      altar stands at the centre, where the fire goes. The altar stops arrows, as a kitchen
      hearth's stone does (DEC-409 (2)). Options: (A) the fire sits on the altar; the altar stops
      the arrow, so a corner camp's fire lights no arrow; (B) the fire sits in front of the altar,
      where an arrow can cross it and catch fire; (C) arrows fly over the altar too, so they cross
      the fire and catch fire. Forest camps do not change (DEC-409 (1)). Code names:
      `MapSceneryBuilder.campFire`, `CAMP_FIRE_SIZES` (`campScenery.ts`), the altar foot in
      `campShrineArt.ts`, the `corner-camp` structure.
  - Answered 2026-11-27 (DEC-428): "A", in chat to PR-REVIEW-COORDINATION-67 at about 21:10Z.
    Built as A: the corner camp's fire sits on the altar; the altar stops arrows; the corner
    fire has no `canLightShots` (`CAMP_FIRE_TRAITS`), so no arrow lights there from any side.

- [ ] **HC-B53 — Better than the design, not built: one place describes a body to the shot rule
      (`feat/shots-over-lava`, #169, critic finding R3-2, 2026-11-26; COMBAT-WEAPONS-ABILITIES-70).**
      No change for the player. To decide if a shot stops at a body, the game first writes down
      what the body is (its shape, its collider, its team). Five places write that the same way:
      two in the game and three in tests. Better: one function writes it, and the five places
      call it; it can also hand over only "can shots fly over this body", not the whole collider.
      Not built in #169: it changes the code's structure, and #169 has had its three critic
      rounds. Build it in a small follow-up PR after #169 (A, recommended), or leave it (B)?
      Code names: `ShotStopBody`, `ProjectileSystem.gather`, `LineOfFire.isBlocked`, a factory
      such as `AreaHitQuery.bodyOf`.

- [x] **HC-B41 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: two code tidy-ups in the shots-over-lava work (`feat/shots-over-lava`, HC-Q89,
      pre-PR gate round 1, 2026-11-23; COMBAT-WEAPONS-ABILITIES-62).** Built and tested;
      recorded as DEC-360. Nothing waits on you. No change for the player. (1) Each map shape
      says what it does to a shot: "shots fly over it" and "a shot that flies over it catches
      fire". Before, the flags named the ground ("low ground", "fire"). So if you say yes to
      camp fires in HC-Q105, the change is two flags in one place. (2) One rule decides whether
      a map shape stops a shot, and both places that check it use that rule. Before, each had
      its own copy, and the two copies disagreed over lakes (the critic found it). Code names:
      `canShotsCross`, `canLightShots`, `CollisionQuery.lightsShot`, `doesShapeStopShot`. Say
      "no" to either and it goes back.
  - Added 2026-11-23 (pre-PR gate round 2, DEC-360 addendum): (3) a shot and a moving unit now
    ask the map two different questions: "how far can this shot fly?" and "how far can this unit
    move?". Before, one question with an optional extra part served both, so a later shot that
    left out the extra part would be stopped by a lake. No change for the player. Code names:
    `CollisionQuery.reach` (units, dashes) and `CollisionQuery.shotReach` (shots).
  - Added 2026-11-23 (pre-PR gate round 3, DEC-360 addendum): (4) two checks now share one piece
    of code for bridge decks: "where does this unit or shot first touch a map shape?" and "does
    this shot touch lava?". Before, each check had its own copy. No change for the player. Code
    names: `CollisionResolver.contactWith`, used by `firstContact` and `touches`.
  - Signed off 2026-11-26 (DEC-360, Owner Calls v98): "A: sign off all four (built)".

- [ ] **HC-Q92 — Does destroying a wall turret pay a reward? (`feat/wall-turrets`, PR 4,
      Owner Calls card "WT destroyed reward").** Options: (A, built) yes: structure XP and points,
      like the other structures; (B) no reward. Code names: `StructureDestroyedRule`,
      `ProgressionSystem` (no turret-only code). FYI: a turret that kills a unit gives no kill
      points, XP or ultimate charge to anyone, and assists still count (DEC-79: a non-Legend last
      hit gives no kill).
  - Answered 2026-11-23 (DEC-341): "Only the one who destroys it gets the XP. Its like killing 2
    or 3 heavy minions." Built on `feat/wall-turrets`: 300 XP (`TUNE`) to the Legend that lands
    the killing hit, no team-wide structure XP. Still open: your note names XP only, so the turret
    still gives its team 5 points and counts as a destroyed structure (DEC-212). Say if a turret
    should give no points.
    The level question moved to HC-Q106.

- [x] **HC-Q106 — Does one wall turret lift a Legend by 2 levels? (`feat/wall-turrets`, PR 4).**
      One turret lifts a Legend by 2 levels at every level from 1 to 20. The old rule (DEC-190)
      was at most 1 level. Options: (A, built) keep 2 levels; (B) cap it at 1 level, as the boss
      reward is capped (DEC-237). Also: when a minion lands the last hit, no one gets the XP.
  - Answered 2026-11-26 (DEC-389): "A: keep 2 levels (built)". Nothing changes on
    `feat/wall-turrets`.

- [x] **HC-Q118 — What type of weapon are the Colossus's Bastions? (`feat/start-weapons`, PR 3
      W3, Owner Calls v100).** You said yes to the Bastions at 120 damage every 1.6 s (DEC-387).
      They are not built yet, because each weapon has one weapon type and reference 07 gives the
      Bastions none. Until you answer, the Colossus starts with the Wuuthrad battle axe. The type
      does not change how a weapon hits. Options: (A, recommended) a new type, Shield, because the
      Bastions are walls on the arms; (B) Glove, like the Raptor Talons. Either way the Bastions
      are one weapon file and one line in the Colossus spec. Code names: `WeaponClass` in
      `content/weapons/weapons.types.ts`; DEC-387 (7).
  - Answered 2026-11-27 (DEC-407, Owner Calls v103): "A: a new weapon type, Shield" and the
    Bastions are dual-wielded, like the dual blades. Built in `feat/shots-over-lava` (fold
    unit U1): `content/weapons/bastions.ts`, and the Colossus starts with them.

- [ ] **HC-B48 — Better than the design, sign-off asked: 3 code ideas from the critic
      (`feat/start-weapons`, PR 3, critic rounds 1 to 3, 2026-11-26;
      COMBAT-WEAPONS-ABILITIES-68 and -72).** Nothing changes in play.
      (1) Read a Legend's sub-class once when it spawns. Not built yet. Today a Legend
      that spawns reads its sub-class twice: once for its start weapon and once for its
      abilities. Better: one step reads the sub-class once and gives the abilities, the start
      weapon and, after PR #156, the second weapon. When: in PR #156's loadout code, after #156
      merges. Say "no" and the two reads stay. Code names: `loadoutOf(spec, legend)` replaces
      `kitOf`, `primaryWeaponIdOf` and #156's inline `spec?.secondaryWeaponId ?? null`, in the
      `Loadout` construction of `Legend`; DEC-387.
      (2) Built (critic round 2): one check now decides which Legend classes may hold a weapon.
      It runs on each sub-class's start weapon and each class's default weapon (and, after #156
      merges, the second weapon). Before, only the start weapon was checked, and that check had
      its own copy of the rule. Every sub-class and class in the game today passes it. Say "no"
      and the check goes back to the start weapon only. Code names:
      `content/weapons/isWeaponAllowedFor.ts`, `SpecWeaponAllowedRule`,
      `DefaultWeaponAllowedRule`, #156's `SecondaryWeaponRule`; DEC-387 (10).
      (3) Not built (critic round 3, after the last critic loop): the check in (2) runs in two
      content rules, one for sub-classes and one for classes. Better: one rule that first finds
      the weapon to check for a class or a sub-class, as the abilities check already does. Then
      #156's second weapon adds one field, not a third rule. The gain is small: the two rules
      already share the check itself. Options: (A) do it in a follow-up PR; (B) leave it as it
      is. Code names: one `WeaponAllowedRule` (the 05 §12 name) with a
      `weaponSubjectOf(definition, legends)` resolver, as `KitInPoolRule` + `kitSubjectOf`.

- [x] **HC-B38 — Better than the design, sign-off asked: 5 code ideas from the critic
      (`feat/wall-turrets`, PR 4, critic rounds 4 and 5, 2026-11-23; PR-REVIEW-ASSIST-38/39).**
      Nothing changes in play. Say "no" to a built item and it goes back.
      (1) Built (coordinator ruling): the `structure-destroyed` event names the structure's
      content id (`definitionId`), so the XP code does not look the structure up in the store.
      (2) Not built yet: a setting per structure for what its body leaves (a ruin that blocks, or
      open ground). Today every body leaves a ruin that blocks, so the setting has one value. It
      goes in when the tower-ruins work (#98) merges (the merge note in DEC-341 (2)).
      (3) Not built: one state field (standing, ruin, destroyed) on each map object in place of
      `isDestroyed` and `isRuined`. It changes the golden replay hashes of every open PR.
      (4) Not better: one table for the team-kill XP and the destroyer-only XP. They pay different
      people on different events and share no data.
      (5) Built (critic round 5): the map view picks one ruin look per fallen object (one ruin over
      the whole box, or one ruin per wall piece) and uses it both to cull and to draw.
  - Answered 2026-11-26 (DEC-389): "A: sign off (1) to (5) as above — build 3 if we can somehow
    get it in cleaner." (1), (4) and (5) stay as built; (2) waits for #98. (3) is built on
    `feat/wall-turrets`: `MapObjectSnapshot.condition` (standing, ruin, destroyed). No pinned
    replay hash covers map objects, so no golden hash changed.

- [x] **HC-B42 — Better than the design, sign-off asked: 4 code ideas from the tower-orb
      critic, built (`feat/tower-orbs`, critic rounds 1 to 3, 2026-11-23; DEC-362;
      PR-REVIEW-ASSIST-41 to -43).** Nothing changes in play. Say "no" to a built item and it goes
      back. (1) The orb blast uses the one shared rule for "which bodies does an area hit"
      (`AreaHitQuery`, with a family filter). So a unit that cannot take damage would not be
      hit either. No unit is in that state today. (2) The game refuses bad turret and orb data
      at load: a turret with no ammo, ammo on a structure that is not a turret, an arc shot
      that slows down before its end. One shared check loop runs these rules, and the shot id
      check uses the shared id rule (critic round 3). (3) The client picks how a shot looks in the air (streak or orb) from its own
      table. (4) The blast size reaches the screen from the shot itself. (5) Not built: one
      "flight" object for all arc-shot code (each place does a different job in a different
      code layer, and the flight part needs code that two of those layers may not use); a
      turret shot that names its target unit (it cannot aim at an enemy palace or gate, which
      are too far away; when two units stand where a shot lands, the first in the game's list
      takes the hit, because the shot lands on a point, not on a unit); two small code
      clean-ups that save little (DEC-362 (7)).
  - Answered 2026-11-26 (DEC-362): "A: sign off all four (built)" (Owner Calls version 98).

- [x] **HC-Q93 — Where does a wall turret's bolt stop? (`feat/wall-turrets`, PR 4, Owner Calls
      card "WT bolt stop").** A turret aims where its target will be. Options: (A, recommended,
      not built yet) the bolt stops at that point and damages what is there; your HC-Q77 note
      ("A tower shoots at where its target is or is about to be") and game design 03 ("fire at
      destination") support it; (B, built now) the bolt flies on to its full range and hits the
      first body it touches. A is a content flag and a few lines where the bolt is made. Code
      names: `content/projectiles/turretBolt.ts`, `turretHeavyBolt.ts` (`range`, `TUNE`).
  - Answered 2026-11-23 (DEC-341): an arc shot from above, with a ground shadow, that lands where
    the target would be and lodges in the ground. Built in the tower-orb PR (DEC-342),
    stacked on #163, for the turret bolts and the tower orbs.

- [x] **HC-Q96 — How far does a lane tower shoot? (`feat/tower-orbs`, Owner Calls v70, card "ORB
      range").** Both lane towers (production and buff) use the same range. All distances count
      from the tower centre. Options: (A, built) 26 m, about 10 m outside the fort wall: the
      tower covers its fort and the ground in front of it; (B) 22 m, a narrow strip; (C) 30 m,
      a wide area that is hard to enter without minions. Built as option A, marked `TUNE`; the
      orb PR waits for the answer. Code names: `LANE_TOWER_REACH_FROM_CENTRE` in
      `content/ai/turret.ts`.
  - Answered 2026-11-26 (DEC-366): "30 m: about 14 m outside the fort wall" (option C, not the
    built option A). The code changed from 26 m to 30 m.

- [x] **HC-Q97 — How hard and how fast does a lane tower hit? (`feat/tower-orbs`, card "ORB
      damage").** This is the damage of one orb on the unit it aims at, and the time between two
      orbs. Options: (A, built) 120 damage every 2 s: a light minion dies to 2 orbs, a level-1
      Warrior alone under the tower dies in about 9 s; (B) 200 damage every 3 s: a light minion
      dies to 1 orb, a level-1 Warrior in about 7 s; (C) 80 damage every 1.5 s: steady damage,
      weaker on clumps. Built as option A, marked `TUNE`; the orb PR waits for the answer. Code
      names: `damage` and `interval` of the `tower-orb` entry in
      `content/structures/turretAmmo.ts`.
  - Answered 2026-11-26 (DEC-366): "120 damage every 2 s" (A, built).

- [x] **HC-Q98 — How big is the orb blast? (`feat/tower-orbs`, card "ORB splash").** Each enemy
      unit in the blast takes damage. Your own team and buildings take none. Options: (A, built)
      3 m blast, full damage at the centre and half at the edge; (B) 3 m blast, full damage
      everywhere in it; (C) 2 m blast, full damage everywhere in it. Built as option A, marked
      `TUNE`; the orb PR waits for the answer. Code names: `splash` (`radius`,
      `edgeMultiplier`) of the `tower-orb` entry in `content/structures/turretAmmo.ts`.
  - Answered 2026-11-26 (DEC-366): "3 m blast: full damage at the centre, half damage at the edge"
    (A, built).

- [x] **HC-Q99 — How does the orb fly? (`feat/tower-orbs`, card "ORB flight").** Options: (A,
      built) like the wall turret bolt: from above in an arc, with a shadow on the ground; it
      bursts where it lands; walls and units on the way do not stop it; speed 20 m/s. At 26 m it
      flies about 1.3 s, so a Legend that turns can dodge it, and the tower can hit an enemy
      inside its own fort court; (B) straight: it flies flat and bursts on the first unit or
      wall it touches, so a minion in front of a Legend takes the orb and a fort wall can block
      it. Built as option A, marked `TUNE`; the orb PR waits for the answer. A change to B
      changes how the orb moves, not only a number. Code names: `isArc` and `maxSpeed` in
      `content/projectiles/towerOrb.ts`.
  - Card "ORB flight over cliffs" (Owner Calls v86, part of HC-Q99): do the bolts and orbs also
    fly over cliffs, mountains and the map edge? (A, built) yes: nothing on the way stops an arc
    shot; (B) a cliff or a mountain on the way stops the shot (a code change: the arc shot
    checks the ground on its way). DEC-342 (2) marks the built behaviour as a reading.
  - Answered 2026-11-26 (DEC-366): "Like the bolt: from above in an arc, with a shadow; it explodes
    where it lands; walls and units on the way do not stop it. Speed 20 m/s" (A, built). Card
    "ORB flight over cliffs": "Yes: nothing on the way stops an arc shot, also cliffs, mountains
    and the map edge (built)" (A, built).

- [x] **HC-Q100 — Which enemy does a lane tower shoot first? (`feat/tower-orbs`, card "ORB
      targets").** The tower shoots enemy units only. Options: (A, built) as the wall turrets: if
      an enemy Legend hit one of your Legends near the tower in the last 3 s, shoot it at once;
      else the nearest enemy; (B) minions first: Legends only when no enemy minion is in range,
      or when one hits your Legend; (C) Legends first: always an enemy Legend in range before
      any minion. Built as option A, marked `TUNE`; the orb PR waits for the answer. Code
      names: `priority` of `LANE_TOWER` in `content/ai/turret.ts`. Options B and C each need
      one new priority entry (a `TurretTargetPriority` member and its line in
      `ai/turretTarget.ts`), not only a content change.
  - Answered 2026-11-26 (DEC-366): "As the wall turrets: if an enemy Legend hit one of your Legends
    near the tower in the last 3 s, shoot it at once; else the nearest enemy" (A, built).

- [x] **HC-Q114 — May a tower orb hit a Legend who runs out past 30 m? (`feat/tower-orbs`, card
      "HC-Q114 orb lands past 30 m", tower-orb critic round 4 S3, 2026-11-26;
      PR-REVIEW-ASSIST-46).** A lane tower picks targets only inside 30 m of its centre
      (DEC-366). It aims an orb at the place where the target will be when the orb lands. When a
      Legend at the edge runs straight away, that place is past 30 m, and the orb flies there, up
      to its range cap (the reach plus the lead margin). Options: (A, built) the orb follows a
      runner past 30 m, as the wall turret bolts do; (B) the orb never lands past 30 m, so a
      Legend at the edge who runs straight away escapes the shot. The orb PR does not wait on the
      answer: A needs no change, B changes one number. Code names: `range` of `TOWER_ORB` in
      `content/projectiles/towerOrb.ts` (B sets it to the reach); `ai/predictiveAim.ts`.
  - Answered 2026-11-27 (DEC-400): "A: the orb follows a runner past 30 m (built)" (Owner Calls
    version 103). The code does not change.

- [ ] **HC-B67 — Better than the design, sign-off asked: one shared search grid
      (`fix/tower-orbs-windows-timeout`, the #168 speed fix, pre-PR critic, 2026-11-27;
      PLAYER-STACK-FOLD-2; Owner Calls v109 card "HC-B67 one shared search grid").** Nothing
      changes in play. The speed fix gave the map-object check its own search grid. The collision
      code already has a grid built the same way (same cell size, same cell loop). The collision
      grid also has no guard against a box at infinity, so one bad position can make a query
      loop without end. Options: (A, recommended) after the demo, one follow-up PR moves both
      grids onto one shared helper, so the grid code exists once and has the guard; (B) keep the
      two grids. Not built tonight: it touches the collision code on demo night. Code names:
      `WorldObjectStore.blockingAt` (`state/`), `physics/StaticCollisionIndex`, a new
      `utils/BoxGrid.ts`; architecture 10 §5 and the 02 key-files list change.

- [ ] **HC-B70 — Better than the design, sign-off asked: two tidy-ups where arc shots and lit
      shots meet (`chore/wall-turrets-fold`, the wall-turrets fold, pre-PR critic, 2026-11-27;
      PLAYER-STACK-FOLD-5).** Nothing changes in play today. The fold joins two features: arc
      shots, which fly over walls and units (tower orbs, turret bolts, DEC-342), and shots that
      catch fire over lava (DEC-345). (1) An arc shot never catches fire: it flies over
      everything, so the lava check never runs for it. No arc shot ships with a fire effect, so
      nothing is lost now. But if someone gives an arc shot a fire effect, the game loads it and
      the fire never happens. Options: (A, recommended) a content check refuses an arc shot with
      a fire effect, so the mistake shows when the game loads; (B) arc shots catch fire over lava
      too (new play, your call). (2) Code only: the shot's flight state takes "is it an arc
      shot" as a bare true or false before the fire effect, so a reader sees `false` with no
      name. Options: (A, recommended) named options; (B) keep it. Not built in the fold: a fold
      only joins branches, and (1) B is your call. Code names: the `ProjectileFlight`
      constructor (`components/`), a new `ArcShotLitRule` next to `ArcShotSpeedRule`
      (`content/validation/`), `isArc` and `litOnHit` in `content/projectiles/projectiles.types.ts`.

- [ ] **HC-B71 — Cathedral gem: a shot test to add and three code ideas from the player-stack
      fold critics (fold U5, `chore/ranged-attacks-fold`, merge critics, 2026-11-27;
      COMBAT-WEAPONS-ABILITIES-85, -86 and -87).** Finding only, not built: no new work on demo
      night. (1) Not verified: an earlier critic read that a held-attack shot (a bow or staff
      shot aimed at the gem) can stop on the stone under the gem, so the gem does not strike
      back. A second reading says no: the stone is inside the gem's hit circle, and a shot that
      meets a body and a wall at the same distance hits the body. A test decides. A weapon sweep,
      a straight shot and a damaging ability area that touch the gem reach it (DEC-292). (2) The
      old client gem pick (`findGemAt`) has no caller now, so it can go. (3) Code idea: the
      Legend drawing code draws the swing wedge in two places; one base method can draw it once
      and let the sprite look replace only the figure. (4) Code idea (also HC-B69 (1), lane B):
      the check "the gem answers a hit" looks for the gem's own component; a flag on the
      structure's content would let a second such body work without a code change. Code names:
      (1) `ProjectileSystem.firstBody`, `isTouchedBeforeWall`, `CathedralInteriorBuilder`
      (`gemPlinth`); (2) `findGemAt` (`state/`, exported from `index.ts`); (3) `LegendView.draw`,
      `LegendSpriteView.draw`, `drawSwingWedge`; (4) `EntityStore.ignoresHits`,
      `CathedralGemState`. Architecture 07 (the Cathedral gem status note) points here.

- [ ] **HC-B36 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: one health pool for a wall turret, and the wall turret code layout
      (`feat/wall-turrets`, PR 4, pre-PR gate round 1, 2026-11-22; PR-REVIEW-ASSIST-34).**
      Built and tested. Nothing waits on you. Say "no" to an item and it goes back.
      (1) DEC-332: a wall turret and the pylon under it have one health bar and die together,
      like a lane tower and its fort. This changes your DEC-217 (13) text, "Only towers share one
      health pool with their fort". (2) DEC-335: only the code layout changes, so the game plays
      the same. A turret fires through the same attack code as Legends and mobs. Its target rules
      are a list in its content file. It checks its line of fire with the ammo it will fire.
      One critic item was rejected: keeping the launch shapes' ids
      on each bolt gives the same result as the built rule (DEC-334) and adds saved state.
      FYI for Samarjit (minion AI owner): a lane minion does not yet treat an enemy wall turret
      that shoots an allied minion as a target (architecture 11 §4.3, priority (4)). The minion
      aggro entry `turret-attacking-ally-minion` never matches, because `unitClassOf` does not map
      the `turret` kind (`content/ai/unitClasses.ts`). Map `turret` there to turn it on. Tick
      this part when Samarjit has read it.
  - Answered 2026-11-26 (DEC-388): "B: give the pylon its own health bar". It replaces DEC-332
    (1); DEC-335 (2) stays signed off. Built on `feat/wall-turrets`: the pylon and the turret
    each have a health bar; the pylon's fall takes the turret with it, and the turret's fall
    leaves the pylon. The pylon's health and the reward when it takes the turret are defaults on
    a new card (DEC-388 (4)). Only the FYI for Samarjit stays open: tick this item when he has
    read it.

- [x] **HC-Q120 — Wall turret pylon defaults (DEC-388; `feat/wall-turrets`, PR 4).** Owner card
      HC-Q120 on Owner Calls v101. (1) The pylon's health is 600, provisional. (2) The turret's
      XP goes to the pylon's destroyer. (3) The pylon takes the turret's breakability rule.
      Built as these defaults. Say "no" to an item and it goes back.
  - Answered 2026-11-27 (DEC-396): (1) B, 2,000; (2) A; (3) A.

- [ ] **Better than design: three items from the #136 phase/3 merge critic (2026-11-27). Not
      built; each has a planned place.** (1) After a Duel round and after a respawn, the code
      resets the Legend and then readies its abilities on the next line, in two places
      (`DuelRoundSystem`, `RespawnSystem`). Better: the shared reset (`LegendReset.apply`)
      readies the abilities itself. Planned in the DEC-411 (3) follow-up PR, which changes
      `LegendReset` anyway. (2) `PlayerCommands` takes six arguments in a fixed order, so two
      branches that each add one conflict (#148 and #150 add `casts` fifth; #136 adds `views`
      fifth). Better: one named object (`PlayerCommandsDeps`), as `MatchDeps` does. Planned in
      fold unit U5, where those call sites meet. (3) `ProgressionSystem.ts` has 330 lines (the
      guide is about 300). Better: a `CampAwards` helper beside `CheckpointAwards` takes the camp
      clear bonus, so both reward helpers have one shape. Planned as a small follow-up PR
      (combat lane A) after the fold. Approve each, or say which to leave.

- [x] **HC-B31 — A repair to a guardrail needs only a row in the decisions log (DEC-331 critic,
      2026-11-22; better than the design, owner sign-off asked).** Owner: sholtzman.
      `docs/process/guardrails.md` §4 and `docs/process/sdlc.md` §6 ask for an ADR for every
      change to a guardrail. Three harness fixes did not write one: DEC-254 (CI timeout 25
      minutes), DEC-276 (Stop hook checks only changed files) and DEC-331 (hook scripts named
      from the project root). The owner waived the ADR for DEC-254 and DEC-276 one at a time;
      the DEC-331 waiver is pending. Proposal: add one rule to both docs. A repair that makes a
      guardrail do again what the docs already say needs only a row in the decisions log. A
      change to what a guardrail does still needs an ADR. If signed off, this rule also covers
      DEC-331.
  - Answered 2026-11-23 (Owner Calls page, DEC-352): "A rule for all such repairs: a repair
    that makes a guardrail do again what the docs say needs only a decisions-log row. A change
    to what a guardrail does still needs an ADR. The rule also covers this fix". Applied on
    `fix/hook-project-dir` (PR #155): the rule is in `docs/process/guardrails.md` §4 and
    `docs/process/sdlc.md` §6, and the DEC-331 row cites DEC-352 in place of the pending waiver.

- [x] **Better than design: five Legend sprite items (#170 pre-PR critic, 2026-11-25).** Not
      built in #170; each would be a small follow-up PR if you agree. Owner Calls cards
      PR170 (8) to (12) ask the same. (BTD1) Feet in the atlas data: each sheet's ground line
      goes into the atlas data, and the renderer stands the sprite on it. The views then pass
      only the unit's position, and `LegendSpriteView` loses its `groundOffset`. (BTD2) One
      atlas group family: today a new Legend sheet needs a new group name in four files
      (`AssetManifest.types.ts`, `bridge/events.ts`, `assetsSlice.ts`, `legendSpriteSheets.ts`)
      and its own manifest group. One group family (load a sheet by its manifest id) needs one
      manifest line and one table row. The manifest test then checks the real group files;
      today it gives each sheet a pretend file of its own. (BTD3) A uniform grid: the manifest
      entry carries `columns` and `rows`, and `SpriteAtlasLoader` checks them, in place of
      architecture 14 §11's `'image'` type plus a JSON frame table. (BTD4) Scaling at draw time:
      one `drawImage` with smoothing off scales the cell to the current zoom. Architecture 08 §4
      pre-scales the frames when the atlas loads, which cannot give 1:1 copies at every zoom.
      (BTD5) The frame time in `EntityDrawState`: the sprite view reads the frame tick that
      `Match.render` sets through `LegendSprites.setFrameTick`, a hidden order dependency
      on `render()`. Decision: …
      Answered 2026-11-27 (DEC-398): "yes" to each of cards PR170 (8) to (12). BTD3 (card 10) and
      BTD4 (card 11) were built as answered; BTD1 (card 8), BTD2 (card 9) and BTD5 (card 12) are
      built in the #170 follow-up PR (`fix/legend-sprites-dec378`), and architecture 08 §4, §8 and
      14 §11 now say it.

- [x] **Better than design: two more Legend sprite items (#170 critic round 2, 2026-11-26).** Not
      built in #170. Owner Calls cards PR170 (13) and (14) ask the same. (BTD7)
      `visualRadiusOf?` serves two queries: the hit radius for pointer targeting and the anchor
      for the health bar (the top of the art). They are equal for discs and differ for standing
      sprites. Split it into `visualRadiusOf?` and `visualTopOf?`. It touches PR #90 and
      PR #170. (BTD8) Architecture 14 §11 plans `get<T>(id): T`, which is an unchecked cast by
      design. One typed accessor per asset type (as `atlases(group)` in #170) removes the cast.
      This changes the design text, not the code. Decision: …
      Answered 2026-11-27 (DEC-398 / DEC-424): BTD7 (card PR170 (13)) "A: keep two separate
      sizes"; `visualTopOf?` and `visualRadiusOf?` are built in the #170 follow-up PR. BTD8 (card
      PR170 (14)) "A: one checked lookup per kind of file"; architecture 14 §11 now says it.

- [x] **Licence class of the Magus sprite sheets (#170 pre-PR critic S11, 2026-11-25).** A
      contributor made the six Magus sheets (Catalyst, Oracle, Heretic; 1x and 2x) with AI from
      your card art. The manifest gives them the licence `owner` ("Owner-made for Eternalus").
      ADR 0028 gives contributor-made art its own class. Keep `owner`, or move them to a
      contributor class (`user-authorised-art` or a new one)? Owner Calls card PR170 (7) asks
      the same. Decision: …
      Answered 2026-11-27 (DEC-398): "A: keep them under your licence (as built)". The Magus
      sheets keep the licence `owner`; nothing changes.

- [x] **The gem eruption and the Greater Boss: choices to confirm (Aryan Walanj, 2026-11-22,
      `feat/cathedral-eruption-boss`).** Sam (2026-11-15, chat): the boss is in, sprint 3.6 is
      Aryan's, `GuardController` is the interim. Built: at mid-game (DEC-81, 15:00 of the 30-minute
      plan) the gem erupts: the gem entity is removed, and one neutral `greater-boss` spawns at the
      Cathedral's centre, once, with one basic attack and no moves. Every number is `TUNE`; please
      confirm or replace each.
      (1) **Cut-scene (Aryan's design, 2026-11-22).** The camera turns to the Cathedral 1.5 s before
      the eruption, the gem bursts (white flash, two purple rings, a short shake) and the camera holds
      2.5 s, then returns. The match keeps running, the player keeps control, and a fresh move press
      skips it. Not in a Duel. (2) **Size.** Footprint radius 2.5 m (Aryan; reference 04 "obscenely
      massive"). A body that big would widen every guard's DEC-144/DEC-181 leash sum, so the boss
      counts as no other guard's target: a map test checks that no other guard post reaches its zone.
      Its own plan has a 7 m tolerance (1.49 m walk + 2.5 + 1.25 + 1.5 m stance). (3) **Health.**
      balancing.md's 40 × refHealth at level 7, refHealth(L) = 650 × 1.08^(L − 1), so 41,259 (level 7
      was set for a 20-minute match). (4) **Hit.** One basic attack of 0.45 × refHealth = 464 every
      2.5 s, reach 1.5 m. (5) **Movement and vision.** The heavy minion's speed (2.8 m/s), acceleration (14) and mass
      (3.125), and a vision radius of 25 m (the zone's radius): none has a reference value. (6) **Zone.** A 25 m circle
      around the Cathedral capture zone's centre (balancing.md "centre zone, radius 25 m"); the zone is
      the boss's guard home. Does it also lock the Cathedral's capture while it lives, as the
      mini-boss locks its zone? (7) **Respawn.** None. (8) **Reward.** DEC-237's flat 5 levels (see "killer only
      or whole team?"); it takes 25% of a minion's hit.
      (9) `boss-summoned` names its kind as `heavy-mob` until the `GreaterBoss` class lands.
      (10) **Other guards near the boss.** No other guard counts the boss in its leash sum. A map
      test checks that no other guard post on the default map (seeds 1 to 3) reaches its zone. But
      a Cathedral checkpoint's defenders (#130) are leashed to the capture zone itself, so they
      will fight the boss. Is that intended, or should the defenders leave it alone?
  - **Answered 2026-11-26 by DEC-370 and DEC-371** (PR #160 R5). (1) The cut-scene plays only
    near the Cathedral; the burst shows on the minimap. (2), (3), (5) and (7) stay as built. (4),
    (8) and the move order are #164's. (6) The boss locks the Cathedral's capture. (9) is a code
    interim, no question. (10) No defenders while the boss lives (the lock), and the eruption
    kills every unit in the Cathedral. Built in `feat/cathedral-eruption-boss`; open follow-ups
    are the item below.

- [x] **The eruption's blast and the cut-scene's reach: three readings to confirm (Aryan
      Walanj, 2026-11-26, PR #160 R5).** (1) **Who dies.** "if any defenders or entities are in the
      cathedral when the boss erupts, they die to the explosion" is built as every unit, Legends
      too, standing in the Cathedral's capture zone (the whole building, DEC-145), on the tick
      after the eruption. (2) **Credit.** The blast is no team's: no kill, points or XP for anyone
      (swholtzman sends you a card for (1) and (2)). (3) **"Near".** The cut-scene plays for a
      player whose Legend is within 50 m of the gem (twice the 25 m centre zone; `TUNE`, no
      reference value). A player farther away sees the burst on the minimap only while the
      Cathedral is on it (the minimap shows 200 m around the player, DEC-182). Confirm or give
      values.
  - **Answered 2026-11-27 by DEC-415** (Owner Calls v103). (1) and (2): every unit dies, Legends
    too, with no kill credit, as built. (3): 50 m, as built.

- [ ] **Better than design: the blast's "kill" hit in the damage design (swholtzman reviewer,
      2026-11-27, critic on PR #160 R6 S1).** For sign-off. The eruption blast now uses
      `DamagePipeline.kill`: one hit for the unit's whole health that no damage rule can shrink or
      block, so a strong minion or a unit with a damage-reduction status still dies. Architecture
      05 §9 records `kill` only in its "Implementation status" note, and its design text says every
      hit runs the fixed rule order. (1) Add one line for `kill` to the §9 design text. (2)
      Optional while `kill` has one caller: split the rules into gates (unbreakable walls, friendly
      fire), which `kill` would keep, and scalers (statuses, minion strength, boss share), which it
      skips.

- [ ] **The Greater Boss kill on the scoreboard (PR #164 critic, 2026-11-27).** Today the
      scoreboard shows no kill and no points for any boss kill (`MobDeathRule` skips
      `SCORING.bossIds`). DEC-79 says only that bosses "give no personal points"; it does not say
      whether the kill counts. DEC-416 quotes you: "if the legend is credited with the kill in the
      scoreboard, they should get the 5." **A** (recommended): keep it as built; a boss kill shows
      no kill and no points. **B**: the scoreboard shows the boss kill, with 0 points, for the
      Legend that gets the 5 levels. B also overrides DEC-79's "A non-Legend last hit gives no
      kill": when a minion or a tower lands the last hit, the kill shows for its team's Legend
      that hit the boss last. With B, the critic's better design is one last-hitter rule that the
      scoreboard and the 5 levels both read, so both name the same Legend.

- [ ] **Better than design: `KillCredit` has two jobs (PR #164 critic, 2026-11-27).** For
      sign-off; not built. `combat/KillCredit` decides who a death by the Cathedral gem counts for
      (DEC-346), and it also keeps each team's last Legend hitter on a boss (`LastLegendHits`,
      DEC-416). Proposal: `DamagePipeline` takes a list of hit recorders; the last-Legend-hitter
      memory becomes its own recorder, and `KillCredit` keeps only the gem credit. Nothing a
      player sees changes. It changes the `DamagePipeline` constructor that #160 and #164 use, so
      it waits for both to merge.

- [ ] **Better than design: one "is this a Legend?" test (PR #164 critic round 2, 2026-11-27).**
      For sign-off; not built. Core answers "is this unit a Legend?" in two ways: a
      `family === 'legend'` test in seven places (`KillCredit`, `CheckpointAwards` twice,
      `match/Scoring`, `state/AllyDamageTally`, `OutOfCombatHealingSystem`, `TeamKillAwards`) and
      `ProgressionSystem.legendOf` (the definition's kind). The Greater Boss award uses both: it
      pays by `legendOf` and names the last hitter by family. The two agree for every unit a match
      builds today, but nothing keeps them aligned. Proposal: one type guard (for example
      `entities/isLegend.ts`, `entity is Legend`) that every place uses. Nothing a player sees
      changes.

- [ ] **The Greater Boss's BossController: slam and entrance roar (Aryan Walanj, 2026-11-16,
      `feat/cathedral-boss-controller`).** Built per architecture 11 §4.6 for the Greater Boss
      only: `entrance → roam → telegraph → execute → recover → roam`, the slam, and the roar as
      its entrance. balancing.md gives "heavy move 0.45 × refHealth, 2.5 s" and "6 moves (two
      sweeps, slam, beam, charge, roar)" but none of the numbers below, so each is `TUNE`
      (`content/ai/bosses/greaterBoss.ts`); please confirm or replace. (1) Slam radius 4 m and
      start range 4 m (the Sentinel's Slam radius, the only slam radius in the docs). (2) Slam
      damage: the heavy move, 464. Which of the six moves are heavy and which light (0.15 ×)?
      (3) Slam knockback and knockup: none yet (the Sentinel's Slam has 3 m and 0.8 s). Add them?
      (4) Telegraph 1 s, recover 1 s, cooldown 2.5 s (balancing.md's interval, landing to
      landing). (5) Roam: a new point every 3 s or on arrival (1 m), at least 3 m inside the
      zone's edge; doc 11 says "every cadence" with no number. (6) Target: the nearest
      non-neutral unit inside the 25 m zone, minions included. Doc 11 asks for a bias toward the
      highest recent damage dealer: over what window, and how strong against distance? (7) The
      slam hits every non-neutral unit whose centre is within 4 m (body edges ignored), never
      structures or neutral camp mobs. (8) Entrance roar: balancing.md gives the GreaterBoss's roar
      no effect (the MiniBoss's is a "concussion aura"), so the entrance is the `boss-entrance`
      event and a 2 s pause with no gameplay effect. Should it knock back, stun or slow, with what
      radius and length? (9) The boss's old melee `attack` stays in its definition, unused.
      (10) Can a stun or other `cannot-cast` status stop a boss move? Today nothing stops one.

- [ ] **The Greater Boss's sweep (Aryan Walanj, 2026-11-20, `feat/cathedral-boss-moves`).**
      balancing.md gives the sweep "cone knockback" (the MiniBoss row) and the GreaterBoss's light
      moves 0.15 × refHealth (155), nothing else, so these are `TUNE`
      (`content/ai/bosses/greaterBoss.ts`); please confirm or replace. (1) Cone 6 m long, 60°
      either side of the boss's facing (120° in all); it starts once the target is within 6 m.
      (2) Knockback 3 m straight away from the boss (the Sentinel's Slam value, the only
      knockback in the docs); mass is not read yet. (3) Telegraph 1 s, recover 1 s, cooldown
      2.5 s (balancing.md gives an interval only for heavy moves). (4) The knockback is a
      one-step push that stops at walls (doc 10's impulse, mass and friction model is not built);
      OK as the interim? (5) The cone points where the boss faces when it lands (its last walk,
      toward its target), so a Legend can sidestep during the telegraph. Should it aim at the
      target instead?
  - **(5) and the telegraph in (3) answered 2026-11-26 by DEC-371 E9** (Owner Calls v98). The cone
    keeps pointing where the boss faces (as built), and the telegraph of both sweeps is 0.5 s.
    Built in PR #164. The recover and the cooldown in (3) stay open.

- [ ] **The Greater Boss's charge (Aryan Walanj, 2026-11-20, `feat/cathedral-boss-moves`).**
      balancing.md gives only the heavy move (0.45 × refHealth, 464, every 2.5 s), so these are
      `TUNE` (`content/ai/bosses/greaterBoss.ts`); please confirm or replace. (1) Length 10 m; it
      starts once the target is within 10 m. (2) Width: the boss's own body (5 m); a unit whose
      centre is on that path is hit. (3) The dash is one step (no dash speed in the docs), stops at
      walls and is cut short at the 25 m zone's edge; hits are taken along the path inside the
      zone, even past a wall that stops the boss. (4) No knockback on the units it hits. Add one?
      (5) Telegraph 1 s, recover 1 s.

- [ ] **The Greater Boss's second sweep and beam (Aryan Walanj, 2026-11-20,
      `feat/cathedral-boss-moves`).** balancing.md names "two sweeps" and a "beam" and nothing
      more, and doc 11 §4.6 gives only the move fields; so these are `TUNE`
      (`content/ai/bosses/greaterBoss.ts`). (1) Nothing tells the two sweeps apart: the second is
      the first with a wider cone, 90° either side (a half circle) instead of 60°. What should
      the difference be? (2) The beam is the Magus's Death Ray size (30 m × 1.5 m, balancing.md),
      the only beam in the docs, as one hit (no channel). (3) Is the beam heavy (0.45 ×
      refHealth, 464, as built) or light (0.15 ×, 155)? (4) Walls do not stop the beam (core has
      no line-of-sight trace yet). Should they? (5) Telegraph 1 s, recover 1 s; the beam's
      cooldown is the heavy moves' 2.5 s.

- [ ] **The Greater Boss's move rotation and roar (Aryan Walanj, 2026-11-20,
      `feat/cathedral-boss-moves`).** At Aryan's request the boss uses its six moves in a fixed
      rotation: slam, sweep, wide sweep, beam, charge, roar, then again. The next move waits (the
      boss chases) until a target is in its range and it is off cooldown. (1) Doc 11 §4.6 asks for
      a utility pick (distance, targets in the area, cooldown) with a seeded weighted pick. Keep
      the rotation, or build that pick, and with what weights? (2) Which order? balancing.md lists
      "two sweeps, slam, beam, charge, roar"; the slam comes first here. (3) The roar is a move
      with no effect (range: the whole 25 m zone; telegraph 1 s, recover 1 s, cooldown 2.5 s, all
      `TUNE`), as at the entrance. Should it stun, slow or knock back (the MiniBoss's roar is a
      "concussion aura")?

- [x] **The Greater Boss's kill reward: killer only or whole team? (Aryan Walanj, 2026-11-20,
      `feat/cathedral-boss-moves`).** DEC-237: "Killing the middle boss puts you up 5 levels from
      wherever you are, flat". Built as `XP_SOURCES.teamKills['greater-boss'] = { levels: 5 }`:
      every Legend of the killer's team (killed by a minion too) goes up exactly 5 levels, up to the
      level cap; the other team gets nothing; it replaces balancing.md's 1,500 XP. Who it goes to
      is `TUNE`: DEC-237 says "you". Should it be the killer only, or the whole team (as
      built, like the mini-boss's)? And should a Legend dead at the kill get it on respawn?
  - **Answered 2026-11-27 by DEC-371 E8a to E8c and DEC-416** (Owner Calls v103). Every Legend of
    the killer's team goes up 2.5 levels and the last hitter 5 in all, each keeping its share of
    its level; after a minion's or a tower's last hit, the 5 goes to that team's Legend that hit
    the boss last. A Legend dead at the kill gets its share when it respawns. Built in PR #164.

- [ ] **Better than design: the BossController (Aryan Walanj, 2026-11-16, critic on
      `feat/cathedral-boss-controller`).** (B1) Bind the boss to a zone owned by the Cathedral's
      spawner (`zoneId`, 11 §4.6) instead of a guard post: `PathingSystem` would drop its
      "controller is not `guard`" exemption, and `StuckSystem` and `VeterancySystem` would stop
      treating the boss as a guard. (B2) One shared "living units in a circle" query in `physics/`
      for `BossMoveSystem` and `Perception` (systems may not import `ai/`); `CathedralGemSystem`
      could use it too. (B3) The boss FSM as a per-state handler table (State pattern, data still
      in memory), so sweep and charge extend it instead of editing an `if` chain. Adopt any?

- [x] **Better than design: shared boss numbers (Aryan Walanj, 2026-11-22, critic on
      `feat/cathedral-eruption-boss`).** For sign-off. (1) `greaterBoss.ts` copies balancing.md's
      Warrior anchor (`650 × 1.08^(L − 1)`) as its own `REF_HEALTH`; a shared `refHealth(level)`
      helper in `content/`, built from the Warrior's content, would keep every boss in step with a
      Legend retune (balancing.md: the boss table "never silently detunes"). (2) The Greater Boss and
      the capture point boss each repeat the heavy minion's movement and reach; a shared heavy-mob
      base would hold them once. Adopt now, with the boss's moves, or leave?
  - **Answered 2026-11-26 by DEC-371 E6** ("do it now"). Built in PR #160 as
    `content/mobs/bossReference.ts`. One reading to confirm: `refHealth` keeps balancing.md's 650
    anchor and grows 8% per level, compounding (balancing.md); it does not read `warrior.ts`.
    Built purely on the Warrior's content (600 at level 1, +8% of it per level, added), the
    Greater Boss would have 35,520 health, not the 41,259 E3 keeps. The capture point boss's
    health is now `10 × refHealth(4)` = 8,188 (was the rounded 8,200). Better than design (#160
    critic): the corner boss uses the same MiniBoss row and still has 8,200 (DEC-296); should it
    move to `10 × refHealth(4)` too, so both MiniBoss-row bosses agree?
  - **Answered 2026-11-27 by DEC-415** (Owner Calls v103): yes. The corner boss now has
    `10 × refHealth(4)` = 8,188, the same as the capture point boss (PR #160).

- [x] **Why can forest camps never break? (your note on the gem tidy-ups, DEC-346, 2026-11-23).**
      You asked "what about the forest camps? why can they never break?". Today a camp's body is only
      its group's home (`CAMP_BODY`: "a camp is only its group's home"): the camp's mobs are what
      players fight, and no reference doc gives the camp body health of its own. Should a camp
      become breakable (and if so, what happens to its mobs and respawns)? A breakable camp leaves
      the shared `NEVER_DAMAGED` spread with a one-line change.
  - **Answered 2026-11-26 by DEC-372** ("Keep it. A forest camp cannot be destroyed"). No change.

- [ ] **Better than design: four Cathedral gem items (#132 pre-PR critic, 2026-11-25).** Not
      built in #132; each would be a small follow-up PR if you agree. (BTD3) One body: the gem's
      movement block is a separate map-object plinth that copies the gem's radius; a static
      blocking collider on `CathedralGem` itself would keep one shape. (BTD4) A flag on the status:
      the credited sources are the list `CATHEDRAL_GEM.statusIds`; a per-status flag (for example
      `creditsLastEnemyHitter`) would let a future hazard opt in with no pipeline edit. (BTD5)
      Legends only: `LastEnemyHit` is kept on every unit an enemy hits, while your words were
      "the dying legend"; should a minion or mob killed by the gem also count for its last enemy
      damager (and pay XP), or only a Legend? (BTD6) Enemy status damage: an enemy's bleed tick
      has no attacker, so it never counts as the last enemy hit; carrying the applier's id on
      status damage would count it. Decision: …

- [ ] **Better than design: two Cathedral gem items (#132 re-review, swholtzman, 2026-11-22).**
      (BTD1) The holder is stored twice: `CathedralGemState.holder` copies the capture zone's owner
      from `capture-point-owner-changed`, while the zone's `Capturable.owner` already holds it.
      Keeping the zone's id and reading its owner when the snapshot is made gives one source of
      truth, and the hash needs no holder field. (BTD2) One finder per targetable kind:
      `PlayerCommands.targetAt` gains `findGemAt` beside `findUnitAt` and `findMapObjectAt`, so
      each new targetable structure adds a finder and an edit there. One "targetable" snapshot
      flag and one finder would keep it closed to change. Not built in #132. OK to do each in a
      small follow-up PR?

- [x] **Better than design: the Esc key reads both of its flags from the store (#123 merge critic
      round 2, BTD-1, 2026-11-25). Built under your standing rule; sign-off asked, nothing
      blocks the PR.** After the phase/3 merge, Esc depended on two yes/no values: "an ability is
      aimed" and "this is an online Duel". The hook read the first from the store at the key
      press, but `MatchScreen` passed the second in. The two values went into
      `pressPauseMenuKey` side by side, so a swap compiled and passed every test. Built:
      `usePauseMenuKey` reads both from the store at the key press (`selectAimingSlot`,
      `selectIsDuel`), and `pressPauseMenuKey` takes them as one named object
      (`{ isAiming, isDuel }`). New tests: an aimed ability in a Duel only cancels the aim; and,
      through the hook in a browser test, Esc first cancels the aim, then opens the leave
      confirmation. A swap of the two values now fails a test. No design rule changes. Doc 13's
      `MatchScreen` row now names what the screen and its pause key read (`selectAimingSlot`,
      `selectIsDuel`) and the `cancel-aim` intent; the row named neither before. Approve, or say
      to revert to the smaller fix (one test, no signature change).
  - Answered 2026-11-27 (DEC-413, Owner Calls v103): "A: keep it (built)". No change.

- [ ] **`feat/duel-arena-only-legends` (PR #145, SCRUM-445, SCRUM-446, SCRUM-447, SCRUM-450):
      one owner item left.** Q1 and Q2 are answered and built: DEC-348 (2026-11-23: no
      structures, no minions or host units, trees, houses and rocks stay, the gem stays; the
      Cathedral's walls cannot break in a Duel). (Q3) The decisions-log row for
      SCRUM-449 (modifying DEC-78: a Duel result shows both players' final kill score and no
      countdown), and whether `DUEL_RULES.arena` and `startOffset` belong in the replay setup
      so a content change cannot alter an old Duel's replay. Decision: …

- [ ] **Duel closed-door drawing (request, from PR #145, SCRUM-450).** The four Cathedral
      doorways block in a Duel but look open. Draw them closed in a Duel or confirm the look is
      fine. Also: PR #118 adds `bridge/selectors/selectIsDuel.ts`; PR #145 carries the same file
      byte for byte, so one selector remains whichever merges first.

- [ ] **BUG-4 / SCRUM-437 (2026-11-13, `feat/developer-menu-sim-mode`) — developer menu, slice 3
      (sim mode, FR-099) built; decisions for the owner.** (a) `dev-set-controller` takes
      `player`, a bot's controller id (the Rover's, or `bot-legend` on a lane the game picks) or
      `null` (the bot the Legend's team lacks); the Sim mode section has a Bot select (Game picks,
      Lane bot, Rover) next to Remove human (DEC-356 (1)). Any other id is refused
      `unknown-controller` (a new reject reason). A difficulty picker is out. (b) Making a Legend
      the human while another one is: the old human becomes the bot its team lacks (DEC-356 (2)).
      (c) A re-bound bot starts a fresh brain: its old memory is dropped, and a lane bot's memory
      is the lane the game picks (DEC-356 (2); base doc: 11 section 2 defines brain memory as
      controller-specific plain data). A bot that already plays the chosen controller keeps its
      brain. (d) `humanLegendId` gets a second writer, `MatchRecord.reseatHuman`, which throws on
      a move to the current seat; hashed state is unchanged without the command (follows from
      DEC-294, which keeps the seat swap). (e) FR-099 is only PARTIALLY met: "a Match with no PlayerController runs to a
      `MatchResult`" cannot be observed in `Simulation`, because no content marks a `WinObjective`,
      so no `MatchResult` exists in sim mode. The vitest test runs 900 ticks bot-versus-bot with
      no invariant violation and the same hash twice instead. Unblocked when a win objective
      exists in content or a test fixture supplies one. (f) Spectate: with no human, a Follow select makes
      the camera follow a Legend (your answer (4), Owner Calls page, 2026-11-23: "the developer can
      choose to tether the camera (follow) any bot legend"); the HUD hides the player block.
      `Take control` still takes a typed Legend id. Better than design, not built: (g) the menu
      builds Legend labels from raw ids in `game/`; `ui/` could format them with team and class
      names; (h) `Take control` could use the same select as Follow. Decision: DEC-294 (2026-11-20, Owner Calls page) answers (b): "Keep the swap;
      update mechanics-ideas §6 in this PR" (note: "make sure this is architecturally-sound"). The
      human's controller id is now `player` (PR #112 review S1), and a Legend off `playerTeam` is
      refused (`not-player-team`, review B1). DEC-356 (2026-11-23 and 2026-11-26, Owner Calls
      page) answers (a), (c) and (f), and gives the old human of (b) the bot its team lacks, not
      the Rover. (d) follows the base docs named above; (e) is a status. Open: the proposals (g)
      and (h); (i) two readings of DEC-356 (1) for the owner to confirm: a picked Rover can be a
      team's second Rover, and a picked lane bot goes past `legendsPerLane` when every lane is
      full (in the default 10v10 this is always so when the human leaves the Rover role); (j)
      better than design (critic, DEC-139): one bot chooser with `null` for the missing role,
      in a file named for both choosers (`simModeBots.ts`).

- [ ] **BUG-4 / SCRUM-437 (2026-11-13, `feat/developer-menu-legends`) — developer menu, slice 2
      (add/remove Legends, FR-097) built; decisions for the owner.** (a) `dev-spawn-legend` takes
      `{ team, definitionId }`, not the `{ team, definitionId, controllerId, at? }` of 13 section
      4: the Legend always plays with the Rover controller (it takes no lane, so it needs no lane
      memory, and it starts at the Stronghold like a roster Rover) with the `rover` difficulty.
      A controller picker, a lane for a laner bot and a spawn point other than the Stronghold are
      left out. (b) Removal reuses `dev-remove-entity`; there is no `dev-remove-legend` (the
      existing command removes any entity and emits `entity-removed`). (c) FR-097 and FR-105 call
      the removal cause `developer-menu`; the code's `RemovalCause` is `dev-removed` (used by tests,
      invariants and 03). Not renamed here: do you want the rename? (d) The class picker lists the
      selectable classes of the display catalogue (a class id is the Legend definition id). (e) The
      team picker is now one control above both the mob and the Legend sections. (f) Refusals
      (`cap-exceeded`, `not-a-legend`, `no-stronghold`) still reach only the log: the bridge has
      no diagnostic event. (g) Adding or removing the human Legend and sim mode
      (`dev-set-controller`, FR-099) stay for slice 3.
      Decision: DEC-293 (2026-11-20, Owner Calls page) answers (a) and (b): "Small spawn, plus
      `dev-remove-legend` that refuses the human outside sim mode". Built in PR #109: the spawn
      stays `{ team, definitionId }`; `dev-remove-legend { entityId }` refuses the human's Legend
      outside sim mode (`human-legend`). DEC-355 (2026-11-23, Owner Calls page) closes (c), (d)
      and (e): "Keep all three as built" (`dev-removed` stays, the character-select class list,
      one Team control). (f) and (g) stay open.

- [ ] **BUG-4 / SCRUM-437 (2026-11-13, `feat/developer-menu`) — developer menu, slice 1 built;
      the rest needs owner and core work.** Built: `?dev=1` enables the menu, F1
      (`toggle-developer-menu`) opens it, and it spawns a horde of lane minions at a map structure
      (`dev-spawn-mobs`) and removes an entity by id (`dev-remove-entity`). Not built, and why:
      (a) the persisted `settings.developer.menuEnabled` toggle, because settings persistence does
      not exist yet (only the query flag enables the menu; there is no session toggle either);
      (b) add/remove Legends with class and team pickers (FR-097), which needs a new core
      `dev-spawn-legend` command; (c) sim mode / `dev-set-controller` (FR-099), unsupported in
      core; (d) invariant level, timeline jump, overlays, time scale, replay dump and fixture
      (FR-110), pre-match config overrides; (e) teleport, which no requirement names (SCRUM-437
      says to raise it as a feature request); (f) showing core's refusals (unit cap clipping,
      `command-rejected`): the bridge carries no diagnostic event yet. The mob picker reads
      the lane minions from `DisplayContent.laneMinions`, which core now publishes through
      `loadDisplayContent`; no client list remains. Decide: (1) the menu's name ("Architect's
      Table" is still only proposed); (2) built: core publishes its mob list in
      `loadDisplayContent` (`DisplayContent.laneMinions`); (3) whether the next slice adds
      `dev-spawn-legend` (FR-097); (4) `?dev=1` also works in release builds (the same
      flag already turns on the explorer chrome): add a build-time guard? Online play: a remote
      (online Duel) match must always keep the menu disabled (`Match.isDeveloperMenuEnabled` is
      optional and off by default, and the online match factory must not pass it), otherwise dev
      commands would be a cheat path.

- [x] **HC-B32 — Better than the design, built under your standing rule (DEC-223), sign-off
      asked: one queue rule for both path searches (`chore/horde-test-speed`, into PR #152,
      critic round 1, 2026-11-22; MEMORY-CLEANUP-7); no decision blocks the PR.** Recorded as
      DEC-357 (owner decisions log). The player sees
      no difference: bots and hordes take the same paths as before. Two path searches (bot
      Legends and the lane flow fields) keep a queue of map cells. Each search takes the cell
      with the lowest sort value first; on a tie, the lower cell index goes first (11 §5). For a
      bot, the sort value is the cost so far plus the estimate to the goal. Each search had its
      own copy of that rule. Now the queue (`CellHeap`) keeps each queued cell's sort value and
      owns the rule, so the rule is in one place. Proof: the match state hashes and the flow
      fields are the same before and after. No design doc names the queue, so no doc changes.
      Options: (A) keep it (recommended, built); (B) undo it; (C) other (note). A, B or C?
  - **Answered 2026-11-23 by DEC-357** (Owner Calls page): "Keep it (built)".

- [ ] **Dependency audit (re-run 2026-11-20): approve one upgrade PR for the `eslint` family and
      `zod`, and say whether to turn on Dependabot alerts.** PR #113 already moved `vite` to 8.3.8
      and `vitest` to 5.1.0. `npm audit` on `phase/3-sprint-3-work` (`5a7cc8dc`) now reports 10
      findings (9 moderate, 1 high, none critical), all in dev tooling, none in the browser build or
      the Duel server. High: `zod` 4.6.5 (memory exhaustion on oversized constrained collections,
      GHSA-mrhx-c7xc-m3w5; fixed in 4.6.6), transitive through `knip` and
      `eslint-plugin-react-hooks`. Moderate: `minimatch` 10.2.6 (glob DoS, GHSA-g3hv-75wg-m249),
      reached through `eslint` 10.11.0 and `typescript-eslint` 8.70.1 and the
      `@typescript-eslint/*` packages; the other 8 moderate findings are those packages. On
      2026-11-13 npm proposed downgrades for this family; it now proposes upgrades (`eslint`
      10.15.0, `typescript-eslint` 8.73.0, not semver-major, but past the exact versions pinned in
      `package.json`, so `npm audit fix --force`), and `zod` 4.6.6 is a patch.
      AGENTS.md says no new or upgraded dependencies without explicit human approval, and the
      lockfile is never hand-edited. Approve: one dependency-upgrade PR for these (run by `npm`,
      with `npm run check`)? Also: GitHub answers "Dependabot alerts are disabled for this
      repository" (HTTP 403). Turn them on (repository settings, owner), or keep relying on a manual
      `npm audit`?
- [x] **HC-B29 — Better than the design, sign-off asked: three parts of the Sentinel's
      Wrecking Run (`feat/class-passives`, PR 8 critic round 1 and lane B review F1, 2026-11-22;
      GAME-LOOP-AND-POST-GAME-56 and -57).** Parts (1) and (2) are built under your standing rule
      (DEC-223) and tested. Part (3) is not built, so it asks you to depart from that rule ("do
      not allow tech debt where we can eliminate it"): it pays only when a third movement rule
      comes. Nothing waits on you; name a part to change it. Your answer goes in the PR 8 answers
      (DEC-330).
      (1) The Sentinel speeds up slowly but slides out of a turn quickly. It reaches walk speed in
      about 1 s and top speed 20 s later (balancing.md), but it slides out of a turn in about 1 s.
      The physics design (10 §2) gives every unit one limit on how fast its velocity changes, in
      every direction. With one limit, a reverse at top speed slides about 13.5 m, which is longer
      than every option on the PR 8 grip card (W2). So the Sentinel has a second rate, its slide
      rate, and its time to top speed is "time to walk speed + ramp", not "top speed ÷
      acceleration". On sign-off, 10 §2 gets the steps for a unit with momentum. Alternative: one
      limit for everything. At 3 m/s² the Sentinel reaches top speed in 3 s (no ramp) and a
      reverse slides 13.5 m. A limit slow enough for the 20 s ramp makes a reverse slide over
      90 m. Code: the slide rate is `grip` in `content/legends/sentinel.ts`.
      (2) No change for the player: Wrecking Run is part of the Sentinel's movement numbers, not a
      status. The ability design (05 §7) applies every passive as a permanent buff status. The
      classes doc (`docs/reference/game-design/01-classes-and-subclasses.md`, below the passives
      table) says: "Wrecking Run is the in-fiction name for the Sentinel movement profile below."
      So its speed numbers sit with the Sentinel's movement numbers, which the movement code reads
      every tick. The other parts of Wrecking Run (the stun and self damage of a hit at full
      speed, and barging through walls) get a passive entry when they are built. On sign-off,
      05 §7 says that a passive can also be a block of movement numbers, and balancing.md's
      "`wrecking-run.rampSeconds`" becomes the ramp duration in those numbers. Alternative: a
      `wrecking-run` buff status that carries the speed numbers. Code:
      `movementProfile.momentum` (`rampDuration`).
      (3) No change for the player: one shared form for the movement rules is not built. Today
      there are two rules (turn at once and keep speed; momentum), and the movement code picks one
      with a "has momentum?" check in four places. A shared interface with one class per rule
      removes those checks (04 §4, strategies). Recommended: not yet, because it pays when a third
      rule comes. Alternative: build it in PR 8. Code: `components/Movement`.
  - Answered 2026-11-23 (DEC-330): (1) "Keep the two rates (built)". (2) "Keep them with the
    movement numbers (built)". (3) "Not yet: build it when a third rule comes", with a note: the
    Magus will float on its wings and switch between floating and walking stances, and the
    Harbinger flies almost all the time (post-MVP); "Please ensure this is, at least, documented."
    10 §2 ("Movement with momentum", "Movement rules") and 05 §7 now say all three
    (`feat/class-passives`, the PR 8 follow-up).

- [x] **HC-B33 — Defect, your call on when to fix it: a unit pressed into a wide corner does
      not stop cleanly, and PR 8 makes it show on the Sentinel (`feat/class-passives`, PR 8 probe
      D3 and gate round 3, 2026-11-22; GAME-LOOP-AND-POST-GAME-59 to -61).** What the player sees:
      a unit that walks into a corner whose walls meet at more than 90° (for example 120° or 135°)
      does not stop cleanly. With PR 8, a Sentinel stays in the corner, but its facing swings by
      37° to 68°, 11 to 16 times a second (at 150°, every tick: 30 times a second). A push (a
      knock-back) into such a corner makes it jump about 15 cm each tick while the push lasts. It
      never gets out of the corner. Other units do not turn, but they shake by up to about 5 cm.
      Before PR 8, the Sentinel had no momentum and faced steadily in the same corner, so PR 8
      adds the part that players see. Why: the wall code slides what is left of a move off one
      wall and then off the next. In a wide corner, this moves the unit a hair out along one wall,
      and on the next tick it walks back. Fix: slide the whole move against every wall it meets
      at once, so a unit pressed into a corner stops dead. PR 8 already uses this rule for the
      Sentinel's speed; the fix moves it into one shared helper that the wall code also uses
      (critic BTD-6).
      (A) Recommended: fix the wall code in a small PR of its own before PR 8 merges. Reason:
      your standing rule (DEC-223: "do not allow tech debt where we can eliminate it"), and PR 8
      adds the twitch that players see.
      (B) Fix it after PR 8 merges. This departs from DEC-223. Reason: the fix changes the walls
      for every unit, so it needs its own PR and tests either way.
      A row in `docs/plan/bugs.md` needs a Jira task first, and agents cannot make one. Your
      answer goes in the PR 8 answers (DEC-330). Code: `physics/CollisionResolver.slide` and
      `components/Momentum.slideOff`; 10 §12 names the defect. Evidence:
      `eternalus-agent-work/abilities/pr8-passives/probe/probe-obtuse-fix3.txt` and
      `probe-obtuse-r3-arch.txt`; the 150° and push numbers are from the gate round 3 correctness
      critic.
  - Answered 2026-11-23 (DEC-330): "A: fix it in a small PR before PR 8 merges". Built on
    `fix/wide-corner-slide`, a PR into `feat/class-passives` (2026-11-23, GAME-LOOP-AND-POST-GAME-64):
    the resolver and `Momentum` share one slide rule, `utils/slideOff.ts` (10 §7). A Sentinel
    pressed into a 120° or 135° corner now settles and faces one way, and a push into the corner no
    longer moves it (numbers: `docs/plan/progress/2026-11-23-0900-fix-wide-corner-slide.md`).

- [ ] **HC-B40 — Better than the design, your sign-off: eight small changes that the Magus
      passives critic proposes (`feat/magus-passives`, architecture critic rounds 1 and 2,
      2026-11-23; eternalus-149, eternalus-150, eternalus-151).** Nothing that the player sees
      changes. Seven are built under your standing rule (DEC-223), recorded as DEC-361. One (3) is
      a follow-up, because two open PRs change the same code. Sign off, or name the ones to undo.
  - (1) Built. Who puts a passive on. 05 §7 said that the Legend does it when it spawns. The
    Legend cannot reach the status code, so `AbilitySystem` does it first in its pass, and a Duel
    round reset makes it due again (DEC-338 (4)). 05 §7 now says so.
  - (2) Built. A default passive per class (`defaultPassiveId`: Sentinel Wrecking Run; Vanguard
    and Magus none). A spec's `passiveId: null` now means "the class default", as `kit: null`
    does (`passiveOf`). A Legend with no spec (a developer spawn) now gets the class default.
  - (3) Not built: a follow-up after PRs #162 and #163 merge. A passive's cast and a hit's cast
    both use the `default-action` slot (the basic attack, later Revive). Proposal: a cast says
    where it comes from (a bar slot, a passive or a hit). #162 and #163 rewrite `HitEffects`.
    Status 2026-11-27 (player-stack fold): #163 is in the fold (U4, U5); #162 joins at step C.
    (3) can start when step C is in.
  - (4) Built. One check per rule: `PassiveInOptionsRule` checks the passive, and
    `KitInPoolRule` checks only the kit.
  - (5) Built. At boot, `checkStatusLinks` rejects a passive step that is not a `buff` of a status
    that lasts until removed, and a buff that waits or has a time of its own.
  - (6) Built. A status can say that it is never stretched (`hasFixedDuration`). Fury's wind-up
    has it, because its time matches the dash step. The knock-back statuses need no flag: a
    knock-back step does not stretch them (DEC-337 (4), on its own card).
  - (7) Built (round 2). Code only: `castStatsOf` is the one read of a caster's ability stats;
    `AbilitySystem` and the test fixture both use it, so a test cannot drift from the code.
  - (8) Built (round 2). Code only: `StatusEffectApplier.durationFor` holds the stretch rule
    beside the status data. It replaces the methods `durationOf` and `hasFixedDuration`; the
    status field `hasFixedDuration` stays.
  - **Answered 2026-11-26 in DEC-361** (Owner Calls page v98): "A: sign off all seven (built)".
    (3) stays a follow-up, so this item stays open for (3) only; (3) is built after PRs #162 and
    #163 merge.
    The DEC-337 (4) card was answered on the same page: "B: stretch them by 20% too", so a
    knock-back step now stretches its statuses; they still need no flag.

- [ ] **HC-B72 — Three code ideas from the class-passives merge critic (player-stack fold U5,
      `feat/class-passives` into `chore/ranged-attacks-fold`, 2026-11-27;
      COMBAT-WEAPONS-ABILITIES-85 and -86).** Findings only, not built: no new work on demo
      night. Nothing changes in play. (1) A Legend comes back after a respawn or a Duel round.
      Two places reset it, and then each makes its abilities ready again on its own line
      (FR-117, DEC-411 (1)). Better: the one reset does both, so the two places cannot drift.
      (2) The reset makes three separate calls on the ability bar (drop a granted ability, end
      the casts, make the passive due). Better: one call on the bar, "start a new life", so a
      later reset cannot forget the passive. (3) A Catalyst or an Oracle starts a Duel with half
      an ultimate meter, the same as any Legend: its passive (faster charge) is not on yet when
      the start share is counted (the critic's reading). This agrees with DEC-338 (4), but it
      comes from the order of the systems, and no test pins it. Options: (A, recommended) build
      (1) and (2) in one small PR after the demo, and for (3) add a test that pins today's result
      (half a meter, DEC-338 (4)); (B) leave them. Code names: (1) `LegendReset.apply`,
      `endCooldownsButUltimate`, `RespawnSystem`, `DuelRoundSystem`; (2) a new
      `Abilities.resetForNewLife`; (3) `UltimateCharge.queue`, `ultimateGain`, DEC-380 (1),
      DEC-337 (5).

- [ ] **HC-B73 — Zealot: the bow stays out after a death or a Duel round (player-stack fold U5,
      `feat/zealot-weapon-swap` (#156) into `chore/ranged-attacks-fold`, 2026-11-27;
      COMBAT-WEAPONS-ABILITIES-87 and -88).** Finding and one question, not built: no new work on
      demo night. A Zealot that dies with the bow out comes back with the bow out. In a Duel, a
      Zealot that ends a round with the bow out starts the next round with the bow. This is not a
      merge loss: #156 never built a reset. (1) Duel round: DEC-339 (HC-Q84) says "The talons, at
      the start of each round", and nothing is built until a Duel can seat a Zealot and cast
      abilities. Duels cast now (HC-Q55, DEC-411). A Duel gets its Legends from the server, and the
      server's Duel roster is two Warriors with no `specId`
      (`apps/server/src/match/CoreDuelSimulationFactory.constants.ts`; `git grep specId` in
      `apps/server` and `packages/protocol` finds nothing). So no Duel seats a Zealot today, and the
      DEC-339 reset is not due yet. (2) Respawn in a match: no owner decision says which weapon a
      Zealot holds when it comes back. Options: (A, recommended) the talons, the same as the Duel
      round rule; (B) the weapon it held when it died; (C) other (note). A, B or C? Code names:
      `LegendReset.apply` (used by `RespawnSystem` and `DuelRoundSystem`) does not touch `Loadout`.
      `Loadout` has only `swap()`, so the reset must put the start weapon back and call
      `Combat.equip` with it, or `weapon-in-hand-matches-combat` fires.

- [x] **HC-Q80 — Zealot: which key swaps between talons and bow? (`feat/zealot-weapon-swap`,
      PR 9, 2026-11-22; PR-38-HELPER-46; Owner Calls card "PR9 swap key").** Each Legend has two
      gadget slots, keys Z (first) and C (second); the player can rebind both. You decided that one
      of the Zealot's gadget slots swaps to the bow (DEC-303). Options: (A) Z, the first gadget slot
      (recommended, built): the second slot stays free for a Warrior gadget later; (B) C, the second
      gadget slot; (C) other (note). Note: in aim-then-click mode, Z does not swap at once. The swap
      happens on the next click, because every self-targeted ability waits for the click in that
      mode (DEC-209 (3)). A, B or C? _Code: the spec's `artifacts` in
      `content/legends/specs/assassin.ts`._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): "Z, the first gadget slot — mappable. I
    may do testing with a mouse that has a few side buttons". As built. The rebind screen already
    takes the mouse side buttons (Mouse 4 and Mouse 5).
- [x] **HC-Q81 — Zealot: how fast is the swap? (`feat/zealot-weapon-swap`, PR 9, 2026-11-22;
      PR-38-HELPER-46; Owner Calls card "PR9 swap timing").** The player presses the swap key and the
      other weapon comes out. In every option the attack timer carries over, so a swap never gives a
      faster hit. Options: (A) instant, then 1 s before the next swap (recommended, built; the 1 s
      is marked TUNE): no swap spam; (B) instant, with no wait between swaps; (C) a 0.5 s draw time
      with no attacks during it; (D) other (note). A, B, C or D? _Code: `cooldownSeconds` in
      `content/artifacts/weaponSwap.ts`; `Combat.equip`; `SwapWeaponEffect`._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): "A 0.5 s draw time, with no attacks
    during it". The code and the docs call it the "swap time", because "bow draw" is the bow string
    (HC-Q86 (1)). **To build** in PR 9b (stacked on #156 and #163); today the swap is instant, then
    1 s before the next swap.
- [x] **HC-Q82 — Zealot: with the bow out, what does the melee key (F) do?
      (`feat/zealot-weapon-swap`, PR 9, 2026-11-22; PR-38-HELPER-46; Owner Calls card "PR9 bow melee
      key").** The Magus staff shoots on the attack button and has its melee attack on F (DEC-308).
      Options: (A) nothing: each weapon has only its own attacks, and to claw the player swaps back
      to the talons (recommended, built); (B) a talon swipe on F, the same way the staff's melee
      works; (C) other (note). Note (critic rounds 2 and 3, corrected after the PR 2 merge): with
      today's numbers the bow hits as hard as the talons and from farther away; the talons hit at
      once and hit every enemy in their sweep (HC-Q86 (1)). A, B or C?
      _Code: `Combat.equip` changes the attack mode to the basic attack when the new weapon has no
      attack for the current mode, and stops a melee aim held through the swap, so F does nothing
      with the bow out in either key order._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): Note: "it does a melee attack where the
    legend swings the bow with both hands. the sprite sheet may need to change for this but we can
    make it work. it does low damage and very small knockback (enough to knock back a light host
    entity or another zealot a little but heavier ones don't feel it much)". The knockback follows
    the DEC-208 mass rule. **To build** in PR 9b (stacked on #156 and #163); today F does nothing
    with the bow out.
- [x] **HC-Q83 — Zealot: do bot Zealots swap weapons? (`feat/zealot-weapon-swap`, PR 9,
      2026-11-22; PR-38-HELPER-46; Owner Calls card "PR9 bot swap").** This is about bots only; a
      player Zealot can always swap. Options: (A) no, for now: bot Zealots keep the talons
      (recommended, built); (B) yes: the bow when the enemy is far, the talons when it is near (more
      bot work in PR 9); (C) other (note). A, B or C? _Code: Weapon Swap is authored
      `canBotCast: false`; `pickReadySlot` asks `SlotReadiness.canBotCast` and skips it._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): "Yes: the bow when the enemy is far, the
    talons when it is near". **To build** in PR 9b (stacked on #156 and #163); today bot Zealots
    keep the talons.
- [x] **HC-Q84 — Zealot: which weapon does it hold when a new Duel round starts?
      (`feat/zealot-weapon-swap`, PR 9, 2026-11-22; PR-38-HELPER-46; rewritten by PR-38-HELPER-48
      after critic round 2; Owner Calls card "PR9 Duel reset").** This cannot happen yet. Today a
      Duel seats two Warriors with no Legend pick, so no Zealot and no bow, and a Duel casts no
      abilities (HC-Q55). It matters once Duels cast abilities and can seat a Zealot. Then, after
      each kill, both Legends go back to their start points at full health (DEC-36), and every
      ability except the ultimate is ready again (FR-117). A Zealot that died with the bow out:
      options: (A) it starts each round with the talons, the same way FR-117 resets the abilities
      (recommended; it joins the round-reset list of HC-Q55); (B) it keeps the weapon it had in
      hand; (C) other (note). The options were re-lettered on 2026-11-22: the old (A), keep the
      bow, is now (B), and the recommendation changed to (A). A, B or C? _Code: nothing resets the
      weapon in hand yet; the Duel
      reset (`DuelRoundSystem`) does not touch `Loadout`. It is built when Duels cast (HC-Q55)._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): "The talons, at the start of each round,
    the same way FR-117 resets the abilities". It joins the round-reset list of HC-Q55. Nothing is
    built until a Duel can seat a Zealot and cast abilities.
- [x] **HC-Q85 — Zealot: what is the swap gadget called, and does it cost aether?
      (`feat/zealot-weapon-swap`, PR 9 critic round 2, 2026-11-22; PR-38-HELPER-48; new Owner
      Calls card "PR9 swap name and cost").** The gadget frame of the swap key (Z, as built;
      HC-Q80) shows the gadget's name. DEC-303 quotes your words "the bow switcher", but no
      document gives the swap a screen name or a price. (1) Name. Options: (A) "Weapon Swap"
      (built, a placeholder); (B) "Bow Switcher", your words in DEC-303; (C) another name (note).
      (2) Aether cost. Options: (A) free (recommended, built): the swap only changes the weapon,
      and if you keep a wait between swaps (HC-Q81), that wait stops swap spam; (B) it costs
      aether (note how much); (C) other (note). Answer (1) and (2). _Code:
      `displayName` and `aetherCost` in `content/artifacts/weaponSwap.ts`._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): (1) "Weapon Swap" (built, a placeholder);
    (2) "Free" (built). As built.
- [x] **HC-Q86 — Zealot: the bow is as strong as the talons, and the screen does not show which
      weapon is out (`feat/zealot-weapon-swap`, PR 9 critic round 2, 2026-11-22; PR-38-HELPER-48;
      new Owner Calls card "PR9 bow strength and weapon display").** Two facts for HC-Q81 and
      HC-Q82. (1) Today the bow and the talons each do 45 damage every 0.7 s. The talons reach
      3 m (their own 1 m plus the Warrior's 2 m, DEC-305) and the bow reaches 50 m. So the bow does
      the same damage per hit and reaches farther. But an arrow flies to where the target was, so a
      moving target can dodge it, and a wall or another enemy can stop it. A talon swing lands at
      once and hits every enemy in a quarter circle in front of the Zealot (DEC-319). Options: (A) keep these numbers for now (built); (B) change the bow's numbers for the Zealot
      (note which: for example less damage or a slower shot); (C) other (note). (2) Nothing on the
      screen shows which weapon is in hand. The Zealot's weapon panel stays empty (DEC-114), so
      the player sees only the gadget cooldown and the arrows. Options: (A) leave it so (built);
      (B) the weapon panel shows the weapon in hand (more work: art and a snapshot field); (C)
      other (note). Answer (1) and (2). _Code: `content/weapons/obsidianBow.ts` and
      `raptorTalons.ts` (DEC-310); the weapon panel: `selectHudKit`, `hudPresentation.ts`._
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): (1) "Talons stay as built. Bow damage
    increases. Balance it. Full draw can one-shot a base-level light minion. There should be a draw
    time. Max 2 seconds for full damage and range. Less time drawn = less damage and shorter range.
    Player shoots a bow by holding attack to draw and releasing attack to shoot. switching weapons
    mid-draw drops the shot and doesn't shoot the arrow. It also resets the draw time, as does using
    a melee attack with the bow equipped."; (2) "The weapon panel shows the weapon in hand". **To
    build** in PR 9b (stacked on #156 and #163): the session picks the bow-draw numbers and writes
    the reason next to them. (2) amends DEC-114 for the Zealot's weapon frame.
- [x] **HC-B34 — Better than the design, not built, sign-off per item (`feat/zealot-weapon-swap`,
      PR 9 critic round 2, 2026-11-22; PR-38-HELPER-48).** PR 9 needs none of them. (1) **Swap at
      once in aim-then-click mode.** Weapon Swap has no area, but every self-targeted ability waits
      for a click in that mode (DEC-209 (3): "still shows the range overlay"). A swap has no range
      to show. A new targeting kind for a cast with no area and no aim (one class and one registry
      line, like `HeadingTargeting`) would swap at once on Z in both cast modes. Quick cast, the
      default, already swaps at once. Recommended: yes, in its own small PR, because it changes
      DEC-209 (3) for each ability authored with the new kind. (2) **One call changes both weapon
      records.** The player sees no difference. Today the swap changes the weapon in hand and the
      attacks in two steps, and a runtime check catches any mismatch. Recommended: no. The swap
      has only one code path, and the change ties the two records together. _Code:
      `Loadout.swap(combat)`; `SwapWeaponEffect`; the `weapon-in-hand-matches-combat` invariant._
      (3) **One shared list of the gadget-slot order** (first gadget, then second). The player
      sees no difference. Today the simulation and the screen code each keep their own copy.
      Recommended: yes, in the next tidy PR; it adds one shared constant. _Code: `gadget-1`,
      `gadget-2` in `Abilities.ts` and the client's `buildDisplayCatalogue.ts`._ Per item: yes, no
      or a note.
  - **Answered 2026-11-23 by DEC-339** (Owner Calls page): (1) "Yes, in its own small PR"; (2) "No:
    keep the two steps and the check"; (3) "Yes, in the next tidy PR". (1) **To build** in its own
    PR after PR 9b. (2) As built. (3) **To build** in the next tidy PR.
- [x] **HC-B30 — WITHDRAWN 2026-11-22 by PR-38-HELPER-48 (PR 9 critic round 2, F3): nothing to
      answer.** The reason below was false. `ContentCatalogue` takes an array, so
      `content/artifacts/artifactCatalogue.ts` lists the artifacts and `abilityCatalogue.ts` spreads
      that list in: one registry and one lookup still. PR 9 now builds the design (17 R10).
      Original card: **Better than the design, built under your standing rule (DEC-223), sign-off
      asked: one ability catalogue for artifacts too (`feat/zealot-weapon-swap`, PR 9 critic round
      1, 2026-11-22; PR-38-HELPER-46).** The player sees no difference. The design adds each artifact
      (a gadget) to its own `artifactCatalogue.ts` (17 R10). PR 9 lists Weapon Swap, the first
      artifact, in `abilityCatalogue.ts`, with the abilities. Reason: the ability registry resolves
      every slot, gadgets too, from one catalogue, so a second catalogue would need a second lookup
      and a merge for no gain. Options: (A) keep one catalogue (recommended, built): after your
      sign-off, 05 §11 and 17 R10 say "one catalogue"; (B) a separate `artifactCatalogue.ts`, as
      designed; (C) other (note). A, B or C?

- [ ] **HC-B49 move `DefinitionSource` to `content/` (`feat/legend-level-damage` critic round 2,
      2026-11-26; better than the design, owner sign-off pending)** — `DefinitionSource` is the
      port that looks up a definition by id. It lives in `entities/EntityFactory.types.ts`.
      `entities/` and `systems/` use it. The level damage step in `combat/` needs the same lookup,
      but architecture 02 §2 does not let `combat/` import `entities/`. So that branch types it as
      `Pick<ContentCatalogue<EntityDefinitionBase>, 'has' | 'get'>`, the same shape under a second
      name. Proposal: move `DefinitionSource` to `content/` (for example beside
      `ContentCatalogue`), so every layer uses one name and no import rule changes. A later
      `refactor(core)` PR; it touches files that branch does not. Decision: …
- [ ] **HC-B59 one award-source list in `ProgressionSystem` (`feat/legend-level-damage` merge
      critic, 2026-11-27; better than the design, owner sign-off pending)** — (1)
      `ProgressionSystem.ts` has 346 lines (the limit is about 300). It buffers awards in two ways:
      four inline listeners (kill, structure, camp, respawn) and `CheckpointAwards` (checkpoint
      shares). It reads `hasMatchXp` twice, and its `checkpoints` field is nullable. Proposal: an
      `AwardSource` port (`flush(state): Award[]`, the shape `CheckpointAwards` already has), one
      implementation for each source, held in one list. A match with no match XP gets an empty
      list, so the Duel gate is in one place. (2) Optional, low value:
      `createDefaultDamageSteps(progressOf, units)` has two optional positional parameters, so a
      caller that gives only `units` must give `null` first. An options object
      (`{ progressOf?, units? }`) removes that. A later `refactor(core)` PR; no behaviour changes.
      Decision: …
- [ ] **HC-B63 one "is this a structure" rule for level damage and scoring
      (`feat/legend-level-damage` DEC-405 critic, 2026-11-27; better than the design, owner
      sign-off pending)** — The player sees no change today. (1) A high-level Legend's weapon hit
      grows less on a structure (DEC-405). To know what is a structure, the code tests the target's
      family, and for walls, turrets, gates and the palace (still map objects, 07 §13) a list of
      map-object kinds. Proposal: each target's own definition says what share of the level
      bonus it takes, as 07 §4 `damageMultipliers` do. Then walls and towers can be tuned apart,
      and the step has no family test. Cost: a definition source for map-object targets in the
      damage step. (2) The scoring rule for damage to structures (`defaultScoringRules.ts`,
      `StructureHitRule`) tests only the `structure` family. So a hit on a wall or turret map
      object scores no structure damage today. Proposal: one shared "is a structure target"
      predicate for both. A later `refactor(core)` PR; (2) changes the scores. Decision: …
- [ ] **`refactor/tower-ruins-followups` critic (2026-11-14), better than the design — one item
      for the tidy PR (DEC-218), sign-off.** Not built: this branch stays small. (BT2) One `Band`
      type in `content/maps/maps.types.ts` (`readonly [number, number]`, a stretch of a lane as
      fractions) serves `MapLayout.laneBands` and `camps.band`, instead of `LaneBand` in
      `map/laneBandRules.ts` and the repeated tuple types.

- [ ] **`feat/gate-reach` critic (2026-11-13), better than the design — two items for the tidy
      PR (DEC-218), sign-off per item.** Not built: the branch is a split from PR #98 and stays
      small. (G1) `StructureDefinition` has `hasMapFootprint` and `hasFortBox`; `hasFortBox`
      without `hasMapFootprint` is legal and does nothing. One field (for example
      `mapFootprint?: 'reach' | 'fort'`) makes that state impossible; it changes the same field
      as item (B3) below, so do both together. (G2) `DefaultSystemPipeline.fortBoxesOf` looks up
      each entity's definition again; record the fort-box fact where the `Footprint` is made
      (`Simulation.spawnStructures`), so the pipeline needs no catalogue. Same code as item (C1)
      below.

- [ ] **`refactor/fort-geometry-helpers` critic (2026-11-13), better than the design — two items
      for the tidy PR (DEC-218), sign-off per item.** Not built: the branch is a split from
      PR #98 and stays small. (F1) `MapSceneryBuilder` still grows each ring feature's box by
      hand, with 5 and 10 as literals; use `boundsOf`, a `growRect(rect, pad)` helper and a
      constant in `MapSceneryBuilder.constants.ts`. (F2) "wall = side / `wallDivisor`" is in
      `MapFortificationBuilder` (sketch units) and in `fortInWorld` (world units); one
      `fortWall(side)` serves both.

- [ ] **`refactor/astar-search-area` critic (2026-11-13), better than the design — one item,
      sign-off.** Not built. `GameConfig.map.pathSnapCells` (12) is counted in cells, like the
      old A\* cap: its comment says it "covers a Stronghold footprint on 5 m cells" (60 m), and on
      PR #98's 2.5 m cells it reaches 30 m. Proposed: `pathSnapDistance` in world units, with the
      rings derived as `ceil(distance / cellSize)`. Whether 30 m still covers a Stronghold is a
      live question on #98.

- [x] **Corner camp boss: new `TUNE` values, its display name, and better-than-design items B2
      and N4 (Aryan Walanj, 2026-11-12; PR #91 `feat/bosses-p3`, your review S2, S3 and nit 3;
      DEC-236).** (1) The values with no reference source, all `TUNE` in
      `content/mobs/cornerBoss.ts`: footprint radius 1.5 m (about twice a heavy camp mob), attack
      reach 2 m, max speed 2.5 m/s, acceleration 8 m/s², mass 12, vision radius 45 m (its aggro
      radius, the ring's diameter, from `CORNER_CAMP_RING`). Its health (8,200), damage (205 per hit every 1.5 s) and team-wide XP (500,
      DEC-237) are `balancing.md`'s MiniBoss row, sized for level-4 Legends, though this boss exists from
      t = 0. Also `TUNE` (2026-11-17, PR #91 critic): the corner camp plan's leash tolerance
      7 m (`content/structures/guardPlans.ts`), above DEC-181's 5.5 m, since this boss is bigger,
      slower and reaches further than any guard (DEC-181's sum for it is about 6.08 m). Approve
      them or give values. (2) The display name "Corner Camp Boss" (names are open
      with HC-Q4). Approve or rename. (3) **B2 of the PR #91 body (your S2 calls it "your B2"; not your review's B2, the team XP), better than the design:** store the boss's health
      and damage as multiples of `refHealth(level)` (10 × and 0.25 ×), as `balancing.md`
      recommends, instead of absolute numbers. (4) **N4, better than the design:** the capture
      point boss (`capturePointBoss.ts`, PR #99) uses the same MiniBoss row; once B2 is done, keep
      that row in one shared constant, as `refHealth` multiples, that both bosses use. Approve
      B2 and N4 (one follow-up PR), or drop them.
  - **Answered 2026-11-20 by DEC-296** (PR #91 comments). (1) and (2) approved and cited in the
    code; the mass follows the HC-S12 (d) answer, the same for both bosses: the corner boss has
    the Sentinel's 6 (PR #91); the capture point boss gets 6 in the DEC-284 (3) follow-up PR.
    (3) and (4) approved, not built yet: they go in the HC-B12 follow-up PR.

- [x] **PR #91 critic (2026-11-13), better than the design: the ring size on the map feature
      (Aryan Walanj, `feat/bosses-p3`, claudiodh's B4).** The corner camp's ring is now core
      content (`CORNER_CAMP_RING`, `content/structures/cornerCampRing.ts`, radius 22.5 m; the
      boss's vision and acquisition radius follow it: 45 m, the ring's diameter, since PR #91
      B6, so the boss sees the whole ring from any post). The client draws it because core exports the constant and `Match` passes the size
      into `MapView` (`featureSizes`). The critic proposes instead an optional ring radius on
      `MapFeatureDefinition` (`content/maps/mapFeatureDefinitions.ts`), copied onto `MapFeature`
      by the generator, which `MapView` draws from the map data it already gets. That drops the
      new export, the constructor parameter and the size-0 placeholder in `FEATURE_STYLES`, and
      the capture point's ring (still 45 m in `FEATURE_STYLES`) could use the same field. It also
      suggested one shared camp post gap constant; done 2026-11-17 by the phase/3 merge
      (`cornerCampRing.ts` reads `GUARD_LEASH.postGap`). Approve the ring field as a follow-up PR
      (docs 06 and 07 updated with it), or keep the current wiring.
  - **Answered 2026-11-20 by DEC-296** (PR #91 comments): the ring field is approved as a
    follow-up PR, not built yet; the 22.5 m radius is approved.

- [ ] **Teammate's boss spec (Aryan Walanj, 2026-11-11): amend reference 04?** A teammate's spec
      differs from `docs/reference/game-design/04-objectives-capture-points-and-bosses.md` in
      four places. Nothing is built for any of them until you answer; no Cathedral or middle-boss
      work is started. For each, reply amend 04 (and a DEC row in 13) or keep 04:
      (1) **Capture weight instead of the zone lock**: a mini-boss counts 5 and the big boss 20
      toward zone presence, so a boss weighs in on the capture but the zone stays capturable;
      04 "Mini-bosses at the quarter mark" says the zone cannot be captured while it lives.
      (2) **Eternal boss respawns after 10 minutes**; 04 gives the central boss no respawn (only
      the corner-camp crystal's 5-minute respawn, DEC-12).
      (3) **The killer gets a flag instead of becoming an Eternal**; 04 says the player who lands
      the final hit becomes an Eternal (the one non-yellow Form change row). What the flag does
      is not in the spec.
      (4) **Regen after 30 s out of combat**; `docs/reference/suggestions/balancing.md` (boss
      table, MiniBoss row) says 5%/s after 10 s with no enemy inside its zone. Is the 30 s a
      replacement for the 10 s trigger, does "out of combat" replace "no enemy in the zone", and
      is the 5%/s rate kept?

- [ ] **Capture point mini-boss: five interim stand-ins (Aryan Walanj, assigned owner, 2026-11-09;
      `feat/zone-guard-homes` critic finding 1; (c) and (d) `feat/capture-point-boss` critic
      findings 1 and 2, 2026-11-11) — (a) due before the `MatchTimeline` boss spawn, (b) built,
      (c) needs Sam's sign-off now and is replaced by phase-3 sprint 3.6's `BossController`, (d)
      partly built, (e) awaits the owner and Sam.** (a) The boss
      spawns at the default timeline's quarter mark (440 s after the countdown ends, 2026-11-12;
      450 s since DEC-282 (1) counts the marks from the countdown's end, 2026-11-20;
      `guardPlans.test.ts` derives it from `createDefaultGameConfig`'s `quarter-mark` entry), but
      through its guard plan's `delaySeconds`, not `MatchTimeline`: a match with another
      `plannedMatchSeconds` keeps 450 s. Reference 04 and 07 §7 schedule it from the
      match timeline; only that mechanism is still interim. (b) **Built 2026-11-12 (PR #99 review
      F8):** while the boss lives its zone cannot be captured, as reference 04 says:
      `CaptureSystem` sets `lockedBy` from the zone's guard posts (`content/zones/zoneLocks.ts`)
      and a locked zone's progress does not move, so the boss no longer drains a held point as
      neutral presence. Still open: `LockedZoneOwnerInvariant` (15 §3). (c) **Sam: please sign
      off this interim (PR #99 review F3, 2026-11-12).** The boss is a `heavy-mob`
      (`capture-point-boss`) held by `GuardController`, a minion-system controller, against 18's
      "the minion system never controls a boss"; 18 (MS-28), 11 §4.6 and 04 give it a `MiniBoss`
      class and `BossController` (moves, roaming, damage-dealer bias), scheduled for sprint 3.6.
      DEC-236 approved the same stand-in for the corner boss only. Recorded in 18's implementation
      status note. Reply approve until sprint 3.6, or say what to change. (d) **XP built
      2026-11-12 (PR #99 review F1):** its 500 XP (balancing.md "500 XP team-wide") goes to every
      Legend of the killer's team, each paid at most what lifts it 2 levels (DEC-237,
      `XP_SOURCES.teamKills`); the killer gets nothing on its own. Still open: its kill gives no
      permanent team buff (reference 04), and the reward comes from `ProgressionSystem`'s own
      `entity-died` listener, not 12's `xp-granted` reward path; sprint 3.6 replaces both. Known
      limit (PR #99 critic finding 2): the rewarded team is read from the killer in the store, so
      a boss killed by a hit from a Legend already removed pays nobody, until `DamageSource`
      carries the attacker's team. (Its 25% damage from minions, balancing.md, is
      built since 2026-11-12: `combat/BossMinionDamageStep.ts`.) (e) Its support mobs
      (`feat/capture-point-boss-guards`, 2026-11-12): reference 04 gives no count, so the plan
      borrows balancing.md's checkpoint-2 set, 2 `heavy-guard` + 4 `light-guard`, on the boss's
      ring; like the boss they never respawn, since respawning them needs Sam's sign-off. Approve
      the count and whether they respawn, or correct them.

- [ ] **Capture point boss size: sign off 1.2 m? (Aryan Walanj, 2026-11-12; `feat/capture-point-boss`
      critic finding 2) — before the PR merges.** The `capture-point-boss` footprint radius went
      from 0.8 m to 1.2 m (`content/mobs/capturePointBoss.ts`, `TUNE`): 1.5× the heavy minion so it
      reads as a boss. No reference or requirement gives a boss size, and 1.2 m is slightly
      smaller than the Sentinel Legend (1.25 m, DEC-06). Above about 1.3 m the `capture-point`
      plan's `leashTolerance` must grow (DEC-144; `guardPlans.test.ts` fails otherwise). Reply
      keep 1.2 m, or give a size.

- [ ] **Guard leash and acquisition radii derived, not hand-copied (`feat/capture-point-boss`
      critic finding 6, 2026-11-11) — better than the design; capture point part built
      2026-11-12 (PR #99 review F6), tower guard and camp part optional.** Built: the capture
      point plan's leash and post gap and its boss's acquisition and vision radii now come from
      the fort in `buildingGeometry.ts` through `content/zones/capturePointCourt.ts` (the post gap
      is now midway between the keep's corners and the court's walls, about 29 m, instead of a
      hand-picked 25 m). Still open: the tower guard and camp mob aggro rules' `acquisitionRadius`
      is still their plan's leash less its post gap, worked out by hand. Approve a follow-up that
      derives them from `leashRadius − postGap`, or drop it. The court is in sketch units, which
      are metres on the default 1600 × 900 world; on another world size `map/zoneArea.ts`
      stretches the floor and the leash does not follow.

- [x] AI56-F4 exemption for boss rows; claudiodh/Sam to confirm (asked on #99). Since
      2026-11-17 (PR #91) the corner boss (`corner-boss`) is exempt too: it acquires across its
      camp ring (`CORNER_CAMP_RING`), not leash less post gap (`aggroRules.test.ts`).
  - **Answered 2026-11-20 by DEC-296** (PR #91 comments): the boss exemption is approved.

- [ ] **Capture point boss: four better-than-design items (PR #99 critic, 2026-11-12) — Sam and
      the owner: approve or drop; no code change until then.** (1) **Zone lock read from state,
      not an event listener.** 12 §7 says `CaptureSystem` clears `lockedBy` on its own
      `entity-died` listener; the build sets it every tick from the zone's guard posts (no scratch
      state, nothing to desync on replay, unlocks in the death tick). Approve, and 12 §7 is
      amended to match; note that a sprint 3.6 `BossController` boss is not a guard post, so the
      lock's source moves then. (2) **One boss traits block.** `XP_SOURCES.teamKills`,
      `ZONE_LOCKING_MOBS` and the boss's `xpValue: 0` all key `capture-point-boss` and only tests
      keep them aligned; one interim block on the mob, shaped like 04's planned
      `BossDefinition.rewards`, would make sprint 3.6 a move. (3) **The XP cap in its own type.** A
      `TeamKillAward` with a required `maxLevels` (or `Progression.cappedXp`) instead of the
      optional field `TeamKillAwards.cappedXp` branches on. (4) **A `GuardStore` query**
      (`postsOf(homeId)`) instead of `CaptureSystem.lockOf`'s hand-rolled scan of every post.

- [ ] **A named `GuardPlanSource` type (`feat/capture-point-boss` critic round 2 finding 8,
      2026-11-11) — better than the design, optional follow-up, no code change yet.**
      `Readonly<Record<string, GuardPlanDefinition>>` is spelled out in six places
      (`Simulation.types.ts`, `DefaultSystemPipeline.types.ts`, `SpawnSystem.types.ts`,
      `GuardRoster.ts`, twice in `content/structures/guardPlans.ts`). Approve: a type-only
      follow-up adds `GuardPlanSource` to `content/structures/structures.types.ts`, as
      `WeaponSource` and `DefinitionSource` are named, and uses it in all six. Or drop it.

- [ ] **One shared guard-post target priority (`feat/capture-point-boss` critic finding 7,
      2026-11-11) — better than the design, optional follow-up, no code change yet.** The tower
      guard, camp mob and capture point boss aggro rules (`content/ai/aggro/`) each repeat the same
      five-entry priority list. Approve: a follow-up adds one shared `GUARD_POST_PRIORITY` constant
      in `content/ai/aggro/`. Or drop it.

- [ ] **Timed guard spawns beside `MatchTimeline` (`feat/zone-guard-homes` critic finding 2,
      2026-11-09) — accepted as interim.** Guard plans now activate `delaySeconds` after the
      countdown ends (`AuthoredGuardPlan.activation`, `content/structures/structures.types.ts`), and the
      mini-boss (PR A2) uses it. The design schedules mini-boss spawns from `MatchTimeline` /
      `MatchDirector` (07 §7, 12; phase-3 sprints 3.5–3.6), so timed match spawns now have two
      paths and no doc says which owns boss timing. Due before the zone-lock PR: pick one owner
      and update 07 §7 and 12 so only one mechanism is named.

- [x] **One guard plan per home, mates by `homeId` (`feat/zone-guard-homes` critic finding 3,
      2026-11-09) — accepted as interim.** `GuardRoster` looks plans up by the home's definition
      id, so a home has one plan, and `GuardController` (`ai/GuardController.ts`, `isMate`)
      treats every guard on a home as a mate. 18 §7.1 makes the capture point the home of the
      team checkpoint defenders too: a neutral mini-boss and a team's defenders on one zone
      cannot both be plans, and on one `homeId` they would count as mates across teams. 18 §7.1
      now records the limit. Due before checkpoint defenders get posts: key mates by plan or by
      team as well as home, and allow more than one plan per home if both must coexist.
      **Done in PR #130 (2026-11-22):** defender posts carry `GuardSlot.checkpoint` and sit beside
      the zone's plan; mates need the same home and team (`GuardController`), and a `group` plan's
      group is the home's own posts only (`GroupGuardRespawn`).

- [x] **PR #90 stand-in confirmation (2026-11-16).** The owner confirmed DEC-238 on
      2026-11-20 (Owner Calls page), reaffirming their
      [PR #90 review](https://github.com/SamarjitBhogal/eternalus/pull/90#pullrequestreview-5852980286).
      The confirmation covers retained code-drawn map, camp and minion art, unit display sizes,
      the follow camera and weather.
      The confirmation excludes disputed image assets, asset provenance ADRs, and the
      parallel ability stack.

- [ ] **BUG-5 / SCRUM-438 (2026-11-12, `fix/bound-key-actions`) — two owner questions.** (1) Bound
      but unhandled actions: `toggle-developer-menu` (handled since #107), `sprint`, `interact`,
      `turret-toggle-control`, `turret-switch-ammo` (gameplay not built) and `toggle-perf-overlay`
      (no overlay exists) are in `InputAction`, bound in `keybindings.ts` and shown as rebindable
      in settings, yet nothing handles them. Decide whether to hide them from the bindings screen
      until their features exist. (2) `toggle-minimap` (M) now hides and shows the minimap for the
      current match only (DEC-147); it is not persisted. Decide whether the choice should persist
      across matches and sessions (a settings field and a migration).
      (3) Known limit (PR #101 review): the zoom and minimap actions run only from a key press.
      The bindings screen also accepts a mouse button for them, and such a binding does nothing
      yet, because the one-shot table has no mouse path (the canvas gestures own the mouse).
      Decide whether to add one, or to make the bindings screen accept only keys for these
      actions.
- [x] **BUG-2: interior wall health (2026-11-12, PR #96, SCRUM-435).** Every `'wall'` map object
      uses the WallSegment value from balancing.md (`content/maps/mapObjectDefinitions.ts`): the
      Stronghold's wall ring and the `'wall'` features inside it alike. The playtest called the
      inner walls "interior walls" and reported "player attack is weak" because they take long to
      break. No spec gives the inner walls their own value. Should the `'wall'` features inside the
      Stronghold ring keep the WallSegment value, or get their own (which number)?
  - **Answered 2026-11-13 by DEC-247** (chat, PR #96). Not built yet (BUG-2).
  - **(3) answered 2026-11-20 by DEC-288** (Owner Calls page). Not built yet (BUG-2).
  - Where it lives: the inner walls are `'wall'` map objects built by
    `packages/core/src/map/MapBuildingInteriorBuilder.ts` (cathedral partitions, chapel and apse
    walls) and `packages/core/src/map/MapPalaceRoomsBuilder.ts` (palace room walls); their health
    is the `wall` entry of `packages/core/src/content/maps/mapObjectDefinitions.ts`. A side's own
    pieces refusing its attacks (DEC-121 (a), `combat/FriendlyFireStep.ts`) can also look slow.

- [x] **BUG-3: minions attack obstacles (2026-11-12, PR #96, SCRUM-436).** Today a stuck unit
      paths around an obstacle (DEC-193); minions never attack obstacles or props. The playtest
      asked for minions to attack them. Keep DEC-193, or should minions attack obstacles (and
      which ones: props only, or blocking obstacles too)?
  - **Answered 2026-11-13 by DEC-248** (chat, PR #96). Not built yet (BUG-3).
  - Where it lives: the lane minion's aggro rules (`content/ai/aggro/laneMinion.ts`) and
    `ai/aggroRank.ts` rank only Legends, minions, turrets and the lane objective today; no rule
    targets a prop or an obstacle.

- [x] **`refactor/durations-at-load` critic (2026-11-14), better than the design — built, sign-off
      asked; no decision blocks the PR.** #86's healing system divided its two rates
      (`healthFractionPerSecond`, a structure bonus's `fractionPerSecond`) by the tick rate itself,
      every tick for the bonus. (1) Built: `loadOutOfCombatHealing` turns the rates into per-tick
      values at load, next to the two durations (DEC-241), so the system sees only ticks
      (architecture 03 §10, `packages/core/AGENTS.md` "Time is measured only in ticks", as
      `loadDefaultContent` already does for speed and acceleration). Same values, so no behaviour
      change. (2) Built: the same loader rejects a rate that is negative or not finite. (3) Built
      (critic round 2): the check is unit-free, so it is renamed `assertNonNegativeFinite`, and the
      rate formula is `TickRate.perTick`, next to the time formulas. Approve, or say which to
      undo.
  - **Answered 2026-11-16 by DEC-262** (question dialog, PR #125): (1) to (3) approved. Also
    signed off: the time check in the aggro, stuck, veterancy and guard loaders (the 2026-11-12
    critic) and #86's healing times as DEC-241's sixth reader.

- [x] **HC-B9 — Better than the design, not built, sign-off asked: two older times not read once at
      load (`refactor/durations-at-load` merge critic, 2026-11-19); no decision blocks the PR.**
      Both are older than PR #125 and keep their values.
      (1) **One countdown-end tick.** Three readers each compute the tick the countdown ends with
      `countdownTicks(countdownSeconds, tickRate)`: `SpawnSystem` (first waves),
      `GuardRoster.firstTick` (guard activation) and `LeashBehaviour.rankOf` (the
      `ghostFirstWaveTicks` window). `validateGameConfig` already checks that the match timeline's
      first mark falls on that tick. Proposal: the three read that one tick from one place, so a
      change to when the countdown ends changes one line.
      (2) **Assist window at load.** `assistWindowSeconds` (`content/match/scoring.ts`, DEC-79)
      becomes ticks in `defaultScoringRules`, outside a loader, unlike the DEC-241 durations.
      Proposal: a scoring loader turns it into ticks and rejects a negative or non-finite value,
      as `loadGuardPlans` does.
      Build both in PR #125, build them in a later PR, or keep the code as it is?
  - Answered 2026-11-20 (Owner Calls page, DEC-285): "Approve both: (1) in the DEC-278 countdown
    PR, which already touches every reader; (2) in a follow-up PR". (1) **Built** on
    `feat/match-start-countdown`: the tick is `MatchState.countdownEndTick`, set once when the
    match is built; every runtime reader reads it (the three above, and `MatchDirector` and the
    snapshot, which that branch added). Built with it, critic round 2's BTD4: `timelineMarkTick`
    takes a named `TimelineFrame`. (2) **Built** on `refactor/scoring-at-load` (PR #139): `content/match/loadScoring.ts`
    turns `assistWindowSeconds` into `assistWindowTicks` once and rejects a negative or non-finite
    window; `Simulation` passes the loaded value, and the scoring rules see only ticks. Same
    conversion as before (30 s = 900 ticks). With it, under the standing rule, the critic's two
    better-than-design items (DEC-287): the loader also turns the held minute into ticks, so
    `createDefaultScoringRules` takes no tick rate, and the authored and loaded scoring types
    share one `weights` base.

- [ ] **HC-B13 — Better than the design, not built, sign-off asked: three ability-loader tidies
      (`feat/ability-framework` merge critic after PR #125, 2026-11-20); no decision blocks PR
      #123.** The critic's one blocker is fixed on the branch: the knock-back's travel time is now
      ticks from `loadKnockback`, not converted on each cast (03 §8, DEC-241).
      (1) **Aether rate per tick at load.** `AetherRegenSystem` divides
      `AETHER_REGEN.perSecondAtBase` by the tick rate on each tick. That is not a DEC-241
      violation (DEC-241 is about times; DEC-262 (1) moved only the healing rates). Proposal:
      `loadAetherRegen(tickRate)` gives `perTickAtBase`, checked with `assertNonNegativeFinite`
      (`per s`), and the system keeps no tick rate. Cost: the new order of operations changes 520
      of 6.2 million per-tick amounts by one 2^-16 step, so a replay hash can change; the seed-11
      replay needs a re-run, and ADR 0026 decision 5 needs a new DEC (an accepted ADR is not
      rewritten).
      (2) **One rounding rule in `TickRate`.** `ticksOf` in `loadAbilities.ts` (0 stays 0, any other
      time is at least one tick) is a third rounding rule outside `TickRate`. Proposal: move it
      into `TickRate` as a named method with its test, as DEC-262 (3) did for `perTick`.
      (3) **One finite check.** `isNonNegative` in `loadAbilities.ts` repeats the test inside
      `assertNonNegativeFinite`. Proposal: export one `isNonNegativeFinite` next to the assert and
      use it in both.
      (4) **One tick rate for the ability content** (fix re-check critic). Each caller now writes
      `createDefaultAbilityRegistry(loadAbilities(tickRate), tickRate)`: the same rate twice, and
      the factory loads the knock-back while it is given the abilities and statuses. Core's
      `loadDisplayContent(tickRate)` takes a rate that no description reads. Proposal: one
      `loadAbilityContent(tickRate)` gives `{ abilities, knockback }` and the factory only
      composes. The built design is correct; this is a tidy.
      (5) **One step-time module** (merge critic of `feat/vanguard-kit` after #123's `7a952b48`,
      2026-11-20). The code came with `feat/vanguard-kit` (PR #136), not with PR #123:
      `content/abilities/loadStatusEffects.ts` imports `timeProblems` and `stepInTicks` from
      `loadAbilities.ts`, so `loadAbilities.ts` is a step-time library for two loaders. Proposal:
      move `timeProblems`, `stepInTicks`, `inTicks`, `ticksOf` and `isNonNegative` into one module
      (for example `content/abilities/loadEffectSteps.ts`). It goes with (2) and (3).
      Also seen (not in this branch's diff, same class as HC-B9): `CaptureSystem` converts
      `captureSeconds` and `revertSeconds` to ticks in its constructor.
      Build (1) to (4) in PR #123 and (5) in PR #136, in a later PR, or keep the code as it is?

- [ ] **HC-B37 — Better than the design, built under your standing rule, sign-off asked: HC-Q95
      critic (`feat/map-work-forts-towers`, 2026-11-23); no decision blocks the PR.**
      Recorded as DEC-358 (owner decisions log). The map scenery is drawn on a 1600 × 900 sketch
      and then stretched to the world. The scenery builder keeps a sketch copy of the map. In that
      copy, the building positions were in sketch units, but the building outlines stayed in world
      units. The outlines are now in sketch units too, so the copy uses one unit everywhere. No
      scenery moves. The mountains that must stay off the Stronghold wall (HC-Q95) read the wall
      outlines from that copy. A test on a stretched 2000 × 900 world fails when the outlines stay
      in world units (deliberate break, recorded). Approve, or say to undo it. _Code:
      `map/MapSceneryBuilder.ts` (constructor, `wallFootprints`)._

- [x] **HC-Q95 — A corner mountain covers the end of the Stronghold wall
      (`feat/map-work-forts-towers`, 2026-11-23; found by PR-REVIEW-ASSIST-34 in PR 4 (wall
      turrets); card by PR-38-HELPER-51; Owner Calls card "HC-Q95 corner mountain on wall").**
      At each end of the Stronghold wall, one corner mountain can grow over the wall. On every
      test map (seeds 1 to 8), the north mountain covers the end turret; on 3 of 8 it also
      covers the centre of the next turret. On some test maps the south mountain touches the
      other end turret, and on 5 of 8 the north mountain also covers part of the lane 0 gate. The mountain blocks units and shots, so a turret inside it shoots
      through rock and the lane 0 gate is narrower. Both sides are the same (mirrored). With PR 4,
      every bolt of a turret that the mountain touches logs one error (seed 2: about one each
      second for the whole match). In every option the cliffs behind the Stronghold stay, so the
      back of the base stays closed. Options: (A) leave that mountain out: if a corner mountain
      would touch the wall, a turret or a gate, the map does not draw it; the cliff behind is
      still there (recommended; camps use a similar rule: a camp piece that cannot move clear of
      a fort is left out); (B) make that mountain smaller until it is clear of the wall; (C) cut
      the mountain in a straight line along the wall (new shape-cutting code, the largest
      change). A, B or C? _Code: `map/MapMountainBuilder.ts` (`mountain-corner-nw-93-278` and
      `mountain-corner-sw-93-278` and their mirrors); `MapSceneryBuilder.build` moves art under
      the wall to the ground layer but keeps its block; the seal is `map/strongholdCliffs.ts`.
      The bug is also on `phase/3-sprint-3-work`._
  - **Answered 2026-11-23 by DEC-340** (Owner Calls page): "B: make that mountain smaller".
    **Built** on `feat/map-work-forts-towers`: a mountain whose blocking mass touches the wall, a
    turret or a gate is drawn a tenth smaller each time until it is clear. On the test maps (seeds
    1 to 8, 3 and 5 lanes) a shrunk mountain keeps 40 % to 80 % of its width. A mountain that is
    still not clear at a tenth of its size is left out; no test map needs this step.

- [ ] **Lane minion acquisition radius raised to the leash (`feat/map-work-forts-towers`,
      DEC-323 (2), 2026-11-21) — FYI for SamarjitBhogal (minion owner); no decision needed.**
      Sam's answer on the Owner Calls page asked to raise the bot and minion engage radii ("your
      decision on exact amount, but current is too restrictive"). `LANE_MINION_AGGRO`
      `acquisitionRadius` (`content/ai/aggro/laneMinion.ts`) goes from 5.4 to the leash radius
      (8.625): `LeashBehaviour` takes a target only inside a leash anchored where the minion
      stands, so a radius larger than the leash takes no unit target from farther out. Effects: the call for help
      (`callForHelpRadius`, also the leash) no longer reaches farther than the minion's own
      acquisition; `MinionController` takes the next lane objective when its edge, or the horde's
      gathering line, is within 8.625 m instead of 5.4 m. Architecture 18 copies no value, so it
      is unchanged. Tests: `LeashBehaviour.test.ts` "takes an enemy anywhere inside its leash, and
      none beyond it"; the call-for-help test now runs on a fixture profile that keeps the old
      5.4 m reach (`short-reach`). Say if you want another number.

- [x] **HC-B24 — Better than the design, built under your standing rule, sign-off asked: map-work
      critic round 3 (`feat/map-work-forts-towers`, 2026-11-21); no decision blocks the PR.**
      Recorded as DEC-321 (owner decisions log). Built after the last critic loop, so no critic
      has reviewed them; each has a test that a deliberate break turned red. (1) A camp's art
      sizes (clearing, tents, fire, supplies) live in one place in the building geometry content;
      the camp art and the ground the generator keeps clear for a camp both read it, so they
      cannot drift apart. No camp moves. (2) The map generator checks every obstacle choice
      against the map feature definitions before it builds, so a wrong id fails for every seed,
      not only for a seed that happens to pick it. Approve, or say which to undo.
  - **Answered 2026-11-22 by DEC-324** (Owner Calls page): "A: sign off (1) and (2) as built".
    His note asks for a quick mini critic run if nothing waits; it runs with the DEC-324 critic.

- [x] **HC-B23 — Better than the design, built under your standing rule, sign-off asked: map-work
      critic round 2 (`feat/map-work-forts-towers`, 2026-11-21); no decision blocks the PR.**
      Recorded as DEC-320 (owner decisions log). (1) A fallen lane tower's banner goes with its
      own fort object, which is destroyed when the tower falls, so one rule hides all of a fallen
      tower's art; the separate banner flag and its 2 tests are removed with that code. (2) `Match`
      feeds each snapshot to the one fallen-structure rule (`RetiredFeatures`); the HUD bridge only
      reads it. (3) Each fort wall carries a typed role, and the lane corridors pick a fort's wall
      bands by that role, not by reading wall ids. Approve, or say which to undo.
  - **Answered 2026-11-22 by DEC-324** (Owner Calls page): "A: sign off (1)-(3) as built".

- [x] **HC-B21 — Better than the design, built under your standing rule, sign-off asked: map-work
      critic round 1 (`feat/map-work-forts-towers`, 2026-11-21); no decision blocks the PR.**
      Recorded as DEC-318 (owner decisions log). (1) One `Aura` component holds a structure's
      whole aura; the aura system and the snapshot (`EntitySnapshot.aura`) read only it.
      (2) The aura system keeps no state: each pass ends the aura statuses that no living tower
      covers now, unit by unit in store order. (3) One client rule finds a fallen structure
      (`RetiredFeatures`, fed by `MatchBridge`). (4) Map generation moves camps clear of the lane
      forts, so a camp keeps all its pieces. A camp that moves can change its weight class (its
      class follows its new depth, DISC-42): 6 of 256 camps in 8 seeds on 3 and 5 lanes, all on
      5-lane maps; card `camp-class-after-move` asks which position the class follows. (5) A
      building's interior is built once, and the lane
      corridors read a fort's wall bands from its wall objects. (6) The tower-exit test checks the
      first tick at which every horde member is out. Approve, or say which to undo.
  - **Answered 2026-11-22 by DEC-324** (Owner Calls page): "A: sign off (1)-(6) as built".
    Card `camp-class-after-move` (4): "A: the class of its new position (as built)".

- [x] **Unit facing chevron (DEC-192, feat/unit-facing-chevron, 2026-11-05) — two questions, one
      better-than-design item.**
      (1) Start facing: a unit faces east (`INITIAL_FACING` in `Transform.constants.ts`) until it
      first moves or attacks. Guards, camp mobs and Legends in the countdown show east, and ability
      cones will use this facing (architecture 05). Options: east for all; toward the enemy
      Stronghold; along the lane; per definition (a value in `content/`).
      (2) Ring colour: DEC-192 says the team shows in the ring. The build keeps the team colour in
      the disc, and the ring is white (Legends) or near-black (mobs). It differs from your
      reference image (grey disc, team-coloured ring). Options: restyle now, restyle later, or keep.
      (3) Better than the design (critic, not built): `LegendView` and `MobView` each draw the
      chevron. An abstract `UnitView extends DefaultEntityView` with an abstract outline, or a
      `FacingChevronView` decorator, would hold it once. Recommendation: build it in one tidy PR
      after the playtest PRs merge. Approve, or say no.
  - Answered 2026-11-05 (the decision page, DEC-216 and DEC-218): (1) toward the enemy
    Stronghold; a tower guard (the Stronghold's too) faces out from the centre of its home
    (DEC-216 (6)); a camp mob faces out from the camp centre (DEC-220 (2), answered 2026-11-06).
    Built on `feat/unit-facing-chevron`: the spawn's `Placement.facing`, from
    `MatchWorld.startFacing` and the guard roster; `INITIAL_FACING` stays as the fallback for a
    unit given none. (2) Keep the
    disc and ring as built (DEC-216 (10)). (3) Approved; built in the tidy PR after the playtest
    PRs merge (DEC-218 B5).

- [x] **Unit facing chevron, DEC-220 critic (2026-11-07, `feat/unit-facing-chevron`) — one
      question, three better-than-design items.**
      (1) Fort court: a fort's outline is its walls and its keep, so its court is outside every
      outline. A unit in the court that attacks the tower faces the nearest wall, which can be
      behind it. DEC-220 (1) fixes this for a unit inside a building's outline (the palace). Does
      the court count as "inside the building"? Options: (A) no, keep as built (the ruling's
      words); (B) yes, a unit in the court faces the tower's centre.
      Better than the design (critic, not built): (2) `EntityStore.isInReach` and
      `facingPointOf` run the same "attacker inside the outline" test; one private helper would
      hold it. (3) `EntityStore` keeps gaining target-geometry queries (`outlineOf`, `aimPointOf`,
      `isInReach`, `facingPointOf`); a separate target-geometry query object would leave the store
      a store. (4) `SpawnContextReader` checks the spawn facing with `isFiniteVector`; the position
      could use the same check, and its last cast goes. The critic's fourth item (a guard's rest
      facing as data, so `PathingSystem` writes no facing) joins the DEC-220 (4) tidy-PR item.
      Approve each for the tidy PR (DEC-218), or say no.
  - **Answered 2026-11-09 by DEC-226** (decision page 2): (1) (A), keep as built: the court is
    not inside the building; (2) to (4) approved for the tidy PR (DEC-218).
  - **(2) done by DEC-234** (#85, 2026-11-09): the inside test runs once, in `aimPointOf`, which
    returns an `AimedAt` tag; `isInReach` and `facingPointOf` read it. The tidy PR builds no
    helper for it.
  - **(3) built by PR 2 (`state/ReachQuery`); `outlineOf` stays on `EntityStore`** (R2-A6,
    2026-11-22).

- [ ] **Server image and the connection cap behind a platform proxy (SCRUM-404, 2026-11-13) — owner
      decision before deploying.** `apps/server/Dockerfile` builds the Duel server image (tested:
      it runs, `HEALTHCHECK` is healthy and two bots finish a Duel against it). Open: (1)
      `ClientAddress` reads `X-Forwarded-For` only when the peer is loopback (`tailscale serve`).
      On Fly.io or Render the peer is the platform's proxy, not loopback, so every player would
      share one address and the per-IP cap of 10 would limit the whole server to about 10
      connections. Either add an environment switch that reads the forwarded address from the
      platform's proxy (never from a directly reachable server) or raise the cap for that
      deployment; this touches ADR 0016 point 7, so it is yours to choose. (2) The platform's
      health check cannot reach `/health` (it listens on the container's loopback, `OPS_HOST`);
      use a TCP check on the WebSocket port, or tell me to make `OPS_HOST` configurable. (3) TLS is
      the platform's job; the client must be built with `VITE_DUEL_SERVER_URL=wss://<host>`. (4)
      Which platform: see the comparison on SCRUM-404.

- [ ] **Glicko-2 rating and skill-based pairing (SCRUM-431, 2026-11-13) — interim choices, owner to
      confirm or change.** (1) Storage: ratings and records live in memory by guest id
      (`PlayerRatings`); the server has no database, so a restart loses them, and a guest id only
      survives a reconnect, not a new session: persistence needs plan question 35 (database) and
      real accounts. (2) Rating period: each match is its own period (simple); a batch per day
      would be closer to Glickman's advice. (3) Results: a leaver or disconnect-after-window counts
      as a loss for the leaver and a win for the other; a draw (no winner, or a failed simulation
      step) scores 0.5 and clears the streak. (4) Pairing: closest rating first; allowed gap =
      100 + 25 per second of the longer waiter, unlimited after 30 s, checked on join and every 1 s
      (all `// TUNE:` in `DuelQueue.constants.ts`). (5) Glicko-2 defaults 1500 / 350 / 0.06, tau 0.5
      (`Glicko2.constants.ts`). (6) Nothing shows ratings to players and `match-found` does not carry
      the opponent's rating (no protocol change); say if you want either. (7) The seat order is
      still arrival order (question 45).
      (8) Known limit: one person with two connections can farm wins when both seats are held (the
      guest who disconnects second is dropped first), and a forfeit-then-return loop re-enters as a
      fresh 1500 / 350; bounded because ratings are not shown. (9) Streak and matches are stored but
      pairing does not use them yet (DEC-36 groundwork). (10) Plan question 47 (how long a player
      waits) is answered by the 30 s timeout, pending your confirmation. (11) A held (disconnected)
      queued guest can still be paired, and the sweeps make that likelier.
  - **Answered in part 2026-11-20 by DEC-297 (3)**: the in-memory pairing is accepted as an
    interim until sprint 4; FR-118 (ratings in a database) is scheduled for sprint 4; question 35
    must be answered before sprint 4 starts. Still open: (2), (5), (6), (7), (10).
  - **Changed by the PR #104 review fixes (2026-11-20)**: (1) a guest id and its rating now also
    survive the end of a Duel and a new connection (every match end closes both sockets, which
    used to forget them), for the newest `MAX_KNOWN_GUESTS` (10 000, `// TUNE:`, a memory bound)
    gone guests, until a server restart. (8) When both seats end up held, the guest who left first
    takes the loss (DEC-250 (4)); a forfeit-then-return now keeps the lower rating. (11) A held
    queued guest is never paired; it keeps its place and wait time.

- [ ] **Guest identity, presence and reconnect (SCRUM-430, 2026-11-13) — interim choices, owner to
      confirm or change.** (1) Id: `randomUUID` (122 random bits), sent as `welcome`, a bearer token
      never logged; a malformed or unknown id gets a fresh one. (2) Window: `RECONNECT_WINDOW_MS` =
      10 s (`// TUNE:`), timed on the existing `TickScheduler` as a one-shot; plan question 44
      (window, forfeit stats, deploys) is still yours. (3) Duplicate: only a HELD guest can be resumed; the id of a
      still-connected guest is ignored (the new connection gets a fresh id), so nobody can kick a
      live player. Abuse bounds (critic): at most `MAX_HELD_GUESTS` = 100 held guests (beyond it a
      disconnect drops at once), and a match whose two seats are both held ends at once. (4) In-match: the new connection
      takes the seat, is sent `match-found` again and then the next `state`; the opponent is told
      about the gap (`opponent-presence`, PR #118), and a queued guest whose slot is held can still be paired (the match
      starts with a seat that is waiting to come back). (5) New `forfeit` message (needs your confirmation; it only touches the sender's own match) so the queue-load
      bots (and a future "leave match" button) end a match at once instead of closing a socket the
      window now holds. (6) Storage: the id is saved through `PersistenceController` (new `guest`
      store), which is in memory until IndexedDB lands, so it survives a reconnect but not a page
      reload yet. (7) The client still ends the Duel as lost on a dropped socket; automatic rejoin
      is a follow-up.
  - **Answered in part 2026-11-20 by DEC-297 (1), (2)**: (2) the 10 s window is approved, and a
    timed-out drop is a leave and a loss (DEC-250 (4)): the player who stayed wins after 10 s.
    (5) `forfeit` is approved as built (the sender's own match only). Still open: (1), (3), (6),
    (7), and the rest of plan question 44 (forfeit stats, deploys).
  - **Changed by the PR #104 review fixes (2026-11-20)**: (4) a queued guest whose slot is held
    is no longer paired; on a resume `welcome` comes before `queue-waiting` or `match-found`.
  - **Changed by the PR #104 review round 3 (2026-11-22)**: only a guest with a finished match
    (a `PlayerRatings` record) is remembered after its socket closes, so idle connect-and-close
    loops cannot push rated guests out; an unrated guest that comes back gets a fresh id. Still
    open for the owner: how long a remembered guest id should live (a time limit, not just the
    `MAX_KNOWN_GUESTS` cap), and whether the game reconnects a dropped Duel player on its own (7).
  - **Answered 2026-11-23 by DEC-349**: (7) the client reconnects on its own: "Build automatic
    reconnect now, before this work merges: the player sees "Reconnecting..." and gets back in with
    no click". Built in PR #104 (2026-11-25): `DuelSession` `reconnecting`, back-off retries inside
    the 10 s window, the HUD's "Reconnecting...", lost only when the window ends. Still open: how
    long a remembered guest id should live, and the architecture critic's pass on that lifetime
    (the B1 design, a remembered rated guest; not yet run). New, for the team: the server notices a
    half-open socket only through the heartbeat (`HEARTBEAT_INTERVAL_MS`, 15 s), longer than the
    10 s window, so a reconnect after a drop the server has not seen is queued, not seated; the
    client leaves that queue and retries, and if the server never sees the drop inside the window
    the Duel is lost. Shorten the heartbeat, or end the old seat when its guest id comes back?

- [ ] **Per-address connection cap and `X-Forwarded-For` (SCRUM-432 critic, 2026-11-12) — owner /
      security, not introduced by this branch.** `ClientAddress.resolve` (`apps/server/src/transport/`)
      takes the FIRST `X-Forwarded-For` entry when the peer is loopback. Behind `tailscale serve`
      every peer is loopback, so if the proxy appends to a client-supplied header instead of
      replacing it, a remote client can pick its own address and defeat the per-address cap (the
      load bots do exactly this on purpose). Decide: take the LAST trusted hop, or verify what
      `tailscale serve` does with the header.
- [ ] **Duel creation cost and the 400-bot failure (SCRUM-432, PR #103 review S3, 2026-11-20) —
      owner.** (1) The queue-load runs (`multiplayer-and-scalability-plan.md` §7, "Implementation
      status: matchmaking under load") started about 8 Duels per second in one process (500
      matches in 62.6 s). A one-off timing gave about 135 ms (132 to 147 ms) of synchronous work
      per `CoreDuelSimulationFactory.create()`, probably map generation; not confirmed, the
      timing file was not kept. ADR 0016 point 2 keeps Duels on the main thread until a measured
      metric breaks the scalability research's ladder. Decide: (A) move Duel creation to a worker,
      (B) pre-build Duels before pairs need them, or (C) accept it for now and re-measure in MP-5.
      (2) 400 bots failed (2 to 8 joins never answered, two runs). The cause is unconfirmed: maybe
      the `MAX_CONNECTIONS = 500` cap. DEC-37 asks for "hundreds or thousands" of players. Approve
      a follow-up that finds the cause: an `onClose` handler in the bots, or a refusal counter in
      the server.

- [ ] **Tick time: bench evidence, four questions (`chore/minion-perf-check`, PR #83; rewritten
      2026-11-22 to the current state).** `npm run bench` runs a 3-lane match with the shipped bot
      roster (10 bot Legends per team), fills each team to 144 mobs, then to the cap, and times 900
      ticks of the fight from the first death after the countdown. Latest run (2026-11-22, AMD
      Ryzen AI 9 HX 370, Node 24, load about 6): p95 4.50 ms at 144/team (143/144 → 92/98 mobs over
      the window), p95 4.85 ms / max 8.59 ms at 290/team (no target, DEC-137 (1)). This is
      combat-window evidence, not an NFR-021 pass. NFR-025's per-system split (AI ≤ 1.5 ms) is not
      measured: it waits for the `Profiler` port (15 §6). The 2026-11-07 figures in `PROGRESS.md`
      are not comparable (that bench later lost its bots). Questions:
      (1) **Reference laptop:** the targets name "the reference dev laptop"; which machine is it?
      (2) **Sampling rule (CodeRabbit on PR #83):** the population falls during the timed fight.
      Does NFR-021's "at 144 units per team" mean the fill, or must the bench hold 144 per team for
      the whole window (respawning the dead)?
      (3) **CI step sign-off:** the bench step in `ci.yml` (17 to 19 s per job) and the root `vite`
      devDependency rest on the author's PR description (ADR 0018 (3)). Do you also want an ADR or
      a DEC row, or should the step move to `workflow_dispatch` only? The `ci.yml` header and the
      guardrails "CI gate" row still say CI mirrors `npm run check` one-to-one; they get one line
      each once you answer.
      (4) **Better than the design (DEC-139), optional:** move the bench scenario (roster, fill,
      wait for contact) into a typed core module with a vitest test, leaving only the clock in the
      `.mjs`; `tsc` would then catch API changes such as DEC-173's `pilot`, and a test would prove
      the hordes fight without a timed CI step. Recommendation: yes, after (3).
  - Answered 2026-11-23 (Owner Calls page, relayed on PR #83), recorded as DEC-351: (1) the CI
    runner (`ubuntu-latest`); (2) the fill is enough, report the start and end counts; (3) the
    step stays on every pull request, as built. Done in PR #83. Only (4) stays open.

- [ ] **PR #69 critic, round 3 (2026-11-05), better than the design — optional, no decision
      blocks work.** `MapFeature.wallBoundary` (`content/maps/maps.types.ts`) is optional on
      every map feature, so `map/strongholdRing.ts` checks at run time that a Stronghold has it
      and throws `Missing generated wall boundary` if not. Today the generator always sets it
      (`MapBuilder.placeStrongholds`), and all three call sites (two in `MapPresentationBuilder`,
      one in `MapSceneryBuilder`) read it through `strongholdRing`. Approve: a follow-up PR adds a
      Stronghold feature type with `wallBoundary` required, `MapBuilder` builds it and
      `strongholdRing` takes it, so the type checker replaces the run-time throw. Or drop it.

- [ ] **`fix/blocking-at-bounds` critic (2026-11-05), better than the design — optional
      follow-ups, no decision blocks the PR.** (1) Keep one box per footprint instead of one per
      map object: a ring or multi-segment wall's box covers its whole court, so units inside it
      still run the full shape test (not needed now: 125 ticks with map objects take 0.19 s).
      (2) Three places still build the same box by hand and could call `boundsOf`
      (`utils/geometry.ts`): `map/MapSceneryBuilder.ts`, `map/findMapObjectAt.ts` and
      `map/WorldMap.ts` (a follow-up PR; no drive-by refactor here). (3) Doc 15's invariant
      catalogue does not list `NoMapObjectOverlapInvariant` (`no-map-object-overlap`); a
      doc-gardening fix. Approve which to schedule, or drop them.

- [x] **Minion plan MVP gaps (1): zone level-up numbers (2026-11-06, refreshed 2026-11-12,
      PR #81).** Zone level-up (reference 02, MVP) is designed in architecture 07 §7 and now
      scheduled as minion plan phase M10; `CaptureSystem` is on the phase branch (PR #64), so
      only your answers block it. (a) Which zones count: the Cathedral only, or all three central
      zones (OQ-47)? (b) The numbers: `balancing.md`'s `Recommendation:` is +1 minion level for
      that lane's newly spawned minions after 90 s of continuous ownership, at most 3, all lost
      with the zone. Approve, or give others. (c) How it is built (CodeRabbit on PR #81): the
      plan proposes applying the level from content by a handler of `CaptureSystem`'s ownership
      events instead of 07 §7's status effect (one minion level with two sources, DEC-168 B3),
      and removing it on the same tick the zone is lost. Approve both, or keep 07 §7's status
      effect and say when the level is removed.
  - **Answered 2026-11-15 by DEC-258** (chat): (a) all three central zones; (b) and (c)
    approved as written. M10 is unblocked; not built yet.

- [x] **Minion plan MVP gaps (2): checkpoint defenders sign-off (2026-11-06, refreshed
      2026-11-12, PR #81).** M6b (checkpoint defenders) no longer waits for PR #64, which merged
      on 2026-11-08. Sign off the recommendations of the "Minion M6" item (1) below (the leash is
      the zone's radius; defenders at an unowned point are neutral), and M6b can start.
  - **Answered 2026-11-15 by DEC-257** (chat): both recommendations approved. Built on
    `feat/minion-m6b-checkpoint-defenders`.

- [ ] **Minion M6b follow-ups (`feat/minion-m6b-checkpoint-defenders`, 2026-11-15, critic).**
      (1) `checkpoint-cleared` is never emitted, so killing a checkpoint's defenders gives no
      checkpoint XP (07 §7, balancing.md 60 / 150 / 400). Who builds it? `Recommendation:` the
      guard roster emits it as it emits `camp-cleared`, and `ProgressionSystem` pays it, in its
      own PR. (2) balancing.md recommends that a checkpoint's defenders must be dead before the
      next stage counts; 07 §7 does not adopt it and nothing enforces it. Adopt it, or drop it?
      (3) **Better than the design (DEC-139), sign-off asked:** (a) a `never` guard respawn rule
      (a third strategy beside `each` and `group`) for defender posts, instead of the inline
      branch for a standing home with no plan; (b) key the defender tables by capture-point
      definition id, then checkpoint, so the Cathedral and the outer forts can differ (DISC-11:
      major and lesser zones are reward tables). Approve either, or leave as built.
      **Update 2026-11-20 (PR #130 merge with #99):** (3)(a) is overtaken: phase/3 has the `never`
      rule (`NeverGuardRespawn`, DEC-168), and defender posts now use it, marked by
      `GuardSlot.checkpoint` instead of the inline branch. (3)(b) stays open. The despawn on an
      owner change is gone (DEC-261 as changed 2026-11-20). (4) **Not built, needs an owner:**
      DEC-260 as signed off 2026-11-20 makes neutral defenders and forest-camp mobs level
      (changing DEC-165); `VeterancySystem.isLeveller` still skips neutral posts, which would also
      level #99's capture point boss group. Build it in its own PR, and say whether the boss group
      levels too. (5) **Better than the design (DEC-139), sign-off asked:** the defenders take any
      enemy inside their leash (`shouldAcquireAcrossLeash`, DEC-260), which #99's boss and support
      mobs lack (their fixed `acquisitionRadius` from `CAPTURE_POINT_COURT` only reaches enemies
      near their post). Use the flag for #99's zone guards too? Not changed without your sign-off.
      (6) **Question (critic, 2026-11-20):** a defender post the unit cap blocks waits and fills
      when the cap frees, possibly after the point changed owner, so an old owner's defender
      appears at a zone it lost. `Recommendation:` give such a post up on its due tick (counted as
      suppressed once), since defenders answer one push. Built today: it waits. (7) **Better than
      the design (DEC-139), sign-off asked:** with DEC-261 keeping living defenders, each owner
      flip lets a checkpoint be reached again, so a contested point gains another set per flip
      without bound. Cap it: skip a checkpoint's defenders while its earlier posts still hold
      guards? (8) `GuardRoster.ts` is 332 lines (limit ~300): move `clearPost` into its own
      helper in a tidy PR.
      **Update 2026-11-22 (PR #130 review round 2):** (1), (4) and the answers to (6) and (7) are
      planned as M6c (`feat/minion-m6c-defender-followups`, SamarjitBhogal, Phase 3 sprint 3; the
      minion plan's §1.2 rows); (4)'s boss-group question, (6) and (7) still wait on the owner.
      (8) is done: `clearGuardPost.ts` and `spawnPlanProblems.ts` hold the moved code
      (`GuardRoster.ts` 275 lines, `SpawnSystem.ts` 318). (9) **Better than the design (DEC-139),
      sign-off asked (review round 2, finding 5):** put the respawn rule on the post
      (`GuardSlot.respawn`, set by `addPosts`), so `GuardRoster.update` needs no `checkpoint`
      ternary and each rule counts only its own posts. Built today: `GroupGuardRespawn` counts
      only the home's own posts (same `checkpoint` marker), which closes the gap with no new
      field.
      **Update 2026-11-23 (owner answers, relayed on PR #130):** (4)'s boss-group question, (6)
      and (7) are answered as DEC-350: the boss group levels; a late team defender appears only
      while its team still owns the point, and is cancelled when the point changes owner; at most
      10 defenders per capture point. They are built in M6c. (3)(b), (5) and (9) still wait for
      sign-off.
      **Update 2026-11-25 (M6c, `feat/minion-m6c-defender-followups`):** (1), (4), (6) and (7)
      are built: `checkpoint-cleared` and its XP, DEC-260 levelling (with DEC-350's boss group)
      and DEC-350's limit and cancelling. The calls M6c made where the sources are silent are
      approved as built in DEC-376 (2026-11-26). (2), (3)(b), (5) and (9) still wait.

- [x] **Minion M10 better-than-design items (`feat/minion-m10-zone-level-up`, 2026-11-15,
      critic; DEC-139) — sign-off per item.** (a) A `MinionLevelSystem` after
      `ZoneLevelUpSystem` that owns every minion level change: `VeterancySystem` would announce
      kill levels by event too, so no listener changes state inside a handler (it removes 03 §4's
      one exception). (b) `StatusEffects.removeStacks(id, n)` through the applier, so a lost level
      emits one event, not a `status-expired` plus one `status-applied` per remaining level.
      (c) The zone level-up's hold time and levels as fields of each capture-point
      `ZoneDefinition`, looked up by id (balancing.md's knob table), not one global constant.
      Approve any, or leave as built. Leaving (a) as built keeps 03 §4's one exception (a
      listener that changes state in its handler), which then needs your sign-off in your own
      words (PR #131 review S2, 2026-11-22).
      **Answered 2026-11-23 (owner, relayed on PR #131), DEC-353:** "Build all three in #131
      before it merges". Done in PR #131.

- [ ] **Minion plan MVP gaps (3): who owns the zone cooldown reduction (2026-11-06, PR #81).**
      The zone's cooldown reduction (FR-041, 07 §7) is Legend-side, not minion work, and no plan
      schedules it. Who owns it?

- [ ] **Minion follow-ups: 12 better-than-design items for the tidy PR (critics A and B on
      `fix/minion-stack-followups`, 2026-11-05; DEC-219 (d)) — sign-off per item.** Built on that
      branch: leash decision parts built once (A4), one outline and aim rule (B1), `BotLeaves`
      split (A8, also a should-fix). Not built, proposed for the tidy PR after the playtest PRs
      (DEC-218): (A1) zone and other level sources raise minion levels through an event
      (`minion-levels-granted`), not a call to `VeterancySystem`; (A2) levelling is plan data
      (`GuardPlanDefinition.levels`): today zone defenders on non-neutral posts would level with
      no owner decision; (A3) a breakability rule names what it counts
      (`{ kind: 'allied-structures-down', structureKind: 'buff-tower', fraction }`) and its
      evaluators move out of `content/`; (A5) `ghostFirstWaveTicks` becomes
      `ghostFirstWaveSeconds` like the other durations; (A6) `Simulation` composes
      `AllyDamageTally` (`GameState.ts` drops the reference today); (A7) "camp cleared" comes from
      plan data, not from the group respawn rule; (B2) one guard-leash test helper instead of
      three copies (`GuardController`, `GuardWithinLeashInvariant`, `StuckSystem`); (B3) content
      says `mapBody?: 'outline' | 'body'` instead of `hasMapFootprint` plus `isBlocking`, and
      that decides the pool; (B4) docs 07 §1 and 04 §3 adopt footprint polygons over one
      `ConvexPolygon` collider; (B5) spawn placement passes the footprint so
      `Structure.installComponents` adds it; (B6) stuck detection watches units that can move (a
      capability), not units with a `ControllerBinding`; (B7) a dead-end waypoint within
      `waypointRadius` is dropped (inferred, not measured). Full findings:
      `eternalus-agent-work/minion-stack-audit/reports/runner-reports/critic-followups-r1.md`.
      Approve all, approve some, or say no.
- [ ] **More better-than-design items for the tidy PR (DEC-218), found 2026-11-05 and 2026-11-06
      on the follow-ups, chevron, heal and tower-ruins branches — sign-off per item.** Not built.
      Follow-ups critic round 2: (C1) `DefaultSystemPipeline.fortBoxesOf` reads the store when
      the pipeline is built (an order coupling); `Simulation.spawnStructures` returns the static
      fort boxes, or `MatchWorld` keeps them, so a dev-spawned tower gets a box too; (C2) the
      per-tick A\* plan budget uses the AI round-robin cursor (`state.ai.cursor`) instead of store
      order (the follow-ups runner proposed the same); (C3) only `VeterancySystem` adds levels:
      `Veterancy.gainLevels` is still public. Follow-ups runner: (R1) `GuardController` builds
      the per-post leash rules and closures on each decision; it can read the post from the
      situation (one field); (R3) `PathingSystem` takes one options object; (R4) the `moveTo` tests
      move to `BotMovement.test.ts`. Chevron critic round 3: item 1 is DEC-220 (4) (a start-facing
      port for `EntityFactory`, guard-plan data `facesOutward`); (V2) `MatchWorld.strongholdOf(team)`
      reuses the strongholds map and replaces the second lookup and throw in the Rover spawn in
      `Simulation`; (V3) one reach-and-aim query, `EntityStore.reachAimOf`, because
      `CombatSystem` looks up the aim point twice for an attacker in reach. For DEC-218 (B4): a fifth copy of the opposing-team rule is in `MatchWorld.startFacing` (it
      maps `neutral` to no team). Tower ruins (DEC-217): (T1) one body relation with a data field
      (collapse or ruin) instead of `buildingId` (collapses through `MapDestructionSystem`) and
      `partOf` (stays as ruins); (T2) `WorldObjectStore.spawn` gets only the definition id: pass
      what it needs explicitly. Heal (DEC-215): (H1) one point-in-box helper instead of three
      copies (`PathingSystem.isInsideFort`, `geometry.doesPolygonOverlapRect`, `HealingZones`).
      (H1 is built in part on `refactor/fort-geometry-helpers` (DEC-244, split from PR #98):
      `utils/geometry.isPointInRect` replaces `PathingSystem.isInsideFort`'s test and the copy in
      `doesPolygonOverlapRect`. `HealingZones` is only on `feat/out-of-combat-heal`, not merged:
      it uses `isPointInRect` once both branches meet.)
      Full findings: `eternalus-agent-work/minion-stack-audit/reports/runner-reports/critic-followups-r2.md`,
      `eternalus-agent-work/playtest-2026-11-04/critic-chevron-r3.md` and
      `eternalus-agent-work/playtest-2026-11-04/session-2383bba1-reports.md`. Approve all,
      approve some, or say no.
- [x] **Generated forts overlap when a lane has two or more towers of one kind (map generator).**
      Found on `feat/out-of-combat-heal` (2026-11-05). With `spawnTowersPerLane` or
      `buffTowersPerLane` at 2 or more, the generator puts towers of one kind 28 to 38 m apart,
      but a fort box is 32 m wide. The forts and their heal zones then overlap, and DEC-215 (1)
      says an overlap is a bug. The default (one tower of each kind per lane) has no overlap, and
      the heal-zone overlap test covers only the default. Fix the generator now (towers of one
      kind at least one fort box apart), or with the map work? Decision: …
  - **Answered 2026-11-09 by DEC-227** (question dialog, "Tower-ruins map PR"): fixed on
    `feat/tower-ruins-and-routes`. `laneStructures.ts` keeps towers of one kind at least a fort
    box's diagonal apart along the lane (a band too narrow widens round its middle), so two forts
    never overlap on any lane heading. The fort box is measured in world units (the sketch fort,
    `BUILDING_GEOMETRY.fort.laneTowerSize`, stretched by the larger world/sketch scale). The
    generator refuses (`MapGenerationError`) a config whose lane towers of different kinds would
    come closer than that.
    `MapGenerator.test.ts` checks every lane tower fort pair at 2 and 3 towers per kind.
    Correction (critic r2, DEC-239): spacing along the lane does not keep forts apart on a bend or
    on neighbouring lanes near the gates (critic probe: 3200x900, 7 lanes, 1 + 9 towers, four
    overlapping pairs). The generator now checks every pair of lane tower forts on the map in
    world units after placement (`assertLaneFortsApart` in `laneStructures.ts`).
    Correction (DEC-239 rules critique, 2026-11-13): towers of different kinds only must not
    overlap (no diagonal gap), and the fort box is stretched per axis (`fortInWorld`), not by the
    larger scale. Towers of one kind are spaced by the box's diagonal, `hypot(width, height)`;
    until 2026-11-13 the code used the larger side times root 2, which over-spaced a non-square
    box (3200x900: 90.5 m for 71.6 m). The neighbouring-lanes probe is now 1 + 11 towers.
- [x] **Tower-ruins critic round 1 (`feat/tower-ruins-and-routes`, 2026-11-10), better than the
      design — five items.** (B1) one way-out search per court cell instead of one per court mob
      per tick; (B2) move the ruin rule out of `WorldObjectStore`; (B3) one owner of the
      court-or-footprint stamping rule; (B4) one A\* search loop; (B5) one "lane tower fort in
      world units" helper, with a check that nav cells stay thinner than the fort walls. Full
      findings: `eternalus-agent-work/tower-ruins-and-routes/critic-r1.md`. Decision: …
  - **Answered 2026-11-10 by DEC-235** (question dialog for B1 and B2; B3 to B5 under the standing
    no-tech-debt rule): all five built on `feat/tower-ruins-and-routes`. B1 is an exit field in
    `AStarPathfinder`, filled on demand and reset when `WorldMap.version` changes; B2 is
    `state/StructureRuins.ts`, run by `MapDestructionSystem`; B3 is `MatchWorld.build` and
    `MatchWorld.reopen`; B5 is `map/fortInWorld.ts`. Docs 06 §3 and §6, 07 and 10 §9 updated.
    Later (critic r2, DEC-239): the B3 stamping rule moved to `map/MatchGrid.ts` and the B1 exit
    field to `map/CourtExitField.ts`.
- [x] **Tower-ruins critic round 2 (`feat/tower-ruins-and-routes`, 2026-11-10), better than the
      design — four items.** (D1) check lane tower forts on the whole map in world units, not
      per lane in lane fractions; (D2) the stamping rule in a `map/` class, since `state/` may
      import `map/` as types only; (D3) the court exit field in its own class; (D4) one
      point-in-rectangle helper. Full findings:
      `eternalus-agent-work/tower-ruins-and-routes/critic-r2.md`. Decision: …
  - **Answered 2026-11-10 by DEC-239** (standing no-tech-debt rule, not asked): all four built on
    `feat/tower-ruins-and-routes`. D1 is `assertLaneFortsApart` in `map/laneStructures.ts`; D2 is
    `map/MatchGrid.ts`; D3 is `map/CourtExitField.ts`; D4 is `utils/geometry.isPointInRect`.
    Confirmed by the owner 2026-11-14 (**DEC-246**, "Confirm"), after a critique found the four
    generator rules within the design.
    Docs 03, 06 §3, 07 and 10 §9 updated.
- [x] **Bot A\* search cap on 2.5 m cells (`feat/tower-ruins-and-routes`, 2026-11-10).** With a
      horde at every lane tower, bot Legends' A\* failed 190 to 273 times in 300 ticks:
      `map.pathMaxExpansions` 6000 settles too few 2.5 m cells (DEC-227 (Q-A)) for routes of
      about 470 m, and a failed search stops the bot. (A) raise the cap to 24000; (B) 12000;
      (C) keep it and add a bot path cache later. Evidence:
      `eternalus-agent-work/tower-ruins-and-routes/astar-finding-2026-11-10.md`. Decision: …
  - **Answered 2026-11-10 by DEC-240** (question dialog): A, plus a request for a bot path cache
    ("Requests for the agent" below). Built on `feat/tower-ruins-and-routes`:
    `config/defaultGameConfig.ts`, test in `map/AStarPathfinder.test.ts`.
- [x] **Tower-ruins critic round 3 (`feat/tower-ruins-and-routes`, 2026-11-10), better than the
      design — four follow-ups, no decision blocks the PR.** (BTD1) Set the A\* cap as a search
      area in world units (m², divided by `navCellSize`²), or validate the two together, so the
      next cell-size change cannot shrink the search again (DEC-240 was needed for this reason).
      (BTD3) Make `DefaultSystemPipelineOptions.ruinWall` required, as the round-1 ruling said:
      about 12 test call sites add one line, and the type check replaces the run-time throw.
      (BTD4) One `doRectsOverlap` in `utils/geometry` for `assertLaneFortsApart`,
      `MapSceneryBuilder`, `StaticCollisionIndex` and two copies in `MapGenerator.test.ts`.
      (BTD5) `MatchWorld` takes the definition and a `MatchGrid` that another definition could
      have built: let `MatchGrid` keep its definition and `MatchWorld` take only the grid.
      Full findings: `eternalus-agent-work/tower-ruins-and-routes/critic-r3.md`. Approve: one
      follow-up branch builds all four. Decision: …
  - **Answered 2026-11-14** (question dialog, 2026-11-13 answer 3: "A: follow-up branch now"):
    BTD3 and BTD5 built on `refactor/tower-ruins-followups` (**DEC-245**), with the layout band
    rules on the placed towers ("Build now"). BTD1 = DEC-243 on `refactor/astar-search-area`;
    BTD4 = DEC-244 on `refactor/fort-geometry-helpers`.
- [x] **Map work has no plan entry (2026-11-20, DEC-311).** Owner rulings send items to "the map
      work": bigger forts (DEC-185 (A), "bigger forts (b) come when map work resumes") and a
      walkable inside for houses (DEC-311); the item "Generated forts overlap when a lane has two
      or more towers of one kind" asks whether the fort-overlap fix goes there too. No phase doc
      or sprint in `docs/plan/` names the map work, so none of these is scheduled. Which phase or
      sprint gets the map work? Agents then add its tasks (bigger forts, house insides, and the
      overlap fix if it goes there) to that phase doc, citing DEC-185 and DEC-311. Decision: …
  - **Answered 2026-11-20 by DEC-313** (Owner Calls page): bigger forts, the fort-overlap fix and
    the tower visuals go in the PR of `docs/dec-288-interior-bonus-buildings`, the buff tower's
    buff and debuff too if time; walkable houses are post-MVP. That PR schedules the work, so no
    phase doc gets a map-work entry. The question's overlap premise was stale: DEC-227 had
    already answered the overlap item, and PR #98 builds the fix. To the owner's "any other
    items?": a search for "map work" in the repository (2026-11-20) finds no other item; the
    nearest unscheduled item is "Walkable walls — deferred by the owner" (DEC-188). Open
    questions: the next item.
- [x] **Map work in the DEC-288 PR (DEC-313): open questions (2026-11-20).** Cards
      `map-work-branch`, `forts-hordes-court`, `forts-size` and `buff-tower-aura` on the Owner
      Calls page. (1) Branch: bigger forts need PR #98 (fort spacing, the fort size in
      `BUILDING_GEOMETRY`, 2.5 m navigation cells), and PR #122 is stacked on #98. Build the forts
      and tower fixes on a new branch stacked on #122 and keep the DEC-288 PR docs only, stack the
      DEC-288 PR on #122, or wait for #98 and #122 to merge? (2) Do hordes walk through a bigger
      fort's court (west and east doorways), or go round it as built? (3) Fort size: 56 m gives
      corridors 2 navigation cells wide, 48 m gives 1. (4) If time: the buff tower's numbers.
      FR-029 gives the debuff as −10 % health and damage (`TUNE`);
      `docs/reference/suggestions/balancing.md` "Auras" recommends a 12 m radius, enemies inside
      dealing 10 % less damage with 10 % less max health and debuffs on them lasting 25 % longer,
      and allies inside dealing 10 % more damage and regaining aether 50 % faster. There is no
      max-health stat, so the card offers +10 % damage taken in its place. Approve, or give
      numbers. (5) The agent's reading of "fixing the current towers so the visuals match the
      logic" (correct it if more is meant): a destroyed tower keeps its map glyph and banner
      (`WorldObjectStore.removed` keeps a dead structure's fort standing, so `MapView` never hides
      the glyph; PR #98 turns the fort's walls into ruins, and the glyph and banner stay), and the
      spawner and buff tower glyphs are drawn under the fort court, so the two kinds look the
      same. Decision: …
  - **Answered 2026-11-21 by DEC-315** (Owner Calls page): (1) a new branch stacked on PR #122,
    `feat/map-work-forts-towers`; the DEC-288 PR stays docs only. (2) Hordes go through the court
    by the west and east doorways. (3) 56 m. (4) The aura as read in DEC-315 (4), if time.
    (5) No correction, so the fixes are built as read (DEC-315 (5)). A fifth card,
    `BUG-2-build`, asked on the page (not in this item) whether the same branch builds the ×1.25
    inside bonus: yes (DEC-315 (6)).

- [x] **Minion M4 done-when, read for objectives (2026-11-02, `chore/minion-full-march-test`) — sign-off.**
      The plan's M4 check "hordes reach the enemy end with 0 stuck units for `numLanes` 3 and 5"
      cannot pass as written since M2c: a horde holds at its next standing objective, and the
      march-only test hordes cannot attack it. The full-match test you had commented out (PR #39,
      too slow for CI) is restored as: every opening mob comes within 15 m (along its lane) of its
      first enemy objective's gather point, under 1 % of samples off walkable ground, no warnings
      (sprint 3.1's "reach the enemy SpawnerTower" metric). 1.4–2.6 s locally. The full march to
      the enemy end waits for the sprint 3.8 sim soak with fighting hordes. Approve, or say what to
      change.
  - **Answered 2026-11-04 by DEC-167** (chat, B66-F5): the restored march test's "first enemy
    objective" check is approved.

- [x] **Minion M6 (`feat/minion-m6-camps-defenders`, overnight 2026-10-30) — camps built,
      checkpoint defenders wait on your sign-off.** (1) **Sign-off needed:** checkpoint defenders
      need `CaptureSystem`, which is on the phase branch since PR #64 merged (2026-11-08; #49 was
      closed). Defenders are a guard plan per checkpoint asked for by `CaptureSystem`.
      Recommendations: the leash is the zone's radius; defenders at an unowned point are neutral
      (doc 18 §10, item 4). (2) **Camps as built:** inactive until the countdown ends; light 4
      light, medium 2 medium + 2 light, heavy 1 heavy + 2 medium (balancing.md); 6 m leash; the
      whole group respawns 120 s after its last mob dies, and `camp-cleared` fires then. A camp
      never stays gone. Camp mobs use the minion stats and `xpValue` of their class (no reference
      gives them their own); the 50 XP clear bonus waits for `ProgressionSystem`. (3) **One-way
      aggro (needs your decision):** `Perception` never offers neutral units as targets, so lane
      minions, guards and bots ignore camp mobs, while camp mobs attack light and dark units within
      4 m of their posts. A horde passing a camp near its lane would take hits and not fight back.
      Should lane minions fight camp mobs that attack them, or ignore camps entirely (then camp
      mobs should not attack minions either)? Approve, or say what to change.
  - **Answered 2026-11-04 (items (2) and (3); item (1) stays open):** (3) by DEC-166: units fight
    back against any neutral camp mob that attacks them; bot camp farming is not built now.
    (2) by DEC-167: camps wake when the match countdown ends (no separate camp cooldown setting);
    camp mobs keep the lane-minion stats and XP as tuning defaults. Camp-mob kills count toward
    minion veterancy (DEC-165, amended 2026-11-04 evening).
  - **Item (1) answered 2026-11-15 by DEC-257** (chat): the leash is the zone's reach;
    defenders at an unowned point are neutral. Built on `feat/minion-m6b-checkpoint-defenders`.

- [ ] **Minion M5b (`feat/minion-m5b-if-time`, overnight 2026-10-30) — built two of three, one
      blocked.** (1) **Tower Guardians are not built:** they need ranged attacks (no projectile
      or ranged `AttackStrategy` exists until sprint 2.3) and numbers no reference gives ("higher
      damage/health than minions"). Give their health and damage, or say to build them melee-only
      on the guard plans. (2) **Minion XP as built:** a horde minion that kills another horde
      minion counts the kill (the game doc's "another minion"; guards and camp mobs do not count); every 2 kills, up to level 3, +10% max health (healing by the
      same) and +10% damage (`veteran`); a levelled minion gives +5% damage (`rallied`) to other
      friendly horde minions within 4 m, refreshed every 0.5 s, never to itself. (3) **Ghosted
      first wave** ships off (`ghostFirstWaveTicks: 0`, as 11 §4.3's sketch); League uses 18–28 s.
      Turn it on, and with what value? (4) Plan row M5 still lists Tower Guardians; they are
      deferred until you answer (1). Approve, or say what to change.
  - **Answered 2026-11-04 (items (2) and (3); item (1) stays open):** (2) by DEC-164 and DEC-165:
    veteran damage is additive, +10% per level; **tower guards level up too**; guards are rallied
    too; a killed guard and a killed camp mob both count as kills; rally pulse 0.5 s and linger
    1 s stay as tuning defaults. (3) by DEC-165: the ghosted first wave ships off.

- [ ] **Unit cap 300 (DEC-137, PR #56, 2026-10-31) — doc wording to approve.** The code has
      `MAX_UNITS_PER_TEAM = 300` (the default and the validator's ceiling). These docs still say
      144: requirements 06 (FR-043, FR-098, NFR-007), 01 (scale requirement), 05 (tick row) and
      the README scale row; DISC-17; `balancing.md` (unit cap paragraph, spawn table); game-design
      00, 02 and 11; architecture 08 (targets), 10 (soak, "288 minions"), 11 §6 ("288 mobs"),
      13 (dev spawn), 15 (cap invariant, soak scenario); DISC-18 (288); plan README and phases 1, 2,
      3 (sprints 3.2, 3.3, 3.8), 5 and 6. The source transcription keeps 144. Proposed: where a doc
      states the cap, it names where the cap lives ("`limits.maxUnitsPerTeam`, DEC-137"). Open:
      (1) do the tick targets (p95 ≤ 8 ms "at 144 units per team + 20 Legends") move to 300 too?
      (2) `maxDecisionsPerTick` (96, `TUNE`, `content/ai/cadence.ts`) comes from 11 §6's "288 mobs
      / 5". Up to 600 mobs at a minion cadence of 5 is up to about 120 brains due per tick, so
      `AiSystem` would defer some each tick (estimate, not measured). Keep 96, or raise it? Approve,
      or say what to change.
  - **Answered 2026-11-04 (open point (2) only; (1) and the doc wording stay open):** by DEC-181:
    `maxDecisionsPerTick` stays 96; the guard leash tolerance widens to about 5.5 m.

- [ ] **Enraged minions run faster than `maxSpeed` (PR #56, 2026-10-31) — doc wording to
      approve.** `balancing.md` gives `enraged` +10% move speed per stack, but docs 04 §3
      (`Movement` row: `speed <= maxSpeed`), 10 §2 step 4 ("clamp to `maxSpeed`") and 15 §3
      (`finite-transforms`: `|velocity| <= maxSpeed`) bound every unit by its content `maxSpeed`.
      The first tower lost in play (M2c) enraged its lane and the invariant stopped the match.
      Applied: `Movement.topSpeed` is the cap the last tick allowed (`maxSpeed` times the statuses'
      `moveSpeed`), and the invariant checks against it. Proposed wording for the three docs:
      "`maxSpeed` scaled by statuses (`Movement.topSpeed`)". Approve, or say what to change.

- [ ] **Minion M2c (`feat/minion-m2c-objectives-guards`, overnight 2026-10-30) — eight items for
      sign-off, all applied as below so the work could continue.** (1) **Better than the design:**
      a horde gathered at its objective (anchor within `acquisitionRadius` of the objective's
      front) acquires it from every rank, not only the front rank in reach; and attacking a
      structure ignores the leash and the aggro timeout (doc 18 §6.1 lists both as ways a chase
      ends, but a minion stands still at a tower, so the timeout made it stop hitting every 2.3 s).
      (2) **Design gap:** the Stronghold stands off the lane, 60 m inside its wall ring; a horde
      gathers at the lane's end (the gate) and then charges it under (1). Doc 18 §4 says only "at
      the lane's end the horde stays". (3) **Interpretation:** a guard's leash is measured from its
      structure's **edge** ("don't leave the tower's perimeter"); from the centre, an 8 m leash is
      inside a 14 m tower. (4) **Stand-in:** the Stronghold's "ranged" light guards fight in melee
      until projectiles exist (sprint 2.3). (5) **Better than the design:** the lane-order
      structure list (18 §6.2 puts it in the `WorldMap` structures index) is `state/LaneStructures`,
      built from the structure entities once they spawn, so `ai/` reads it through `state/` and it
      carries each structure's starting health. (6) **Stronghold leash:** 07 §6 says Stronghold
      guards "leash to the walls"; the code leashes them 8 m from the Stronghold's edge (about 60 m
      inside the wall ring). Leash to the wall ring's radius instead? (7) **Guard XP:** a killed
      guard pays its minion class's `xpValue`; no reference gives guards their own. (8) **DISC-21
      timing:** a lost SpawnerTower drops two light Stronghold posts, but a guard already on one
      stays until it dies. Approve, or say what to change; doc 18 follows.
  - **Update 2026-11-02 (DEC-144):** there is no aggro timeout any more, so (1) is now only the
    leash: attacking a structure ignores it.

- [ ] **DEC-42 — still open after your answer** (recorded as DEC-42 in
      `docs/reference/game-design/13-owner-decisions-log.md`, 2026-10-16; questions from PR
      #35). (1) Can a stunned unit still act while its aim wobbles, or does stun keep "cannot
      move, attack, cast or interact"? (2) Do the per-source stuns in `balancing.md` (0.5–1 s)
      stand, with 2 s only the default? (3) How large is the wobble ("slightly")? (4) Does
      blind's white vignette replace more-abilities §7's −70% vision radius, or come on top of
      it, and does its 2–3 s fade start when blind lands or when it ends?
  - Your answer (chat, 2026-10-16): "2 seconds. blind makes aim slightly wobbly (like stun), but
    also causes the screen to have a heavy white vignette that dissipates over 2-3 seconds. yes,
    aimed projectiles miss too"; picks: "Stun default", "Wobble causes misses", "Yes, stun
    wobbles too".
- [ ] **DEC-36 / DEC-37 — accept ADR 0016 and answer the plan §9 questions.** The course
      instructor's two new requirements, Duel multiplayer (DEC-36) and a server for hundreds or
      thousands of concurrent players (DEC-37), are planned now; must be implemented by the end of
      Sprint 3 (2026-11-13). The proposed design is
      `docs/decisions/0016-multiplayer-server-authoritative-duel.md` (draft): accept, change or
      reject it. The consolidated questions about the Duel mode and the server are in
      `docs/plan/multiplayer-and-scalability-plan.md` §9; answer them there or inline here.
  - 2026-11-10 (claudiodh, `feat/duel-server`): because of the 2026-11-13 deadline, claudiodh chose
    to build the Duel along this draft before acceptance, and approved `ws` 8.22.2 and `@types/ws`
    8.18.2 (server only). The PR is the ADR's spike: accept, change or reject the ADR on it. Built:
    `packages/protocol`, `apps/server` (one Node process, `ws` gateway, Duel queue, match host),
    the client's `game/engine/net/` port and `game/duel/`, a "Duel online" menu entry, and core
    seating one human per team (`Simulation.humanLegendIdOf`). Left for you: (1) the doc edits the
    ADR lists as the owner's (`AGENTS.md` "no server", README, requirements, architecture 02/03,
    the ADR's status). (2) Interim choices to confirm or change, each marked `ponytail:` in code:
    sides by arrival order (plan §9 question 45); both players are Warriors; no first-to-10-kills
    rule, the match ends on core's normal verdict; no per-seat visibility filter yet (one shared
    snapshot); a snapshot every tick, no interpolation or prediction. (3) Core's `intent` command
    is still a stub (sprint 1.5 PlayerController), so the server translates intents into
    `move`/`stop`/`attack-target` (`SeatCommands`, ported from the client's `PlayerCommands`);
    once `intent` is applied in core, `SeatCommands` goes. Apply the shared drawn-size hit test
    at that point so local and Duel input select the same targets. (4) Map desync risk: the client
    regenerates the map from `match-found.seed` with its own default `GameConfig`; a config drift
    between the two builds, or an engine-level Math difference (03 §8), would draw a world that is
    not the server's. Send the map (or a config hash) on the wire, or accept the risk while both
    run the same build? (5) Before the Duel is reachable beyond the team's tailnet, the per-seat
    snapshot with the visibility filter (ADR point 1) is needed: today both seats see everything.
    (6) Guardrail change for your sign-off: `eslint.config.js` gains import-boundary blocks
    (protocol imports only core's types; the server never imports the client and only
    `transport/WsListener.ts` imports `ws`; the client never imports the server or `ws`; core
    never imports protocol or the server). They only add rules. (7) Architecture 02's folder and
    may-import tables do not list `apps/server` and `packages/protocol` yet (your edit, with the
    ADR); their package `AGENTS.md` files hold the rules meanwhile.
  - 2026-11-12 (claudiodh, `feat/duel-rules`): Duel rules and the organic start flow built on top
    of the server PR. Decisions I took, each to confirm or change: (1) spawn points: Cathedral
    centre, light 50 world units west, dark 50 east (`DUEL_RULES.startOffset`), in the transept
    clear of the capture floor. (2) A kill is any death of a seat's Legend, whoever dealt it (a
    mob counts for the other team); FR-115's "no mobs, inert structures" is not built, the rest of
    the map runs as generated. (3) First to 10 (`DUEL_RULES.killTarget`); both teams reaching it
    on one tick is a draw. (4) Names: 1 to 16 letters, digits, `_` or `-`, single spaces between
    words, none at the ends (`PLAYER_NAME_PATTERN` in `packages/protocol`); no profanity filter,
    no uniqueness check, two players may share a name. (5) The server holds the match 4 s
    (`DUEL_VERSUS_MS`) for the VERSUS screen and the countdown is 3 s (`DUEL_RULES.countdownSeconds`);
    the client's match loading runs while the countdown ticks, so a slow load can start it at 2.
    (6) The countdown numbers come from the existing `countdown` phase; the announcer store has
    no producer or screen, so it was not reused. (7) XP still flows from Legend kills, so a
    Legend's level can rise during a Duel.
    (8) The reset after a kill drops status effects and the attack target but keeps, on purpose,
    shield bars and anything else on the Legend (no ability cooldowns exist yet to reset).
    (9) `DUEL_RULES.startOffset` is read from live content, not the replay setup, so retuning it
    changes old Duel replays.
  - 2026-11-20 (claudiodh, `feat/duel-legend-max-level`, SCRUM-444): every Legend in a Duel
    starts at its level curve's cap (`DUEL_RULES.legendsStartAtMaxLevel`); a Duel has no minions
    (owner, 2026-11-23). Decisions I took, each to confirm or change: (1) the start is
    no XP award and no level-up, so it emits no `xp-gained` and no `level-up` (a later level-up
    sound or toast would otherwise fire 49 times at the start). (2) The rule applies to every
    Legend that spawns in a Duel, bots included (a Duel roster has none today). (3) Like
    `startOffset`, the rule is read from live content, not the replay setup, so changing it
    changes old Duel replays. (4) Legends still earn XP in a Duel; at the cap it lifts nothing.
    (5) Effect to check: level raises only health and aether (basic-attack scaling is not built),
    so a max-level Legend has about 4.9 times its level-1 health against the same damage, and a
    Duel kill takes about 2.5 to 3 times as long as before (the core Duel tests' fights went from
    4–8 s to 12–18 s). Is that the Duel pace you want, or should `killTarget` or damage change?
  - 2026-11-25 (pre-PR critic on PR #142, better than the design): `DuelOptions` can carry the
    flag, as the server already passes `DUEL_RULES.killTarget` there
    (`apps/server/src/match/CoreDuelSimulationFactory.ts`). The replay setup then keeps it, so (3)
    goes away, and `Simulation` no longer reads `DUEL_RULES` for it. To build in a follow-up to
    PR #142 if the owner answers A or B on the Owner Calls card "PR142 (1) Duel max level".
  - 2026-11-26: (4) and (5) answered (DEC-380, Owner Calls v98 "PR142 (1)" and "(2)"). This also
    answers 2026-11-12 (7). (4) A Duel earns no match XP (`DUEL_RULES.hasMatchXp: false`).
    (5) Damage grows with level: a Legend's weapon hit by its class's `basicAttackPerLevel`, its
    abilities by their own `perLevel`. Built in `feat/legend-level-damage`, except ability
    scaling, which #136, #162 and #175 build (see the DEC-380 row). Three points for you: (a) 0.08 per level is the build's default,
    not your number. It is the same as `healthPerLevel` (`TUNE`). Confirm it or give another.
    (b) The scaled weapon hit lands on every target: Legends, mobs, structures, bosses, camps and
    the Cathedral gem. A tower's, a boss's or the gem's health does not grow to match. So a level-10 Legend hits a tower
    or a boss 1.72 times as hard as at level 1, and a level-50 Legend 4.92 times. Keep that, or
    scale only hits on Legends? (Owner Calls card HC-Q119.) (c) Architecture 05 §13 is your design text. It does not name
    `hasMatchXp` or say that a weapon hit reads the level when it lands. Only the §18 status note
    says so. Add it to §13 if you want it in the design. Decision: …
  - 2026-11-27: (b) answered (DEC-405, Owner Calls v103 HC-Q119): full rate on Legends, mobs and
    bosses; a lower rate on structures (`basicAttackPerLevelOnStructures`, 0.04 per level, `TUNE`,
    built in `feat/legend-level-damage`). (a) and (c) are still open.
    A high-level Legend's weapon bonus is smaller against walls (the Cathedral's too), turrets,
    gates, the palace and the 2 capture-point forts. Against trees, rocks, houses, furniture and
    camp props it is full. This list is the build's reading of your "etc", not your words. Correct
    it after playtests if an item is wrong: one `true` or `false` per item in
    `content/maps/mapObjectDefinitions.ts` (DEC-405 row).
  - 2026-11-27: HC-Q130 answered (DEC-422, Owner Calls v108): a Legend's ability hit on a tower,
    gate or wall also grows at the lower structure rate (`basicAttackPerLevelOnStructures`,
    `TUNE`). Not built yet: ability damage (`DamageEffect`) is in `feat/ability-framework`
    (PR #123), and the structure rate is in `feat/legend-level-damage`. A small follow-up PR
    builds it after both are on phase/3. Naming (your call): the field then covers ability hits
    too, so that PR can rename it to `perLevelOnStructures`. Say if you want the new name.
- [ ] **HC-B46 — Duel max-level start: two better-than-design items (critic on
      `chore/duel-max-level-gate-followups`, 2026-11-26; owner sign-off asked).** Owner: sholtzman.
      (1) Architecture 03 §4 says a listener that must change state defers the change to its own
      system's pass. `ProgressionSystem` raises a Duel Legend in its `entity-spawned` listener, at
      once (05 §18): the roster spawns in the `Simulation` constructor, before any pass, so a
      deferred raise shows level-1 Legends on the first tick. Proposal: 03 §4 allows one
      exception, a listener may finish the setup of the entity that `entity-spawned` names, and
      its event table lists this listener. (2) Three Duel rules are read from live content, not
      from the replay setup: `legendsStartAtMaxLevel`, `arena` and `startOffset`
      (`Simulation.ts`). A retune then changes old Duel replays. Proposal: `DuelOptions` carries
      the whole Duel rule set, which the server fills from `DUEL_RULES`, so every rule that
      changes the simulation is in the replay setup, without one new field per rule. This covers
      the `DuelOptions` note under DEC-36 above and claudiodh's item (9). Decision: …
  - 2026-11-27: answered (DEC-406, Owner Calls v103). (1) A: 03 §4 now names the exception, and
    its event table lists the listener (built in `chore/duel-max-level-gate-followups`). (2) A: a
    follow-up PR builds the `DuelOptions` rule set. It is not built yet, so this item stays open.
- [ ] **DEC-11 — still open after your answer** (the approvals are recorded as DEC-11 in
      `docs/reference/game-design/13-owner-decisions-log.md`, 2026-10-10; your chat clarifications
      of 2026-10-10 answered the former (1) and (2), see Done). (3) Your Roar row says Legends only
      get the slow — does that hold in Duels too, and what does `feared` do to bots? Does
      `control-immune` cover fear? The same row cites `mechanics-ideas.md` for "Fear is bot-only in
      the MVP", but that file has no such text: what is the source? (4) Costs, cooldowns and
      magnitudes for the newly approved abilities, or may agents put `TUNE` placeholders in
      content?
  -     Hamstring ability approved for Warrior class. Fan of Sorrows also approved. Eclipse alternate ultimate approved for MVP
    - Shield wall, Sunder, and Colossus Roar approved for Sentinel class. Avalanche approved as alternate ultimate for MVP
    - Sanctuary and Aether Lance approved for Magus class (Enemy Sentinel's Sunder should shatter Sanctuary). Last Rites alternate ultimate approved for MVP.
- [ ] **DEC-11 — architecture approvals (impact review AB-3…AB-5).** The approved abilities need
      edits to architecture 05 that wait for your approval: §8, add `feared` (Colossus Roar) and
      `insanity` (DEC-12) to the status ids; §17, move `summon` (Shield Wall) from MVP-if-time to
      MVP and `reveal` (Aether Lance) from post-MVP to MVP, add the continuous `dash` that
      Avalanche needs, make combos MVP for "Sunder shatters Sanctuary", and list the class pools in
      its kit row (it still says "third abilities and ultimate picks: INBOX"). Approve, or say
      which to change; 05 stays as it is until then.
- [ ] **DEC-12 — volatile crystals, still open after your answer** (the timers and the volatile
      rule are recorded as DEC-12, 2026-10-10). (1) Does "once the centre boss spawns" mean the
      moment the boss is summoned or the mid-game mark? If the GreaterBoss (MVP-if-time) is cut,
      do the crystals ever turn volatile? (2) What does `insanity` do? Its name is yours, and its
      description and a placeholder icon may be added now, as you said. (3) The shockwave's radius
      and damage and the debuff's duration (or `TUNE` placeholders); does the shockwave hit every
      team; does a destroyed camp stay gone for the rest of the match? (4) How much health does a
      volatile crystal have, and who can break it (either team? damage only?) (Corner camps are
      first in the cut order, so this only matters if time allows.)
  -     Approved with this caveat: Onc the centre boss spawns, the outer camp's crystals become "volatile" and are now breakable but when they die, they release a shockwave destroying the camp and dealing massive AOE damage and temporary insanity debuff (TBD on what it does but the effect description/icon can be added with no actual effects applied)
- [ ] **DEC-13 — score cap, still open after your answer** (30-minute planned match recorded as
      DEC-13, 2026-10-10; the quarter mark and mid-game scale with it). Your "Accept after
      scaling" scales the proposal's optional score cap too: 2700 s for a 1200 s match becomes
      **4050 s** for 30 minutes (2.25 × the planned match). Confirm 4050 s, or give another value.
      The balance anchors tied to the old length (boss levels at the two marks, the match-length
      metrics in `balancing.md`, the soak length) also need your numbers.
  -     Accept after scaling to planned match time = 30 mins
- [ ] **Aether (MP) pool sizes per class.** The game doc gives no aether numbers. Branch
      `feat/legend-aether` adds the `Aether` component (MP) to every Legend, with `baseAether` taken
      from `suggestions/balancing.md` (level 1: Warrior 100, Sentinel 80, Magus 140; +10 per level,
      `TUNE`). Confirm the pool sizes or give your own. (Regen rate is a Phase 4 concern, not set
      yet.) The same branch adds Legend progression with balancing.md's other `Recommendation:`
      values, also for you to confirm: level cap 10, `xpToNext = 100 + 50·(L−1)`, +8% base health
      and +10 aether per level, Legend kill 150 + 25 × victim level, minion kill 20 / 45 / 120.
  - Update after your PR #31 review (O1–O8): cap 50 (O6). **Income estimate to check:**
    **Superseded by DEC-190 (2026-11-05); see the update below.**
    balancing.md says its XP sources take an active Legend to 2,700 XP in 18–22 minutes, about
    135 XP/min (minions about 110 XP/min, the rest kills and objectives). Keeping that income and
    balancing.md's curve shape (growth = half the first step), the cap-50 curve is
    `xpToNext(L) = 4 + 2·(L − 1)`, 2,548 XP to level 50, reached around minute 19. Kills are
    re-priced on the same scale: a Legend kill is 150 + 5 × victim level (a level-L victim is worth
    what a level-L/5 one was on the cap-10 curve; 400 XP at level 50). Mob XP is each mob's
    `xpValue` (light minion 20, training dummy 0, O8). If your income figure differs, the curve
    scales linearly: say the XP/min and I resize it. Still yours to sign off: `level-matches-xp`
    runs every tick, not heavy (05 §16), because rules 2–4 read this tick's `xp-gained` events.
    Also on the cap-10 scale: balancing.md's bosses' "expected Legend level" (4 and 7) need
    rescaling to cap 50 (×5 would give 20 and 35); say if you want that.
  - **Update 2026-10-30 (DEC-90):** the target is level 50 at about 20 minutes for an active
    Legend, with the XP to the next level rising each level. Your choice of 2026-10-30: the resize
    waits for bot laners (PR #46). Measure the real XP per minute once bots fight in lanes, then
    size `content/progression/levelCurves.ts` to DEC-90.
  - **Update 2026-11-05 (DEC-186, DEC-190):** the owner approved a new XP model that replaces the
    income estimate above. Goal: a Legend with 10+ Legend kills and 100+ minion kills, on a team
    that destroyed 4 towers, is about level 40 at 20 minutes, and no single kill or structure
    gives several levels. The curve, the Legend kill formula and the structure XP are in
    `content/progression/levelCurves.ts` and `xpSources.ts`; minion XP did not change. Every
    Legend on the destroying team gets structure XP (DEC-186). **This is not final:** it can
    change if the soak metric "Legend level at 10 and 20 minutes" shows that levelling does not
    happen as the owner wants. A dead Legend gets no structure XP today. The owner ruled that
    it is paid on respawn once respawn (GL-12) exists; a `ponytail:` note in
    `ProgressionSystem.ts` marks the stand-in.
  - **Update 2026-11-22 (PR #100, DEC-186):** pay on respawn is built: XP a waiting Legend earns is
    owed on its queue entry and paid in `ProgressionSystem`'s pass after it returns. The stand-in
    note is removed.

- [ ] **DEC-15 — camp placement, still open after your answer** (the rule is recorded as DEC-15,
      2026-10-10). (1) Does the random, parity-checked placement also apply to the corner camps?
      (2) Is parity per side only, or also per corridor? Only counts are matched, so one side's
      camps may sit nearer its lanes or Stronghold than the other's: acceptable? (3) The rule
      exempts camps from ADR 0009's mirror invariant, so it needs your sign-off on the amending
      ADR 0017 (next item) before the generator changes. (4) From ADR 0017: which classes does a
      corridor get when it holds other than three camps?
  -     Accepted " keep depth-based weights but define the classes by position in the corridor" where the vertical line down the centre of the map defines the division. RNG determines the location of the camps on each side so both sides are different, but they must equate in terms of overall difficulty (1 light on left means 1 light on right; not necessarily in mirrored locations but the same amount of weighted camps on left team and right team's sides)
  - **Question (1) closed 2026-10-30 by DEC-85** (decisions log, PR #30 review, #30-A): for the
    MVP, forest and corner camps take seeded random positions, and the two sides stay mirrored.
    The per-side placement of ADR 0017 is a next-sprint stretch goal or post-MVP, so questions
    (2)–(4) and the ADR 0017 item below wait for it.
- [ ] **DEC-15 — accept ADR 0017.** `docs/decisions/0017-balanced-asymmetric-camp-placement.md`
      (draft) amends ADR 0009 for forest camps only: the seeded RNG places them per side with
      equal counts per weight class, and everything else stays mirrored. Accept, change or reject
      it; the generator does not change until you accept it. Its open questions are DEC-15 (1),
      (2) and (4) above.
- [ ] **Session D (DEC-34) — the text of the delegated edits.** You delegated both items to the
      cleaner long-term design (recorded as DEC-34). The impact review proposes the text in
      `docs/reviews/2026-10-10-new-requirements-impact.md` §5.4: SD-1, option (a), no
      `useAppDispatch` and the UI emits intents (edits architecture 13 §5 and
      `apps/client/AGENTS.md`); SD-2, the 13 §2 `character-select` row records the class choice and
      starts the countdown while `menu` keeps building `MatchSetup`. Approve that text, or confirm
      that agents may apply it as delegated.
  -     Accept recommended option if it is cleaner long-term. For D, set to whichever is cleaner in the long-term.
  - On `feat/hud-and-character-select`, SD-2's text for the 13 §2 `menu` and `character-select`
    rows is rows T-10 and T-13 of HC-T1, not applied until you approve it. SD-1 is not touched.
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [ ] **Minion system (PR #33 review) — two decisions still open.** (1) **The worst lane
      (MS-9):** doc 18 §3.3 now scores your game doc's terms (structure damage not dealt,
      structures lost, pushed back), as one `LaneAssessment` shared by the heavy horde and the
      corner-camp reward wave, with a worked example. Sign off the terms, the weights and the tie-break (ties go to
      the middle lane, so the first heavy horde goes down it), or name others. (2) **Horde size and cadence (your M7):** size from (a) `hordeSizes` in config only,
      (b) each spawner's wave table only, or (c) a horde definition in content; cadence per
      spawner or one interval for all. Until you answer, M1 reads `hordeSizes` and the spawner
      cadences (plan §3 stand-in). Details: doc 18 §10.
  - **(1) terms and weights answered 2026-10-30 by DEC-89** (decisions log): your three signals
    (own towers damaged, enemy pushed furthest, allies hurt or killed), equal `TUNE` weights.
    The tie-break is still open.
- [x] **Minion M1 (`feat/minion-m1-marching`) — one question, one better-than-design item.**
      (1) **First heavy horde:** DISC-10 says "every 180 s". Should the first one leave when the
      countdown ends, like the towers' waves (60 s, the current `Recommendation:`), or 180 s
      after it (240 s)? **Answered 2026-10-30 by DEC-87:** it leaves 180 s after the countdown
      ends, then every 90 s. (2) **Better than the design (needs your sign-off):** doc 18 §3.2 and §4
      say each mob carries a `hordeId` back-pointer. The code keeps membership only in
      `state.hordes` (`hordeOf(id)`), which refuses double membership, so the two cannot drift
      apart. If you agree, doc 18 §3.2, §4 and 15's `HordeMembershipConsistentInvariant` change
      to the store lookup.
  - Decision (SamarjitBhogal, chat, 2026-10-29): (1) the first heavy horde leaves when the
    countdown ends, like the towers' waves (the code's current schedule). (2) Signed off: horde
    membership lives only in `state.hordes`; doc 18 §3.2, §4, §9 and 15's invariant updated in
    `feat/minion-m3-bot-laners`.
- [ ] **Minion M2a — controller memory (architecture 11 §2).** Controllers are stateless and
      "never mutate state", yet a brain's `memory` and `rngState` change with each decision
      (`MinionController`'s FSM state and timers, M2b). Should `decide` return
      `{ commands, memory, rngState }` for `AiSystem` to write back (`Recommendation:`, keeps
      controllers pure), or may a controller write its own brain?
  - Decision (SamarjitBhogal, chat, 2026-10-25): `decide` returns
    `{ commands, memory, rngState }` and `AiSystem` writes the brain back. Built in M2b
    (`feat/minion-m2b-minion-controller`); doc 11 §2 updated. Awaits the decisions log.
- [ ] **Minion M3 — bot numbers and base healing.** (1) The bot difficulty knobs have no
      reference values; `content/ai/difficulties/normal.ts` starts them as `TUNE`: retreat
      below 30% health, rejoin at 80%, engage within 12 m, arrive within 2 m, closeness and
      weakness weighted 1 each. Confirm or give values. (2) Doc 11 §4.2's `Survive` sends a bot
      "back to base", and the Phase 3 plan expects it to "return to base to heal", but nothing
      heals a Legend yet and no doc says how. Is there base healing (where, how fast)? (3)
      Better than the design, for sign-off: bot laners take lanes in roster order, the order
      match setup lists them, rather than 18 §8's "id order" (ids sort as strings, so
      `entity-10` comes before `entity-9`); if accepted, 18 §8 says roster order.
  - Decision (SamarjitBhogal, chat, 2026-10-27): (1) numbers from the design docs, else the
    agent's judgement, which the owner may correct later, so they stay as built. (2) Healing is
    out of the minion system's scope for now; the Phase 3 plan's laner test says so. (3)
    Accepted; doc 18 §8 says roster order (PR #46).
  - **Update 2026-11-04 by DEC-188:** healing is now designed: Legends and minions heal 2% of max
    health per second after 10 s out of combat, +10 points under a friendly tower that is not under
    attack (`feat/out-of-combat-heal`). This replaces the "out of scope for now" answer to (2).
- [ ] **Minion M8 — the neighbour grid's layout (better than the design, for sign-off).** Doc
      10 §5 stores `SpatialHash` as a counting sort over a per-cell `cellStart` array. On a
      generated map that array has hundreds of thousands of cells, and clearing and summing it
      every tick took about three quarters of the simulation's time (the 3- and 5-lane routing
      scenarios ran 57–60 s under coverage against a 60 s limit). M8 sorts the points by cell
      instead (cost by unit count; queries binary-search a cell's run, results unchanged, now
      5–9 s). If accepted, 10 §5's storage paragraph changes, and with it two claims there: a
      rebuild becomes O(n log n), not O(n), and allocates one view object per rebuild.
  - Decision (SamarjitBhogal, chat, 2026-10-27): accepted; doc 10 §5 describes the sorted
    layout and its costs (PR #47). Awaits the decisions log.
- [ ] **Minion M8 — Rover and cast numbers, A\* placement.** (1) No reference doc gives the
      Rover's numbers; `content/ai/difficulties/rover.ts` and `content/ai/rover.ts` start them
      as `TUNE` (retreat below 20%, engage within 16 m, hunt within 20 m when 0.2 of a health
      bar ahead, sense the human within 400 m), and `normal`/`rover` cast with chance 0.3/0.6
      at most every 3 s/2 s. The Rover weighs a lane's pressure against the human's lane 4.5
      to 1 (`ROVER_TACTICS.laneWeights`; 3 to 1 before DEC-89's lane terms), counting pressure
      from its team's calmest lane, so it leaves the human for a lane pushed most of the way to
      its end. Confirm or give values.
      (2) Better than the design, for sign-off: the Phase 3 plan wants A\* "as a second
      `MovementStrategy`", but bots steer by `move`
      commands, so A\* is a `PathQuery` the bot leaves call (doc 11 §10). Its cost then sits in
      the AI decision budget, not in `PathingSystem` as 11 §6 puts heavy work: each blocked
      decision searches again (capped by `GameConfig.map.pathMaxExpansions`; since 2026-11-13
      `pathMaxSearchArea`, DEC-243). If accepted,
      sprint 3.2's line changes, and a path cache in the brain is the next step if profiling
      shows the cost.
  - Decision (SamarjitBhogal, chat, 2026-10-27): (2) accepted; doc 11 §6 and sprint 3.2's
    line say A\* is a `PathQuery` (PR #47). (1) Numbers from the design docs, else the agent's
    judgement, which the owner may correct later, so they stay as built.
  - Update 2026-11-20 (PR #84): a blocked decision no longer always searches again; the brain
    caches one waypoint and reuses it while it serves the destination (doc 11 §6).
- [ ] **Minion M8 — exact line checks wait for wall avoidance (FYI, CodeRabbit on PR #47).**
      `WorldMap.isLineClear` samples a quarter cell apart, so a line can clip a blocked cell's
      corner unseen. An exact cell walk (DDA) catches it, but then minions hold at rift corners
      and the M4 blocked-lane routing test fails, because mobs have no wall-avoidance term yet.
      Deferred by the owner (chat, 2026-10-30) to `CollisionSystem` (10 §8–§9), marked with a
      `ponytail:` note on `isLineClear`. No unit collides with blocked ground today, so a bot
      clipping a corner has no visible effect.
- [ ] **Walkable walls — deferred by the owner (2026-11-05, DEC-188).** The Stronghold heal zone is
      inside the shield arc and the cliffs for now. The owner's words (verbatim): "inside arc +
      cliffs for now. please document that the shield arc should combine with the original wall
      idea to allow for walkable walls in further sprints but that is deferred for now". "Walls"
      here means the outer shield arc (PR #69, DEC-158). Nothing to build now. A later sprint
      combines the shield arc with the original wall idea so that units can walk on the walls
      (agent note: that needs a height layer in physics and map design). When it is built, the Stronghold heal
      zone is reviewed again (DEC-188).
- [ ] **Minion M5a — strength by distance (DISC-24).** `balancing.md` proposes
      `m(t) = clamp(1 + 0.5 · (1 − 2t), 0.75, 1.5)`, which makes minions past mid-lane weaker
      than base. DISC-24 calls the curve "an addition on top of base stats", so M5a floors it
      at 1.0 (never weaker than base). (1) Is the floor right, or should 0.75 stand? (2) DISC-24:
      when a lane tower falls, "the base-stat distance extends further toward the enemy". By
      how much per tower (a fraction of the lane, a fixed distance, or up to the fallen tower)?
      (3) Better than the design, for sign-off: enraged lives in its own `EnragedSystem` (one
      purpose, right after `SpawnSystem`), not in `SpawnSystem` as 03 §4's events table says; if
      accepted, 03 §4's `structure-destroyed` and `horde-spawned` rows name it.
  - Decision (SamarjitBhogal, chat, 2026-10-27): (3) accepted; 03 §4's rows name
    `EnragedSystem` (PR #45). (2) Build the tower shift; the amount is the agent's judgement with
    no reference: a tenth of the lane per tower (`MINION_STRENGTH.shiftPerTowerLost`, `TUNE`),
    capped at 0.9 of the lane (`maxBasePoint`). (1) Not answered: the floor stays at 1.0, as
    DISC-24's "addition on top of base stats" reads.
- [x] **DISC-24 — which way the tower shift goes (question for the owner).** PR #45 builds
      reading (a) as an interim that is easy to change (one function, `MinionStrengthStep`):
      (a) the team that destroyed the tower gets its base-stat point moved toward the enemy; the
      losing team's point stays put. (b) One shared front: as (a), and the losing team's point
      also moves back toward its own home, so its minions drop to base stats sooner. (c) A
      comeback: the losing team's strong zone grows instead. Which one? Nothing can destroy a
      tower until M2c, so no live match uses it yet.
  - Decision (SamarjitBhogal, chat, 2026-10-30): (a). The team that destroyed the tower gets its
    base-stat point moved toward the enemy; the losing team's point stays put. Built in PR #45
    (`MinionStrengthStep`); recorded as DEC-120 in the decisions log.
- [ ] **Minion M2b — sign-offs and numbers (PR for `feat/minion-m2b-minion-controller`).**
      Better than the design, for sign-off: (1) `PathingSystem` reads the attack target and hands
      the strategy a target and an arrival radius, so `LaneFollowMovementStrategy` never reads
      components (18 §5.2 says the strategy reads `Combat.targetId`); if accepted, 18 §5.2 and
      §7's guard strategy note change. (2) The formation slot function lives in
      `state/formationSlot.ts`, the one folder both `systems/` and `ai/` may import. (3)
      Controllers get their content (aggro rules, formations, kind classes) through their
      constructor from `Simulation`, not through `GameState` (11 §1). Numbers to confirm: the
      aggro radii scale League/Dota's 500 / 700 units by minion speed (5.4 m and 7.5 m), and
      `reformDistance` is 2 m with no reference. Design note: 18 §6.1 ends every chase after
      the aggro duration (69 ticks) followed by a 90-tick cooldown, minion against minion too,
      which may give a fight, walk back, fight again rhythm; Dota applies it to hero aggro only.
  - Decision (SamarjitBhogal, chat, 2026-10-27): (1)–(3) accepted; doc 18 §5.1, §5.2 and §7
    and doc 11 §1 updated (PR #44). Numbers: use the design docs, else the agent's judgement,
    which the owner may correct later, so the aggro radii and `reformDistance` stay as built.
    The design note on the chase rhythm stays open.
  - Decision (sholtzman, chat, 2026-10-30): the chase rhythm: "Yes, Legend-only limit". Only a
    Legend escapes a chase by time; minions and guards keep any other unit target until it dies
    or the leash breaks (MS-34, DEC-135; built in PR #56).
  - Superseded (sholtzman, 2026-11-02): DEC-144 (MS-36), "distance, then time". No time limit
    while the target is inside the leash, a Legend too; the aggro duration is gone (PR #56).
- [ ] **PROTO-01 — still open after your answer** (deletion recorded as DEC-35, 2026-10-10,
      amending DEC-33). (1) Is the escort deleted before real hordes exist (no minions on the map
      for a while) or together with them (Phase 2.7 `SpawnSystem` plus Phase 3.1 hordes)? Which
      sprint is "this sprint": S1, which ends 2026-10-16, or S2? (2) Your bot-AI system: may its
      file live under `systems/`, or must it stay in `ai/`? (Today it is in `ai/`, because core
      `AGENTS.md` forbids `systems/` importing `ai/`, which 02 §2 allows; audit A23-18.) (3) Add
      the `PROTOTYPE(<id>) TEMPORARY` marker convention to `AGENTS.md` so every future prototype
      uses it (audit A23-17)? **Finding the code:** every prototype piece carries `PROTOTYPE(PROTO-01) TEMPORARY` and
      what replaces it; `git grep -n 'PROTOTYPE(PROTO-01)'` lists them. Agents: do not build on or
      extend marked code. The two departures you were asked to confirm, speed 5.4 m/s and mass
      0.5, were answered by DEC-33 (demo-only; on `chore/sprint-1-audit`). **Agent note
      (2026-10-17):** (1) is answered by your reply below and DEC-35: the escort goes together
      with the real hordes, in minion plan phase M1, whose done-when is "no `PROTOTYPE(PROTO-01)`
      marker remains in code". (2) and (3) are still open; (2) decides doc 18 §2's folder list.
  -     Escorts to be deleted this sprint in favour of real hoards. The ai system mentioned here is unrelated to CLAUDE.md and AGENTS.md, but is instead meant as a stand-in for the Bot AI that will power the actions of the bots, neutral camps, bosses, and mobs
- [ ] **HC-F1 — Character select: two steps in one phase (default applied; veto or change;
      `feat/hud-and-character-select`).** The class step (Figma 62:125) and then the Legend step
      (58:271) are built inside the one `character-select` phase, with no new session phase. The
      step follows the session's selection: no class chosen → class step; a class chosen →
      Legend step. On both steps the cards form a radio group: clicking a card or moving to it
      with the arrow keys picks it (the usual radio-group keyboard pattern), and hover and focus
      preview a card. On the class step nothing is sent until **Select Class**, which stays
      disabled until a class is picked; there is no default pick (the pre-selected Warrior is
      removed). On the Legend step **LOCK IN** confirms and needs a Legend unless the class has
      none available; **Back** clears the class, returns to the class step and puts the focus
      back on the picked class card. One 60 s countdown spans both steps and the timeout rule is
      unchanged: a class chosen → pre-launch, none → home ("select-timeout"). Open: (1) if the
      countdown ends after a class but before a Legend, does the match go ahead with no Legend
      (default), with a default Legend, or cancel? (2) Which Legend do bots get (default: none)?
      (3) Does LOCK IN end the countdown early (today's behaviour; audit AS-10)?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): you ticked "Keep: timeout after a
    class starts with no Legend; bots get no Legend; LOCK IN ends the countdown" and wrote: "60
    seconds to select class and legend once the pre-game menu appears. Enemy bots are auto-chosen,
    with 3 Legionnaires, 3 Sentinels, 3 Magus, and 1 extra which mirrors what the player chose as
    their character. Friendly bots do the same, but without the mirror as that is filled by the
    player's choice. Locking in fills in the remaining bots (see how Smite bot games handle this).
    The countdown is always 60 seconds, even if the player locks a character and legend
    immediately." Recorded as DEC-60 (the countdown) and DEC-61 (the bots). Read: where the note and
    the ticked option differ, the note wins. (3) LOCK IN does not end the countdown, which always
    runs its 60 s; (2) the bots are chosen as your note says ("Legionnaires" are the Vanguards, your
    rename, DEC-58); (1) stands: a countdown that ends after a class but before a Legend starts the
    match with no Legend. **Open, for you:** which Legend does each bot get? Until you say, each bot
    gets a random Legend of its class when you lock in, and the enemy's tenth bot copies your class
    and your Legend. **Waits for the build:** the fixed countdown, the bots filled at LOCK IN and
    the locked view (HC-Q9). The doc rows for this flow (HC-T1 T-12 and T-75) are redrafted to match
    and are applied with that build.
  - Answered 2026-10-29 (build-plan question P3, in a dialog, and the review page, in chat):
    "Option 1, but if you timeout without picking a legend, you are returned to the home screen with
    a themed popup stating you did not select a legend and were returned to lobby"; the popup: title
    "Failed to Choose Legend", text "The countdown ended before you locked in a Legend. You have
    been returned to the lobby." Recorded as DEC-102, with notes on DEC-60 and DEC-61. So (1)
    changes: a countdown that ends before LOCK IN, with or without a class, starts no match; you
    return to the home screen and see that popup. (2): one Vanguard, one Sentinel and one Magus in
    each lane, and two bots may share a Legend; each bot's Legend stays a random one of its class
    (`Recommendation:`, DEC-61) unless you say otherwise. **Waits for the build**, with HC-T1 T-12,
    whose redraft changes again to this rule.
  - Built 2026-10-30 (`feat/hud-plan-b2`): the countdown always runs its 60 s, LOCK IN fills the
    bots (one Vanguard, one Sentinel and one Magus per lane, each with a random Legend of its class)
    and shows the locked view, and a countdown that ends before LOCK IN sends you home with the
    "Failed to Choose Legend" popup. HC-T1 T-10, T-12 and T-13 are redrafted to the built flow and
    wait for your approval. Still open: which Legend each bot gets (above).
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [ ] **HC-F2 — Harbinger is a locked card, with the content id `flying` (default applied, with
      one correction).** The fourth card shows "Harbinger" (DEC-48) as locked: `aria-disabled`, a
      lock glyph and the word "Locked" (never colour alone), no hover emphasis, refused by the
      session and never given to a bot (tested). The workflow's default id was `harbinger`, but
      architecture 04 §2 and §12, 17 R1 and plan sprint 4.1 already reserve **`flying`** for this
      class, so the card uses `flying`. Under ADR 0018 point 5 an id can still change until a save
      or a release stores it, and none does: a locked card never reaches a save, a loadout or a
      replay. A change to `harbinger` is a content refactor that the checks catch if it is
      incomplete, plus one word in 04, 17 R1 and plan 4.1. Confirm `flying`, or say `harbinger`. The
      Figma draws no locked look: approve the treatment (register CD-05) or describe yours.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): you ticked "Use the id harbinger"
    and wrote: "Change the locked look. Make the option shadowed with a "coming soon..." name in
    place of the Harbinger text. It will appear as the church-window frame with a black interior
    that has white inner shadows to look like a cavernous opening. The "Coming Soon..." text should
    be in the same red as the countdown and use Cinzel. Lock icon shows on cursor during hover.
    Harbinger is the new name, not flying." Recorded as DEC-59. Your answer also approves the words
    that name the id in the entity architecture (its family table and its worked example), the "add
    a Legend class" recipe and the phase 4 plan's sprint 4.1 (HC-T1 T-158 to T-161); the same id
    appears in the open-questions list and the naming suggestions (T-162, T-163, for your approval).
    Read: "the new name, not flying" is taken as the id; the description "the flying class" in prose
    stays. **Waits for the build:** the content rename from `flying` to `harbinger` and the new
    locked look; then those rows are applied and register row CD-05 is updated.
  - Applied 2026-10-29: the content id is `harbinger` (`6ce2141`), and HC-T1 T-158 to T-163 are
    applied (`3849c8b`; you approved T-162 and T-163 on the review page: "approve both"), with T-180
    (04 §1's Status cell, round B20a); 04 §12's worked-example table waits for the HC-Q18 (2) build.
    The locked look is now DEC-104 (your build-plan answer P5 and the review page: only "Coming
    Soon...", a purple-to-black void in the church-window frame, a weathered CSS lock in the
    middle). **Waits for the build:** that look; then register row CD-05 is updated.
  - Built 2026-10-30 (`feat/hud-plan-b3b`, `180601d`): the locked card keeps the class frame, draws
    the void (purple at the frame, black inside, streaks of air) with a weathered lock, and shows
    only "Coming Soon..." in the countdown red; hovering it shows a lock cursor (DEC-104, DEC-59).
    Register row CD-05 got a dated note (reference 15; the row's own text is the history).
- [ ] **HC-F3 — Ally tiles on the selection screens, your team and the backdrop (default applied;
      veto).** The right-hand column (62:201, 58:342) shows your team from the match setup (team
      size from config): your own tile highlighted as drawn (a cream border and the sigil of your
      pick); an ally bot that has a Legend shows the Legend's portrait with that Legend's accent
      border; other bots show their class sigil. "N Allies" on a class card counts the allied
      bots on that class now, you excluded ("1 Ally" in the singular). Your team (Light or Dark)
      is shown by a small badge at the top right (register CD-06). Open: (1) what do the other
      border colours mean (#990000 on Ally 2, #8FD694 on Ally 4, cream on Ally 1), and should
      every Legend tile cast the shadow? (2) Is "N Allies" a live count (default) or a recommended
      composition (OQ-70)? (3) Reference 14 §2 makes the background and the allied pedestals
      team-specific, but no Dark or pedestal art exists, so both teams see the one Figma backdrop
      and no pedestals are drawn until that art exists (register CD-24); the backdrop sets stay
      keyed by team in content, so the art drops in as data. Confirm, or say what to show.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep", with: "For now, both
    teams' options look nearly identical (except where legends have been given names; a config file
    should allow easy addition of new legend names as they are chosen and new artwork to be added
    for both light and dark). No subclasses outside of Magus have art, abilities, or legend names.
    These will be added as soon as they are chosen. Should not be difficult to do so. Also should be
    easy to add different Legend artwork for Dark team, and change the background image
    accordingly." Recorded in DEC-70. (2) and (3) are kept: "N Allies" stays a live count, both
    teams see your one backdrop and no pedestals until that art exists, and a new Legend name, Light
    or Dark art or a Dark backdrop stays a content addition. With your bot rosters (DEC-61) the ally
    tiles will show the bots' Legends. **Still open:** (1), the meaning of the other tile border
    colours and of the shadow; the decision page did not ask it.
- [x] **HC-F4 — Your pick reaches the match (default applied).** The class, team and seed of the
      match setup now flow into the match (`PlayerChoice`, `setup.seed`, `setup.playerTeam`),
      replacing the fixed seed 1 Light Warrior. Your Legend is recorded in the setup but changes no
      gameplay yet (DEC-49). Nothing to answer unless you want otherwise.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep", with: "Correct. Class and
    subclass chosen are what the user loads with; same with the 9 bots on the user's team and the 10
    bots on the other team -- whatever the bots are assigned is what they are spawned as and respawn
    as (currently cannot change character in-game. TBD on whether that changes; for now, you choose
    and you lock for the game)." Recorded in DEC-61: every pick, yours and the bots', holds for the
    whole match, at spawn and at every respawn. The bots' picks are built with HC-F1.
- [x] **HC-F5 — HUD colours and key glyphs (default applied; veto).** (1) The HUD uses absolute
      team colours (Light gold, white and blue; Dark red, black and purple: 10-art-and-lore,
      architecture 07 §12 and 13 §7). For a Light player this equals your Figma; for a Dark player
      the allied side shows Dark colours (register CD-19). Say if you want relative colours instead
      (allies always blue, enemies always red). (2) Who holds a capture point is also shown by an
      allegiance flag, never by colour alone (13 §7; register CD-03). (3) Every ability and gadget
      slot shows its key from your bindings (05 §15, 13 §3), so the two gadgets get key glyphs the
      Figma does not draw (CD-01), and the Figma's fixed "1" to "4" become live glyphs (CD-02).
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep", with: ""Light is gold,
    white and blue; Dark is red, black and purple" - yes. When you are on the dark team, your
    capture points and towers are red when they are yours (captured) or alive (not destroyed)."
    Recorded in DEC-62. The absolute colours already give that: on the Dark team, your side is drawn
    in the Dark colours. Nothing waits.
- [ ] **HC-F6 — HUD numbers come only from the game (default applied).** In a live match the HUD
      shows what the simulation really has: your health, the match clock, the structures of the
      generated map (their health is not simulated yet) and the capture points (owner neutral).
      Everything else shows a "no data yet" state. The Figma's sample values (level 42, 1850,
      4700, 14:32, partial bars, two of three pips) appear only in tests and the visual-audit
      scenarios. What the weapon level, the ultimate's tiers and pips, the capture bars and the
      timer mean is asked in HC-Q2.
  - Since the sync with `phase/2-sprint-2-work` (2026-10-24), core has the `Aether` and
    `Progression` components, but its entity snapshot still carries only health, so the HUD's
    aether, level and XP keep their "no data yet" state until core publishes the player snapshot
    (architecture 05 §15 and §18; Phase 4, sprints 4.5 and 4.7). Nothing to answer.
  - Since `feat/hud-level-xp` (2026-11-09), the entity snapshot also carries a Legend's level, the
    XP inside that level and the XP that level needs, so the HUD's level and XP ring are live.
    Aether keeps its "no data yet" state. Answered 2026-11-09 (question dialog): at the level cap
    there is no next level, and the ring shows full ("Full ring (Recommended)"); the per-Legend
    level and XP become the design ("Adopt it (Recommended)", the critic's better-than-design
    item). Recorded in DEC-224. Nothing waits.
  - Since `feat/hud-aether-bar` (2026-11-09), the entity snapshot also carries a Legend's aether
    (left and full), so the HUD's aether bar is live. Answered 2026-11-09 (question dialog): the
    bar only, no regeneration until the first ability spends aether ("Bar only, no regen
    (Recommended)"; OQ-56 stays open); the owner left the data path to the session ("choose the
    best long-term design with the least tech-debt"), which made the per-Legend aether group the
    design. Recorded in DEC-230. Nothing waits.
  - The aether bar's critic (2026-11-09) found two designs better than the docs: (A) the player
    snapshot should hold only what the player alone has (the ability slots) while the bridge joins
    the Legend's health, aether, level and XP from its entity snapshot, so each value is in the
    snapshot once; (B) one class should build each entity's snapshot, so a new group no longer
    changes `GameState`. Answered 2026-11-09 (chat): "A only if there is an assurance that B will
    be done in the near-future. no tech-debt if possible, when possible." No plan schedules
    either, so both were built on `feat/hud-aether-bar`. Recorded in DEC-232. Nothing waits.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep", with: "Keep. Empty frames
    for abilities that do not yet exist. Wuuthrad was used as weapon reference, so that artwork
    exists, as well as some ability artwork (not associated with real abilities yet). Empty frames,
    empty weapon container, empty shield (except Legionnaire class, who gets the helmet icon). Font
    is the same across classes, as is levelling. The shield with the ring and the text in the middle
    representing level stay across classes." Recorded in DEC-62 ("Legionnaire class" is the
    Vanguard, DEC-58). **Open, for you:** for the weapon panel, your answer to HC-Q22 ("Keep the
    per-class Figma art", DEC-57) and this note ("empty weapon container") differ. Until you say,
    the Vanguard keeps the battle axe your HUD frame draws, and the Sentinel and the Magus show an
    empty weapon container, which removes the staff a Magus player sees today (register row CD-38).
    **Waits for the build:** empty frames for abilities that do not exist yet, and an empty emblem
    shield on every class but the Vanguard (its helmet).
  - Answered 2026-10-29 (build-plan question P2): "Empty kit (Recommended)". Recorded as DEC-101:
    in a live match every class shows empty ability frames, an empty weapon slot and an empty
    shield, the Vanguard keeps its helmet, and the Figma comparison keeps your art. This replaces
    the interim above (the Vanguard's battle axe). **Waits for the build.**
  - Built 2026-10-30: the empty kit (`80a9689`, `feat/hud-plan-b3b`): every class's live kit has six
    empty ability and gadget frames, an empty weapon slot and an empty emblem shield; the Vanguard
    keeps its helmet. Then your answer to the pickup session (DEC-114, `1f5cb75`): "bring back the
    art only where it fits (e.g., courage for vanguard, wuuthraad for bulwark,staff icon for mage
    weapon, etc). for other areas, keep empty". The Vanguard's kit gets the Courage art in its
    first gadget slot (beside the helmet), the Magus kit gets the staff in the weapon slot, and the
    Bulwark gets Wuuthrad (your battle axe, 62:241) in the weapon slot. **Recommendation:** the four
    ability placeholders and the second gadget's sword stay empty (they are no Legend's art), and so
    do the weapon slots of the Colossus, Zealot, Templar and Paladin, which have no weapon art yet.
- [x] **HC-F7 — "Esc back" and "C view details" use existing bindings (default applied; veto).**
      The Legend step's Back prompt shows your `pause-menu` key and the alternate layout's View
      details shows your `gadget-2` key, both as live key glyphs that also answer a mouse binding;
      no new action is added, because a new Back action on Esc would bind one key to two actions
      (DEC-29). Say if you want binding contexts instead (menu keys separate from match keys: an
      architecture change to 13 §6.3), or other keys.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep the reused keys", with: "If
    this refers to which keys are used to navigate the character select menu, then yes, sharing keys
    here is fine. In-game, state changes and keys are assigned differently than in the pre-game,
    home screen, etc." It does: on the selection screens, Back uses your pause-menu key and View
    Details your second-gadget key. HC-T1 rows T-28 and T-90 are applied.
  - Note 2026-10-30 (the title above is the question as asked and is kept): View Details no longer
    uses your second-gadget key. It has its own key, V (DEC-103), on both class layouts and on the
    Legend step, and on the alternate layout it now opens the details screen instead of choosing
    the class (DEC-109). Back still uses your pause-menu key.
- [ ] **HC-F8 — Developer-only camera tools in a match, and leaving the cathedral (default
      applied; veto).** The free camera (drag and wheel zoom), the world overview, the explorer
      toolbar and the map legend show only with the developer flag (`?dev=1`, 13 §4), because
      DEC-32 makes the free camera and the overview demo-only; with the flag they sit at the top
      left, clear of the HUD. The cathedral click and a "Leave cathedral" button stay in normal
      play, because DEC-32 keeps the enterable interior in the design: the button shows only while
      you are inside, as an interim control in the game canvas styled from the theme tokens, and it
      becomes a HUD control with its own intent when the HUD gains an interior state (register
      CD-22). Say if the developer tools should go entirely, or stay visible for the course demo.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Show the developer tools for the
    course demo", with: "Make this a hotkey for developers, such as Command (Mac)/Control
    (Windows/Linux)+F3. Show or hide." Recorded as DEC-66. **Waits for the build:** the show-or-hide
    hotkey for the free camera, the overview, the explorer toolbar and the map legend; the map
    architecture's status note (06 §10) says it is not built yet.
  - Answered 2026-10-29 (build-plan question P6): "Cmd/Ctrl+Shift+F3 (Recommended)". Recorded as
    DEC-105: Cmd+Shift+F3 on a Mac and Ctrl+Shift+F3 on Windows and Linux (Cmd+F3 is the Mac's Show
    Desktop key), in every build. **Waits for the build.**
  - Built 2026-10-30 (`feat/hud-plan-b4`, `e84c8aa`): the action `toggle-developer-camera`, Ctrl+Shift+F3
    and Cmd+Shift+F3 by default, works in every build and shows or hides the free camera, the
    overview, the explorer toolbar and the map legend without rebuilding the match; `?dev=1` still
    starts a match with them shown. Keyboard chords gained optional modifiers. The map
    architecture's status row and the chord sketches wait in HC-T1 (T-195 to T-200).
  - 2026-11-02: the HC-T1 rows were applied (DEC-142), and T-199 was applied with its build
    (DEC-143, `6a00e25`). The cathedral click is developer-only now. The "Leave cathedral" control
    and the client interior model were deleted in the phase merge `54716be` (PR #30 deleted
    `CathedralInterior`). The phase-2 plan's task "HUD leave-interior control"
    (`docs/plan/phase-2-structures-and-combat.md`, marked superseded) stays open and waits for the
    owner to drop it.
  - 2026-11-02, later: the owner dropped that task (DEC-148).
- [x] **HC-F9 — When the selection art is freed (default applied).** The character-select art (the
      selection asset groups) is released when the match starts and loaded again for a rematch;
      13 §2 did not say. Nothing to answer unless you prefer to keep it loaded.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep". HC-T1 row T-16 is applied
    with your HC-Q8 answer.
- [x] **HC-T1 — Approve the text of the design-doc edits (`feat/hud-and-character-select`; asked
      after the pre-PR critic).** **Your answers of 2026-10-28** (the PR register's section "Owner
      answers of 2026-10-28" lists them as D1 to D8): you approved group (i) ("Approve all 54", D1),
      so its 54 rows are applied (`b1121f5`). You approved HC-B1 (D3) and accepted ADR 0019 (D4), so
      the 24 rows whose only open basis was HC-B1 or DEC-50 are applied too (`e28854b`): T-07, T-08,
      T-09, T-14, T-15, T-21, T-25, T-27, T-30, T-32 to T-35, T-37, T-40, T-42 to T-45, T-48, T-51,
      T-55, T-86 and T-89. The table keeps each applied row as you saw it, with its line number from
      before the edit, and its status says "applied 2026-10-28" and which answer cleared it. **Still
      open, row by row (59 rows):** rows that also carry another open item: T-11, T-24 and T-31
      (HC-Q7 (2), the selection asset groups), T-16 (HC-F9 and HC-Q8; it is DEC-50's `match` row, so
      DEC-50's other rows were applied without it), T-23 (HC-Q2: the weapon-level bar and the
      ultimate's pips), T-29 (HC-Q14: the text floor) and T-90 (HC-F7: the prompts use the existing
      bindings); the rows on defaults (T-12, T-28, T-75); the branch's other deviations (T-05, T-10,
      T-13, T-17 to T-20, T-22, T-26, T-36, T-38, T-39, T-41, T-46, T-47, T-56 to T-59, T-79,
      T-153); phase-plan ticks, notes and two new tasks (T-80 to T-85, T-145, T-152); the optional
      rows (T-118, T-120, T-132, T-133); the id wording that waits for HC-Q18 (4) (T-100 to T-102,
      T-136 to T-144); and, new, T-155 to T-157, which bring references 10 and 11 in line with your
      HC-Q7 (1) answer (the selection-screen art is MVP; FR-111 is reworded, as HC-Q7 said your
      answer would decide). T-125 is SamarjitBhogal's. Your rule is that architecture docs, the
      `AGENTS.md` files and your reference docs change only with your approval (PR #31), each edit
      shown to you in a table (PR #33). So the branch splits its edits (OD-26). **Applied,
      append-only:** one Implementation-status note each in architecture 01 (new §8), 02 (new §12),
      05 (new §18), 06 §10, 13 §10, 14 §14 and 17 (new §12), recording what the branch built, and
      `last-reviewed` on each; on 2026-10-28 the notes of 01, 02, 13 and 17 were updated to say
      which of their rows are now in the design text. **Applied when you accepted ADR 0018 as you
      corrected it (DEC-56):** its amendments, rows T-49 to T-49b (17 R2), T-52 to T-53b (04 §9),
      T-60 and T-60a (the architecture README's D11 row), T-91 (ADR 0006's Status line), T-92 to
      T-97 (FR-057 keeps only class switching; the new FR-119 and its traceability) and T-98 and
      T-99 (the phase 2 and phase 4 plans); they left this table, and the PR register lists them.
      One of them is agent-written and needs your check: T-93a, the new acceptance sentence of
      FR-057 ("No MVP code path changes a Legend's class during a match; the switch and its ultimate
      penalty arrive post-MVP."), because its old acceptance was about sub-classes and moved to
      FR-119. **Not applied, for your approval:** the pending rows below, kept as a patch outside
      the repository until you approve them. T-80 to T-85 tick one phase-plan task whose test the
      branch meets and add notes to five others. T-100 to T-102 carry ADR 0018's point 5 into the id
      wording of `AGENTS.md`, architecture 04 §10 and 17 R26: until saves or a release exist, an id
      rename is a content refactor whose missed references fail the checks; T-136 to T-144 change
      "never renamed once used" to "never renamed once a save or a release stores it" elsewhere;
      their wording waits for your answer to HC-Q18 (4). No row copies the roster (ADR 0018 point
      4): a row that records a name decision cites DEC-48, DEC-49 or DEC-56 and points to the
      content file. A-1 and A-2 were merged earlier and stay unless you refuse them. T-79 drafts an
      08 §11 status section, which waits for you because an earlier one was removed for that reason;
      the critic's second run asks for that note (game-data-05), and T-79 names `createBrowserMatch`
      and `MatchHost`. T-125 changes architecture 18, which SamarjitBhogal owns, so it is his to
      approve, not yours. Two texts of yours are stale and flagged, not edited: CP-13's "Why" line
      (`docs/requirements/02-coding-principles.md`: placeholder names keep their "(rename pending)"
      note in docs and TSDoc) and phase 4's exit criterion 3 (every "(rename pending)" note still
      visible in content display names), both overtaken by DEC-48. T-145 schedules the replacement
      of the interim "Leave cathedral" control in Phase 2, sprint 2.8 (register CD-22; your PR #34
      rule that an interim ships only with its replacement scheduled). T-36 and T-41 add the
      bridge's per-team Legend name and its shared HUD layout geometry (02 §3). T-152 is the Phase
      6, sprint 6.3 task line for the UI enhancements follow-up: it was applied earlier (`97f801b`)
      although HC-S5 is unanswered, so it was taken out of the plan and waits here, like T-145,
      until you answer HC-S5. T-153 says that 14 §11's progress ends at the manifest sum only when
      every file loads; with a failed file it ends below the sum, as the code has done since the
      branch's foundation commit `4a6dec6` (a test pins it); the other choice, counting a failed
      file as loaded, is yours. ADR 0019 (DEC-50) and ADR 0020 (three test-configuration lines) are
      accepted (2026-10-28). Approve all, or name the rows to change or drop.
  - Answered 2026-10-28 (the non-blocking decision page, in chat; the PR register's section "Owner
    answers of 2026-10-28 (non-blocking)" lists every answer). The counts in the paragraph above are
    from before these answers; the table below is current: 127 rows applied, 16 pending.
    - The branch's 20 deviation rows: "Approve all 20": "Approved if they pass critical checks. Same
      parameters as usual; same as, as good as, better than. Never devolve or lose coding
      principles, etc etc etc." Each row was checked against your other answers of the day, and 18
      are applied. T-10 and T-13 are held: your character-select answer fills the bots at LOCK IN
      and gives the enemy a bot that mirrors you (DEC-61), which changes where the rosters are
      completed, so they are redrafted with that build. Each row's basis (the pre-PR critic's
      class, a decision or a fact) is in the table; no new critic run was made for this round, and
      the critic's check of the integration covers the applied text.
    - The plan ticks and notes, T-80 to T-85: "Approve all six" (the same condition): applied.
    - T-145, the real "Leave cathedral" control: "Approve": "If this is just task recording for
      already-finished work, I approve all items like this, and I don't care about their numbering;
      it means nothing to me." Applied. Note: T-145 schedules new work (a HUD control in Phase 2,
      sprint 2.8) rather than recording finished work; your "Approve" is taken as the answer.
    - T-153, loading progress when a file fails: "Approve: it ends lower" (the same condition), and
      "I don't know what 14 section 11 is.": it is section 11, "`ResourceController`", of the
      persistence-and-resources architecture (`docs/architecture/14-persistence-and-resources.md`),
      the part that loads the game's images and fonts. The row says that the loading bar ends below
      its full total when a file fails to load. Applied.
    - T-118, T-120, T-132 and T-133: "Approve all four", given with your rename (DEC-58). Applied:
      they point to the content files instead of listing class names, so the rename does not touch
      them.
    - T-100 to T-102 and T-136 to T-144: your "Every content id" (HC-Q18 (4)): applied.
    - T-11, T-24 and T-31 (HC-Q7 (2)), T-28 and T-90 (HC-F7), T-16 (HC-F9 and HC-Q8) and T-29
      (HC-Q14): applied with those answers.
    - T-23 (HC-Q2): its weapon-level row said MVP where your rules say probably post-MVP, so it is
      redrafted to your rules (DEC-62) and waits for your approval.
    - T-12 and T-75: redrafted to your fixed 60 s countdown and locked view (DEC-60); applied with
      that build.
    - T-152: waits for your list of enhancements (HC-S5); its wording now says "on by default".
    - A-1 and A-2: "Keep both": accepted.
    - T-155 to T-157: "Review them one by one first": "You need to tell me what these are/mean.
      "Reference 10" doesn't mean anything to me, and there's probably upwards of 1000 lines in the
      documents so I need more info to make a decision." Explained: "reference 10" is the
      art-and-lore reference (`docs/reference/game-design/10-art-and-lore.md`); its art table has
      the line "High-quality character art on the selection screen: post-MVP". "Reference 11" is the
      MVP-scope reference (`docs/reference/game-design/11-mvp-scope.md`); its table of controls, UI
      and presentation has the same line, and its list of the game doc's "MVP decisions so far" says
      "selection-screen art post-MVP". The three rows change only those three lines, to say that the
      art is MVP: your Figma art for now, until a digital artist is employed, as you answered on
      2026-10-28 (DEC-51's note; FR-111 already says so). Approve all three, or reject them.
    - New: T-158 to T-161, the words that name the locked class's id, approved with your Harbinger
      answer (HC-F2) and applied with the content rename; T-162 and T-163, the same id in the
      open-questions list and the naming suggestions, for your approval.
    - Still pending (16 rows): T-10, T-12, T-13, T-23, T-75, T-125 (SamarjitBhogal's), T-152, T-155
      to T-157 and T-158 to T-163.
    - Round B19 (2026-10-28): the architecture critic's check of the 49 rows applied above, loop 1
      of the three you allow (the PR register's section "The critic's check of round B18 (loop 1)").
      It found no blocker, 3 should-fix findings and 7 nits; all are fixed. New rows T-164 to T-179
      are applied, each correcting one applied row, which its status names. T-166 drops
      `cancel-match` from the character-select screen's messages: no screen sends it, and your
      DEC-60 takes Esc off the class step. T-169 and T-170 give the real reason the screens read the
      pause key: a paused match cannot read the key that resumes it. T-175 to T-179 cite ADR 0023, a
      new record of your HC-Q18 (4) answer ("Every content id"), which the coding-principles
      requirement CP-13 needed, because a requirement changes only through an ADR (NFR-010); the
      basis of T-100 to T-102 and T-136 to T-144 in the table now cites it too (it cited ADR 0018
      point 5, which covers Legend ids only). T-164, T-167, T-168 and T-169 note your Keep beside
      their `Recommendation:` labels, and T-168 names the text-floor token instead of copying 12 px.
      T-165 and T-171 to T-174 restore a dropped test target and fix interim wording, a grammar
      slip, a test name and a claim that held for non-test files only. **Flag, no answer needed
      now:** T-12's pending redraft still names `cancel-match` (a cancel from character select back
      to the home screen), which no screen sends; when T-12 is applied with the DEC-60 build, either
      the screen that sends it joins the screen table or the trigger is dropped. The counts above
      are from before this round: the table now holds 143 applied rows and 16 pending.
    - Round B20 (2026-10-29): T-155 to T-163 are applied (`3849c8b`): your build-plan answer P8
      ("Approve all three (Recommended)") approved T-155 to T-157, your review page ("approve both")
      T-162 and T-163, and T-158 to T-161 followed the content rename (`6ce2141`). Round B20a
      (2026-10-30, the critic's loop 2): new row T-180 changes the last `flying` in 04 §1 (approved
      with HC-F2, as T-158); T-155 keeps the row's `[STATUS: needs-planning]` marker; T-159 changed
      only the first line of 04 §12, and the worked example's table waits for the HC-Q18 (2) build.
      7 rows pending: T-10, T-12, T-13, T-23, T-75, T-125 and T-152; T-12 and T-152 predate DEC-102
      and DEC-100 (the PR register's section "Owner answers of 2026-10-29" says how). The table now
      holds 153 applied rows and 7 pending.
    - Round B21 (2026-10-30, the docs pass of batch 2, `feat/hud-plan-b2`): nothing applied; 17 rows
      pending. Redrafted, because the build now fills the bots at LOCK IN and a timeout before LOCK IN
      goes home: T-10, T-12 and T-13, the "menu → loading" and "character-select" rows of the session
      table in the game-interface architecture (`docs/architecture/13-game-interface.md`, §2), and
      T-75, the character-select row of the screen-flow reference
      (`docs/reference/game-design/14-interface-and-screen-flow.md`, §5). T-12 still names
      `cancel-match`, which no screen sends (the flag above stands). T-152's wait for your list is
      over (DEC-100); its text now says "the eleven enhancements the owner chose". New, each the
      design text the build overtook: T-181 to T-184 in the game-interface architecture (the
      character-select screen's row gains the locked view and View Details; the action list and its
      table gain `view-details`, "V"; the sentence that still says "the alternate class layout's View
      Details shows `<KeyGlyph action="gadget-2" />`" now says that View Details has its own key);
      T-185 to T-187 in the screen-flow reference (its line "if the player has not selected a
      character when it reaches 0, the match boot is **cancelled**" gains the locked view and the
      popup, and its "Rosters are data" and "Cancel-on-timeout" rules gain LOCK IN's fill and the
      popup); T-188, a row "View Details (character select)", default V, in the default bindings table
      of the controls reference (`docs/reference/game-design/09-controls.md`); T-189 and T-190 in the UI
      enhancements plan (the in-game reduce-motion setting also removes View Details' own interim
      reading of it; the lock-in flare, whose card the locked view no longer has, surrounds the
      standing Legend, a recommendation). The table now holds 153 applied rows and 17 pending.
    - Round B22 (2026-10-30, the architecture critic's loop 1 on batch 2): nothing applied; 18 rows
      pending. T-12 is redrafted without the cancel trigger: no screen sends `cancel-match` (your
      DEC-60 takes Esc off the class step, and after LOCK IN the session ignores every request from
      the screen), so the `character-select` row of the session table in the game-interface
      architecture (§2) no longer says "or `cancel-match` before LOCK IN"; this closes round B19's
      flag above. New: T-191 in the code-structure architecture
      (`docs/architecture/02-code-structure.md`, §6, "The public API rule"). Its list of what core
      exports says that `loadDisplayContent()` returns "the Legend and Legend-spec display data,
      validated through the content rules, and the map features' display names"; since batch 2 it
      also returns the bot roster (the lane bots' classes and the enemy Rover's rule, DEC-61,
      DEC-102), which is setup data rather than display data. The row adds it; the wording is yours.
      The table now holds 153 applied rows and 18 pending.
    - Round B24 (2026-10-30, the docs pass of batches 3 and 4, `feat/hud-plan-b3a`): nothing applied;
      35 rows pending. T-184 is redrafted: the screen-prompts sentence in the game-interface
      architecture (§6.4) says that while View Details is open "only a `pause-menu` key works"; a
      mouse button bound to `pause-menu` closes it too, and its release does not step the browser's
      history (DEC-112). New, each the design text the build overtook (T-192 to T-207): in the
      game-interface architecture, a recipe row "A view over a selection step" (§9, DEC-110), the
      first test bullet (§8) and the requirements' testing table row "Node, no DOM", for the
      happy-dom opt-in (DEC-111), `toggle-developer-camera` in the action list and table (§6.1), the
      `ChordModifier` type there and in the hardware-abstraction architecture (§3), `chordKey`
      with modifiers (§6.2), the map architecture's row "Free view and interior" ("only with the
      developer flag `?dev=1`", DEC-105), the engine architecture's `LoopTarget`, which gains
      `crashed` (§2), the interim bullet that says "Nothing catches an exception thrown by
      `Simulation.step()`" (§10) and the sentence that says a throw "routes to `results`" (§3), the
      phase 6 plan's sprint 6.4 line "moves the session to `results` with a diagnostic" (DEC-106 says
      the menu), the HUD contract's "icons are client-side asset ids" (05 §15; DEC-101, DEC-114),
      the entity architecture's "validates the display-only families" (04 §5, which leaves out the
      bot roster) and the `SessionController` deps sketch (13 §2; `createRng`, `createRosterRng`).
      T-208 puts "except the one `ErrorBoundary` class (ADR 0025)" into the rule "Function
      components only." of `apps/client/AGENTS.md`; it waits for your acceptance of that ADR
      (HC-Q27). No row for DEC-114: no architecture text says the HUD kit comes from the class
      only. The table now holds 153 applied rows and 35 pending.
    - Round B25 (2026-10-30, the critic's loop 1 on batches 3 and 4, and your answers
      HC-B3, HC-Q28 and HC-Q29): nothing applied; 39 rows pending. T-196 is redrafted: the row for
      `toggle-developer-camera` in the game-interface architecture's action table (§6.1) now says
      both chords are bound on every platform, the player's own first (DEC-118), and that the action
      is a one-shot press (DEC-117). New, each the design text the build overtook: T-209 in the
      same architecture (§6.2): its sentence "Two inputs are not read by `Match`" says three and
      names the one-shot actions that `MatchHost` runs, and a new paragraph gives your rule that a
      chord with modifiers is a one-shot press, matched on the key press with exactly its modifiers
      and never held (DEC-117); T-210, the comment in the §6.2 sketch ("handled by Match, except
      `pause-menu`"); T-211, the recipe table's row "A player action" (§9, "or a `clientActions`
      case"); T-212, the same words in the extension recipes' R21 "Add a keybinding action". The
      table now holds 153 applied rows and 39 pending.
    - Round B26 (2026-10-30, your acceptance of the crash-report ADR, DEC-124, and your HC-B4
      answer, DEC-125; `feat/hud-plan-b5`): nothing applied; 53 rows pending. Redrafted, never
      applied: T-202, the game-interface architecture's status bullet (§10), whose last sentence
      said the phase 6 plan "schedules" the reports, now says build-plan step 12 builds them;
      T-203, the phase 6 plan's sprint 6.4 line, now says the crash popup saves a report, and its
      test no longer says a throwing system "routes to the boundary" (a loop crash never reaches a
      React boundary, ADR 0025 §5); T-207, that architecture's sentence after the HUD table (§3),
      now names the one `ErrorBoundary` in `App`, keyed by the session phase and the menu route,
      and the crash popup. T-208's status now says the ADR is accepted and the class comes with
      step 12. New: T-213, the root `AGENTS.md` line "single player vs. AI bots, no server" says
      "no game server (the dev and preview servers take error reports, ADR 0025)"; T-214 and
      T-215, the same exception as T-208 in `CONTRIBUTING.md` ("Function components and hooks
      only", §5) and in the game-interface architecture's React rules (§7); T-216, that
      architecture's transition table, whose `match` row listed "a `Simulation.step()` exception"
      on the `results` side; T-217 and T-218, the engineering standards' ES-06 and the MVP
      requirements' NFR-016, "a crash inside the match shows a recoverable results/error screen
      and dumps the replay", which become the menu with the crash popup and a saved report that
      holds the replay; T-219 to T-221, the diagnostics architecture's logging section (§4: the
      reporter, the writer port, `logs/errors/`), its path from a violation to the screen (§5) and
      its status (§13); T-222 to T-224, the code-structure architecture's tree line, folder-table
      row and a sentence for `data/logging/` and the Vite plugin (§3); T-225, the game-model
      architecture's status line "No `exportReplay()` or `dispose()` yet" (it applies when step
      12's core part lands); T-226, the persistence architecture's recipe row "A field or a
      settings group" ("bump `schemaVersion`, extend `upgrade<Name>Dto` and the mappers") with
      your rule (DEC-125). No row for the other "no server" lines (the repository README, the
      architecture README's storage row D3, the persistence architecture's "No server", the
      requirements README, NFR-033, ES-08 and the game overview): they describe the game, which
      still runs with no server (ADR 0025 §1), and D3 is about saved data, which the reports are
      not. No row for `.gitignore`: the writer part of step 12 adds `logs/`. The table now holds
      153 applied rows and 53 pending.
    - Round B27 (2026-11-02, your answer on the decision page: "every group: Approve (all 54 rows
      approved), except T-199"; DEC-142): 52 rows applied, in 20 files: T-10, T-12, T-13, T-23,
      T-75, T-125, T-152, and T-181 to T-226 except T-199. The 54 rows of your page were the 53
      pending rows and T-159, whose first line was applied on 2026-10-29; its worked-example table
      (the file, constant and class names in the entity architecture, 04 §12) still waits for the
      HC-Q18 (2) build (spawn by `kind`, build-plan step 14), so only its status changed. Not
      applied: T-199, the map architecture's "Free view and interior" row (06 §10). You changed it
      (the minimap is part of the players' HUD and always shown; free view and the other developer
      tools are developer-only; a building's roof hides on its own when the player enters it),
      DEC-143, and it is redrafted after the phase-branch merge. T-125 changes the minion
      architecture (18), which SamarjitBhogal owns: you approved it, and the PR flags it for him.
      Redrafted before they were applied, because build-plan step 12 had built what they said was
      still to come (your ruling of 2026-11-02, DEC-154: docs that are wrong about critic-verified
      code are corrected without asking): T-202, the game-interface architecture's "Session"
      status bullet (§10), now describes the built crash flow (the report saved at once through
      `ErrorReporter`, the crash popup that asks for a note, `screen-crashed` for a screen crash
      outside a match) in place of "Not built"; T-221, the diagnostics architecture's status
      (§13), now says the reports are built (`531cd90`, `6db5713`, `226e2c6`). The status notes
      that named these rows as pending got a dated append (13 §10, 14 §14, 17 §12 and the UI
      enhancements plan §1), and each touched doc has `last-reviewed: 2026-11-02`. The table now
      holds 205 applied rows and 1 pending (T-199).
    - Answered 2026-11-02 (DEC-142): 52 rows applied in da57c29; T-199 changed (DEC-143), redrafted with the phase merge.
    - 2026-11-02: T-199 redrafted to the build and applied in `6a00e25` (DEC-143, 06 §10); no row is
      pending.

  | #     | Where (doc §, line)                                                                                                                                                                                                                                          | Base design said                                                                                                                                               | Branch says                                                                                                                                                                                                                      | Basis (DEC/DV/factual)                                                                                                                                                                                                   | Changes general design? y/n + why                                                                             | Status                                                                                                                                                                                                       |
  | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | A-1   | 05 §15 sketch, `PlayerSnapshot.xp` and `xpToNext` (`docs/architecture/05-abilities-weapons-and-loadouts.md:825-826`, l.774-775 before the upstream sync), inside the sketch                                                                                  | no comments                                                                                                                                                    | comments: XP inside the current level; XP the level needs                                                                                                                                                                        | OD-9 (the owner's reading of the XP ring, 2026-10-18)                                                                                                                                                                    | n: comments only                                                                                              | applied in `b04da8f`; accepted 2026-10-28 (owner kept both)                                                                                                                                                  |
  | A-2   | 13 §10 Implementation status, the "HUD (2026-10-18)" paragraph at the section's end (not design text)                                                                                                                                                        | (none)                                                                                                                                                         | the cooldown sweep is the owner's vertical fill (CD-28)                                                                                                                                                                          | OD-9                                                                                                                                                                                                                     | n: a status note                                                                                              | applied in `b04da8f`; accepted 2026-10-28 (owner kept both)                                                                                                                                                  |
  | T-01  | apps/client/AGENTS.md folder table, `game/GameCanvas.tsx` row (l.30) (`apps/client/AGENTS.md:30`)                                                                                                                                                            | `GameCanvas` owns the canvas and the `Match` lifetime                                                                                                          | `GameCanvas` owns the canvas elements; `SessionController` owns the lifetime                                                                                                                                                     | DEC-50 (owner, 2026-10-17)                                                                                                                                                                                               | n: the owner's decision; 13 §1–§2 already designed it                                                         | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-02  | apps/client/AGENTS.md folder table, `game/engine/` row (l.25) (`apps/client/AGENTS.md:25`)                                                                                                                                                                   | `AssetLoader` is in `game/engine/`                                                                                                                             | `AssetLoader` is in `data/resources/loaders/` (new row T-03)                                                                                                                                                                     | DV-138 (factual; 02 §3 and 14 §1/§11 already put it there)                                                                                                                                                               | n: aligns the table with 02 and 14                                                                            | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-03  | apps/client/AGENTS.md folder table, new `data/resources/` row (`apps/client/AGENTS.md:34`)                                                                                                                                                                   | (no row)                                                                                                                                                       | a row naming the resources folder                                                                                                                                                                                                | DV-138 (factual)                                                                                                                                                                                                         | n: names an existing folder of 02 §3                                                                          | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-04  | apps/client/AGENTS.md folder table, `assets/` row (l.36) (`apps/client/AGENTS.md:36`)                                                                                                                                                                        | `assets/` holds the asset manifest                                                                                                                             | `assets/` holds the files; the manifest is in `data/resources/`                                                                                                                                                                  | DV-138 (factual; round-4 critic R4-08 keeps the planned `manifest.json`)                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-05  | apps/client/AGENTS.md folder table, `game/Match.ts` row (l.29) (`apps/client/AGENTS.md:29`)                                                                                                                                                                  | `Match` wires simulation, loop, renderer, input, views and bridge                                                                                              | `Match` receives the adapters from the match factory                                                                                                                                                                             | DV-130 (acceptable; composition-root wording, HC-T1)                                                                                                                                                                     | n: `Match` stays the composition root of a match; the factory is bound by `main.tsx`                          | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-06  | apps/client/AGENTS.md "Adding code", new game → UI data (l.44-45) (`apps/client/AGENTS.md:44`)                                                                                                                                                               | publish from `Match.ts`                                                                                                                                        | publish from `MatchBridge.ts` (13 §5, 12 §8)                                                                                                                                                                                     | factual (MatchBridge exists since this branch)                                                                                                                                                                           | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-07  | 13 §2 sketch, `SessionController` deps (`docs/architecture/13-game-interface.md:92`)                                                                                                                                                                         | `createMatch: (setup) => Match`                                                                                                                                | `prepareWorld(seed)` plus `createMatch(request, viewport)` returning a `RunningMatch`                                                                                                                                            | DEC-50; DV-01 (better than the design, HC-B1)                                                                                                                                                                            | n: the lifetime is the owner's (DEC-50); the signature only splits world preparation from the viewport attach | applied 2026-10-28 (owner approved HC-B1, D3, and accepted ADR 0019, D4)                                                                                                                                     |
  | T-08  | 13 §2 sketch, `attachViewport` (`docs/architecture/13-game-interface.md:97`)                                                                                                                                                                                 | `attachViewport(host): void`                                                                                                                                   | `attachViewport(viewport): () => void`                                                                                                                                                                                           | DEC-50; DV-01 (HC-B1)                                                                                                                                                                                                    | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3, and accepted ADR 0019, D4)                                                                                                                                     |
  | T-09  | 13 §2 table, `boot` row (`docs/architecture/13-game-interface.md:104`)                                                                                                                                                                                       | `loadDefaultContent()` into `contentSlice`                                                                                                                     | `loadDisplayContent()` into `contentSlice`                                                                                                                                                                                       | DV-30 (acceptable, HC-T1); DEC-49, ADR 0018 (accepted, DEC-56)                                                                                                                                                           | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-10  | 13 §2 table, `menu` → `loading` row (`docs/architecture/13-game-interface.md:106`)                                                                                                                                                                           | builds `MatchSetup`                                                                                                                                            | also builds the rosters there, by class; their Legends come at LOCK IN                                                                                                                                                           | DEC-34 (SD-2, delegated "whichever is cleaner"); DEC-61, DEC-102 (built in `4f1d2b5`, `4f6d69f`)                                                                                                                         | n: moves one step between two adjacent rows                                                                   | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-11  | 13 §2 table, `loading` row (`docs/architecture/13-game-interface.md:107`)                                                                                                                                                                                    | one `selection` group                                                                                                                                          | the selection groups, chosen by layout and effects renderer                                                                                                                                                                      | DV-41, DV-46 (HC-B1); DEC-52, DEC-54                                                                                                                                                                                     | n                                                                                                             | applied 2026-10-28 (owner confirmed the selection asset groups, INBOX HC-Q7 (2))                                                                                                                             |
  | T-12  | 13 §2 table, `character-select` row, trigger (`docs/architecture/13-game-interface.md:108`)                                                                                                                                                                  | confirm a class; timeout with no selection                                                                                                                     | the countdown always runs its 60 s; LOCK IN locks the pick, fills the bots, shows a locked view; ended after LOCK IN: pre-launch; before it: home with a popup                                                                   | DEC-49 (the Legend step); DEC-60, DEC-61 (the owner's answers of 2026-10-28, INBOX HC-F1 and HC-Q9); DEC-102 (2026-10-29: no match without LOCK IN); built in `4f6d69f`, `0044828`; no screen sends `cancel-match`       | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-13  | 13 §2 table, `character-select` row, work (`docs/architecture/13-game-interface.md:108`)                                                                                                                                                                     | builds rosters, assigns the team, starts the countdown                                                                                                         | records the two picks in `SessionController`; LOCK IN fills each bot's Legend and the enemy Rover's copy; the rosters' classes come from `menu`                                                                                  | DEC-34 SD-2; DEC-49; DEC-60, DEC-61, DEC-102 (built in `4f6d69f`, `fb3b8cd`); DV-03 (acceptable, HC-T1; INBOX "Session D (DEC-34)")                                                                                      | n                                                                                                             | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-14  | 13 §2 table, `match-loading` row, trigger (`docs/architecture/13-game-interface.md:109`)                                                                                                                                                                     | `match` group loaded                                                                                                                                           | `match` group loaded and the world prepared                                                                                                                                                                                      | DEC-50                                                                                                                                                                                                                   | n                                                                                                             | applied 2026-10-28 (owner accepted ADR 0019, D4)                                                                                                                                                             |
  | T-15  | 13 §2 table, `match-loading` row, work (`docs/architecture/13-game-interface.md:109`)                                                                                                                                                                        | `createMatch(setup)` and `match.start()` here                                                                                                                  | only the world is prepared here                                                                                                                                                                                                  | DEC-50 (owner)                                                                                                                                                                                                           | n: the owner's decision, which this section already sketched (`attachViewport`)                               | applied 2026-10-28 (owner accepted ADR 0019, D4)                                                                                                                                                             |
  | T-16  | 13 §2 table, `match` row, work (`docs/architecture/13-game-interface.md:111`)                                                                                                                                                                                | save the result; destroy on exit                                                                                                                               | create on attach, release selection art, pause for overlays, save, destroy                                                                                                                                                       | DEC-50; HC-F9 (default); DV-117 (HC-Q8)                                                                                                                                                                                  | n                                                                                                             | applied 2026-10-28 (owner kept INBOX HC-F9 and confirmed HC-Q8)                                                                                                                                              |
  | T-17  | 13 §2, the paragraph after the table (`docs/architecture/13-game-interface.md:115`)                                                                                                                                                                          | `SessionController.test.ts` with a `MemoryStorageAdapter`                                                                                                      | the transitions test with a fake asset loader                                                                                                                                                                                    | factual                                                                                                                                                                                                                  | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-18  | 13 §3 screens table, new `CharacterSelectScreen` row (`docs/architecture/13-game-interface.md:138`)                                                                                                                                                          | (no row)                                                                                                                                                       | the two-step character-select screen                                                                                                                                                                                             | DEC-49, DEC-52; DV-26 (acceptable)                                                                                                                                                                                       | n: a screen of the existing `character-select` phase                                                          | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-19  | 13 §3 screens table, `MatchScreen` reads (`docs/architecture/13-game-interface.md:138`)                                                                                                                                                                      | `selectSessionPhase`; viewport and HUD                                                                                                                         | overlay and bindings; the only screen with the viewport                                                                                                                                                                          | DEC-50; DV-98 (acceptable)                                                                                                                                                                                               | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-20  | 13 §3 screens table, `MatchScreen` emits (`docs/architecture/13-game-interface.md:138`)                                                                                                                                                                      | `leave-match`, `forfeit`                                                                                                                                       | adds the overlay intents                                                                                                                                                                                                         | factual (PauseOverlay, DV-101)                                                                                                                                                                                           | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-21  | 13 §3 HUD table, `HealthBar, AetherBar` row (`docs/architecture/13-game-interface.md:136`)                                                                                                                                                                   | level and XP-to-next on the aether bar                                                                                                                         | level and XP in `LevelBadge`                                                                                                                                                                                                     | the owner's Figma 62:231 (DEC-53 register); DV-93 (HC-B1)                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-22  | 13 §3 HUD table, `AbilityBar` row (`docs/architecture/13-game-interface.md:144`)                                                                                                                                                                             | a cooldown sweep                                                                                                                                               | the sweep is the owner's vertical fill; gadgets reuse the slot                                                                                                                                                                   | OD-9 (owner meanings, 2026-10-18), CD-28; DV-88                                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-23  | 13 §3 HUD table, new rows after `AbilityBar` (`docs/architecture/13-game-interface.md:145`)                                                                                                                                                                  | (no rows)                                                                                                                                                      | the HUD elements of the owner's HUD frame, with his HUD rules of 2026-10-28                                                                                                                                                      | DV-93, DV-19, DV-22 (new features, HC-B1); OQ-63, OQ-64; DEC-62 (the owner's HUD rules, 2026-10-28)                                                                                                                      | n: new leaves on the existing bridge pattern                                                                  | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-24  | 13 §5 sketch, `loading-progress` (`docs/architecture/13-game-interface.md:231`)                                                                                                                                                                              | `'boot'                                                                                                                                                        | 'menu'                                                                                                                                                                                                                           | 'match'`                                                                                                                                                                                                                 | the asset groups of 14 §11                                                                                    | DV-41 (acceptable, HC-Q7 (2)); audit AS-8                                                                                                                                                                    | n                                                       | applied 2026-10-28 (owner confirmed the selection asset groups, INBOX HC-Q7 (2)) |
  | T-25  | 13 §5 sketch, new events (`docs/architecture/13-game-interface.md:210`)                                                                                                                                                                                      | (no such events)                                                                                                                                               | `structure-state`, `asset-urls`, `credits`                                                                                                                                                                                       | DV-22 (new feature, HC-B1); DEC-51                                                                                                                                                                                       | n: new messages on the one bus                                                                                | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-26  | 13 §5 sketch, `UiIntent` (`docs/architecture/13-game-interface.md:259`)                                                                                                                                                                                      | (no member)                                                                                                                                                    | `clear-class-selection`                                                                                                                                                                                                          | DV-26 (acceptable)                                                                                                                                                                                                       | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-27  | 13 §5, slice list (`docs/architecture/13-game-interface.md:256`)                                                                                                                                                                                             | (no assets slice)                                                                                                                                              | `assetsSlice`                                                                                                                                                                                                                    | DV-23 (new feature, HC-B1)                                                                                                                                                                                               | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-28  | 13 §6.4, appended sentence (`docs/architecture/13-game-interface.md:412`)                                                                                                                                                                                    | (nothing)                                                                                                                                                      | the two selection prompts reuse match bindings                                                                                                                                                                                   | HC-F7 (default for veto); DV-71                                                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner kept the reused keys, INBOX HC-F7)                                                                                                                                                 |
  | T-29  | 13 §7, styling bullet (`docs/architecture/13-game-interface.md:421`)                                                                                                                                                                                         | (no scaling rule)                                                                                                                                              | the artboard, the HUD unit and the text floor                                                                                                                                                                                    | DV-55, DV-56 (better than the design, HC-B1); DV-121 (HC-Q14)                                                                                                                                                            | n                                                                                                             | applied 2026-10-28 (owner kept 12 px, INBOX HC-Q14)                                                                                                                                                          |
  | T-30  | 14 §1 tree, `data/resources/` line (`docs/architecture/14-persistence-and-resources.md:49`)                                                                                                                                                                  | the canvas loaders only                                                                                                                                        | adds the port, its contract and the two DOM loaders                                                                                                                                                                              | DV-39, DV-40 (new features, HC-B1); R3-08                                                                                                                                                                                | n: one facade and one manifest stay                                                                           | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-31  | 14 §11 sketch, `AssetType` and `AssetGroup` (`docs/architecture/14-persistence-and-resources.md:398`)                                                                                                                                                        | `'image'                                                                                                                                                       | 'audio'                                                                                                                                                                                                                          | 'json'`; `'boot'                                                                                                                                                                                                         | 'menu'                                                                                                        | 'match'`                                                                                                                                                                                                     | adds the DOM image and font types; the selection groups | DV-39, DV-40, DV-41, DV-46 (HC-B1, HC-Q7 (2)); DEC-51                            | n   | applied 2026-10-28 (owner confirmed the selection asset groups, INBOX HC-Q7 (2)) |
  | T-32  | 14 §11 sketch, manifest entry (`docs/architecture/14-persistence-and-resources.md:402`)                                                                                                                                                                      | one `url`                                                                                                                                                      | `file`, optional `file2x`, per-use `renditions` and an optional draw `box`                                                                                                                                                       | DV-42, DV-122 (HC-B1); the draw box: critic run 1 S4 and N9; critic run 2 game-data-12                                                                                                                                   | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-33  | 14 §11 sketch, loaders (`docs/architecture/14-persistence-and-resources.md:422`)                                                                                                                                                                             | (canvas loaders only)                                                                                                                                          | `UiImageLoader`, `FontLoader`                                                                                                                                                                                                    | DV-39, DV-40 (HC-B1); DEC-51                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-34  | 14 §11, two bullets before the progress bullet (`docs/architecture/14-persistence-and-resources.md:443`)                                                                                                                                                     | (no DOM images or fonts)                                                                                                                                       | DOM images through the store; fonts as assets; per-session density; per-layout groups                                                                                                                                            | DV-39, DV-40, DV-42, DV-46 (HC-B1); DEC-51                                                                                                                                                                               | n: one facade, one manifest, ids not URLs in `ui/`                                                            | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-35  | 14 §13 recipe, asset row (`docs/architecture/14-persistence-and-resources.md:485`)                                                                                                                                                                           | one `ASSET_MANIFEST` line                                                                                                                                      | one line in the group's file                                                                                                                                                                                                     | DV-131 (acceptable; the ~300-line file rule)                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-36  | 02 §3 tree, `bridge/` line (`docs/architecture/02-code-structure.md:95`)                                                                                                                                                                                     | (no display-type files)                                                                                                                                        | the display types, the selection rule and the minimap ring                                                                                                                                                                       | DV-16, DV-25, DV-95 (acceptable)                                                                                                                                                                                         | n: shared types in `bridge/`, as 02 §5 plans                                                                  | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-37  | 02 §3 tree, `data/resources/` line (`docs/architecture/02-code-structure.md:97`)                                                                                                                                                                             | loaders/, AssetManifest                                                                                                                                        | per-group manifest files; the port                                                                                                                                                                                               | DV-131, DV-39                                                                                                                                                                                                            | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-38  | 02 §3 tree, `assets/` line (`docs/architecture/02-code-structure.md:102`)                                                                                                                                                                                    | manifest in `assets/`                                                                                                                                          | files in `assets/`, manifest in `data/resources/`                                                                                                                                                                                | DV-138 (factual; R4-08)                                                                                                                                                                                                  | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-39  | 02 §3 tree, new line after `game/Match.ts` (`docs/architecture/02-code-structure.md:89`)                                                                                                                                                                     | (no line)                                                                                                                                                      | the match factory                                                                                                                                                                                                                | DV-130 (acceptable, HC-T1); DEC-50                                                                                                                                                                                       | n: a composition-root helper bound only by `main.tsx`                                                         | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-40  | 02 §3 table, `data/resources/` key files (`docs/architecture/02-code-structure.md:117`)                                                                                                                                                                      | the canvas loaders                                                                                                                                             | adds the port and the DOM loaders                                                                                                                                                                                                | DV-39, DV-40 (HC-B1)                                                                                                                                                                                                     | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-41  | 02 §3 table, `bridge/` key files (`docs/architecture/02-code-structure.md:116`)                                                                                                                                                                              | (no display-type files)                                                                                                                                        | the display types, the selection rule, the per-team Legend name and the shared HUD layout geometry (the minimap ring)                                                                                                            | DV-16, DV-25, DV-95; critic run 2 core-bridge-09                                                                                                                                                                         | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-42  | 02 §6, the planned public surface (`docs/architecture/02-code-structure.md:167`)                                                                                                                                                                             | (no display loader)                                                                                                                                            | `loadDisplayContent()`                                                                                                                                                                                                           | DV-30 (acceptable, HC-T1); DEC-49; ADR 0018 (accepted, DEC-56)                                                                                                                                                           | n: a read-only export of content                                                                              | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-43  | 02 §9, asset-manifest row (`docs/architecture/02-code-structure.md:223`)                                                                                                                                                                                     | one file; "An asset"                                                                                                                                           | one list, one file per group; an entry's files, renditions and draw box                                                                                                                                                          | DV-131 (acceptable); DV-42, DV-122; critic run 2 game-data-12                                                                                                                                                            | n: still the only list                                                                                        | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-44  | 02 §10, asset row (`docs/architecture/02-code-structure.md:249`)                                                                                                                                                                                             | licence noted in the PR                                                                                                                                        | licence and source in the entry; licence texts beside the files                                                                                                                                                                  | DEC-51; DV-131                                                                                                                                                                                                           | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-45  | 01 §3 ports table, new `AssetLoader` row (`docs/architecture/01-layered-oop-model.md:107`)                                                                                                                                                                   | (no row)                                                                                                                                                       | the asset-loader port                                                                                                                                                                                                            | DV-39 (new feature, HC-B1); R3-08                                                                                                                                                                                        | n: a port with a contract suite, as the table's rule asks                                                     | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-46  | 01 §3, composition-root sentence (`docs/architecture/01-layered-oop-model.md:121`)                                                                                                                                                                           | `Match`, `main.tsx` or a test                                                                                                                                  | adds the match factory                                                                                                                                                                                                           | DV-130 (HC-T1); DEC-50                                                                                                                                                                                                   | n: the factory is part of the composition root                                                                | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-47  | 17 §11, anti-recipe A8 (`docs/architecture/17-extension-recipes.md:552`)                                                                                                                                                                                     | outside `Match` or `main.tsx`                                                                                                                                  | outside the composition root, factory included                                                                                                                                                                                   | DV-130 (HC-T1)                                                                                                                                                                                                           | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-48  | 17 R1, files (`docs/architecture/17-extension-recipes.md:82`)                                                                                                                                                                                                | `AssetManifest.ts`                                                                                                                                             | the group's manifest file                                                                                                                                                                                                        | DV-131                                                                                                                                                                                                                   | n                                                                                                             | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-50  | 04 §1 table, `Legend` row (`docs/architecture/04-entity-architecture.md:78`)                                                                                                                                                                                 | "rename pending"                                                                                                                                               | the display names are decided and live in content (no name copied)                                                                                                                                                               | DEC-48 (owner); ADR 0018 point 4 (no roster copy)                                                                                                                                                                        | n: display names only; ids unchanged                                                                          | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-51  | 04 §5, after the validation paragraph (`docs/architecture/04-entity-architecture.md:221`)                                                                                                                                                                    | (one loader)                                                                                                                                                   | the display loader and its rule factory                                                                                                                                                                                          | DV-29, DV-30 (acceptable, HC-T1); ADR 0018 (accepted, DEC-56)                                                                                                                                                            | n: same validator, same rule pattern                                                                          | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-54  | 04 §12, first line (`docs/architecture/04-entity-architecture.md:300`)                                                                                                                                                                                       | "rename pending"                                                                                                                                               | shown locked; the name is in content                                                                                                                                                                                             | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-55  | 05 §15, display names and icons (`docs/architecture/05-abilities-weapons-and-loadouts.md:839`)                                                                                                                                                               | resolved once at match start into the slice                                                                                                                    | joined by a selector from boot-time display content                                                                                                                                                                              | DV-21 (acceptable, HC-T1)                                                                                                                                                                                                | n: still never from entities                                                                                  | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-56  | 06 §10, "Minimap (§8)" row, Today (`docs/architecture/06-map-and-minimap.md:415`)                                                                                                                                                                            | layers draw their minimap                                                                                                                                      | clipped into the main canvas inside the HUD ring                                                                                                                                                                                 | DV-94, DV-95 (acceptable); OD-13                                                                                                                                                                                         | n: interim state, §8 unchanged                                                                                | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-57  | 06 §10, "Free view and interior" row, Today (`docs/architecture/06-map-and-minimap.md:421`)                                                                                                                                                                  | explorer in `Match`, always on                                                                                                                                 | in `MatchCamera`; developer flag for the free view                                                                                                                                                                               | DV-07 (acceptable, HC-F8); DV-119; DEC-32                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-58  | 08 §7 sketch, `Match` deps (`docs/architecture/08-game-engine.md:195`)                                                                                                                                                                                       | (no world)                                                                                                                                                     | `world: PreparedWorld`                                                                                                                                                                                                           | DV-04 (acceptable); DEC-50                                                                                                                                                                                               | n                                                                                                             | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-79  | 08, new §11 Implementation status (the INBOX HC-T1 draft) (`docs/architecture/08-game-engine.md:281`)                                                                                                                                                        | (no §11; an earlier §11 was removed pending approval, `fb310c6`)                                                                                               | a status note on `Match`'s deps, tick and minimap; names `createBrowserMatch` and `MatchHost`                                                                                                                                    | DV-04, DV-05, DV-15, DV-94, DV-130 (acceptable); DEC-50; critic run 2 game-data-05 (it asks for this note)                                                                                                               | n: status only; 08 §7 stays the design                                                                        | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-59  | 09 §2, focus loss (`docs/architecture/09-hardware-abstraction.md:95`)                                                                                                                                                                                        | `Match` subscribes and releases                                                                                                                                | `MatchHost` subscribes and releases                                                                                                                                                                                              | DV-05 (acceptable); INBOX HC-Q8 (3) asks the owner (apply only if he keeps the release outside `Match`)                                                                                                                  | n: the boundary stays in L3 `game/`                                                                           | applied 2026-10-28 (owner approved the branch's deviation rows)                                                                                                                                              |
  | T-61  | reference 01, classes table, Warrior (`docs/reference/game-design/01-classes-and-subclasses.md:31`)                                                                                                                                                          | "Warrior (formerly Assault)"                                                                                                                                   | the display name is decided and in content                                                                                                                                                                                       | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-62  | reference 01, classes table, Flying (`docs/reference/game-design/01-classes-and-subclasses.md:34`)                                                                                                                                                           | "rename pending"                                                                                                                                               | the display name is decided and in content                                                                                                                                                                                       | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-63  | reference 01, notes, first bullet (`docs/reference/game-design/01-classes-and-subclasses.md:38`)                                                                                                                                                             | placeholders                                                                                                                                                   | decided names, pointed to in content                                                                                                                                                                                             | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-64  | reference 01, sub-classes intro, appended (`docs/reference/game-design/01-classes-and-subclasses.md:59`)                                                                                                                                                     | (post-MVP only)                                                                                                                                                | the pick is setup data today; the roster is content; the game doc's list is in its transcription                                                                                                                                 | DEC-49; ADR 0018 (DEC-56; OD-36)                                                                                                                                                                                         | n: the owner's decision                                                                                       | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-65  | reference 01, sub-classes table, the eight rows of the playable classes (rows T-65 to T-72 merged into one) (`docs/reference/game-design/01-classes-and-subclasses.md:63`)                                                                                   | the game doc's eight sub-classes, all post-MVP                                                                                                                 | one row pointing to the content; the Flying rows stay                                                                                                                                                                            | DEC-49 (the owner's Legends); consequence of DEC-56 (owner, 2026-10-25); ADR 0018 point 4                                                                                                                                | n: the owner's decisions; the game doc's list stays in its transcription                                      | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-73  | reference 14 §2, item 2 (`docs/reference/game-design/14-interface-and-screen-flow.md:45`)                                                                                                                                                                    | sub-class slots shown but post-MVP                                                                                                                             | sub-classes MVP; the locked card                                                                                                                                                                                                 | DEC-48, DEC-49; ADR 0018 (DEC-56; OD-36)                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-74  | reference 14 §3 (`docs/reference/game-design/14-interface-and-screen-flow.md:61`)                                                                                                                                                                            | a basic placeholder                                                                                                                                            | the owner's Figma frames                                                                                                                                                                                                         | DEC-52, DEC-53 (the register)                                                                                                                                                                                            | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-75  | reference 14 §5, character-select row (`docs/reference/game-design/14-interface-and-screen-flow.md:83`)                                                                                                                                                      | one screen                                                                                                                                                     | two steps and a locked view; one fixed 60 s countdown; no match without LOCK IN                                                                                                                                                  | DEC-49; DEC-60 (the owner's character-select answers of 2026-10-28); DEC-102 (2026-10-29); built in `4f6d69f`, `fb3b8cd`                                                                                                 | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-76  | glossary, Warrior row (`docs/reference/glossary.md:46`)                                                                                                                                                                                                      | Vanguard proposed                                                                                                                                              | decided, in content                                                                                                                                                                                                              | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-77  | glossary, Flying row (term and definition) (`docs/reference/glossary.md:92`)                                                                                                                                                                                 | "Flying (rename pending)"; Harrier proposed                                                                                                                    | the term "Flying"; decided, in content; shown locked                                                                                                                                                                             | DEC-48; ADR 0018 point 4                                                                                                                                                                                                 | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-78  | glossary, Sub-class row (`docs/reference/glossary.md:189`)                                                                                                                                                                                                   | post-MVP; the game doc's names                                                                                                                                 | MVP; points to the content instead of listing names                                                                                                                                                                              | DEC-49; ADR 0018 (DEC-56; OD-36)                                                                                                                                                                                         | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-80  | phase 1, sprint 1.4, "`Match` composition root + `MatchScreen` shell": ticked (`docs/plan/phase-1-simulation-kernel-and-world.md:202`)                                                                                                                       | [ ] open                                                                                                                                                       | [x], each "Test" and "Done when" mapped to the branch test that meets it                                                                                                                                                         | the item's own Test and Done when, met by the tests named in the note (OD-31)                                                                                                                                            | n: a progress record                                                                                          | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-81  | phase 5, sprint 5.2, "`ResourceController` facade + `AssetCache` + `loadingSlice`": note only (`docs/plan/phase-5-meta-ui-and-persistence.md:114`)                                                                                                           | (no note)                                                                                                                                                      | what the branch built; stays open                                                                                                                                                                                                | OD-31; DV-41, DV-43                                                                                                                                                                                                      | n                                                                                                             | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-82  | phase 5, sprint 5.2, "`SessionController`": note only (`docs/plan/phase-5-meta-ui-and-persistence.md:125`)                                                                                                                                                   | (no note)                                                                                                                                                      | what the branch built; stays open (no default profile yet)                                                                                                                                                                       | OD-31; DEC-50                                                                                                                                                                                                            | n                                                                                                             | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-83  | phase 4, sprint 4.7, "`AbilityBar`, `AetherBar`, `HealthBar` HUD": note only (`docs/plan/phase-4-legends-abilities-and-loadouts.md:201`)                                                                                                                     | (no note)                                                                                                                                                      | what the branch built; stays open (no live data yet)                                                                                                                                                                             | OD-31; OD-9, CD-28                                                                                                                                                                                                       | n                                                                                                             | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-84  | phase 3, sprint 3.5, "Match clock and phase on the HUD": note only (`docs/plan/phase-3-minions-hordes-and-ai.md:155`)                                                                                                                                        | (no note)                                                                                                                                                      | what the branch built; stays open (no phase yet)                                                                                                                                                                                 | OD-31                                                                                                                                                                                                                    | n                                                                                                             | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-85  | phase 1, sprint 1.4, "Bridge event bus + first Redux slice (match clock)": note only, a second note beside the first (`docs/plan/phase-1-simulation-kernel-and-world.md:199`)                                                                                | [ ] with the session-shell note                                                                                                                                | stays [ ]: the test parts are met, the done-when has no lint rule yet                                                                                                                                                            | OD-32: (1) `MatchBridge.test.ts` + `connectBusToStore.ts:49-50`; (2) `selectMatchClockText.test.ts`; (3) unmet: `eslint.config.js:49` is core's block only                                                               | n: a progress record                                                                                          | applied 2026-10-28 (owner approved the plan ticks and notes)                                                                                                                                                 |
  | T-86  | 13 §2, a DEC-50 paragraph after the table (moved out of the design text to §10 until sign-off, OD-33 S5); apply together with T-07, T-08 and T-14 to T-16 (`docs/architecture/13-game-interface.md:117`)                                                     | (no paragraph)                                                                                                                                                 | the owner's decision stated where the lifetime is designed                                                                                                                                                                       | DEC-50; critic S5                                                                                                                                                                                                        | n: the rows and sketch it states change in the same edit                                                      | applied 2026-10-28 (owner accepted ADR 0019, D4)                                                                                                                                                             |
  | T-87  | 13 §7, a "Display switches" bullet (moved to §10 until sign-off, OD-33 S5) (`docs/architecture/13-game-interface.md:423`)                                                                                                                                    | (no bullet; the contrast minimums are a Recommendation)                                                                                                        | the Figma look is the default; alternatives are content values                                                                                                                                                                   | DEC-53, DEC-54, DEC-55; critic S5, N24                                                                                                                                                                                   | n: data switches over the existing token and content rules                                                    | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-88  | 13 §9, a variant paragraph after the recipe table (moved to §10 until sign-off, OD-33 S5) (`docs/architecture/13-game-interface.md:471`)                                                                                                                     | (no paragraph)                                                                                                                                                 | variants chosen by one content value, the original kept live                                                                                                                                                                     | DEC-52, DEC-53; critic S5                                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-89  | 02 §3 table, new `game/content/` row (its imports as built: `main.tsx` injects the known asset ids since the critic rework, NF3; only the test fixture `__fixtures__/shippedCatalogue.ts` reads the manifest) (`docs/architecture/02-code-structure.md:113`) | (no row; the folder predates the branch)                                                                                                                       | game/content as the client presentation layer                                                                                                                                                                                    | critic NF3 (new feature; the sign-off is this row only)                                                                                                                                                                  | n: names a folder; it keeps to its layer once the asset ids are injected                                      | applied 2026-10-28 (owner approved HC-B1, D3)                                                                                                                                                                |
  | T-90  | 13 §6.2, a paragraph on the ui/ action-shortcut path (`docs/architecture/13-game-interface.md:379`)                                                                                                                                                          | (one path: `InputMapper` in `Match`)                                                                                                                           | a second, ui-only path for prompts and the pause key                                                                                                                                                                             | critic NF5 (new feature); DV-71, DV-101; DEC-50                                                                                                                                                                          | n: no gameplay input passes through it; chords still compare by `chordKey`                                    | applied 2026-10-28 (owner kept the reused keys, INBOX HC-F7)                                                                                                                                                 |
  | T-100 | AGENTS.md, coding standards, naming (`AGENTS.md:153`)                                                                                                                                                                                                        | "never renamed once used"                                                                                                                                      | never renamed once a save or a release stores them; until then a checked refactor                                                                                                                                                | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only)                                                                                                       | n: the rule is unchanged once saves exist                                                                     | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-101 | 04 §10, the paragraph (`docs/architecture/04-entity-architecture.md:286`)                                                                                                                                                                                    | `displayName: 'Warrior (formerly Assault)'`; ids never change "once used"                                                                                      | each definition's `displayName`; ids fixed once a save or a release stores them, a checked refactor before                                                                                                                       | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only)                                                                                                       | n: the rule is unchanged once saves exist                                                                     | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-102 | 17 R26, files, content id (`docs/architecture/17-extension-recipes.md:517`)                                                                                                                                                                                  | "never once used"                                                                                                                                              | never once a save or a release stores it; a checked refactor before                                                                                                                                                              | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only)                                                                                                       | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-103 | reference 01, frontmatter description (`docs/reference/game-design/01-classes-and-subclasses.md:3`)                                                                                                                                                          | "their post-MVP sub-classes"                                                                                                                                   | sub-classes MVP; roster in content                                                                                                                                                                                               | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n: the owner's decision                                                                                       | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-104 | reference 01, sub-classes heading (`docs/reference/game-design/01-classes-and-subclasses.md:55`)                                                                                                                                                             | "(names pending) — post-MVP"                                                                                                                                   | "— MVP (DEC-56)"                                                                                                                                                                                                                 | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-105 | reference 01, sub-classes intro, first sentence (`docs/reference/game-design/01-classes-and-subclasses.md:57`)                                                                                                                                               | **post-MVP**                                                                                                                                                   | **MVP**; D11's data-first model stands                                                                                                                                                                                           | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-106 | reference 01, notes, the Flying bullet (`docs/reference/game-design/01-classes-and-subclasses.md:44`)                                                                                                                                                        | the flying class's sub-classes post-MVP                                                                                                                        | unchanged for the flying class; says the playable classes' are MVP                                                                                                                                                               | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n: a clarification; the flying class stays post-MVP                                                           | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-115 | reference 01, the open question after the sub-classes table (`docs/reference/game-design/01-classes-and-subclasses.md:75`)                                                                                                                                   | describes the game doc's list                                                                                                                                  | points to the transcription and OQ-69                                                                                                                                                                                            | consequence of DEC-56 (owner, 2026-10-25); DEC-49; ADR 0018 point 4                                                                                                                                                      | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-107 | reference 10, placeholders table, sub-class names row (`docs/reference/game-design/10-art-and-lore.md:88`)                                                                                                                                                   | "Sub-classes (post-MVP)", open                                                                                                                                 | MVP; decided and in content for the playable classes                                                                                                                                                                             | consequence of DEC-56 (owner, 2026-10-25); DEC-49                                                                                                                                                                        | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-108 | glossary, `LegendSpecDefinition` row (`docs/reference/glossary.md:121`)                                                                                                                                                                                      | "consumes post-MVP"; `content/legends/` (post-MVP)                                                                                                             | MVP; the specs folder                                                                                                                                                                                                            | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-109 | naming suggestions, sub-classes heading (`docs/reference/suggestions/naming.md:49`)                                                                                                                                                                          | "(names pending) — post-MVP (D11)"                                                                                                                             | decided; MVP                                                                                                                                                                                                                     | consequence of DEC-56 (owner, 2026-10-25); DEC-49                                                                                                                                                                        | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-110 | naming suggestions, sub-classes intro (`docs/reference/suggestions/naming.md:51`)                                                                                                                                                                            | (names pending)                                                                                                                                                | decided, in content; the proposals kept as a record                                                                                                                                                                              | consequence of DEC-56 (owner, 2026-10-25); DEC-49; ADR 0018 point 4                                                                                                                                                      | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-111 | more abilities, frontmatter description (`docs/reference/suggestions/more-abilities.md:3`)                                                                                                                                                                   | sub-class ideas post-MVP                                                                                                                                       | sub-classes MVP                                                                                                                                                                                                                  | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-112 | more abilities, §6 heading (`docs/reference/suggestions/more-abilities.md:155`)                                                                                                                                                                              | "— post-MVP (D11)"                                                                                                                                             | "(D11)"                                                                                                                                                                                                                          | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-113 | more abilities, §6 intro, last sentence (`docs/reference/suggestions/more-abilities.md:157`)                                                                                                                                                                 | "every row is **post-MVP**"                                                                                                                                    | MVP scope, phase open; the Flying row post-MVP                                                                                                                                                                                   | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n: proposals stay proposals                                                                                   | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-114 | backlog, post-MVP gameplay features, sub-classes row (`docs/plan/backlog-post-mvp.md:49`)                                                                                                                                                                    | the game doc's sub-classes, post-MVP, triggered after Phase 6.2                                                                                                | MVP scope, phase open; leaves the backlog when the owner names the phase                                                                                                                                                         | consequence of DEC-56 (owner, 2026-10-25); ADR 0018 point 4                                                                                                                                                              | n: records the owner's scope decision; schedules nothing                                                      | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-116 | MVP requirements, coverage note, naming items (`docs/requirements/06-mvp-requirements.md:362`)                                                                                                                                                               | "rename Warrior and Flying"                                                                                                                                    | decided (DEC-48), held in content                                                                                                                                                                                                | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-117 | CP-13, requirement (`docs/requirements/02-coding-principles.md:218`)                                                                                                                                                                                         | "`Warrior` (rename pending)"                                                                                                                                   | a class such as `Warrior` (the class name is decided, DEC-48)                                                                                                                                                                    | roster audit (OD-38); DEC-48. CP-13's "Why" line (placeholder names keep their "(rename pending)" note) is the owner's own rule text and is now stale; flagged, not edited                                               | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-118 | MVP requirements, FR-047, statement (optional) (`docs/requirements/06-mvp-requirements.md:127`)                                                                                                                                                              | the class names listed                                                                                                                                         | three classes, pointed to in content (the same requirement)                                                                                                                                                                      | roster audit (OD-38) (optional); DEC-48                                                                                                                                                                                  | n: wording only                                                                                               | applied 2026-10-28 (owner approved the optional rows)                                                                                                                                                        |
  | T-119 | 04 §5, `EntityDefinitionBase` sketch comments (`docs/architecture/04-entity-architecture.md:183`)                                                                                                                                                            | 'warrior', never renamed once used; 'Warrior (formerly Assault)'                                                                                               | points to 17 R26; no example name                                                                                                                                                                                                | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n: comments only                                                                                              | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-120 | 04 §6, registry sketch (optional) (`docs/architecture/04-entity-architecture.md:238`)                                                                                                                                                                        | three class lines                                                                                                                                              | one placeholder line                                                                                                                                                                                                             | roster audit (OD-38) (optional)                                                                                                                                                                                          | n: a sketch                                                                                                   | applied 2026-10-28 (owner approved the optional rows)                                                                                                                                                        |
  | T-121 | 04 §13, shipped kinds (`docs/architecture/04-entity-architecture.md:341`)                                                                                                                                                                                    | the class ids listed                                                                                                                                           | points to `LEGEND_KINDS`                                                                                                                                                                                                         | roster audit (OD-38)                                                                                                                                                                                                     | n: status text                                                                                                | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-122 | 05 §12 sketch, `Loadout.specId` (`docs/architecture/05-abilities-weapons-and-loadouts.md:672`)                                                                                                                                                               | "post-MVP specialisation; null in the MVP"                                                                                                                     | null until the gameplay is built; the pick is setup data elsewhere                                                                                                                                                               | consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                                                | n: a comment                                                                                                  | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-123 | 17 R26, when (`docs/architecture/17-extension-recipes.md:512`)                                                                                                                                                                                               | two decided names as placeholders                                                                                                                              | generic                                                                                                                                                                                                                          | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-124 | 17 §11, anti-recipe A7 (`docs/architecture/17-extension-recipes.md:550`)                                                                                                                                                                                     | `Assassin extends Warrior`                                                                                                                                     | `<Legend> extends <Class>`                                                                                                                                                                                                       | roster audit (OD-38); ADR 0018 point 4                                                                                                                                                                                   | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-125 | architecture 18 §2 table, bot Legend row (owner SamarjitBhogal) (`docs/architecture/18-minion-system.md:51`)                                                                                                                                                 | the class ids listed                                                                                                                                           | every playable class (`LEGEND_CLASSES`)                                                                                                                                                                                          | roster audit (OD-38); ADR 0018 point 4                                                                                                                                                                                   | n                                                                                                             | applied 2026-11-02 (Sam approved, HC-T1; DEC-142); architecture 18 is SamarjitBhogal's: flagged for him in the PR                                                                                            |
  | T-126 | backlog, Flying class row (`docs/plan/backlog-post-mvp.md:48`)                                                                                                                                                                                               | "(rename pending)"                                                                                                                                             | shown locked; DEC-48                                                                                                                                                                                                             | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-127 | phase 4 plan, intro (`docs/plan/phase-4-legends-abilities-and-loadouts.md:24`)                                                                                                                                                                               | the three class names, one "(rename pending)"                                                                                                                  | points to content                                                                                                                                                                                                                | roster audit (OD-38); DEC-48. Exit criterion 3 (every "(rename pending)" note still visible in content display names) is stale after DEC-48; flagged, not edited                                                         | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-128 | reference 10, placeholders table, Warrior row (`docs/reference/game-design/10-art-and-lore.md:86`)                                                                                                                                                           | open                                                                                                                                                           | decided; in content                                                                                                                                                                                                              | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-129 | reference 10, placeholders table, Flying row (`docs/reference/game-design/10-art-and-lore.md:87`)                                                                                                                                                            | open (idea-pending)                                                                                                                                            | decided; in content                                                                                                                                                                                                              | roster audit (OD-38); DEC-48                                                                                                                                                                                             | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-130 | reference 11, scope table, the Flying, mounts and sub-classes row (`docs/reference/game-design/11-mvp-scope.md:65`)                                                                                                                                          | sub-classes post-MVP                                                                                                                                           | a sub-classes row, MVP (DEC-56)                                                                                                                                                                                                  | roster audit (OD-38); consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                          | n: the owner's decision                                                                                       | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-131 | reference 11, long-term list (`docs/reference/game-design/11-mvp-scope.md:155`)                                                                                                                                                                              | "needs a new name", sub-classes                                                                                                                                | name decided; sub-classes dropped (MVP, DEC-56)                                                                                                                                                                                  | roster audit (OD-38); DEC-48; consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                  | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-132 | reference 11, scope table, classes row (optional) (`docs/reference/game-design/11-mvp-scope.md:64`)                                                                                                                                                          | the class names listed                                                                                                                                         | points to content                                                                                                                                                                                                                | roster audit (OD-38) (optional)                                                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner approved the optional rows)                                                                                                                                                        |
  | T-133 | glossary, Class row (optional) (`docs/reference/glossary.md:62`)                                                                                                                                                                                             | the class names listed                                                                                                                                         | points to content                                                                                                                                                                                                                | roster audit (OD-38) (optional)                                                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner approved the optional rows)                                                                                                                                                        |
  | T-134 | reference README, reference 01 entry (`docs/reference/README.md:36`)                                                                                                                                                                                         | "post-MVP sub-classes"                                                                                                                                         | aligned with T-103                                                                                                                                                                                                               | roster audit (OD-38); consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-135 | reference README, more-abilities entry (`docs/reference/README.md:54`)                                                                                                                                                                                       | "post-MVP Flying and sub-class ideas"                                                                                                                          | aligned with T-111                                                                                                                                                                                                               | roster audit (OD-38); consequence of DEC-56 (owner, 2026-10-25)                                                                                                                                                          | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-136 | CONTRIBUTING §2, naming table, content ids (`CONTRIBUTING.md:28`)                                                                                                                                                                                            | "never renamed once used"                                                                                                                                      | once a save or a release stores them                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n: unchanged once saves exist                                                                                 | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-137 | CP-13, requirement, content ids (`docs/requirements/02-coding-principles.md:218`)                                                                                                                                                                            | "never renamed once used"                                                                                                                                      | once a save or a release stores them                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-138 | 02 §4 naming table, content id (`docs/architecture/02-code-structure.md:130`)                                                                                                                                                                                | "never renamed once used"                                                                                                                                      | once a save or a release stores it                                                                                                                                                                                               | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-139 | 05 §2 sketch, `AbilityDefinition.id` (`docs/architecture/05-abilities-weapons-and-loadouts.md:87`)                                                                                                                                                           | "never renamed once used"                                                                                                                                      | once a save or a release stores it                                                                                                                                                                                               | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n: a comment                                                                                                  | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-140 | 16, skills table, `new-content` (`docs/architecture/16-agentic-harness.md:176`)                                                                                                                                                                              | "ids never renamed"                                                                                                                                            | once a save or a release stores them                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-141 | reference 08, a saved loadout with a renamed id (`docs/reference/game-design/08-loadout.md:85`)                                                                                                                                                              | "never renamed once used"                                                                                                                                      | once a save or a release stores them                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-142 | suggestions README, rule 4 (`docs/reference/suggestions/README.md:46`)                                                                                                                                                                                       | "never renamed once used"                                                                                                                                      | once a save or a release stores them                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (its note on id permanence)                                                     | n                                                                                                             | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-143 | naming suggestions, in-code convention, rule 3 (`docs/reference/suggestions/naming.md:317`)                                                                                                                                                                  | "never change once used"; IDs stored in saves, replays and test fixtures                                                                                       | once a save or a release stores them; until then a checked content refactor                                                                                                                                                      | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (found when round B8 was checked)                                               | n: unchanged once saves exist                                                                                 | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-144 | naming suggestions, sketch, the `id` comment (`docs/reference/suggestions/naming.md:326`)                                                                                                                                                                    | "never renamed once used"                                                                                                                                      | once a save or a release stores it                                                                                                                                                                                               | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); roster audit (OD-38) (found when round B8 was checked)                                               | n: a comment in a sketch                                                                                      | applied 2026-10-28 (owner: every content id, INBOX HC-Q18 (4))                                                                                                                                               |
  | T-145 | phase 2 plan, sprint 2.8, new task after the HUD `HealthBar` task (`docs/plan/phase-2-structures-and-combat.md:216`)                                                                                                                                         | (no task: the interim control has no scheduled replacement)                                                                                                    | a `ui/hud/` control and a `leave-interior` intent in sprint 2.8                                                                                                                                                                  | critic run 2 game-data-06; CD-22, DV-119; the owner's PR #34 review (an interim ships only with its replacement scheduled)                                                                                               | n: schedules the design's own path (13 §3, §5, §9); adds no gameplay                                          | applied 2026-10-28 (owner approved)                                                                                                                                                                          |
  | T-146 | MVP requirements, FR-090, acceptance (`docs/requirements/06-mvp-requirements.md:192`)                                                                                                                                                                        | the display name in one place in `ui/`                                                                                                                         | in one place, core content                                                                                                                                                                                                       | AGENTS.md rule 11 and 02 §7, §10 (display names are core content); critic run 2 game-data-02, reworked in `61401b2` and `e93e61e`                                                                                        | n: follows rule 11; the name itself stays a working name                                                      | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-147 | naming suggestions, Warrior section, a note under the heading (`docs/reference/suggestions/naming.md:24`)                                                                                                                                                    | a recommendation, proposed                                                                                                                                     | decided (DEC-48); the name is in content; the options kept as the record                                                                                                                                                         | DEC-48; ADR 0018 point 4; 17 R26 (its docs step records the pick in the naming suggestions); /pr-review (2026-10-27) pr-core-bridge-01                                                                                   | n: records the owner's decision                                                                               | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-148 | naming suggestions, Flying section, the heading and a note under it (`docs/reference/suggestions/naming.md:37`)                                                                                                                                              | "(rename pending)"; a recommendation, proposed                                                                                                                 | decided (DEC-48); the name is in content; still post-MVP                                                                                                                                                                         | DEC-48; ADR 0018 point 4; 17 R26 (its docs step records the pick in the naming suggestions); /pr-review (2026-10-27) pr-core-bridge-01                                                                                   | n: records the owner's decision                                                                               | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-149 | naming suggestions, summary table, Warrior (class) row, recommended pick (`docs/reference/suggestions/naming.md:276`)                                                                                                                                        | a recommended pick                                                                                                                                             | decided (DEC-48), in content (the Warrior section names the file)                                                                                                                                                                | DEC-48; ADR 0018 point 4; 17 R26 (its docs step records the pick in the naming suggestions); /pr-review (2026-10-27) pr-core-bridge-01                                                                                   | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-150 | naming suggestions, summary table, Flying (class) row, recommended pick (`docs/reference/suggestions/naming.md:277`)                                                                                                                                         | a recommended pick                                                                                                                                             | decided (DEC-48), in content (the Flying section names the file)                                                                                                                                                                 | DEC-48; ADR 0018 point 4; 17 R26 (its docs step records the pick in the naming suggestions); /pr-review (2026-10-27) pr-core-bridge-01                                                                                   | n                                                                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-151 | architecture README §4, D11 row, "Recorded in" (`docs/architecture/README.md:136`)                                                                                                                                                                           | ADR 0006                                                                                                                                                       | ADR 0006 and ADR 0018                                                                                                                                                                                                            | ADR 0018 "Documents amended on acceptance" (the D11 row; accepted as the owner corrected it, DEC-56); /pr-review (2026-10-27) pr-docs-process-14                                                                         | n: names the ADR the row already cites                                                                        | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-152 | phase 6 plan, sprint 6.3, new task after the "Audio and announcer" task (`docs/plan/phase-6-hardening-balance-and-release.md:143`)                                                                                                                           | (no task)                                                                                                                                                      | the UI enhancements follow-up task (`docs/plan/ui-enhancements-plan.md`): UE-03 first, then the eleven of DEC-100, on by default                                                                                                 | INBOX HC-S5 (2026-10-28: "Build these, switched on by default"; 2026-10-29: all eleven, DEC-100); OD-26 and OD-31 (a new task in his plan waits for him, as T-145 did); /pr-review (2026-10-27) pr-docs-process-05       | n: schedules a follow-up; adds no gameplay                                                                    | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-153 | 14 §11, the progress bullet (`docs/architecture/14-persistence-and-resources.md:456`)                                                                                                                                                                        | "ends at the manifest sum"                                                                                                                                     | ends at the manifest sum when every file loads, below it if a file fails (only a loaded entry's loaded files count)                                                                                                              | factual: `ResourceController` since `4a6dec6`, pinned by the test "warns once for a failed rendition and serves its key with the entry url"; the review of the repairs                                                   | n: byte-based and monotonic stay. Your call: count a failed file as loaded instead                            | applied 2026-10-28 (owner approved: progress ends lower)                                                                                                                                                     |
  | T-154 | decisions log, DEC-49 row, "Affects" column (the core files) (`docs/reference/game-design/13-owner-decisions-log.md:55`)                                                                                                                                     | the content rules `defaultContentRules.ts` and `SpecClassExistsRule.ts`                                                                                        | adds `RoleRatingRangeRule.ts`, the rule that keeps every Legend role rating from 0 to 1                                                                                                                                          | `42bb212` (/pr-review (2026-10-27) pr-ui-screens-04) checks DEC-49's Legend specs; the log's Purpose (a decision lists what it affects); 04 §5 (one rule class per check)                                                | n: a file pointer; the decision text is unchanged                                                             | applied 2026-10-28 (owner approved, D1)                                                                                                                                                                      |
  | T-155 | reference 10, art theme table, selection-screen art row (`docs/reference/game-design/10-art-and-lore.md:29`)                                                                                                                                                 | **post-MVP**                                                                                                                                                   | **MVP**: the owner's Figma art for now, until a digital artist is employed                                                                                                                                                       | consequence of the owner's answer to INBOX HC-Q7 (1) (2026-10-28, D2; DEC-51's note of that day)                                                                                                                         | n: records the owner's decision                                                                               | applied 2026-10-29 (owner: "Approve all three", build-plan answer P8; `3849c8b`)                                                                                                                             |
  | T-156 | reference 11, controls, UI and presentation table, selection-screen art row (`docs/reference/game-design/11-mvp-scope.md:117`)                                                                                                                               | **post-MVP**                                                                                                                                                   | **MVP**, the owner's Figma art for now                                                                                                                                                                                           | consequence of the owner's answer to INBOX HC-Q7 (1) (2026-10-28, D2; DEC-51's note of that day)                                                                                                                         | n: records the owner's decision                                                                               | applied 2026-10-29 (owner: "Approve all three", build-plan answer P8; `3849c8b`)                                                                                                                             |
  | T-157 | reference 11, the game doc's "MVP decisions so far", the art bullet (`docs/reference/game-design/11-mvp-scope.md:139`)                                                                                                                                       | selection-screen art **post-MVP**                                                                                                                              | selection-screen art **MVP** since 2026-10-28                                                                                                                                                                                    | consequence of the owner's answer to INBOX HC-Q7 (1) (2026-10-28, D2; DEC-51's note of that day)                                                                                                                         | n: records the owner's decision                                                                               | applied 2026-10-29 (owner: "Approve all three", build-plan answer P8; `3849c8b`)                                                                                                                             |
  | T-158 | 04 §1 table, `Legend` row (`docs/architecture/04-entity-architecture.md:78`)                                                                                                                                                                                 | `flying` reserved                                                                                                                                              | `harbinger` reserved                                                                                                                                                                                                             | DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2 named these words)                                                                                                                                    | n: one id                                                                                                     | approved 2026-10-28 (your Harbinger id answer, INBOX HC-F2); applied with the content rename                                                                                                                 |
  | T-159 | 04 §12, the worked example's first line (`docs/architecture/04-entity-architecture.md:303`)                                                                                                                                                                  | `flying`                                                                                                                                                       | `harbinger`; the example table's file, constant and class names follow INBOX HC-Q18 (2) (class id or entity kind)                                                                                                                | DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2 named these words)                                                                                                                                    | n: one id                                                                                                     | first line applied 2026-10-29 (`3849c8b`); approved 2026-11-02 (HC-T1; DEC-142): the worked-example table's file, constant and class names follow the HC-Q18 (2) build (spawn by `kind`, build-plan step 14) |
  | T-160 | 17 R1, when (`docs/architecture/17-extension-recipes.md:76`)                                                                                                                                                                                                 | `flying`                                                                                                                                                       | `harbinger`                                                                                                                                                                                                                      | DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2 named these words)                                                                                                                                    | n: one id                                                                                                     | approved 2026-10-28 (your Harbinger id answer, INBOX HC-F2); applied with the content rename                                                                                                                 |
  | T-161 | phase 4 plan, sprint 4.1, the `Legend` task (`docs/plan/phase-4-legends-abilities-and-loadouts.md:49`)                                                                                                                                                       | `[Flying]` reserved as a content id                                                                                                                            | `harbinger` reserved as a content id                                                                                                                                                                                             | DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2 named these words)                                                                                                                                    | n: one id                                                                                                     | approved 2026-10-28 (your Harbinger id answer, INBOX HC-F2); applied with the content rename                                                                                                                 |
  | T-162 | reference 12, OQ-02 (`docs/reference/game-design/12-open-questions.md:40`)                                                                                                                                                                                   | id `flying` (HC-F2)                                                                                                                                            | id `harbinger` (DEC-59)                                                                                                                                                                                                          | consequence of DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2)                                                                                                                                       | n: one id                                                                                                     | applied 2026-10-29 (owner: "approve both", review page; `3849c8b`)                                                                                                                                           |
  | T-163 | naming suggestions, Flying section, the decided note (`docs/reference/suggestions/naming.md:41`)                                                                                                                                                             | `locked/flying.ts`                                                                                                                                             | `locked/harbinger.ts` (the file renamed with the id)                                                                                                                                                                             | consequence of DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2)                                                                                                                                       | n: a file path                                                                                                | applied 2026-10-29 (owner: "approve both", review page; `3849c8b`)                                                                                                                                           |
  | T-164 | 13 §2 table, `match` row, work, the HC-F9 label (`docs/architecture/13-game-interface.md:111`)                                                                                                                                                               | `Recommendation:`, INBOX HC-F9 (T-16)                                                                                                                          | `Recommendation:`, the owner's Keep of 2026-10-28, INBOX HC-F9                                                                                                                                                                   | INBOX HC-F9 ("Keep", 2026-10-28); architecture critic, loop 1 (2026-10-28) (nit)                                                                                                                                         | n: a label                                                                                                    | applied 2026-10-28 (critic loop 1; corrects T-16: notes your Keep, INBOX HC-F9)                                                                                                                              |
  | T-165 | 13 §2, the paragraph after the table, the transitions test (`docs/architecture/13-game-interface.md:115`)                                                                                                                                                    | fake states and a fake asset loader (T-17)                                                                                                                     | fake states, a `MemoryStorageAdapter` and a fake asset loader: the target kept; 13 §10 says the session takes no persistence yet                                                                                                 | architecture critic, loop 1 (2026-10-28) (nit: T-17 described only today's test; OG-12)                                                                                                                                  | n: keeps the base design's target                                                                             | applied 2026-10-28 (critic loop 1; corrects T-17, which you approved if it passed the critic's check)                                                                                                        |
  | T-166 | 13 §3 screens table, `CharacterSelectScreen` row, Emits (`docs/architecture/13-game-interface.md:138`)                                                                                                                                                       | `confirm-selection`, `cancel-match` (T-18)                                                                                                                     | no `cancel-match`: no `ui/` file emits it, and DEC-60 takes Esc off the class step                                                                                                                                               | architecture critic, loop 1 (2026-10-28) (should-fix); DEC-60                                                                                                                                                            | n: matches the code                                                                                           | applied 2026-10-28 (critic loop 1; corrects T-18, which you approved if it passed the critic's check)                                                                                                        |
  | T-167 | 13 §6.4, the HC-F7 label (`docs/architecture/13-game-interface.md:422`)                                                                                                                                                                                      | `Recommendation:`, INBOX HC-F7 (T-28)                                                                                                                          | `Recommendation:`, the owner's Keep of 2026-10-28, INBOX HC-F7                                                                                                                                                                   | INBOX HC-F7 ("Keep the reused keys", 2026-10-28); architecture critic, loop 1 (2026-10-28) (nit)                                                                                                                         | n: a label                                                                                                    | applied 2026-10-28 (critic loop 1; corrects T-28: notes your Keep, INBOX HC-F7)                                                                                                                              |
  | T-168 | 13 §7, styling bullet, the text floor (`docs/architecture/13-game-interface.md:434`)                                                                                                                                                                         | `--text-min` (`Recommendation:` 12 px, INBOX HC-Q14) (T-29)                                                                                                    | `--text-min`, whose value `styles/global.css` sets; the owner's Keep of 2026-10-28 noted; no copied 12 px                                                                                                                        | INBOX HC-Q14 ("Keep 12 px", 2026-10-28); architecture critic, loop 1 (2026-10-28) (nit; OG-12: name where a value lives)                                                                                                 | n: names where the value lives                                                                                | applied 2026-10-28 (critic loop 1; corrects T-29: notes your Keep, INBOX HC-Q14)                                                                                                                             |
  | T-169 | 13 §6.2, the ui/ action-shortcut paragraph (`docs/architecture/13-game-interface.md:383`)                                                                                                                                                                    | "Outside a match no `Match` reads input" (T-90)                                                                                                                | the prompts: no `Match` outside a match; the pause key: a paused match's stopped loop cannot read it; the owner's Keep of 2026-10-28 noted                                                                                       | architecture critic, loop 1 (2026-10-28) (should-fix: it contradicted the sketch; ADR 0011); INBOX HC-F7 ("Keep the reused keys", 2026-10-28)                                                                            | n: the reason 13 §10 already gives                                                                            | applied 2026-10-28 (critic loop 1; corrects T-90, which you kept, INBOX HC-F7)                                                                                                                               |
  | T-170 | 13 §6.2 sketch, the `clientActions` comment (`docs/architecture/13-game-interface.md:370`)                                                                                                                                                                   | "the client-only edges (§6.1), handled by Match"                                                                                                               | the same, except `pause-menu`, which `ui/` reads                                                                                                                                                                                 | architecture critic, loop 1 (2026-10-28) (should-fix, with T-169)                                                                                                                                                        | n: a comment                                                                                                  | applied 2026-10-28 (critic loop 1; corrects T-90, which you kept, INBOX HC-F7)                                                                                                                               |
  | T-171 | 02 §3 tree, `assets/` line (`docs/architecture/02-code-structure.md:103`)                                                                                                                                                                                    | "the generated manifest.json of 14 §11 stays planned" (T-38)                                                                                                   | the typed manifest's place only; the planned manifest.json moves to 02 §12's status note                                                                                                                                         | architecture critic, loop 1 (2026-10-28) (nit; OG-12, ADR 0011: no interim state in design text)                                                                                                                         | n                                                                                                             | applied 2026-10-28 (critic loop 1; corrects T-38, which you approved if it passed the critic's check)                                                                                                        |
  | T-172 | 09 §2, focus loss, the sentence order (`docs/architecture/09-hardware-abstraction.md:97`)                                                                                                                                                                    | "so `Match` uses no browser API; because no `keyup` arrives" (T-59)                                                                                            | releases held input because no `keyup` arrives; so `Match` uses no browser API                                                                                                                                                   | architecture critic, loop 1 (2026-10-28) (nit: a dangling clause)                                                                                                                                                        | n: grammar                                                                                                    | applied 2026-10-28 (critic loop 1; corrects T-59, which you approved if it passed the critic's check)                                                                                                        |
  | T-173 | phase 1, sprint 1.4, the `Match` task's note, the test name (`docs/plan/phase-1-simulation-kernel-and-world.md:202`)                                                                                                                                         | "its subscription on destroy" (T-80)                                                                                                                           | "its subscriptions on destroy", the name in `Match.lifecycle.test.ts`                                                                                                                                                            | architecture critic, loop 1 (2026-10-28) (nit)                                                                                                                                                                           | n: a progress record                                                                                          | applied 2026-10-28 (critic loop 1; corrects T-80, which you approved if it passed the critic's check)                                                                                                        |
  | T-174 | phase 1, sprint 1.4, the bridge task's second note (`docs/plan/phase-1-simulation-kernel-and-world.md:199`)                                                                                                                                                  | "a scan finds no such import today" (T-85)                                                                                                                     | no such import in a non-test file; the test `SettingsScreen.rebind.test.tsx` has some                                                                                                                                            | architecture critic, loop 1 (2026-10-28) (nit)                                                                                                                                                                           | n: a progress record                                                                                          | applied 2026-10-28 (critic loop 1; corrects T-85, which you approved if it passed the critic's check)                                                                                                        |
  | T-175 | AGENTS.md, coding standards, naming, the citation (`AGENTS.md:155`)                                                                                                                                                                                          | "ADR 0018" (T-100)                                                                                                                                             | "ADR 0023, `INBOX.md` HC-Q18 (4)"                                                                                                                                                                                                | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); architecture critic, loop 1 (2026-10-28) (should-fix)                                                | n: a citation                                                                                                 | applied 2026-10-28 (critic loop 1; corrects T-100: cites ADR 0023, the record of your HC-Q18 (4) answer)                                                                                                     |
  | T-176 | 04 §10, the citation (`docs/architecture/04-entity-architecture.md:289`)                                                                                                                                                                                     | "(ADR 0018)" (T-101)                                                                                                                                           | "(ADR 0023)"                                                                                                                                                                                                                     | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); architecture critic, loop 1 (2026-10-28) (should-fix)                                                | n: a citation                                                                                                 | applied 2026-10-28 (critic loop 1; corrects T-101: cites ADR 0023, the record of your HC-Q18 (4) answer)                                                                                                     |
  | T-177 | 17 R26, files, content id, the citation (`docs/architecture/17-extension-recipes.md:519`)                                                                                                                                                                    | "none yet, ADR 0018" (T-102)                                                                                                                                   | "none yet, ADR 0023"                                                                                                                                                                                                             | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); architecture critic, loop 1 (2026-10-28) (should-fix)                                                | n: a citation                                                                                                 | applied 2026-10-28 (critic loop 1; corrects T-102: cites ADR 0023, the record of your HC-Q18 (4) answer)                                                                                                     |
  | T-178 | CP-13, requirement, content ids, a citation (`docs/requirements/02-coding-principles.md:218`)                                                                                                                                                                | (no citation) (T-137)                                                                                                                                          | "(ADR 0023; `INBOX.md` HC-Q18 (4))"                                                                                                                                                                                              | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); architecture critic, loop 1 (2026-10-28) (should-fix); NFR-010: a requirement changes only by an ADR | n: a citation                                                                                                 | applied 2026-10-28 (critic loop 1; corrects T-137: cites ADR 0023, the record of your HC-Q18 (4) answer)                                                                                                     |
  | T-179 | naming suggestions, in-code convention, rule 3, the citation (`docs/reference/suggestions/naming.md:317`)                                                                                                                                                    | "(ADR 0018 point 5)" (T-143)                                                                                                                                   | "(ADR 0023)"                                                                                                                                                                                                                     | ADR 0023 and INBOX HC-Q18 (4) (the owner, 2026-10-28: "Every content id"; ADR 0018 point 5 covers Legend ids only); architecture critic, loop 1 (2026-10-28) (should-fix)                                                | n: a citation                                                                                                 | applied 2026-10-28 (critic loop 1; corrects T-143: cites ADR 0023, the record of your HC-Q18 (4) answer)                                                                                                     |
  | T-180 | 04 §1 table, `Legend` row, Status (`docs/architecture/04-entity-architecture.md:78`)                                                                                                                                                                         | `flying` **post-MVP**                                                                                                                                          | `harbinger` **post-MVP**                                                                                                                                                                                                         | DEC-59 (the owner, 2026-10-28: "Use the id harbinger"; INBOX HC-F2 named these words)                                                                                                                                    | n: one id                                                                                                     | approved 2026-10-28 (your Harbinger id answer, INBOX HC-F2); applied with the content rename                                                                                                                 |
  | T-181 | 13 §3 screens table, `CharacterSelectScreen` row, Screen and Reads (`docs/architecture/13-game-interface.md:138`)                                                                                                                                            | two steps; reads team, allies, selection, countdown                                                                                                            | adds the locked view after LOCK IN (DEC-60) and View Details over both steps (DEC-103, DEC-109); reads the lock                                                                                                                  | DEC-60 (`fb3b8cd`); DEC-103, DEC-109 (`c7052fc`, `f6b1b5c`); factual (`matchSetupSlice` holds `isLockedIn`)                                                                                                              | n: new states of the existing screen                                                                          | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-182 | 13 §6.1 sketch, `INPUT_ACTIONS` (`docs/architecture/13-game-interface.md:299`)                                                                                                                                                                               | (no `view-details`)                                                                                                                                            | the `view-details` action                                                                                                                                                                                                        | DEC-103 (the owner, 2026-10-29: "V view details"; `d7b7b15`)                                                                                                                                                             | n: one action id (13 §9, "A player action")                                                                   | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-183 | 13 §6.1 actions table, new row after the `camera-zoom-in/out`, `toggle-minimap`, `pause-menu` row (`docs/architecture/13-game-interface.md:349`)                                                                                                             | (no row)                                                                                                                                                       | `view-details`: V, client-only, read in `ui/` by the prompt                                                                                                                                                                      | DEC-103 (`d7b7b15`, `c7052fc`)                                                                                                                                                                                           | n: a client-only action, like `pause-menu`                                                                    | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-184 | 13 §6.4, the selection prompts sentence (`docs/architecture/13-game-interface.md:421`)                                                                                                                                                                       | the alternate layout's View Details shows `gadget-2` (T-28, T-167)                                                                                             | View Details has its own `view-details` action (V) on both class layouts and the Legend step; Back keeps `pause-menu`; only a `pause-menu` key or mouse button works while it is open, and its release does not step the history | DEC-103 (V replaces HC-F7's reused C); DEC-109 (the alternate layout); DEC-65 (only the Back key); DEC-112 (the owner, 2026-10-30: "guard it, please"; `b1fe73e`); INBOX HC-F7 ("Keep the reused keys", for Back)        | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-185 | reference 14 §2, item 2, the countdown (`docs/reference/game-design/14-interface-and-screen-flow.md:50`)                                                                                                                                                     | not selected a character at 0: cancelled, home                                                                                                                 | always 60 s; LOCK IN locks the pick and shows a locked view; not locked in at 0: cancelled, home, with a popup                                                                                                                   | DEC-60 (the owner, 2026-10-28: "The countdown is always 60 seconds"); DEC-102 (2026-10-29: "returned to the home screen with a themed popup")                                                                            | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-186 | reference 14 §5, "Rosters are data" (`docs/reference/game-design/14-interface-and-screen-flow.md:98`)                                                                                                                                                        | built from content when the setup is created                                                                                                                   | adds: LOCK IN fills each bot's Legend, and the enemy's tenth bot copies the player's pick                                                                                                                                        | DEC-61 (the owner, 2026-10-28: "Locking in fills in the remaining bots"); DEC-102; built in `4f6d69f`                                                                                                                    | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-187 | reference 14 §5, "Cancel-on-timeout" (`docs/reference/game-design/14-interface-and-screen-flow.md:99`)                                                                                                                                                       | a transition with a reason                                                                                                                                     | adds: before LOCK IN, with or without a class; the home screen's popup                                                                                                                                                           | DEC-102 (the owner, 2026-10-29); built in `4f6d69f`, `0044828`                                                                                                                                                           | n: the owner's decision                                                                                       | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-188 | reference 09, default bindings table, new row after "Fury dash direction" (`docs/reference/game-design/09-controls.md:39`)                                                                                                                                   | (no row)                                                                                                                                                       | View Details: V, `view-details`                                                                                                                                                                                                  | DEC-103 (`d7b7b15`); 17 R21 (its docs step: the controls table)                                                                                                                                                          | n: one binding the owner chose                                                                                | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-189 | UI enhancements plan §3.1, UE-03, What changes and Component(s) (`docs/plan/ui-enhancements-plan.md:107`)                                                                                                                                                    | the module rules of `GradientLayer` and `ParticlesLayer`                                                                                                       | also removes View Details' interim reading of the setting (`data-reduce-motion` on its own root)                                                                                                                                 | factual: `c7052fc`, `6064f10` (the code names UE-03 as its replacement)                                                                                                                                                  | n: the plan names one more file                                                                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-190 | UI enhancements plan §3.2, UE-06, What changes, Component(s) and Parameters (`docs/plan/ui-enhancements-plan.md:115`)                                                                                                                                        | a flare on the picked Legend card (`LegendSelectCard`): its glow                                                                                               | a flare around the locked Legend in the locked view (`LockedSelectStep`), which has no card; `Recommendation:` a glow in the Legend's accent                                                                                     | DEC-60, DEC-100 (UE-06 plays on the locked view); factual: the locked view has no card (`fb3b8cd`)                                                                                                                       | n: the same flare on the view that replaced the card                                                          | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-191 | 02 §6, the planned public surface, `loadDisplayContent()` (`docs/architecture/02-code-structure.md:172`)                                                                                                                                                     | display data and the map features' display names                                                                                                               | adds the bot roster, setup data the session builds the rosters from                                                                                                                                                              | factual: `loadDisplayContent()` and `contentSlice` carry the bot roster (`4f1d2b5`, `4f6d69f`); DEC-61, DEC-102; architecture critic, batch 2 loop 1 (nit)                                                               | n: one more content family through the same validated loader                                                  | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-192 | 13 §9 recipe table, new row after "A screen" (`docs/architecture/13-game-interface.md:498`)                                                                                                                                                                  | (no row; a screen is a `MenuRoute` or a `SessionPhase`)                                                                                                        | a row "A view over a selection step": the files, the hook that holds its open state, the key filter                                                                                                                              | DEC-110 (the owner, 2026-10-30: "sure"; signs off the pattern, INBOX HC-B2); built in `c7052fc`, `f6b1b5c`                                                                                                               | y: adds a third kind of screen to the recipe the owner signed off                                             | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-193 | 13 §8, first bullet (`docs/architecture/13-game-interface.md:462`)                                                                                                                                                                                           | no DOM in any client test                                                                                                                                      | adds: a file that needs a page opts in to happy-dom, one file at a time                                                                                                                                                          | DEC-111 (the owner, 2026-10-30: "sure as long as it doesn't negatively impact performance"; `8d33344`, `1662eb8`)                                                                                                        | n: the owner's decision                                                                                       | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-194 | requirements 05, ES-02 (the testing pyramid), the Client row, "How" (`docs/requirements/05-engineering-standards.md:56`)                                                                                                                                     | Node, no DOM                                                                                                                                                   | Node, no DOM unless a file opts in to happy-dom                                                                                                                                                                                  | DEC-111 (the owner, 2026-10-30); `8d33344`                                                                                                                                                                               | n: the owner's decision                                                                                       | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-195 | 13 §6.1 sketch, `INPUT_ACTIONS` (`docs/architecture/13-game-interface.md:301`)                                                                                                                                                                               | (no `toggle-developer-camera`)                                                                                                                                 | the `toggle-developer-camera` action                                                                                                                                                                                             | DEC-105 (the owner, 2026-10-29: "Cmd/Ctrl+Shift+F3 (Recommended)"; `e84c8aa`)                                                                                                                                            | n: one action id (13 §9, "A player action")                                                                   | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-196 | 13 §6.1 actions table, new row after the `toggle-developer-menu`, `toggle-perf-overlay` row (`docs/architecture/13-game-interface.md:350`)                                                                                                                   | (no row)                                                                                                                                                       | `toggle-developer-camera`: Cmd+Shift+F3 and Ctrl+Shift+F3 (own platform first), client-only one-shot, in every build                                                                                                             | DEC-105 (`e84c8aa`); DEC-117 and DEC-118 (the owner, 2026-10-30); amends DEC-66 (a hotkey, not only `?dev=1`)                                                                                                            | n: one binding the owner chose                                                                                | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-197 | 13 §6.1 sketch, `InputChord`, the keyboard chord (`docs/architecture/13-game-interface.md:304`)                                                                                                                                                              | `modifiers?: readonly string[]`                                                                                                                                | `ChordModifier` (`Alt`, `Control`, `Meta`, `Shift`)                                                                                                                                                                              | DEC-105; factual: `bridge/Binding.types.ts` (`e84c8aa`)                                                                                                                                                                  | n: the sketch names the built type                                                                            | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-198 | 13 §6.2, the `BindingResolver` sentence (`docs/architecture/13-game-interface.md:380`)                                                                                                                                                                       | `chordKey` with `device` and `code` only                                                                                                                       | adds the modifiers, sorted, to the key                                                                                                                                                                                           | DEC-105; factual: `bridge/chordKey.ts` (`e84c8aa`)                                                                                                                                                                       | n: the key format the build uses                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-199 | 06 §10 interim table, "Free view and interior" row, Today (`docs/architecture/06-map-and-minimap.md:423`)                                                                                                                                                    | drag pan, wheel zoom and the overview only with the developer flag `?dev=1`                                                                                    | shown or hidden by Cmd/Ctrl+Shift+F3 in any build; `?dev=1` starts a match with them shown                                                                                                                                       | DEC-105 (`e84c8aa`); amends DEC-66                                                                                                                                                                                       | n: the owner's decision                                                                                       | redrafted to the build and applied 2026-11-02 in `6a00e25` (DEC-143); the applied text is in 06 §10                                                                                                          |
  | T-200 | 09 §3, `InputChord`, the keyboard chord (`docs/architecture/09-hardware-abstraction.md:134`)                                                                                                                                                                 | `modifiers?: readonly string[]`                                                                                                                                | `modifiers?: readonly ChordModifier[]`                                                                                                                                                                                           | DEC-105; factual: `bridge/Binding.types.ts` (`e84c8aa`)                                                                                                                                                                  | n: the sketch names the built type                                                                            | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-201 | 08 §2 sketch, `LoopTarget` (`docs/architecture/08-game-engine.md:64`)                                                                                                                                                                                        | `tick` and `render` only                                                                                                                                       | adds `crashed(error)`: the loop destroys itself and hands the error to the target                                                                                                                                                | DEC-106 (the owner, 2026-10-29: "Menu + message."); `cca838d`                                                                                                                                                            | n: how the build stops a crashed loop                                                                         | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-202 | 13 §10, the `character-select` status bullet, the failure sentences (`docs/architecture/13-game-interface.md:598`)                                                                                                                                           | nothing catches a `Simulation.step()` exception; no repro payload is logged; the reasons are `cancelled`, `match-failed`, `load-failed`                        | a loop crash ends the match, is reported at once (`ErrorReporter`) and returns to `menu` with `match-crashed` and the crash popup; a screen crash takes the same flow (ADR 0025, built in step 12)                               | DEC-106 (`cca838d`); DEC-115, DEC-116, DEC-124 (ADR 0025, built in `531cd90`, `6db5713`, `226e2c6`); DEC-154 (the redraft)                                                                                               | n: the interim-state bullet follows the build                                                                 | applied 2026-11-02 (owner approved, HC-T1; DEC-142); redrafted first to the built step 12 (DEC-154)                                                                                                          |
  | T-203 | phase 6 plan, sprint 6.4, "Error boundaries and loop safety" (`docs/plan/phase-6-hardening-balance-and-release.md:165`)                                                                                                                                      | "moves the session to `results` with a diagnostic"; test: the throw "routes to the boundary" and shows "copy repro"                                            | "ends the match, returning the player to the menu with the crash popup", which saves the report; test: the loop catches the throw and the popup shows                                                                            | DEC-106 (the owner, 2026-10-29: "Menu + message."); built in `cca838d` for the loop; DEC-124 (ADR 0025 §5: a loop crash never reaches a React boundary)                                                                  | n: the owner's decision                                                                                       | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-204 | 05 §15, the kit sentence (`docs/architecture/05-abilities-weapons-and-loadouts.md:923`)                                                                                                                                                                      | client-side asset ids until ability content exists                                                                                                             | adds: a live match shows only the art that fits the picked Legend; every other frame stays empty                                                                                                                                 | DEC-101, DEC-114 (the owner, 2026-10-30: "bring back the art only where it fits ... for other areas, keep empty"); `80a9689`, `1f5cb75`                                                                                  | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-205 | 04 §5, the `loadDisplayContent()` sentence (`docs/architecture/04-entity-architecture.md:222`)                                                                                                                                                               | validates the display-only families (Legends and Legend specs)                                                                                                 | also the locked classes and the bot roster (setup data, not an entity family)                                                                                                                                                    | factual: `loadDisplayContent.ts` (`4f1d2b5`, `4f6d69f`); with T-191 (02 §6)                                                                                                                                              | n: the sentence lists what the loader validates                                                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-206 | 13 §2 sketch, `SessionController` deps (`docs/architecture/13-game-interface.md:94`)                                                                                                                                                                         | no `createRng`, no `createRosterRng`                                                                                                                           | adds the two random-stream factories the session takes (the sketch lists a part of the deps)                                                                                                                                     | factual: `SessionController.types.ts` (`519cdab`, `e7f7cf4`); DEC-61                                                                                                                                                     | n: the sketch names two more injected factories                                                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-207 | 13 §3, after the HUD table (`docs/architecture/13-game-interface.md:154`)                                                                                                                                                                                    | a throw inside the match routes to `results` with a diagnostic                                                                                                 | one `ErrorBoundary` (the one class component) in `App`, keyed by phase and route; a crash returns to the menu with the crash popup; the loop catches a tick or frame throw                                                       | DEC-106 (the owner, 2026-10-29: "Menu + message."); DEC-115 (the owner, 2026-10-30: "Allow one ErrorBoundary"); DEC-124 (ADR 0025 §5, accepted)                                                                          | n: the owner's decisions                                                                                      | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-208 | apps/client/AGENTS.md, code rules, "Function components only." (`apps/client/AGENTS.md:42`)                                                                                                                                                                  | "Function components only."                                                                                                                                    | "Function components only, except the one `ErrorBoundary` class (ADR 0025)."                                                                                                                                                     | DEC-115 (the owner, 2026-10-30: "Allow one ErrorBoundary (Recommended)"); React error boundaries must be classes                                                                                                         | n: one recorded exception                                                                                     | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-209 | 13 §6.2, the paragraph "Two inputs are not read by `Match`", and a new paragraph after it (`docs/architecture/13-game-interface.md:383`)                                                                                                                     | "Two inputs are not read by `Match`": the prompts and the pause key                                                                                            | "Three": adds the one-shot actions, run by `MatchHost`; a chord with modifiers is a one-shot press, matched on the key press with exact modifiers, never held                                                                    | DEC-117 (the owner, 2026-10-30: "Adopt it (Recommended)"; the home of the client-only one-shot actions was delegated to the orchestrator)                                                                                | y: names a third input path and a rule for chords with modifiers; the owner adopted the rule                  | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-210 | 13 §6.2 sketch, the comment on `clientActions` (`docs/architecture/13-game-interface.md:370`)                                                                                                                                                                | "handled by Match, except `pause-menu` (read in `ui/`, below)"                                                                                                 | also except the one-shot actions, run by `MatchHost`                                                                                                                                                                             | DEC-117 (the owner, 2026-10-30)                                                                                                                                                                                          | n: follows T-209                                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-211 | 13 §9 recipe table, the "A player action" row, Plus cell (`docs/architecture/13-game-interface.md:502`)                                                                                                                                                      | "or a `clientActions` case"                                                                                                                                    | gains "or one entry in `MatchHost`'s one-shot table"                                                                                                                                                                             | DEC-117 (the owner, 2026-10-30)                                                                                                                                                                                          | n: follows T-209                                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-212 | 17 R21 "Add a keybinding action", Files (`docs/architecture/17-extension-recipes.md:428`)                                                                                                                                                                    | "(or a `clientActions` case for a client-only action)"                                                                                                         | names the one-shot table of `MatchHost` as the other home of a client-only action                                                                                                                                                | DEC-117 (the owner, 2026-10-30)                                                                                                                                                                                          | n: follows T-209                                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-213 | root AGENTS.md, the opening paragraph, "no server" (`AGENTS.md:9`)                                                                                                                                                                                           | "single player vs. AI bots, no server"                                                                                                                         | "no game server (the dev and preview servers take error reports, ADR 0025)"                                                                                                                                                      | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted); the clause is the one ADR 0025 §1 gives                                                                                               | y: the root rule gains the exception the accepted ADR makes                                                   | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-214 | CONTRIBUTING.md §5, "Function components and hooks only." (`CONTRIBUTING.md:91`)                                                                                                                                                                             | "Function components and hooks only."                                                                                                                          | gains "except the one `ErrorBoundary` class (ADR 0025)", as T-208                                                                                                                                                                | DEC-115; DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted)                                                                                                                               | n: one recorded exception (as T-208)                                                                          | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-215 | 13 §7, the "React rules" bullet (`docs/architecture/13-game-interface.md:445`)                                                                                                                                                                               | "function components only"                                                                                                                                     | gains "except the one `ErrorBoundary` class (§3, ADR 0025)", as T-208; the bullet is rewrapped                                                                                                                                   | DEC-115; DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted)                                                                                                                               | n: one recorded exception (as T-208)                                                                          | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-216 | 13 §2 transition table, `match` row, the trigger cell (`docs/architecture/13-game-interface.md:111`)                                                                                                                                                         | "`match-ended { result }` from `Simulation.on`, a `Simulation.step()` exception, `forfeit` / `leave-match`" (the exception on the `results` side)              | the crash moves to the `menu` side: "`forfeit` / `leave-match`, a crash (a tick, a frame or the screen throws)"                                                                                                                  | DEC-106 (the owner, 2026-10-29: "Menu + message."); DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted); built for the loop in `cca838d`                                                   | n: the owner's decision; the cell no longer reads as a crash going to `results`                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-217 | requirements 05, ES-06 Reliability, the requirement (`docs/requirements/05-engineering-standards.md:131`)                                                                                                                                                    | "a crash inside the match shows a recoverable results/error screen and dumps the replay"                                                                       | "returns to the menu with the crash popup and saves an error report that holds the replay"; the bullet is rewrapped                                                                                                              | DEC-106; DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (the ADR NFR-010 asks for, which names ES-06)                                                                                 | y: a requirement changes (the owner's decision)                                                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-218 | MVP requirements, NFR-016, the requirement and its acceptance (`docs/requirements/06-mvp-requirements.md:269`)                                                                                                                                               | "a crash inside the match shows a recoverable results/error screen and dumps the replay"; acceptance: "renders the error screen with a \"copy replay\" action" | the menu with the crash popup and a saved report that holds the replay; acceptance: the popup, and the report it saves or offers to copy                                                                                         | DEC-106; DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted); follows T-217 (NFR-016 restates ES-06)                                                                                       | y: a requirement changes (the owner's decision)                                                               | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-219 | 15 §4, a new paragraph after the sinks sketch (`docs/architecture/15-diagnostics-and-runtime-testing.md:215`)                                                                                                                                                | (no reporter; the sinks are `ConsoleSink`, `RingBufferSink`, `OverlaySink`)                                                                                    | names `ErrorReporter` (a `LogSink`), the `ReportWriter` port and its adapters, and `logs/errors/`                                                                                                                                | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§3, §6)                                                                                                                               | n: names the reporter and the writer the accepted ADR adds beside the sinks                                   | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-220 | 15 §5, "In the browser the record reaches" (`docs/architecture/15-diagnostics-and-runtime-testing.md:229`)                                                                                                                                                   | `RingBufferSink` and `OverlaySink`                                                                                                                             | also `ErrorReporter`, which saves the violation as a report without a note                                                                                                                                                       | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§6: runtime-check failures are silent errors, DEC-106)                                                                                | n: follows T-219                                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-221 | 15 §13, a new paragraph at the end of the status (`docs/architecture/15-diagnostics-and-runtime-testing.md:489`)                                                                                                                                             | (no word on the reports)                                                                                                                                       | the reports are built (build-plan step 12): core, the writer, the popup                                                                                                                                                          | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§8); built in `531cd90`, `6db5713`, `226e2c6`; DEC-154 (the redraft)                                                                  | n: a status sentence                                                                                          | applied 2026-11-02 (owner approved, HC-T1; DEC-142); redrafted first to the built step 12 (DEC-154)                                                                                                          |
  | T-222 | 02 §3 tree, new line after `data/resources/` (`docs/architecture/02-code-structure.md:98`)                                                                                                                                                                   | (no `data/logging/` line)                                                                                                                                      | `data/logging/`: the sinks, `ErrorReporter`, the `ReportWriter` port and adapters                                                                                                                                                | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§3, "Where": 02 §3 gains a `data/logging/` row)                                                                                       | n: names a folder the code already has and what the ADR adds to it                                            | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-223 | 02 §3 folder table, new row after `data/resources/` (`docs/architecture/02-code-structure.md:119`)                                                                                                                                                           | (no `data/logging/` row)                                                                                                                                       | a `data/logging/` row: the sinks and the error reports                                                                                                                                                                           | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§3)                                                                                                                                   | n: follows T-222                                                                                              | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-224 | 02 §3, a new paragraph after the folder table (`docs/architecture/02-code-structure.md:121`)                                                                                                                                                                 | (no plugin)                                                                                                                                                    | names `errorReportsPlugin.ts` beside `vite.config.ts`, dev and preview servers only                                                                                                                                              | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§1)                                                                                                                                   | n: names the one file outside `src/` that the ADR adds                                                        | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-225 | 03 §12, the first status bullet (`docs/architecture/03-game-model.md:414`)                                                                                                                                                                                   | "No `exportReplay()` or `dispose()` yet."                                                                                                                      | `exportReplay()` and `recentContext()` exist; no `dispose()` yet                                                                                                                                                                 | DEC-124 (the owner, 2026-10-30: "sure. accept both. continue"; ADR 0025 accepted) (§4, §8 item 1)                                                                                                                        | n: a status sentence; true only once step 12's core part lands                                                | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |
  | T-226 | 14 §13 recipe table, row "A field or a settings group", Files and Plus cells (`docs/architecture/14-persistence-and-resources.md:507`)                                                                                                                       | "bump `schemaVersion`, extend `upgrade<Name>Dto` and the mappers" for any field                                                                                | bump only for a field old saves cannot satisfy (required, renamed or retyped); an optional field needs no bump                                                                                                                   | DEC-125 (the owner, 2026-10-30: "sure. accept both. continue"; INBOX HC-B4 option 1)                                                                                                                                     | y: the recipe rule changes (the owner adopted it)                                                             | applied 2026-11-02 (owner approved, HC-T1; DEC-142)                                                                                                                                                          |

- [x] **HC-B1 — Better than the design, or new, for sign-off (`feat/hud-and-character-select`; asked
      after the pre-PR critic).** Reconciled on 2026-10-24 with the branch's deviation table (the DV
      rows in `docs/changelog/pr-feat-hud-and-character-select.md`) and with the pre-PR critic's first run, whose ids (BD
      better than the design, NF new feature) come first where both name an item. **Asked here:**
      BD1, `loadDisplayContent()` replaces `loadDefaultContent()` as the client's display source, a
      new public core export that validates the Legends and the Legend specs; Legends are then
      validated in two places, so DEC-22's "runs once" wording gets an appended note if you approve
      (the log is never rewritten); text: HC-T1 T-09, T-42, T-51, T-55. BD2, the asset manifest
      split into one file per asset group, still one `ASSET_MANIFEST` with tests for the joining and
      the hashes (DV-131; T-35, T-43, T-44, T-48). NF2, the `ResourceController` surface, which
      differs from 14 §11's sketch: `urls`, `isLoaded` and `progress`, the `ui-image` and `font`
      asset types (DV-39 images the DOM shows reach React as URLs through the store; DV-40 a `font`
      type and `FontLoader` for Cinzel, DEC-51), seven asset groups with layout-only art and the
      Figma plates in their own groups (DV-46), entries with a 2x file and per-use renditions and
      the pixel density fixed per session (DV-42, DV-122), an injected warning callback, and no
      `get` or `AssetCache` yet; a failed asset is warned about, not raised as a typed error
      (architecture 14 §14; T-30 to T-34). NF3, `game/content/` as the client's presentation layer:
      the code fix that keeps it inside its layer is done (`main.tsx` passes the asset ids in), so
      you sign only its 02 §3 row (T-89). NF5, a second, ui-only path that matches the current bindings for screen prompts and
      the pause key, because no `Match` exists outside the match (T-90). DV-01, the match world
      prepared in `match-loading` and the `Match` built from it when the viewport attaches,
      `attachViewport` returning its detach (a refinement of 13 §2's sketch under DEC-50; T-07,
      T-08). DV-22 and DV-23, new bridge messages (`structure-state`, `asset-urls`, `credits`), the
      first definition of `CapturePointSnapshot`, and an `assetsSlice`. DV-55 and DV-56, the
      selection screens as one 1920 × 1080 artboard scaled as a whole and the HUD sized by its own
      unit, both with a text floor. DV-93, the structure strip, objective tracker and crystal.
      **Asked in another item**, listed so that nothing is missed: NF1, the weapon-level bar and the
      ultimate's pips, which show "no data" until OQ-63 and OQ-64 give them a rule (DV-19; HC-Q2);
      NF4, the alternate layout's previous and next arrows, View Details confirming the shown class
      and answering your `gadget-2` key, provisional defaults until you answer (DV-37, DV-70, DV-71;
      HC-Q5, HC-F7); DV-65 (the arrow keys move focus and pick, HC-F1); DV-69 (Legend tiles bordered
      by the Legend's accent, HC-F3); DV-79 and DV-82 (one- and two-Legend layouts and the states
      your frames do not draw, HC-C1); DV-104 (the new reference doc 15, HC-T1). **New since the
      table, for the record:** the bar fades are colour functions over tokens kept in
      `styles/global.css` (relative colour for health and aether, `color-mix` for the cream bars;
      OD-25), so the modules still name tokens only; the minimap ring is written once in `bridge/`
      and passed into the canvas view (OD-13). DV-132 to DV-136 are your own directions of
      2026-10-17 (DEC-49, DEC-54, DEC-55), listed for the record and not asked again. Approve each,
      or say what to change. **Since the `/pr-review` of 2026-10-27, this item is a merge
      precondition** (pr-docs-process-09): ADR 0010 and the pull request template expect
      better-than-design items to be signed off and folded into the docs within the pull request.
      Sign it before the merge, or defer it explicitly; the pull request's description then says so.
  - Your answer (chat, 2026-10-28): "Approve all" (D3). Applied the same day: the HC-T1 rows whose
    only open basis was HC-B1 (`e28854b`; HC-T1 lists them) and DEC-22's appended note (BD1: the
    Legends are validated by both loaders). Where an item's text also carries another open item, its
    row waits in HC-T1: NF2's asset groups (T-31, HC-Q7 (2)), NF5's paragraph (T-90, HC-F7), DV-55
    and DV-56's scaling bullet (T-29, HC-Q14) and DV-93's HUD rows (T-23, HC-Q2).
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [x] **HC-B2 — Better than the design, for sign-off: a view that opens over a selection step
      (`feat/hud-and-character-select`, batch 2; the architecture critic's loop 1, 2026-10-30).**
      The game-interface architecture (`docs/architecture/13-game-interface.md`, §9, "Recipe: a
      screen, a HUD element, an action") offers two kinds of screen: "a `MenuRoute` literal or a
      `SessionPhase`". View Details (DEC-103) is neither: it opens over the class step or the
      Legend step inside the one `character-select` phase. The branch builds it as a third
      pattern, which the critic rates better than the design: the step keeps it open or closed in
      its own state (`useViewDetails`); while it is open, one filter that runs before every other
      listener of the page (`useModalKeyFilter`) stops every key and every bound mouse button, and
      only a `pause-menu` key or button (Escape by default) closes it (DEC-65); and it stays
      mounted and `inert` while closed, so it can shrink and fade out (DEC-65). The recipe table
      has no row for it. Sign off the pattern, and name it: its files end in `Screen` today
      (`ViewDetailsScreen`, `ClassDetailsScreen`); `Overlay` is the other choice (the pause menu is
      `PauseOverlay`). Once you sign, a recipe row for it joins that table as an HC-T1 row, for your
      approval of its text. **Recommendation:** none on the name; your call.
  - Answered 2026-10-30 (in chat): "sure" (DEC-110). No name given, so the files keep `Screen`
    (full-screen layouts, as `ui/screens/` holds). The recipe row for 13 §9 is pending in HC-T1.
- [x] **HC-B3 — Better than the design, for sign-off: a key chord with modifiers is a one-shot
      press (`feat/hud-plan-b3a`; the architecture critic's loop 1, 2026-10-30).** The
      game-interface architecture (`docs/architecture/13-game-interface.md`, §6.2, "`InputMapper`")
      reads input one way: `Match.tick()` polls the devices and `resolve` turns the held keys into
      actions each tick. The branch adds `toggle-developer-camera`, whose chord is Ctrl+Shift+F3.
      The snapshot the tick reads carries key codes only, with no modifiers, so the build matches a
      chord with modifiers on the key press, with exactly the chord's modifiers, and never as held
      input (`InputMapper.isActionKey`, `bridge/chordKey.ts`). The critic rates that better than the
      design, which says nothing about it. Should the rule go into §6.1 and §6.2?
  - Answered 2026-10-30 (in chat): "Adopt it (Recommended)" (DEC-117). The wording for §6.1, §6.2
    and §9 of that architecture and for the extension recipes' R21 is pending in HC-T1 (T-196, T-209
    to T-212).
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [x] **HC-B4 — Better than the design, for sign-off: an optional field that old saves lack needs
      no new save version (`feat/hud-plan-b3a`; the architecture critic's loop 1, item m2,
      2026-10-30).** The persistence architecture
      (`docs/architecture/14-persistence-and-resources.md`, §13, recipe row "A field or a settings
      group") says: "bump `schemaVersion`, extend `upgrade<Name>Dto` and the mappers". The branch
      added the optional `modifiers` list to a stored key chord (DEC-105) and kept the settings
      record at version 1: a save made before the change has no `modifiers` and still reads as it
      is, so a version 2 would only add an upgrade step that copies the record unchanged.
      `Recommendation:` adopt the rule "bump `schemaVersion` for a field old saves cannot satisfy
      (required, renamed or retyped); an optional field they simply lack needs no bump", worded into
      that recipe row as an HC-T1 row once you agree. If you keep the recipe as written, the
      settings record moves to version 2 with a pass-through upgrade and a test at version 1, in
      this lane.
  - Answered 2026-10-30 (in chat): "sure. accept both. continue", to option 1 (DEC-125): a field
    old saves cannot satisfy (required, renamed or retyped) bumps `schemaVersion` with an upgrade
    step; an optional field they simply lack needs no bump. The settings record stays at version
    1, and `dto/SettingsDto.ts` cites DEC-125. The recipe row's wording waits in HC-T1 (T-226).
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [ ] **HC-C1 — The differences from your Figma, for review (asked after the pre-PR critic).** Every
      place the build differs from your frames on purpose is registered in
      `docs/reference/game-design/15-figma-frames-and-creative-decisions.md` (DEC-53), so the visual
      audit does not flag it. Rows are `forced`, `fill-in`, `approximation`, `normalised`,
      `conflict`, `creative` (none on this branch) or, new, `floor`: a rendering difference between
      Chrome and Figma that no code value can reach, listed with its numbers. Review CD-01 to CD-38:
      keep, change or reject each. CD-12 and CD-20 are withdrawn. In particular: (1) **CD-25:** no
      render outside your frame reproduces the level number's grain, so the "42" grain is drawn by
      an SVG noise filter. Please sign off CD-25 and its mask on the level number (80, 807, 72 ×
      63): the visual audit applies that mask only after you sign, and until then reports the "42"
      unmasked (10.98 % of its pixels over the threshold; its ink box and colour are exact). A
      closer option is offered in HC-S4. (2) **CD-26 and your 58:271:** since you edited the frame
      (between 2026-10-17 and 2026-10-18), its card title 55:257 reads "Oracle", but the panel
      subtitle 57:35 ("Cantor · Support") and the description 56:35 ("… The Cantor bends the Aether
      …") still say Cantor. The audit follows your current frame and masks the panel subtitle,
      because the role line is built from the shipped title. Should those two read Oracle? Then the
      audit's 56:35 override and the 57:35 mask go. CD-26 also includes one copy edit the recorder
      made as a consequence of the Oracle rename, not stated by you: the shipped description reads
      "The Oracle bends…". (3) **CD-28:** your slot meanings of 2026-10-18 (red fill = on cooldown,
      gold glow = ready); the default to confirm is that the red fill shrinks towards the bottom as
      the cooldown runs. (4) **Floors, CD-29 to CD-35**, with every number in reference 15 §4: 50
      text regions (OD-18); 11 glow regions after the measured blur (OD-27); 7 thin-stem text
      regions; the three objective letters, up to a pixel low; the two small Legends-strip names; 9
      hairline strokes; and 35 containers that differ only by the text they hold. One region is not
      a floor: Select Class's label glow (p95 7.81, above the glow floor's 5.5 bound) is listed as
      an open residual; accept it as it is, or ask for a fix. Every other region of your four frames
      has a ruling. (5) **CD-36:** a panel title too wide for its panel (three of today's titles,
      measured in reference 15) shrinks to fit, never below 64 px. (6) **CD-37:** the battle axe now carries the
      Noise grain you added after 2026-10-19, taken from your own frame's pixels; a later edit to
      62:241 needs a new extraction. (7) **CD-38:** a Magus player's weapon panel shows the staff
      art, centred at its native size in the weapon art's box (OD-37); your HUD frame draws only
      one class's weapon, so there is no original to keep live. Keep it, or say if the panel should
      stay empty. CD-21 is resolved by your answer to HC-Q13 (DEC-55), and CD-27
      records your direction on the effects renderers (DEC-54). The agents' scratch nodes 140:2 and
      140:3 on page 96:2 join the others there for you to delete with the page. On 2026-10-25,
      having viewed the live host on 2026-10-24, you said: "if the pixel match is looking at what
      i already saw in the live hosted preview, then i think the output is good enough for the
      MVP. i have some functional UI/UX improvements i would like to make but they can wait for
      sprint 3" (OD-39). You then looked at the live host on the current head and confirmed it
      (OD-39a): the axe re-export (CD-37) is "fine as is", and the measured glow is fine for the
      MVP. At your "sure, check it", the Legend title centring was checked: the title is centred,
      and its ink box matches your 58:271 on all four sides. CD-25's mask, CD-30 and CD-38 go to
      Sprint 3 with your UI/UX list (HC-U1). The rows still wait for your keep, change or reject;
      tick this item when you have reviewed them.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep every row"; and, with your
    Sprint 3 list: "Not sure what CD-25, CD-30 and CD-38 are." Every row is kept. Those three are
    explained under HC-U1, where they travel to Sprint 3; CD-38 also follows the weapon-panel
    question in HC-F6. Note: the kept CD-28 has the red cooldown fill shrinking towards the bottom;
    your Sprint 3 note 2 (HC-U1) asks for a fill that rises from the bottom and turns gold when
    ready, so that change is on your Sprint 3 list. **Open:** CD-25's mask on the level number,
    which the visual audit applies only once you sign it now that it is explained.
  - New rows, 2026-10-30 (batch 2): the Figma register
    (`docs/reference/game-design/15-figma-frames-and-creative-decisions.md`) gains CD-39 to CD-46:
    the Legend panel's four rows and its narrower header box; View Details (your frame "View Details
    Example", 145:2, now in the register's frame table): smaller icons, the Legends strip at its own
    size and flat dividers, no row descriptions (content has none yet), and the Legend version your
    frame does not draw; the V View Details prompts and their places; the alternate layout's Select
    Class button at the main layout's place; the locked view; the timeout popup. CD-09 and CD-10 gain
    dated notes: View Details' key is V, and on the alternate layout it no longer chooses the class
    (DEC-109). Each place or size the agents chose is marked as a recommendation. Keep, change or
    reject them as the other rows; nothing new to answer unless you want a row changed.
  - Notes, 2026-10-30 (the architecture critic's loop 1 on batch 2): two of those rows rest on the
    recorder's reading of your words, now marked so in the register. CD-42, a Legend's View
    Details, shows no rating bars: your DEC-103 says "no legends in the corner", which drops the
    Legends strip only; the bars are left out because your frame "View Details Example" draws none
    for a class (`Recommendation:`). CD-45, the locked view, shows the locked Legend's panel on the
    left, where your DEC-60 says "the details of the class still shown on the left"
    (`Recommendation:`). Keep, change or reject them with the other rows.
  - New rows, 2026-11-20 (`feat/match-start-countdown`, DEC-278, DEC-282): CD-48 (UE-01, the
    countdown's urgency on the character select and the match-start overlay) and CD-49 (the
    match-start overlay itself, which no frame draws). As you asked (DEC-282 (8)), the shots come
    to you on the "Countdown PR Calls" page before the pull request opens: the character select at
    9 s with UE-01 on, the Figma-unchanged scenes, and the overlay at 10 s, at 5 s and the Duel's
    START; the plan's rule-7 performance check is recorded in `docs/plan/PROGRESS.md` and the
    pull request. CD-48's 1.08, 1.12 and 0.30 and CD-49's veil and size are recommendations: keep,
    change or reject them with the other rows.
  - Answered, 2026-11-20 (DEC-299, Owner Calls page): you kept CD-48's 1.08, 1.12 and 0.30. CD-49's
    glow now grows with the numeral, whose font size is 216 px, your "slightly smaller" read as
    10 % below 240 (a recommendation); the new overlay shots are on the "Countdown PR Calls" page. CD-49's
    veil tint stays a recommendation: keep, change or reject it with the other rows.
- [ ] **HC-Q1 — The Legends (DEC-49), still open after your answer of 2026-10-17** (the answered
      part is in Done). (1) Do the game doc's Magus focuses carry over to the new Legends
      (reference 01's Necromancer "debuff focus", Druid's buffs, Mage's self focus), and what role
      labels do Catalyst and Necromancer get (Oracle's is "Support", from the Figma's Cantor)?
      (OQ-69) (2) Descriptions and detail rows (Signature, Specialty, Ultimate) for Catalyst and
      Necromancer: is Aetheric Recall every Magus Legend's signature? (3) The Damage, Support and
      Control ratings: the build carries the Figma's Cantor values on Oracle as `TUNE` placeholders
      (about 0.38, 0.84 and 0.51); keep them, and what are the other Legends' ratings? (OQ-67)
      (4) Names for the Legionnaire's Legends (Velite, Centurion, Praetorian) and the Sentinel's
      (Colossus, Juggernaut): none exist yet, so their cards show the sub-class title alone. Give
      each Legend's Light name when you have it (and its Dark name, or confirm that it is the Light
      name spelled backwards), and the art they should use (stand-ins until then). (OQ-69)
      (5) ADR 0018: answered 2026-10-24 and corrected 2026-10-25, accepted as corrected (DEC-56;
      Done).
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Later", with: "Next sprint I am
    responsible for abilities and weapons. I will flesh these out then. Aside from art and legend
    names, the details are identical between light and dark. Description (lore) likely to change
    between light and dark, but for MVP, identical." Recorded in DEC-70. Your rename (DEC-58)
    changes the sub-class titles in (4) (Zealot, Templar, Paladin, Bulwark; Colossus stays), not the
    Legend names, which are still to come. Your class kits (DEC-63, HC-Q3) answer part of (2):
    Aetheric Recall is the Magus class's default ability, and the Legend step does not show it
    (DEC-65). **Open until next sprint:** (1), (2), (3) and the Legend names and art of (4).
- [ ] **HC-Q2 — HUD rules your Figma implies (OQ-63 to OQ-66).** (1) Weapon level (62:258): what
      earns it, how many levels, what a level changes, per weapon or per match? No doc defines it.
      (2) Ultimate (62:246, 65:722): are Low, Mid and Max castable tiers, or one meter that must
      fill (05 §6)? What do the three charge pips count, and how does an ultimate that is not
      charged look? Default (CD-28): the plain frame with its icon dimmed, and the red fill only
      while a cooldown runs. (3) Objectives (62:425): does the bar under a shield show
      capture progress or hold strength, does it take the capturing team's colour, does it need
      checkpoint ticks, and how do a contested point and a point locked by a mini-boss look?
      (4) The clock "14:32" (65:604): elapsed match time (default, FR-010) or a countdown (to the
      gem or the score cap)? Does the crystal change during the match? (5) Answered by your slot
      meanings of 2026-10-18 (OD-9, register CD-28): the gold glow is the "ready" look of every
      slot, abilities included, and the red fill is the cooldown.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Rules in the note": "Weapons
    will level up throughout each game (probably not in MVP). Ultimate is an additional ability,
    mapped to key "4". Capture bars and health bars are handled by other devs' code this sprint
    (Gurshaan with building/object health, Aryan with capture points). Clock is game clock or
    changed to countdown to crystal eruption (may now be outside of MVP, but notes on counter are
    given earlier in this form)." Recorded in DEC-62. (1) a weapon levels up during each match,
    probably post-MVP; (2) the ultimate is an additional ability on the fourth ability key; (3) the
    capture bars and the structure health come from Aryan's capture-point work and Gurshaan's
    building and object health work this sprint; (4) the clock is the game clock, or a countdown to
    the crystal's eruption (your notes on it are in HC-U1). HC-T1 row T-23 is redrafted to these
    rules for your approval. **Open:** (2) what the ultimate's Low, Mid and Max tiers and its three
    pips mean; (4) the final choice for the clock; the HUD's link to the capture and health code
    when it lands.
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [ ] **HC-Q3 — Which abilities your Figma's icons and names are (OQ-68).** The HUD shows a
      Legionnaire with Meteor (a Sentinel ultimate in the docs), Atom, LinkBreak and Aperture
      (Phosphor placeholders), a battle axe and the gadgets "Courage" and "Sword". The class screens
      name Aetheric Recall, Staff Proficiency and Arcane Intellect (Magus) and Unison Ward and
      Severed Accord (the Figma's Cantor, now Oracle), none of which the docs have. Map each to a
      documented id (for example, is Aetheric Recall the Magus's Revive?), or confirm it is new;
      until then they are display data only. Also: the emblem, weapon and first-gadget art for the
      Sentinel's and the Magus's HUD, which the Figma draws only for the Legionnaire.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Some are new abilities (note)":
    "Arcane Recall is the temporary name for the Magus revive default skill. Default
    skills/abilities are an additional special feature each class has. Warrior == Inspire Allies
    (surrounding ally units get small boost to movement speed, damage done, and reduced effect of
    fear debuff). Sentinel Mountain Fall (TBD name change) == Inflict fear on nearby enemies + short
    burst to movement speed and acceleration. Magus == Aetheric Recall. Each class has a proficiency
    for one weapon class. Legionnaire Velite = Light weapon Proficiency (e.g., gauntlets (such as
    raptor claws), light bows, daggers, and short swords), Medium Legionnaire (cannot recall
    assigned name) == Medium Melee Proficiency (e.g., dual blades, short axe, spear, medium swords,
    Regular bows), Praetorians == Heavy Weapon Proficiency (e.g., Broad/Great Sword, Battle Axe,
    Heavy Bows, Mace, etc.). For Sentinels, Juggernaut == Breaker Proficiency (same as Praetorian,
    minus the bows, addition of Great Maces, Great Spears, Great Swords, Great Axes, etc). For
    Colossus, Strong-Arm (name pending) Proficiency (e.g., Bastions, Default Melee (fists), TBD on
    others). Magus == staff proficiency across all Legends. Majority of these will not be in the
    MVP, but should be documented regardless. Arcane Intellect is a passive buff. Each class has a
    passive buff. Arcane Intellect increases strength of abilities and reduces Aether cost for each
    ability as they level up. Legionnaires have Warriors Calling, which increases their damage
    output, movement speed, and health regeneration as they level up. Sentinels have Enduring
    \_\_\_\_ (TBD Full Name), which increases armour strength when near death (5 or 10% of health
    remaining) and increases health regeneration out of combat. They are immune to fear and take
    less poison damage." Recorded as DEC-63, with the new names (DEC-58). Readings to check: "Arcane
    Recall" is read as Aetheric Recall (your Figma's name, which you also write: "Magus == Aetheric
    Recall"); "raptor claws" as the Raptor Talons; "Medium Legionnaire (cannot recall assigned
    name)" as the Centurion, now Templar. Your HC-F6 note answers the art question: until art
    exists, the Sentinel's and the Magus's HUD show an empty emblem and empty frames. **Open, next
    sprint:** the names still to be decided (Mountain Fall's new name, Strong-Arm, the Sentinel
    passive's full name), the numbers, and which documented abilities the HUD's placeholder icons
    (Meteor, Atom, LinkBreak, Aperture, "Courage", "Sword") become.
- [ ] **HC-Q4 — The structure strip (62:303, 65:542).** (1) Are the names right? The HUD shows the
      Figma's layer names (Stronghold, "Production Tower" for the spawner tower, "Buff Tower" for
      the buff tower, one "Wall" tile for every wall segment and gate, Capture Point, Cathedral);
      gates have no name of their own and turrets are not shown. (2) How does a destroyed structure
      look, and should shield bars show? Neither is built until the game has the data. (3) Should
      the enemy bars fill right to left, mirroring their icons?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Changes in the note": "Keep for
    MVP. When destroyed, simply apply a layer over the building's frame and some cracked lines in a
    lighter colour over the darkened frame. Health bar disappears. Use CSS for this rather than
    anything heavy." Recorded as DEC-69: the names and the bar direction stay as built for the MVP;
    a destroyed structure's tile gets a dark layer over its frame with lighter crack lines, in CSS,
    and its health bar disappears. **Waits for the build**, and for the structures' health data
    (HC-Q2 (3)).
  - Answered 2026-10-29 (build-plan question P11 and the review page): "When at least one segment
    has been breached"; "Wall tile breach: any wall segment or gate". Recorded as DEC-108: the one
    Wall tile shows destroyed as soon as any wall segment or gate is destroyed. **Waits for the
    build.**
  - Built 2026-10-30 (`feat/hud-plan-b3b`, `cf7efbe`): a structure at zero health draws its icon
    darkened towards the ground with two lighter crack lines (CSS), loses its health bar and reads
    "<name>, destroyed"; the one Wall tile shows destroyed as soon as one segment or gate is. Live
    matches still publish no structure health, so the look shows only once that data exists. Open
    for the phase-branch sync: a destroyed structure must stay published with health 0 (the PR
    register's "Integration recipe", 2026-10-30).
- [ ] **HC-Q5 — The alternate class layout (62:70, DEC-52).** It has no class cards, ally tiles or
      Select button: the build adds previous and next arrows, and View Details confirms the shown
      class (default; register CD-10). What should View Details open (no design exists)? Which
      Magus description is canonical, 72:748 (the primary layout's, used by default) or 62:82? The
      layout also has its own labels ("Signature / Proficiency / Specialty"): keep each layout's
      own text (default) or share one?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Answers in the note": "Not sure
    what those numbers refer to in terms of their actual respective wording, but class and subclass
    have different descriptions, as each legend has its own description and their own abilities.
    Aetheric Recall is not included as an ability in the subclass select, and this is where the
    ultimate would go. We should actually add a fourth row to Signature / Specialty / Ultimate, and
    change the titles. It should be Ultimate / Abilities, where the ultimate is at the top, and
    abilities 1, 2, and 3 are in the rows below. We could adjust sizing to be able to fit all 4
    rows, leaving the ultimate as a larger row. View Details on the class selection opens a modal
    that takes up the whole page (blurs the rest of the screen and disables all keys except Escape),
    which shows all the details of the Default Ability, the Proficiency, and the Passive for each
    class. The icon on the left, and the description on the right. For the subclass, it shows each
    ability. Class example seen now in the Figma as View Details Example. Many items can be reused,
    other wording or titles can be found in these answers. No need for pixel perfect, same colours,
    font sizes, and a relatively close background blur should suffice. The modal can fade in quickly
    and fade out quickly, getting larger to fill the screen once loaded, and getting smaller to take
    up 80% of the screen when closed (obviously it becomes invisible and disabled when closed). Max
    3 loops on the critic check we blew out my weekly limit last week." Recorded as DEC-65; your
    limit of three critic loops is recorded in the PR register. **Open, asked by wording this
    time:** which Magus description should the class step use? The main layout shows "With a mastery
    of Aether, the Magus bends reality into torrents of destructive energy. Channeling natural and
    arcane forces to decimate the enemy from afar and enhance nearby allies."; the older alternate
    layout shows "The masters of Aether, Magus focus on the use of abilities, while providing buffs
    for allies, and de-buffing enemy units. Specializing in ranged attacks, Magus aim to keep their
    distance from enemies to dish out damage with high sustain." Today each layout shows its own.
    And do the class step's row titles (today "Signature", "Proficiency", "Specialty") become
    Default Ability, Proficiency and Passive, as in the View Details modal? **Waits for the build:**
    the four Legend rows and the modal.
  - Answered 2026-10-29 (build-plan question P4 and the review page; your words are in DEC-103):
    key V opens View Details as a full screen after your frame "View Details Example", built from
    the existing components, with a vignette backdrop; Oracle's "Unison Ward" is ability 1 as a
    preview until abilities are designed next sprint. Still open: the Magus description and the
    class step's row titles (above). **Waits for the build.**
  - Answered 2026-10-30 (in chat): "View details on class shows the class details. View details on
    the subclass shows the subclass details (e.g., abilities and lore). Similar screens for both.
    View details to open screen. Close screen. Select class. View details to see Legend details.
    Close screen. Select subclass. Lock in from selection screen." Recorded as DEC-109: the
    alternate layout shows "V View Details", which opens the same class details screen as the main
    layout, and gets the main layout's Select Class button; View Details never chooses. Built the
    same day (`f6b1b5c`); the button's place is a recommendation (register CD-44). **Still open:**
    this answer does not cover the Magus description or the class step's row titles (above), so the
    item stays open for those two.
- [x] **HC-Q6 — Visual details your frames leave open (defaults applied).** (1) The picked card is
      the enlarged one, hover and focus preview a card, and there is no default pick: right? Is the
      hover cue the same look as selected, and is the focus ring right (drawn over the backdrop,
      never on the cream outline)? (2) Does the Select Class glow follow the class colour (default:
      fixed blue, as drawn)? (3) Is the countdown always red? (4) The minimap circle: the whole map
      inscribed (default), a cover crop, or centred on you? (5) Health and aether: the current value
      only (as drawn) or current/max? (6) Avedrin's border: #9b32f3 (on screen; default) or
      #8a898f (the stand-alone portrait)? (7) The Legend role line takes the Legend's accent and
      the rating fills end at a fixed colour, as drawn (defaults); one refraction art per Legend, or
      the Figma's for every Legend (default until more art exists)? (8) Keep the frames'
      hand-placed offsets and asymmetries (default) or tidy them?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep all eight", with your
    "Eternalus Improvement Notes", which are your Sprint 3 list and are recorded in full in HC-U1.
    The eight defaults stay for now; your notes 1 (a local minimap view) and 2 (the gold glow only
    when an ability is ready; a red fill rising from the bottom) change default (4) and the cooldown
    look in Sprint 3.
  - **Update 2026-11-04 by DEC-182:** default (4) is replaced by the local minimap view (400 world
    units across, north up, clipped to the ring; `feat/local-minimap`). DEC-187: it shows Legends
    and minions.
  - Superseded 2026-11-05 (default (4) only; the answer above stays as written): the owner's local
    minimap ruling DEC-182 replaces "the whole map inscribed". The minimap shows the circle of 200
    world units around the player, north up, clipped to the ring, with a centre marker, and it
    follows the camera while the player is dead. DEC-187 adds Legends and all mobs (minions, tower
    guards, camp mobs; not bosses or the dead) as team-outlined dots. Built on `feat/local-minimap`.
- [ ] **HC-Q7 — Scope and docs questions from this branch.** (1) Your Figma art ships now (DEC-51),
      but 10-art-and-lore and 11-mvp-scope list "High-quality character art on the selection screen"
      as post-MVP, and the MVP requirements' FR-111 says that art "is not built"; the branch treats
      it as MVP because it is your own art (the recorder's reading, not your words): confirm or say
      otherwise. Your answer also decides FR-111's wording. The pre-PR critic's second run makes
      this a merge precondition (C-02, ui-hud-components-assets-04) and asks that DEC-51 or the
      About screen's credit state the terms of the tools the art was made with (Nano Banana
      (Gemini), Figma's image model and Tripo Studio, as the credit names them): which terms apply?
      (2) The selection screens' asset groups are `selection` and its per-layout and plate groups
      (the code and 13 §2), not 14 §11's `menu` (audit AS-8): confirm. (3) The Cinzel OFL and
      Phosphor MIT texts sit beside their files in the repo; to ship them inside the built game the
      About screen lists the manifest's licences (13 §3, plan 5.3): do that now (default) or in 5.3,
      and how should the credits word your own art? (4) Should DEC-53's rule also be a line in
      `AGENTS.md`'s pre-PR gate? (5) Cinzel is used on the new screens only (token `--font-game`);
      should the menus switch to it too (default: no, they keep `--font-display`)? **Since the
      `/pr-review` of 2026-10-27** (pr-ui-hud-components-assets-03), the credit wording in (3) goes
      with (1) before the merge: it replaces the agent-drafted notice marked `TODO(sam)` in the
      About screen's credits (`apps/client/src/data/resources/assetLicences.ts`).
  - Your answer (chat, 2026-10-28) to (1) and (3) (D2): "Art is MVP; terms and credit in the note";
    "The art will change when a real Digital Artist is found and employed for the project. For the
    time-being, the art in the Figma is what is included. More artwork will be uploaded in the
    future." **(1) is answered:** your art is the MVP's selection-screen art, interim until a
    digital artist is employed (DEC-51's note of 2026-10-28); FR-111 is reworded to match, and
    references 10 and 11 wait as HC-T1 T-155 to T-157. Still open in (1): the terms of the tools the
    art was made with, if you want them stated. **(3): the credit, drafted from your words, for you
    to confirm or reword:** "Art by Sam Holtzman from his Figma designs, made with Nano Banana
    (Gemini), Figma's image model and Figma; the Magus model rendered with Tripo Studio. Interim
    art: it will change when a digital artist is employed for the project, and more artwork will
    follow." Once you confirm it, it replaces the notice marked `TODO(sam)` in
    `apps/client/src/data/resources/assetLicences.ts` (a code change), which the About screen shows.
    (2), (4) and (5) stay open.
  - Answered 2026-10-28 (the non-blocking decision page, in chat), to (2) to (5) and the credit: you
    ticked "Change something (say what in the note)" and wrote: "Keep the credit, 2. If this doesn't
    mess with the architecture, 4. I don't know what this means? if you're asking if everything on
    the screen should change with different characters, then no. this is the screen for now. 5. No.
    Cinzel is our font for now. Everything in menus, selection screens, etc. should use it." So: (3)
    the About screen's credit as the decision page showed it, and as the code has it since
    `cd9a5da`, is kept: "Interim art by Sam Holtzman, made with Nano Banana (Gemini), Figma's image
    model and Figma; the Magus model rendered with Tripo Studio. It will be replaced when a digital
    artist is hired for the project." (2) yes: the selection asset groups fit the architecture (the
    pre-PR critic rated them acceptable, and you approved them in HC-B1), so HC-T1 rows T-11, T-24
    and T-31 are applied. (5) Cinzel everywhere, DEC-67; it waits for the build (the menus' font).
    Your note to (4) is recorded: the selection screen's layout does not change per character.
    FR-111: asked whether its rewording needed an ADR, you answered: "Again, not sure what this
    means. If you're asking about a number for a decision, work item, or PR, I don't care what
    number is used. If it's something else, then let me know." ADR 0022 records your art answer for
    FR-111 on that delegation; it adds nothing to it. **Open:** (1) the terms of the tools the art
    was made with (your note does not state them; say "unknown" and that is recorded); (4) asked
    again: DEC-53 says that every visual enhancement keeps your original Figma design available as a
    switchable option. Should that rule also be a line in the agents' instructions (the pre-PR
    checklist in `AGENTS.md`)? Yes or no; nothing changes until you say. New: FR-111's acceptance
    line ("no screen depends on a character portrait asset") was not reworded with its statement,
    and the selection screens show portraits: reword it, or keep it.
  - 2026-10-29: (4) answered (build-plan question P9: "No (Recommended)"): DEC-53 is not written
    into `AGENTS.md` (DEC-107). (5) applied: the menu and body font tokens are Cinzel (`d4cbc70`,
    DEC-67). Still open: (1) the tools' terms, and FR-111's acceptance line.
- [ ] **HC-Q8 — Match runtime (confirm).** Pause is built as ES-11 requires: in single player the
      pause overlay stops the simulation and the rendering, and held keys are released. Confirm.
      (1) Route `Simulation.step()` exceptions to the session next (audit AC-1 point 2)? (2) Accept
      audit AC-21 and the 09 §2 wording (the open item "F → session H / the `Match` owner" below)?
      (3) The open item "Session C → Sam (2026-10-08), better than the design? (a)" below: the
      release of held input on focus loss (blur, visibilitychange) stays outside `Match`, in
      `MatchHost`. Is that the answer (then 09 §2 says so), or should the release move into
      `Match`?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Confirm pause; keep MatchHost;
    yes to (1) and (2)", with: "Make sure critics compare against architecture and approve of this
    as in line with, as good as, or better than the plan". So pause is confirmed; (3) the focus-loss
    release stays in `MatchHost`; (2) audit AC-21 and the hardware-abstraction architecture's
    focus-loss wording (09 §2) are accepted, which also answers the open item "F → session H / the
    `Match` owner" below. HC-T1 rows T-16 and T-59 are applied. **Waits for the build:** (1) a
    `Simulation.step()` error goes to the session; that work's critic checks it against the
    architecture, as you ask.
  - 2026-10-29 (build-plan question P7 and the review page): a crash in the game loop returns you
    to the menu with "The match stopped because of an error." and an optional note; every error and
    crash is saved as a traceable report in `logs/errors/` by the local server (option A). Recorded
    as DEC-106, with what each report holds. **Waits for the build**, with (1).
  - Built 2026-10-30 (`feat/hud-plan-b4`, `cca838d`): (1) and the menu-with-message part of DEC-106.
    A throw from a tick or a frame stops the game loop, ends the match and returns to the menu with
    "The match stopped because of an error."; the session logs a FATAL line with the error, its
    stack, the seed and the tick. **Waits for the build:** the traceable reports in `logs/errors/`,
    the note popup and the silent errors. Your answers of 2026-10-30 settle the way: one class
    `ErrorBoundary` (DEC-115) and a writer in the Vite dev and preview server (DEC-116); both wait
    for your acceptance of the crash-report ADR (HC-Q27).
  - 2026-10-30: you accepted the crash-report ADR (HC-Q27, DEC-124). **Waits for the build:** the
    reports in `logs/errors/`, the note popup and the silent errors come with build-plan step 12,
    now being built in `feat/hud-plan-b5`.
- [ ] **HC-Q9 — Behaviour your frames do not show (defaults applied; veto).** Esc on the class step
      does nothing; the Legends strip on the class step is informational, not clickable; after
      LOCK IN the screen leaves at once, with no waiting state.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Veto one (note)": "Do not
    display the Esc option on the primary class select screen, as it does nothing. Display once user
    selects a subclass to allow back-out. Pressing lock-in disables the ability to change classes
    and keeps the user on their selected character screen. If the screen is already built, it should
    be the screen where all the frames are gone and the chosen Legend stands in the centre of the
    screen with the details of the class still shown on the left, the friendly Legends shown on the
    right, the countdown above, but the lock-in and Esc buttons hidden and their actions disabled."
    Recorded in DEC-60. Read: "Display once user selects a subclass" as "show Esc on the Legend
    step". The Legends strip on the class step stays information only. **Waits for the build:** no
    Esc on the class step, and the locked view after LOCK IN until the countdown ends.
  - Built 2026-10-30 (`feat/hud-plan-b2`, `fb3b8cd`): Esc (Back) shows on the Legend step only, and
    after LOCK IN the locked view stays until the countdown ends. Its layout is not in your Figma, so
    it is register row CD-45, for your review under HC-C1.
- [x] **HC-Q10 — New copy for your approval.** "Choose a class first.", "Choose a Legend to lock
      in.", "Legends to come", "You are on the {team} team", "1 Ally", "No data yet", "Match could
      not start.", "Loading failed.", "Leave cathedral". Keep each, or give your wording.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep all nine".
- [ ] **HC-Q11 — Only if a tooling check fails (asked only then).** If the test runner cannot read
      the asset files in its Node environment, approve an ADR adding a zero-dependency
      `scripts/assets/check-asset-manifest.mjs` to `npm run check`.
- [x] **HC-Q12 — Which class ids the match accepts.** `PlayerChoice.legend` takes the open class id
      (default, guarded by the catalogue check and a spawn test), or should core export its
      `LegendKind` values (a core API change)?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep the open id with its
    checks", with: "Whichever makes the cleanest architecture but doesn't lock us into the current
    class names forever." Kept: the class names are display content, so your rename (DEC-58) changes
    no id.
- [x] **HC-Q14 — Minimum text size below 1080p.** Text never renders smaller than
      `--text-min: 12px` (default; ES-11 asks a minimum size for HUD text, and the selection
      screens follow it; register CD-23): keep 12 px, give another value, or none on the selection
      screens?
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep 12 px". HC-T1 row T-29 is
    applied.
- [x] **HC-Q15 — Exactness costs bytes.** Every 1x image file the visual audit compares is lossless
      (lossy WebP at quality 90 alone fails the backdrop), including the two row plates and the
      button-chrome plates. The branch reports the measured group sizes at device pixel ratios 1 and
      2, per effects renderer (`'css'` loads no plate). Accept them (default), or allow lossy 1x
      files for named assets, with their regions listed as not exact? Measured group sizes in bytes
      at device pixel ratio 1 / 2 (pinned in `ResourceController.manifest.test.ts`): boot 25,888 /
      25,888; selection 4,055,862 / 1,905,016; selection-primary 795,914 / 865,606;
      selection-alternate 456,024 / 587,480; selection-raster 867,022 / 243,798;
      selection-primary-raster 1,041,660 / 281,268; match 141,646 / 359,902 (with the battle axe's
      new grain, OD-28). The `'css'` effects renderer loads neither raster group.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Accept the lossless sizes",
    with: "Likely fine unless the lossy doesn't degrade the display a notable amount." Read: the
    lossless files stay; where a lossy file would not visibly degrade the display, it may replace
    one later (the load-on-demand work, HC-Q20, may look at sizes again).
  - Changed 2026-10-30 (batch 2, `feat/hud-plan-b2`): the three Legend mini portraits of the
    Legends strip moved from the selection-primary group to the selection group, because View
    Details now shows them on the alternate layout too (DEC-109), which does not load
    selection-primary. Selection now measures 4,105,368 / 2,023,392 and selection-primary 746,408 /
    747,230; the primary layout's total is unchanged, and the alternate layout's grows by 49,506 /
    118,376. The files are the same lossless ones (the coordinating session's decision OD-44).
- [x] **HC-Q16 — One Legend's Dark name is derived, not stated (flag; DEC-49).** The Dark name in
      `packages/core/src/content/legends/specs/catalyst.ts` (its `legendName.dark`, marked
      `TODO(sam)`) was derived from your mirror rule (the Light name spelled backwards); you stated
      the other named Legends' Dark names yourself (DEC-49). Confirm it, or give the Dark name. No
      other name or title is flagged: the sub-class titles in that folder are used exactly as you
      gave them.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Confirm Nadirev". Recorded in
    DEC-58 and in a note to DEC-49. **Waits for:** the `TODO(sam)` marker on it in
    `packages/core/src/content/legends/specs/catalyst.ts` to be removed (a code change).
  - Applied 2026-10-29: the `TODO(sam)` marker is removed (`6a3e437`), and the spec's TSDoc and the
    client test store's comment cite DEC-58 (`4fca16b`).
- [ ] **HC-Q17 — Sub-class gameplay: which phase builds it? (DEC-56, ADR 0018).** Sub-classes
      are MVP, and this branch ships the Legend pick as setup data only: nothing in a match reads
      it yet. Their gameplay (the `LegendSpecDefinition` fields a class consumes: stat modifiers,
      ability overrides, a pick-up and a skin; architecture 17 R2) is MVP scope, but no phase
      schedules it. `docs/plan/backlog-post-mvp.md` still lists sub-classes as post-MVP, and phase 4
      sprint 4.1 has only the extension point. Name the phase (and sprint), and agents add the
      tasks and move the backlog row.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Later", with: "They mostly just
    have different abilities, different Signature / Specialty / Ultimate, different
    sprites/skins/names, etc. They're just different iterations of the same class. Adjusted stats
    too. I see this could be a whole WI. For now we start building out the selection screen. Next
    sprint we do the rest." Recorded in DEC-70. **Waits for:** the next sprint's plan tasks for
    sub-class gameplay, which agents propose, and the backlog row's move.
  - Part built 2026-11-23 (DEC-330, `feat/magus-passives`): the spec's `passiveId` is the second
    gameplay field a match reads, after `kit` (architecture 17 R2).
- [ ] **HC-Q18 — Making roster changes cheap: four decisions (not urgent; they save time later;
      OD-38).** An audit renamed a sub-class title, a Legend name, a class display name and a
      Legend id on scratch copies to see what each change touches. The cheap fixes are now built in
      this pull request (team names, name guards and test pins read from content; a stale or
      unknown id fails loudly). Four need you:
      (1) **The art-id prefix guard.** A test in `game/content/coreCatalogue.test.ts` requires every
      Legend art id to start with its Legend's id (plan ruling I-82). Before the fixes, the audit
      found that renaming one of the named Legends' ids touches 39 files (23 text files and 16
      renamed images), all failing loudly until fixed. Recommendation: replace only that prefix
      check with the content-driven name guard this branch adds, keep the rest of I-82, and record
      the change. Agents may not change a guardrail without you. A trial after the fixes found a
      limit: once `oracle` stops being an id, the new name guard sees "oracle" only as a title, so
      it flags every `oracle-*` art id and the `--legend-oracle-accent` colour token, which is 7
      asset ids in 20 image files and 1 token (the audit counted 5 ids and 16 files). Replacing
      only the prefix check would not shorten that rename (inferred, not run). The same holds for
      `catalyst` and `necromancer`, whose ids equal their lower-cased titles. The recommendation
      shortens a rename only when the id and the title change together.
      (2) **Class id versus entity kind.** Today a class's content id is also the entity kind that
      spawns it. Option A: spawn by the definition's `kind`, as the mobs already do (the
      `light-minion` definition has kind `light-mob`), so renaming a class id is a content edit plus
      one presentation key. Option B: keep id = kind and enforce it with a content rule.
      Recommendation: A. Until you answer, a player spawn the match refuses logs an error naming
      the class id instead of failing silently.
      (3) **Prose that names itself.** Some content text repeats a name it belongs to (the
      `oracle` spec's description; the Magus class file's copy). The content tests now fail if a
      rename leaves the old word behind. The alternative is to fill the name into the prose from
      content, but "Magus focus" shows why that may not read well. Your call.
      (4) **How far "renamable until a save or a release stores it" reaches.** ADR 0018 point 5
      says it for Legend ids. Does it cover every content id? Your answer decides the wording of
      HC-T1 rows T-100 to T-102 and T-136 to T-144 (`AGENTS.md`, `CONTRIBUTING.md` and the docs
      that say "never renamed once used"). The fixes already apply point 5 to the locked class's
      id too (the TSDoc in `packages/core/src/content/legends/locked/lockedClasses.types.ts`,
      citing HC-F2), so your answer may change that comment as well.
      No answer needed: the About screen's provenance strings and credits stay as the record of
      where the art came from (DEC-51), and the asset `legionnaire-legend-portrait` is renamed to
      `warrior-legend-portrait` (its four files moved with checksums).
  - Answered 2026-10-28 (the non-blocking decision page, in chat): (1) "Replace the prefix check":
    "Whatever makes it cleaner. One place to change; the rest of them inherit. OOP, DRY, and clean
    coding principles. Scalable, maintainable, etc." (2) no option ticked: "Whichever follows the
    architecture or is better than it. Have a researcher look at the active or in progress branches
    to see what other devs are doing, check to see if it matches, is as good as, or is better than
    the architecture, then do whichever implementation fits best, either matching what is built by
    the other devs, or using an alternative strategy that will force the other devs to fix their
    code." (3) no option ticked: "Whichever fits the architecture best." (4) "Every content id":
    "Whichever fits the architecture best." So: (4) every content id stays renamable until a save or
    a release stores it, and HC-T1 rows T-100 to T-102 and T-136 to T-144 are applied. (1) the
    art-id prefix check is replaced by the name guard, keeping the rest of I-82: waits for that code
    change. (2) waits for a researcher's look at the open branches; then agents choose spawning by
    kind or id equal to kind, by the architecture. (3) is left to the architecture: as built (the
    tests) until agents next change that content. **Open:** the code change of (1) and the research
    of (2).
    Round B19: (4) is recorded in ADR 0023, because CP-13 is a requirement and changes only through
    an ADR (NFR-010); CP-13, `AGENTS.md`, the entity architecture (04 §10), recipe R26 and the
    naming suggestions cite it.
  - 2026-10-29: (1) applied: the art-id prefix check is replaced by the content-driven name guard;
    the one-owner check and the exact count of Legend art owners stay (`b57b919`, `6a3e437`). (2)
    decided under your answer ("Whichever follows the architecture or is better than it"): option A,
    spawn by the definition's `kind`, which architecture 04 §6 already designs and the minion
    stack's `SpawnSystem` already does (the research of 2026-10-28, outside the repository), shown
    to you as build-plan step 14. Not built yet: it lands with the merge of the minion stack (the
    integration recipe), where the player's spawn moves to the same path.
- [ ] **HC-Q19 — The minimap's click intent, its visibility setting and the M key (not urgent;
      pre-PR critic, run 2: ui-hud-components-assets-02).** (1) A click on the minimap is handled by
      the canvas, which moves the camera there (`Match`), because the canvas draws the minimap
      inside the HUD's ring (architecture 06 §10). Architecture 13 §3 and §5 design a
      `minimap-click` intent from `MinimapPanel` instead. Keep the canvas path (its design text then
      changes, a row for your approval) or build the intent? (2) The `minimapVisible` setting (13
      §3, `settingsSlice.hud`) is not built, and the `toggle-minimap` binding (M) has no handler, so
      pressing M does nothing; no plan task builds either. Which sprint? Recommendation: (1) keep
      the canvas path, because the canvas draws the minimap and hit-tests the click; (2) Phase 5,
      sprint 5.4 (settings and keybindings), with the M handler in the same task.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Keep canvas path; setting and M
    in sprint 5.4", with: "I don't know what setting and M key are." Explained: the setting is a
    switch in the Settings screen to show or hide the minimap (`minimapVisible`, planned in the
    game-interface architecture's HUD table); the M key is the default key of the "toggle minimap"
    action, which in a match shows or hides the minimap. Neither works yet: pressing M does nothing.
    Your tick keeps the canvas handling minimap clicks and schedules both for Phase 5, sprint 5.4
    (settings and keybindings). **Waits for:** that sprint 5.4 plan task and the design text for the
    canvas path (the game-interface architecture still describes a minimap-click message), both as
    doc rows for your approval; or say if you want neither the setting nor the key.
  - 2026-11-02: see HC-Q31 (DEC-143 conflicts with item 2).
  - 2026-11-02: HC-Q31 answered (DEC-147): item 2 stands; the sprint 5.4 task now exists.
    Still open: the design text for the canvas path (item 1).
- [ ] **HC-Q20 — JavaScript bundle size (not urgent; decide in Sprint 3; pre-PR critic, run 2:
      build-01).** The boot bundle is 556.27 kB (gzip 173.96 kB) at `a9e8295`, against 385.94 kB at
      the branch's base, and Vite warns above 500 kB. Images are no longer inlined into it: each
      loads with its own asset group (architecture 14 §11). The rest of the growth is code: the
      asset manifest's data (about 65 kB) and the new screens, components and HUD (about 70 kB).
      Option: load the character-select and HUD code lazily (`React.lazy` or a dynamic import per
      screen), so the boot bundle holds only what the menus need. Recommendation: decide in Sprint
      3; it does not block the MVP.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Load on demand now", with: "Home
    screen loads scaffold for each sub-page. Sub pages finish their load when opened and cache the
    home page. Moving back to home caches the sub-page. Pre-game class and subclass select load game
    scaffold. Post-selection, pre-game loading screen finishes game asset loading. Look ahead,
    remember behind." Recorded as DEC-68; it replaces the recommendation to decide in Sprint 3.
    **Waits for the build.**
  - 2026-10-29 (build-plan question P10): "Local only (Recommended)": the game is served locally
    for the demo, so load on demand needs no handling for a web host (DEC-107). **Waits for the
    build.**
- [x] **HC-Q21 — Merge order with the nine open sibling pull requests (decide before either side
      merges; /pr-review of 2026-10-27: pr-integration-04).** Besides this one, nine open pull
      requests target `phase/2-sprint-2-work`: the minion stack (`feat/minion-m1-marching`,
      `feat/minion-m2a-brains-perception`, `docs/minion-plan-all-enemy-ai`,
      `feat/minion-m2b-minion-controller`, `feat/minion-m3-bot-laners`,
      `feat/minion-m4-flow-fields`, `feat/minion-m5a-modifiers`, `feat/minion-m8-rover-astar`; M1 is
      under all of them, M8 is built on M3) and `feat/weapons` (#42). This branch conflicts with all
      nine. The text conflicts are `Match.ts`, `Match.constants.ts`, `Match.test.ts` and
      `useMatch.ts` (deleted here, changed there) on every minion branch, `PROGRESS.md` on all nine,
      `last-reviewed` in architecture 05 and 06, and an import block in `defaultContentRules.ts`
      with `feat/weapons`. Three conflicts no typecheck or test catches: the map handed to the
      simulation (M1), the bots' roster source and a bot Rover keyed to a fixed team (M3, M8), and
      the HUD's weapon art (`feat/weapons`, HC-Q22). The PR register's "Integration recipe"
      (`docs/changelog/pr-feat-hud-and-character-select.md`) gives the resolution of each. Options:
      (a) this pull request merges first, and the minion author resolves at M1, M3 and M8 (plus
      `PROGRESS.md` in all nine), learning `SessionController`, `MatchHost` and `createBrowserMatch`
      from the recipe; (b) the minion stack (M1, M2a, the plan, M2b, M3, M4, M5a, M8) and
      `feat/weapons` merge first, then this branch merges `phase/2-sprint-2-work` once and resolves
      everything in one integration commit (about 3 to 4 hours with the tests, the reviewer's
      estimate, not measured), re-runs `npm run check` and has the critic check the integration
      change. **Recommendation: (b).** The author of this branch wrote the structure that replaces
      `useMatch.ts` and the match setup's rosters, which M8's own plan says replace its placeholder
      roster, so one resolver who knows both sides does it once. Merging is your call (`AGENTS.md`,
      git workflow §4). Either way, `feat/weapons` and the minion stack also conflict with each
      other in core files this branch does not touch.
  - Your answer (chat, 2026-10-28): "(b) Minions and weapons first; this branch resolves once" (D6).
    This branch now waits until the minion stack and `feat/weapons` have merged into
    `phase/2-sprint-2-work`. Then it merges `phase/2-sprint-2-work` once, resolves every conflict in
    one integration commit with the PR register's "Integration recipe", re-runs `npm run check` and
    has the critic check the integration change. You also chose a merge commit, not a squash, for
    this pull request (D7).
- [x] **HC-Q22 — The HUD's weapon art against `feat/weapons`' default weapons (decide when
      `feat/weapons` merges; /pr-review of 2026-10-27: pr-integration-03).** The HUD's weapon panel
      shows art per class, from your Figma (`apps/client/src/game/content/hudPresentation.ts`): the
      `warrior` class shows the battle axe your HUD frame draws (62:241), `sentinel` shows no weapon
      (no art exists yet) and `magus` the staff. `feat/weapons` gives each class a default weapon in
      content: `warrior` the `raptor-talons` (a glove), `sentinel` the `wuuthrad` (a battle axe) and
      `magus` the `magus-staff`, each marked `TUNE` until you pick, and its own INBOX item ("Weapons
      — numbers and default weapons", point 2) asks you which weapon each Legend spawns with. Once
      both are merged, the HUD would show the battle axe for a `warrior` fighting with talons and no
      weapon for a `sentinel` holding the axe, and the weapon's name stays empty, because the
      display content carries no weapons. Architecture 05 §15 already says the HUD's names and icons
      come from the content catalogue resolved at match start, so following the equipped weapon is
      the existing design; the open part is the start weapons. (1) Which weapon does each class
      start with? Your answer also answers point (2) of `feat/weapons`' item. (2) Should the HUD
      show the equipped weapon's art and name (05 §15) instead of art per class? **Recommendation:**
      once `feat/weapons` lands, the HUD follows the equipped weapon (`loadDisplayContent()` carries
      the weapons, the art is keyed by weapon id and the name comes from core); until then it keeps
      the class-keyed Figma art.
  - Your answer (chat, 2026-10-28; D8): "Keep the per-class Figma art"; "Start for
    Warrior/Legionnaire is a great sword. Raptor talons are starter for Velite with a bow as a
    secondary weapon, Centurion is dual blades (two swords), Praetorian is great sword. Sentinel
    Juggernaut is wuuthrad, sentinel colossus is Bastions (walls strapped to each arm). Magus are
    all staffs." Recorded as DEC-57. (2): the HUD keeps the class-keyed art from your Figma, so this
    branch changes nothing. (1) answers point (2) of `feat/weapons`' INBOX item "Weapons — numbers
    and default weapons", which lives on that branch; the great sword, the dual blades, the bow and
    the Bastions have no weapon content on any branch yet.
  - Answered again 2026-10-28 (the non-blocking decision page, in chat, on DEC-57's start weapons
    against the weapons reference): "Same weapons, new names; Bastions move into the MVP", with:
    "The Bastions are the new name for Barricades. Everything else I noted (Raptor claws, short
    blades, bow, wuuthraad, etc) also in-scope. Mages all have staves, which have ranged attacks
    (default) and melee attacks (TBD how to trigger a different type of attack; likely copying
    whatever Battlefield does on PC for melee attacks)." Recorded as DEC-64 and in a note to DEC-57,
    whose names your rename replaces (DEC-58). Readings to check: "in-scope" as MVP scope; "Raptor
    claws" as the Raptor Talons; "wuuthraad" as Wuuthrad; the dual blades as the weapons reference's
    Short blades. The weapon panel's art is asked again in HC-F6.
- [x] **HC-Q23 — A DOM test environment: add it or not? (not urgent; the architecture critic's
      loop 1 on batch 2, 2026-10-30).** The client's tests run in Node with no browser page (the
      client rules, `apps/client/AGENTS.md`: "Tests run in Node (no DOM)"), so no test presses V or
      clicks the "V View Details" prompt to open View Details, or checks the focus it keeps and
      gives back; its open and closed renders are tested. Such a test needs a page for the test
      runner, jsdom or happy-dom, which is a new development dependency, and only you approve
      those (`AGENTS.md`: "No new dependencies without explicit human approval."). The
      hardware-abstraction architecture (`docs/architecture/09-hardware-abstraction.md`, §9)
      already plans one for the browser adapters' tests: "DOM-backed adapters run the suite under
      a `jsdom`/`happy-dom` environment in Vitest (**Recommendation:** needs the team's dependency
      approval)". Add one (which one), or keep the tests without a page? **Recommendation:** none;
      your call.
  - Answered 2026-10-30 (in chat): "sure as long as it doesn't negatively impact performance"
    (DEC-111). Built: happy-dom, opted into per test file; the bundle is unchanged and the suite's
    run time stayed within its spread. First page test: `ClassSelectStep.viewDetails.test.tsx`.
- [x] **HC-Q24 — Which HUD art shows in a live match? (the pickup session, 2026-10-30).** Your
      DEC-101 empties the ability frames, the weapon slot and the shield for every class; the build
      also emptied the two gadget slots, with their Courage and sword art. Which art stays?
  - Answered 2026-10-30 (in chat, the session's question): "bring back the art only where it fits
    (e.g., courage for vanguard, wuuthraad for bulwark,staff icon for mage weapon, etc). for other
    areas, keep empty" (DEC-114). Built in `1f5cb75`: Courage for the Vanguard, the staff for every
    Magus Legend, Wuuthrad for the Bulwark; "wuuthraad" is read as Wuuthrad. **Recommendation:** the
    placeholders no Legend owns stay empty (see HC-F6).
- [x] **HC-Q25 — One class component for screen crashes? (the pickup session, 2026-10-30).** A React
      error boundary must be a class component, and `apps/client/AGENTS.md` says "Function
      components only".
  - Answered 2026-10-30 (in chat, the session's question): "Allow one ErrorBoundary
    (Recommended)": one class `ErrorBoundary`, the exception recorded in the crash-report ADR
    (DEC-115). The line in `apps/client/AGENTS.md` waits for the ADR's acceptance (HC-T1 T-208).
  - Note 2026-10-30: you accepted the ADR (DEC-124). The line in `apps/client/AGENTS.md` and the
    same exception in `CONTRIBUTING.md` and the game-interface architecture wait for your wording
    in HC-T1 (T-208, T-214, T-215); the `ErrorBoundary` comes with build-plan step 12.
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [x] **HC-Q26 — Who writes `logs/errors/`? (the pickup session, 2026-10-30).** A browser page
      cannot write a file (DEC-106).
  - Answered 2026-10-30 (in chat, the session's question): "Dev-server endpoint + ADR
    (Recommended)": an endpoint that runs only in the Vite dev and preview server and writes
    `logs/errors/` (kept out of git); a lane builds it after the ADR is accepted, in this order:
    the core replay export, the writer, the popup that replaces the banner (DEC-116).
  - Note 2026-10-30: you accepted the ADR (DEC-124); `feat/hud-plan-b5` builds it in that order
    (build-plan step 12).
- [x] **HC-Q27 — Accept the crash-report ADR (crash reports through the dev and preview server;
      one class `ErrorBoundary`)?** It is ADR 0025, "Error reports through the local dev server"
      (`docs/decisions/0025-error-reports-through-the-local-dev-server.md`, proposed); it
      records your HC-Q25 and HC-Q26 answers, what a report holds, the endpoint's limits and a
      proposal for which logger warnings count as "silent errors" (DEC-106 names failed loads,
      broken saved data and runtime-check failures). Accept, change or reject it. On acceptance
      the lane builds, the line in `apps/client/AGENTS.md` changes (HC-T1 T-208) and the step-12
      reports follow. **Recommendation:** accept.
  - Answered 2026-10-30 (in chat): "sure. accept both. continue" (DEC-124). ADR 0025 is accepted.
    Its three open questions, answered in one dialog as recommended: (a) the silent-error list as
    written; (b) a screen crash outside a match returns to the menu with "The screen stopped
    because of an error." (`'screen-crashed'`) and the same note popup; (c) a report that cannot be
    saved shows "The report could not be saved. Copy it and send it to the team." and a "Copy
    report" button. Build-plan step 12 (core, writer, popup) is now being built in
    `feat/hud-plan-b5`; the design text the ADR amends waits in HC-T1 (T-203, T-207, T-208, T-213
    to T-225).
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [x] **HC-Q28 — Which developer camera chord does each operating system get? (the critic's loop
      1, 2026-10-30).** DEC-105 says Cmd+Shift+F3 on a Mac and Ctrl+Shift+F3 on Windows and Linux.
      The build binds both chords on every platform, and the Settings screen listed Ctrl first even
      on a Mac. The options were: both, the Mac chord first on a Mac; keep as built; one chord per
      platform.
  - Answered 2026-10-30 (in chat): "C: both, Mac chord first on Mac" (DEC-118). Built: the order is
    set once, when `keybindings.ts` loads (Apple devices: Cmd first; elsewhere: Ctrl first).
  - Note 2026-10-30 (the critic's loop 2, V1): the order is now set by `SettingsController` each
    time it publishes the settings, from a platform flag that `main.tsx` reads and injects. The
    answer and the order are unchanged.
- [x] **HC-Q29 — Where is the developer camera hotkey handled? (the critic's loop 1, 2026-10-30).**
      The build reads it in a raw window key listener in `MatchHost`; the game-interface
      architecture (§6.2) sends client-only actions through `Match`'s `clientActions`. The options
      were: keep it in `MatchHost` as the documented home; route it through `clientActions`; hold.
  - Answered 2026-10-30 (in chat): "no tech-debt. if moving m1 is better, do it." The orchestrator
    decided, on that delegation: it stays in `MatchHost`, as one entry in a table of one-shot
    actions (DEC-117). The tick path's snapshot has no modifiers, the explorer belongs to
    `MatchHost`'s pointer controls, and `Match`'s loop stops while paused. `clientActions` stays for
    the client edges of state `Match` owns.
- [x] **HC-Q30 — Crash popup: three texts and three behaviours the decisions do not give (the
      critic's loop 1 of build step 12, 2026-10-30).** The crash popup is built from DEC-106 and
      DEC-124. These six points have no owner words. The build uses the recommendation in items 1
      to 4 and 6; item 5 is built as option A until you answer, because B changes the session's
      list of allowed phase changes. Each text is marked `Recommendation:` in
      `apps/client/src/ui/strings.ts`.
  1. The text while the note saves. Recommendation: "Saving the note...".
  2. The text after the note is saved. Recommendation: "The report was saved as <file>." (`<file>`
     is the path under `logs/errors/`).
  3. The text when the report is saved but its note is not (the note write failed). DEC-124 (c)'s
     "The report could not be saved. Copy it and send it to the team." is for a report that was
     not saved, so it is wrong here. Recommendation: "The report was saved, but the note was not.
     Copy the note and send it to the team.", with the same "Copy report" button (it copies the
     report's name and the note).
  4. After "Save note and return to menu", the popup shows the saved text and the player clicks
     "Return to menu" a second time. ADR 0025 ("Error reports through the local dev server",
     build item 3) lists a saved state, so the build keeps it. Options: (A) keep the saved text
     and the second click; (B) close the popup at once when the note is saved (one click, the
     file name is not shown). Recommendation: A, because the file name tells the player what to
     send to the team.
  5. A screen crash during the pre-launch reveal. ADR 0025 says a screen crash outside a match
     "reports and returns to the menu", but the session's list of allowed phase changes
     (architecture "Game interface", `SessionController` section) has no move from pre-launch to
     the menu, and "Interface and screen flow" says the reveal has no cancel. Today (option A):
     the crash is reported, the popup opens, the reveal runs on and the match starts with the
     popup still open over it. Neither "Return to menu" nor "Save note and return to menu" goes to
     the menu there: each only closes the popup. Options: (A) keep this;
     (B) add the move from pre-launch to the menu for a crash only (a design change to that list)
     and return to the menu with "The screen stopped because of an error.". Recommendation: B,
     because it is what the accepted ADR says, and a match started from a broken screen state can
     fail again.
  6. A crash of the main menu's home screen itself. The error boundary keeps the empty screen
     after the popup closes (the same screen would crash again: no loop), so the player must
     reload the page. Options: (A) keep this; (B) add a "Reload" button to the empty screen (new
     text). Recommendation: A for now: a home screen that crashes on render crashes again after a
     reload.
  - Answered 2026-11-02 (DEC-140, DEC-141); built in 62652b0. Items 1 to 3: your texts "Saving the note and report..." and "The report was saved, but the note was not. Copy the note and send it to the team via the shared Discord channel.", and the saved text approved as built; items 4 and 6: option A; item 5: option B, so a screen crash during the reveal returns to the menu (DEC-141).
- [x] **HC-Q31 — The planned minimap toggle (found while building T-199, 2026-11-02).** You ruled
      (DEC-143) that the minimap is part of the players' HUD and always shown. That conflicts with
      your answer to HC-Q19 on 2026-10-28, "Keep canvas path; setting and M in sprint 5.4", which
      plans a player option to hide the minimap. What is built: the `toggle-minimap` action and its
      M binding exist (`apps/client/src/bridge/Binding.types.ts:27`,
      `apps/client/src/game/input/keybindings.ts:30`), and Settings lists it as "Toggle minimap"
      (`apps/client/src/ui/strings.ts:283`). M has no handler, and there is no `minimapVisible`
      setting (architecture "Game interface" §3, §6.1).
      Options: (A) drop the action, its M binding, its Settings row and the `minimapVisible`
      design (13 §3, §6.1), and the sprint 5.4 task, so the minimap can never be hidden; (B) keep
      them as a player preference, on by default, built in sprint 5.4 as HC-Q19 says.
      Recommendation: A, because DEC-143 says the minimap is always shown, and A removes three
      small code items.
  - Answered 2026-11-02 (chat, DEC-147): "Keep as player option". The developer flag never hides
    the minimap; the player's own setting, on by default, may. The action, its M binding and its
    Settings row stay; the setting and the M handler are a Phase 5, sprint 5.4 task (added).
- [x] **HC-Q32 — Critic loop 1 of the HUD PR: the leave-interior task and seven
      better-than-design items (2026-11-02).** (1) The phase-2 task for a HUD leave-interior
      control has nothing left to do since #30 removed the separate interior: drop it?
      Recommendation: drop. (2) The critics (DEC-139) found seven improvements over the design in
      this PR's code: the bot difficulty by role in core content; a tested match-seed source; the
      developer-roof names (`hasOpenRoofs`, `onRoofsChanged`); the player's Legend id from core; the
      roof closing on death from health; a crash exit apart from the intent transitions; one
      shared "building at a point" helper with #64's capture zones. Recommendation: build the
      first three now, the rest later.
  - Answered 2026-11-02 (chat): (1) "Drop it" (DEC-148); (2) "All improvements", then, told that
    the player's Legend id is already designed and scheduled in the game-loop plan (A19), "Game-loop
    lane" (DEC-149). Six items are built on `feat/hud-plan-b6`; the Legend id stays with the
    game-loop lane.
  - 2026-11-02, later: A19 is already built on `feat/match-director` (`05ebdc2`, branch tip
    `2aa9651`: `Match` reads `MatchState.humanLegendId`), which reaches the phase branch after the
    HUD PR. Until then a test pins the interim adoption (`Match.lifecycle.test.ts`, "adopts its own spawn, never a roster bot
    of the same class and team"; `99563b4`).
  - 2026-11-04, built on `feat/match-director`: core sets `MatchState.humanLegendId` when it
    spawns the roster's human slot, and `Match` reads it from `Snapshot.match.humanLegendId`. The
    adopt-the-first-spawn interim is gone from `Match.ts`. The canvas gestures moved to
    `MatchViewControls` (HC-S6).
- [x] **HC-Q33 — Critic loop 2 of the HUD PR: replay size, three code tidies and the explorer's
      left button (2026-11-02).** (1) A crash report's replay holds the whole generated map and
      map objects (about 0.5 MB; cap 16 MB): keep that, or keep only the roster and generate the
      world again from the seed? Recommendation: keep it. (2) Three tidies the critics found:
      `PlayerCommands` only turns input into commands and `Match` tells the camera; one shared
      "is this entity dead" check; one bot-role type for the roster slot and the roster's
      difficulties. (3) With the developer explorer shown, the left button never attacks: keep
      that, or let a plain click on the world attack?
  - Answered 2026-11-02 (chat): (1) "Keep map inline (Recommended)" (DEC-152; choose again when
    the Phase 5 saved-replays store is designed); (2) "Camera out of commands, One 'dead' check,
    One bot-role type" (DEC-151, built on `feat/hud-plan-b6`); (3) "Allow attack": "A plain click
    on the world attacks even with the explorer shown; only drags and roof clicks are claimed."
    (DEC-150, built on `feat/hud-plan-b6`).
- [x] **HC-Q34 — Critic loop 3 of the HUD PR: a click inside the Legend's own building, and one
      more check (2026-11-02).** (1) With the explorer shown, a click on the building the player's
      Legend stands in counted as a roof click: nothing visible changed and nothing inside could
      be click-attacked. Attack instead? (2) Loop 3 was the last of three and its fix changed
      structure: one narrow re-check of the fix, or none?
  - Answered 2026-11-02 (chat): (1) "Attack (Recommended)"; (2) "One narrow re-check
    (Recommended)" (DEC-153, built on `feat/hud-plan-b6` in `5500a0c`). The re-check (one
    correctness critic on `eaa5f7c..dd41ca1`) approved with four nits: one doc wording fixed,
    three rejected with reasons in the PR changelog.
- [x] **HC-S6 — Better than the design, scheduled: `Match`'s pointer and explorer controls in their
      own class (HUD PR, critic loop 3, BD-B; DEC-139).** About 85 lines of `Match` only pass the
      canvas gestures through (`hasDeveloperRoofs`, `lookAtMinimapPoint`, `panBy`, `zoomBy`,
      `toggleRoofAt`, `attackAt`, `overview`, `leaveExplorer`, `setPointerClaimed`). A
      `MatchViewControls` class would hold them and keep `Match` the composition root. The
      architecture critic advised against the split in the HUD PR: it is best done when the
      match-director branch (A19, `feat/match-director`) merges, because that branch changes
      `Match` too. Nothing to answer unless you want it sooner. Two smaller notes from the same
      loop: (a) BD-C, Phase 5: nest a replay's setup (`{ setup: S; commands; checkpoints }`)
      instead of spreading it (noted on the Phase 5 replay task, with DEC-152); (b) a map validation rule
      against overlapping building footprints before #64's capture zones reuse `findBuildingAt`
      (told to the #64 lane; noted in the HUD PR). (2026-11-03, #64 lane: zones share the point
      test `isPointInAnyPolygon`, not `findBuildingAt`, so (b) does not gate #64; it still holds
      for the roofs.)
  - Built 2026-11-04 (`feat/match-director`, after the phase/3 merge): `MatchViewControls` holds
    the nine members; `Match` builds it and exposes it as `controls`, and `MatchHost` gives
    `match.controls` to `CanvasPointerControls`. Architecture 06 §10 names the new owner. (a) and
    (b) stay where they were noted.
- [x] **HC-Q35 — The human's Legend: shared spawn path, or a roster slot (match-director critic, better than the design; DEC-139).** Spawn the human through one Legend spawn path shared with the bot roster (built as plan A19, with the seat as `{ definitionId }`), or record the human as a `player` slot of the roster? Recommendation: the shared path; the roster option changes plan A19.
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-173): A1, with the note to accept it only if a critique finds it as
    good as or better; the critic found A2 better, and the owner then chose "Keep A2" in chat. Built
    on `feat/match-director`: `RosterSlot.pilot` (`'bot'` or `'human'`); `MatchConfig.seat` removed.
- [x] **HC-Q36 — The countdown-end tick: one helper, or one mark kind (match-director critic, better than the design; DEC-139).** Keep `Math.round(countdownSeconds * tickRate)` in three production files behind a `countdownTicks` helper in `config/`, or add an at-countdown-end mark kind to the timeline so `countdownSeconds` is the one source? The two critic runs preferred different options; see the decision page.
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-170): "One helper" (B1). Built on `feat/match-director`:
    `config/countdownTicks.ts`, used by every copy, including `ai/LeashBehaviour.ts`.
- [x] **HC-Q37 — Team helpers in `teams/` (match-director critic, better than the design; DEC-139).** Add value helpers (`PLAYABLE_TEAMS`, `isPlayableTeam`, the opposing team) to `teams/`, which holds types only today? It repeats the same two literals in five places now, and it changes the architecture 02 §2 row for `teams/`.
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-171): "Build in this PR". Built on `feat/match-director`:
    `teams/playableTeams.ts` (`PLAYABLE_TEAMS`, `isPlayableTeam`, `opponentOf`).
- [x] **HC-Q38 — `GameState.match` read-only, with narrow writers (match-director critic, better than the design; DEC-139).** Expose `GameState.match` as read-only and add narrow writers (`holdIdle`, `endMatch`, `seatHuman`, `advanceTimeline`), as `setPhase` already is for the phase (DEC-84 (6))? Today any system can set `match.result` or `isIdleHeld`.
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-172): "Build in this PR". Built on `feat/match-director`: the
    writers `holdIdle`, `endMatch`, `seatHuman` and `advanceTimeline` on `GameState`.
- [x] **HC-Q39 — `DefaultInvariantRunner` takes an options object (match-director critic, better than the design; DEC-139).** Replace the five positional constructor arguments of `DefaultInvariantRunner` with an options object, as DEC-113 (4) did for `MatchDirector`?
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-174): "Build in this PR". Done on `feat/match-director`: `DefaultInvariantRunnerOptions`.
- [x] **HC-Q40 — The `end-game` mark 0.75 has no source (match-director critic).** The default timeline enters `end-game` at 0.75 of the planned length (`config/defaultGameConfig.ts`), and architecture 12 §3 calls it a recommendation with no source. Keep 0.75, give a source, or change it?
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-175): "Keep 0.75 as your ruling" (D1). Done on `feat/match-director`: the `end-game` mark cites DEC-175.
- [x] **HC-Q41 — FR-006 wording (match-director critic).** FR-006 still names `match-phase-changed`, the phases "late → ended" and a "20-minute timeline"; the built director has the event `phase-changed`, the phases of architecture 12 §2, and a 1800 s planned length. What wording do you want for the statement and its acceptance example?
      Decision page: https://claude.ai/artifact/Po84T8vMhsNaCARN5ATRVg
  - Answered 2026-11-04 (DEC-176): "Use the proposed wording" (E1). Done on `feat/match-director`: FR-006 in requirements 06.
- [x] **HC-Q43 — Split a `MatchRecord` store out of `GameState` now, or schedule it (match-director critic, round 2).** `GameState.ts` is 349 lines, over the ~300-line guide, mostly from the match writers of DEC-172. Build a `MatchRecord` store in `state/` in this PR, or schedule the split with HC-S7?
  - Answered 2026-11-04 in chat (DEC-177): "A: Build MatchRecord now". Done on `feat/match-director`: `state/MatchRecord.ts`; `GameState.match` is a `MatchRecord`.
- [x] **HC-Q44 — Export `opponentOf` from core (match-director critic, round 2).** The client's `game/session/buildMatchSetup.ts` has its own one-line copy of the "other team" rule (DEC-171). Export `opponentOf` from `@eternalus/core` and use it, or leave the copy?
  - Answered 2026-11-04 in chat (DEC-178): "A: Export opponentOf". Done on `feat/match-director`: core `index.ts`, used in `buildMatchSetup.ts`.
- [x] **HC-Q45 — `check:quick` fails on agents' untracked probe tests (match-director, round 2).** In the main checkout, ESLint lints untracked `zz*Probe.test.ts` files that agent sessions left in `eternalus-agent-work/`. How do we fix it?
  - Answered 2026-11-04 in chat (DEC-179): "A: Ignore eternalus-agent-work/". Done on `feat/match-director`: `eslint.config.js` `globalIgnores` and `.gitignore`.
- [ ] **HC-Q46 — Only the match code can reach the match writers (match-director critic round 3, better than the design; DEC-139).** `GameState.match` is a `MatchRecord` (DEC-177), so every system, command handler and bot controller that holds `GameState` can call `endMatch`, `holdIdle` and the other writers. Only review keeps DEC-172's "one caller each" (today the calls are only in `match/` and `Simulation.ts`). Options: (a) type the public `GameState.match` as the read-only `MatchState` and give the `MatchRecord` only to `DirectorContext` and `Simulation` (the compiler stops other callers; changes the 03 §2 sketch); (b) an ESLint `no-restricted-syntax` rule that refuses `.match.<writer>(` outside `match/`, `Simulation.ts` and tests; (c) leave it to review. Agent's recommendation: (a), in its own PR with the HC-S7 split, not in the match-director PR (its critic rounds are used up, and round 2 had the same exposure).
  - Answered 2026-11-05 in chat (DEC-210): "(a) Read-only type". To build: its own PR from the phase
    branch after the match-director PR (#74) merges, with the HC-S7 split.
  - 2026-11-14: the build also covers `MatchRecord.scoreBook` (DEC-211), which GL-4 (PR #93) added
    as a writer-reachable field (DEC-250 (1)).
- [x] **HC-Q47 — One small roster type for the HUD's "re-send if unchanged" rule (GL-5 targeted critic
      after DEC-221, better than the design; DEC-139).** `MatchBridge.keepUnchanged` keeps each
      unchanged HUD roster item and the last array (DEC-221 (3), B2). The critic proposes moving it
      out of `MatchBridge` to `game/keepUnchanged.ts` (a function), or to a small `PublishedRoster`
      class that holds the last array and the check, with its own unit test, the length-change
      branch included. `MatchBridge` (257 lines) would then only publish, and GL-16 and GL-7 add to
      it. The critic called today's form acceptable. Answer: build it (in GL-16, or now on GL-5), or
      keep it as it is.
  - Answered 2026-11-08 in chat (DEC-222): "(b) Build it in GL-16". To build: in GL-16 (game-loop
    plan §7), with its own unit test, the length-change branch included.
- [x] **HC-Q57 — The online Duel in the results flow: five better-than-design items and one rule
      question (critics on the #97 merge into GL-4, PR #93; DEC-139).** The merge keeps GL-5's
      results flow for a Duel (`duel-ended`, `selectMatchVerdict`, `ResultsScreen`). Both critics
      approved it and proposed:
  - (1) `selectMatchVerdict` returns no verdict for a Duel the other player left. Today it says
    `draw`, and only `ResultsScreen` overrides it; a later reader (post-game GL-10, match history)
    would count a draw. Or one bridge selector that holds all the results screen's rules.
  - (2) Publish the Duel's setup when the Duel starts, not in `prepareWorld`. The setup's team
    then always exists, and `DuelOutcome.ownTeam` with its fallback branch goes away.
  - (3) `DuelResult` (`DuelSession.types.ts`) and `DuelOutcome` (`bridge/events.ts`) hold the same
    data; make them one type.
  - (4) One rematch rule shared by the session (`canRepeatMatchSetup`) and `ResultsScreen`, in
    `bridge/` as `canConfirmSelection` is, and stated as "not after a Duel" instead of "the setup
    has rosters".
  - (5) A match-mode strategy (local, Duel) for `SessionController`, which now asks "is this a
    Duel" in `prepareWorld`, `createMatch` and `canRepeatMatchSetup`.
  - (6) Rule question: after a match ends the world runs on for 5 s (DEC-92). A Duel goes to the
    results at once, as #97 built it (the server closes the connection). Keep, or give a Duel the
    run-on (it needs the server to keep sending snapshots)?
  - Also a finished Duel has no status line under its verdict (the line comes from core's result,
    which a Duel does not have); (1) decides what it shows.
  - Answer per item: build now on PR #93, schedule, or keep as it is.
  - Renumbered 2026-11-14 from HC-Q48: the ability framework (`feat/ability-framework`, ADR 0026)
    took HC-Q48 first.
  - Answered 2026-11-14 in chat (DEC-250): "have a critic look at the open items; if they pass, put
    them in", then "option b is better. also leaving a duel when the other user is still in said
    duel counts as a loss." (1) to (4): the critic passed them and they are built on PR #93
    (`selectResultsView`, the setup published at the first snapshot, `MatchEnding`,
    `canRepeatSetup`). (5): scheduled with HC-S7. (6): option B, the run-on is built with the
    Duel's own win rules (DEC-36); until then a finished Duel goes to the results at once. A
    finished Duel keeps no status line.
  - Open until DEC-251: after the opponent leaves, does the player who stayed see VICTORY? The
    leaver takes a loss (DEC-250 (4)); the screen for the player who stayed shows no verdict until
    the owner says.
  - Answered 2026-11-14 in chat (DEC-251): "A) yes". The player who stayed sees VICTORY, with
    "Opponent left." under it. The server names that player's team as the winner of the
    `opponent-left` ending, so `selectMatchVerdict` has no Duel branch (`feat/duel-leave-victory`).
  - Critic notes on the built delta (2026-11-14), for the HC-S7 work: `createMatch` still asks
    `duel.status === 'started'` while `canRepeatMatchSetup` reads `setup.mode`, so the strategy
    should key on `setup.mode`; `MatchSetupDraft` could be a union by `mode`, so that "a Duel has
    no rosters" is a type fact. For doc-gardening: the folder table of architecture 02 has no row
    for `game/duel/` and `game/engine/net/`, which import `@eternalus/protocol` (#97).
- [x] **HC-B47 — #129 merge critic: the Cathedral gem could find its zone by the map feature, not
      by position (`refactor/map-feature-link`; DEC-139).** The player sees no change today. The
      gem glows in the colour of the team that holds the Cathedral. To find that team, the gem
      looks for the capture zone whose area covers the gem's position. After #129, the gem and
      the Cathedral zone name the same map feature, so the gem can find its zone by that name,
      as the HUD does since DEC-231. Gain: the gem stays right if the zone's shape ever stops
      covering it. Cost: a gem made with no map feature (a developer spawn, a unit test) gets no
      holder. Code: `CathedralGemSystem` (#132) uses `ZoneArea.contains`; it could match
      `MapFeatureLink`. Not built on #129, because the gem code is #132's. Build it in the next
      PR that changes the gem (the Duel gem follow-up, DEC-346), or keep the position test?
      Recommendation: build it then; it is the identity rule of DEC-231.
  - Answered 2026-11-27 (Owner Calls page v103, DEC-403): "A: build it in the next gem PR
    (recommended)". Not built yet: the next PR that changes the gem (the Duel gem follow-up,
    DEC-346) matches the zone by its `MapFeatureLink`.
- [x] **HC-Q60 — GL-16 critic round 5: one better-than-design item (`refactor/map-feature-link`;
      DEC-139).** The critic approved the DEC-255 build. `FeatureKeyedGroup` lived in the
      invariant's companion file, so the client depended on a diagnostic, not on the snapshot
      contract. Move only the type to `state/Snapshot.types.ts` beside `mapFeatureId` (the list
      stays in the invariant and is checked against it), move the list into `state/` too (the
      critic's version), or keep it as it is.
  - Answered 2026-11-15 in the question dialog (DEC-256): "Type in snapshot (Recommended)", noting
    "do whichever YOU assess is better"; the session kept that option. Built on GL-16: the type in
    `state/Snapshot.types.ts`, `FEATURE_GROUPS` `satisfies Record<FeatureKeyedGroup, unknown>`.
- [x] **HC-Q59 — GL-16 critic round 4: one better-than-design item (`refactor/map-feature-link`;
      DEC-139).** The groups `map-feature-groups-unique` checks (`FEATURE_GROUPS`) and the
      closures `MatchBridge.byFeature` takes are two copies, so the bridge could read by feature a
      group the invariant does not check. Export
      `type FeatureKeyedGroup = keyof typeof FEATURE_GROUPS` from `@eternalus/core` and type
      `byFeature(snapshot, group)` with it. Cost: one core API export, 3 bridge call sites, a fifth
      critic pass. Build now on GL-16, or keep as it is.
  - Answered 2026-11-15 in chat (DEC-255): "build it". Built on GL-16: `FeatureKeyedGroup`
    (exported as a type; where it lives: HC-Q60) and the typed `MatchBridge.byFeature`.
- [x] **HC-Q58 — GL-16 critic round 3: two better-than-design items (`refactor/map-feature-link`;
      DEC-139).** The critic approved GL-16 after the merge of GL-4 (#93). (1) Nothing in core
      checks DEC-233's rule that at most one entity of a map feature carries each group a consumer
      reads by feature id: add an invariant. (2) `Structure` and `Zone` each install
      `MapFeatureLink` from the placement with the same lines: install it once, in
      `EntityFactory`. Answer per item: build now on GL-16, or keep as it is.
  - Answered 2026-11-14 in the question dialog (DEC-252): "Add the core check (Recommended)" and
    "Build the shared install". Built on GL-16: `MapFeatureGroupsUniqueInvariant`
    (`map-feature-groups-unique`) and the install in `EntityFactory.create`. The core check takes
    a fourth critic pass, past the three-loop limit; the owner chose it.
- [ ] **HC-Q42 — Where do Legends spawn at tick 0: all at their Citadel (DEC-80), or as built (match-director critic).** DEC-80 says "All Legends spawn at their Citadel at tick 0." As built (architecture 18 §8, MS-20), each bot laner spawns at its team's end of its assigned lane, and only the Rovers (the bot Rover and the human's Legend, DEC-173) spawn at their team's Stronghold. Keep the as-built lane start for laners and narrow DEC-80 to respawns, or spawn every Legend at its Citadel and let laners walk to their lanes?
- [ ] **HC-S7 — Scheduled: split `Simulation.ts` and `SessionController.ts` below the ~300-line
      guide (PR #68 review, follow-up 3).** `Simulation.ts` (461 lines) holds start-up helpers
      (`spawnRoster`, `spawnRovers`, `spawnBot`, `buildWorld`, `createControllers`,
      `defaultContent`) that build the match but do not run it; they can move to their own class.
      Six open PRs edit the file (#56, #57, #58, #64, #66, #67), so the split waits until they
      merge. `SessionController.ts` (327 lines): its asset loading (`loadAssets`,
      `releaseAssets`, `publishLoaded`, `publishProgress`) is the part to move out. Nothing to
      answer unless you want it sooner.
  - 2026-11-04 (match-director critic round 2, #4): on `feat/match-director`, `Simulation.ts` is
    618 lines; `spawnRovers` and `spawnBot` are gone. Its roster helpers (`spawnRoster`,
    `planLanes`, `humanSlotOf`, `controllerOf`, `spawnSlot`, `strongholdOf`, `legendRefusal`)
    are one responsibility: the split is a `RosterSpawner` class. #56, #57, #58, #66 and #67 have
    merged; open PRs #64 and #32 still edit the file. `SessionController.ts` is 326 lines.
  - 2026-11-14 (HC-Q57 (5), DEC-250 (2)): the `SessionController` split also takes the match-mode
    strategy: `LocalMatchStart` and `DuelMatchStart` in a `Record<MatchMode, …>` registry, keyed
    by the setup's `mode`, so that `createMatch` and `canRepeatMatchSetup` hold no Duel branch.
- [ ] **HC-S8 — Scheduled with GL-3: filter the timeline rules by action kind (match-director
      critic).** `validateGameConfig` reads every timeline entry as `enter-phase`: the rules "at
      least one `enter-phase` entry" and "the first `enter-phase` entry ends the countdown" count
      any entry. When `spawn-sovereigns` lands (a tick-0 entry), filter by action kind, or the
      default config becomes invalid. Nothing to answer.
- [ ] **HC-S9 — Scheduled with GL-3: command logging after the end (match-director critic).**
      Once the match has ended, every bot and human command logs INFO `core.commands` during
      the 5 s run-on (DEC-92). That can flood the client's TRACE ring, which is the error-report
      evidence. Decide the log level or a one-line summary when GL-3 builds the end. Nothing to
      answer.
- [ ] **HC-S10 — Scheduled with GL-3: the FR-002 acceptance test through `Simulation`
      (match-director critic).** The FR-002 test ("kills a King at tick T, receives `match-ended`
      and a `MatchResult` at tick T, no further commands") runs on a test entity with
      `WinObjective` today, because no shipped kind has the component. Add the test through
      `Simulation` when GL-3 gives the sovereign the component. Nothing to answer.
- [ ] **HC-S11 — Not chosen for GL-5: keep the `selection` assets on a rematch (GL-5 critic round
      2, B4; DEC-213).** On a rematch, `ResultsState.exit` releases `selection` and `loading`
      loads it again at once. Releasing it only on the routes to `menu` saves one reload; plan
      §4.5 step 5 would change by one line. Low value. Nothing to answer unless you want it.
- [ ] **HC-S1 — Suggestion, not built: countdown urgency.** At 10 s or less, a stronger glow, a
      1 Hz pulse and screen-reader lines at 10 and 5 s. If you want it, it comes back as a
      `creative` row: a data-selectable variant with your static original kept live (DEC-53).
  - Answered 2026-10-28 with HC-S5 (below): on by default, once you name the enhancements.
  - 2026-10-29: chosen as UE-01, on by default, with a slightly larger pulse on the number from 5 s
    (HC-S5, DEC-100).
- [ ] **HC-S2 — Suggestion, not built: HUD value transitions.** 200 ms transitions on the bars, the
      cooldown sweeps and the XP ring between updates. If you want it, it comes back the same way
      as HC-S1, after a paint check on a slowed-down CPU.
  - Answered 2026-10-28 with HC-S5 (below): on by default, once you name the enhancements.
  - 2026-10-29: chosen as UE-02, on by default (HC-S5, DEC-100).
- [ ] **HC-S3 — For Phase 5 sprint 5.5 (architecture 13 §7 schedules the accessibility minimums
      there): the in-game reduced-motion setting.** Apply the setting (FR-084) to every
      reduced-motion rule, including the background layers' own rules (today `ThemedBackground`'s),
      not only the global `--motion-*` tokens: one mechanism for the OS and the in-game source,
      with a test that each module's media rule has its in-game twin. Nothing to answer now.
- [ ] **HC-S4 — Better than the design, not built: the level number's grain from your own render
      (OD-3).** CD-25 draws the "42" grain with an SVG noise filter, which cannot place your
      speckles. The asset work of 2026-10-18 also built and measured a hybrid grain field ("option
      A"): your frame's grain, rendered from your file and painted through the digits. On your
      frame's "42" it equals your render, by construction (its glyph pixels are solved from that
      render); on any other number it shows the grain of a duplicate, with your noise's settings
      and statistics but the speckles in other places. When built, it added 1,194 B to the match
      assets (3,022 B at device pixel ratio 2). If you want it, it comes back as a data-selectable
      variant with CD-25's filter kept live (DEC-53), rendered again from your file, because the
      agents' scratch copy no longer exists. Nothing to answer unless you want it.
  - Answered 2026-10-28 with HC-S5 (below): on by default, once you name the enhancements.
  - 2026-10-29: chosen as UE-04, on by default (HC-S5, DEC-100).
- [ ] **HC-S5 — The UI enhancements follow-up: choose what to build (pointer).** Your playtest of
      2026-10-24 found the screens working and left visual polish and HUD changes for later (see
      Done). The enhancements suggested so far (HC-S1 to HC-S4 and the research's ideas) are
      specified in `docs/plan/ui-enhancements-plan.md`, each with its trigger, timings,
      accessibility limits, data switch and tests, for one follow-up pull request (unscheduled: its
      task line for Phase 6, sprint 6.3 waits for your answer here as HC-T1 row T-152; your own
      UI/UX list is separate, for Sprint 3, HC-U1). Each keeps your Figma original live, and the
      original stays the default until you say otherwise (DEC-53). (1) Which do you want: UE-01
      countdown urgency, UE-02 HUD value transitions, UE-04 your own grain on the "42", UE-05 card
      hover lift, UE-06 one lock-in flare, UE-07 low-health pulse, UE-08 idle shimmer, UE-09 panel
      cross-fade, UE-10 button motion, UE-11 ready flash, UE-12 level-up flare? UE-03 (your in-game
      reduce-motion setting applied everywhere, HC-S3) comes first whatever you choose. (2) LOCK IN
      leaves the screen in the same click, so UE-06 needs the screen to stay for its 0.6 s, or plays
      on the pre-launch screen instead: which? (3) For each one you want: on by default, or your
      original by default? (4) UE-07's low-health threshold: 25 % (the plan's recommendation) or
      your value? Your polish notes, when you have them, become new rows in the same plan.
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "Build these, switched on by
    default (note: UE ids)", with no note. So each enhancement you pick is switched on by default,
    with your Figma original kept live and selectable (DEC-53). **Open, for you:** which ones? The
    note was empty. Until you say, the plan keeps all eleven (UE-01 countdown urgency, UE-02 HUD
    value transitions, UE-04 your grain on the "42", UE-05 card hover lift, UE-06 lock-in flare,
    UE-07 low-health pulse, UE-08 idle shimmer, UE-09 panel cross-fade, UE-10 button motion, UE-11
    ready flash, UE-12 level-up flare), each on by default. (2) is answered by your locked view: the
    screen now stays after LOCK IN (DEC-60), so the flare plays there. (4) UE-07's threshold stays
    at the plan's 25 % unless you give another. HC-T1 row T-152 waits for your list; its wording now
    says "on by default".
  - Answered 2026-10-29 (build-plan question P1: "Please give me an HTML page to review decisions,
    as per spec"; then the review page, in chat): all eleven, "P1 low-health threshold: 25 %", and:
    "All approved. Minor changes: at 5 seconds remaining, urgency countdown should have a slightly
    larger pulse on the number. Idle shimmer should pulse every 5 seconds instead of 7. Level-up
    flare could be more dramatic and the colour should match the theme, not be light blue. We use
    gold, red, and bronze often." Recorded as DEC-100; `docs/plan/ui-enhancements-plan.md` now has
    your values for UE-01, UE-07, UE-08 and UE-12, and every enhancement on by default. **Waits for
    the build**, and HC-T1 T-152 for your approval.
  - 2026-11-02: the rows were applied (DEC-142, da57c29).
- [ ] **HC-U1 — For Sprint 3: your functional UI/UX improvements to the HUD and character select
      (not urgent; you supply the list; OD-39).** On 2026-10-25 you judged the visuals good enough
      for the MVP and said your functional UI/UX improvements can wait for Sprint 3 (HC-C1). Send
      the list when Sprint 3 starts. It is not a defect list and does not block this pull request.
      Three visual residuals travel with it (reference 15): CD-25's mask on the level number
      (HC-C1 (1)), CD-30 (the glow floor and Select Class's open label-glow residual) and CD-38
      (the staff in a Magus player's weapon panel).
  - Answered 2026-10-28 (the non-blocking decision page, in chat): "List in the note": "Not sure
    what CD-25, CD-30 and CD-38 are." Your list came with the eight visual defaults (HC-Q6): "this
    may help: Eternalus Improvement Notes 1. Zoom the minimap so it fits the local area into the
    compass space, rather than placing the whole, zoomed-out map with black empty space around it.
    Local (seen) area + a reasonable amount of space outside of what the user can see (e.g., 400
    world units in every direction with the user in the centre, represented by a red, stylized
    chevron). 2. Ability cards glow gold when they're fully cooled down, not just all the time
    (e.g., ult and gadget 2). Red fill starts at the bottom of the frame and loads to fill the frame
    with red, turning gold and glowing when ready. Resets colours after ability is used. 3. prettier
    Esc menu 4. new area for match clock (top middle of screen? current clock is meant to act as a
    count-down until the crystal shatters. perhaps something needs to change here. maybe the crystal
    gets a CSS mask and starts almost fully see-through, then from the bottom to the top it becomes
    more visible as it loads toward explosion time (I think that's at 20 mins?)". These four notes
    are your Sprint 3 list. The three register rows that travel with it, explained: **CD-25**, the
    grain on the HUD's level number ("42"): your Figma draws it with a speckled noise that a browser
    cannot copy exactly, so the build draws a similar grain with a noise filter; the pixel audit
    leaves the number's area out (a "mask") once you sign the row (HC-C1); HC-S4 offers a closer
    option, your own grain painted through the digits. **CD-30**, the glows on LOCK IN, Select Class
    and the countdown: they use the blur the audit measured as closest to your Figma, and what is
    left is Figma's own dithered glow, which a browser cannot reproduce (a "floor"); Select Class's
    label glow is a little further off than the others and is listed as open. **CD-38**, the weapon
    panel of a Magus player: your HUD frame draws only the Vanguard's battle axe, so the build shows
    the staff from your alternate class layout; your HC-F6 note ("empty weapon container") may mean
    it should stay empty (asked in HC-F6).
  - Note 1 superseded 2026-11-05 (the note above stays as written): DEC-182 sets the local minimap
    view at radius 200 world units (not 400), with a centre marker (a white ring) in place of the
    red chevron, and a click that moves the camera. DEC-187 adds the unit dots. Built on
    `feat/local-minimap`. Notes 2 to 4 are unchanged.

- [ ] **Combat — friendly fire (PR #34, `feat/combat-damage-pipeline`).** No reference doc says
      whether allies can hurt each other. The combat pipeline ships `FriendlyFireStep` as the
      default: no damage between entities on the same team (Legends never hurt allies; neutral
      bosses and camps never hurt each other); environment damage and teamless targets (trees)
      always pass. Confirm, or say which hits should go through. Removing it is one line in
      `combat/defaultDamageSteps.ts`.
- [ ] **Combat — better than the design, for sign-off (PR #34).** (1) 05 §9's fixed named
      stages are a list of `DamageStep`s whose order is `combat/defaultDamageSteps.ts`, so a new
      rule is one class and one line; (2) `defaultStrategyRegistry.ts` is a typed record per
      behaviour instead of `registry.register()`, so a missing strategy does not compile;
      (3) `DamagePipeline.apply` takes `GameState`, not `SystemContext`, so handlers and listeners
      can call it. 02, 04, 05 and 17 already describe the built version; approve or say what to
      change.
- [ ] **Combat — `no-death-without-killer` checks a different hole than 15 §3 (PR #34).** The
      15 §3 row checks that every `entity-died` carries a resolvable `DamageSource` (the type
      already forces one). The built invariant checks that every `died` removal had an
      `entity-died` with its killer this tick, which catches `Health` written around the damage
      pipeline (the requirements' "dies without another entity or a defensive tower killing it").
      Proposal: the 15 §3 row covers both, (a) now and (b) "the attacker resolves in the store"
      with abilities. Approve, or say what to change.
- [ ] **Status effects — numbers and rules to confirm (SCRUM-228, PR #35).** Modifiers now
      multiply (`op: 'mul'`, 05 §8), per your review. (1) If you want additive stacking
      instead, say so: it is one line in `StatusEffects.recompute`. (2) `stun` defaults to 1 s
      (more-abilities §7 says 0.5–1 s per source); each ability will pass its own once abilities
      land. (3) Blind spends a basic attack as a miss (`attack-missed`); ability damage still
      lands. (4) Better than the design, for sign-off: the component caches its multiplier
      table when its list changes (05 §8 recomputes per tick), and `StatusEffectApplier` is the
      one way in (05 §3 has effects call `StatusEffects.apply`; 03 names `StatusEffectSystem` as
      the `status-applied` emitter). (5) Not built yet: `polarity`, `controlClass` /
      `control-immune` (stun-lock risk once a producer reapplies stun), `onExpire` (crushed →
      slowed), bleed ignoring shields, concussion's aether cost, blind's vision cut, a max-health
      stat for the FR-029 aura. Confirm or correct.
      (6) 2026-10-29 (`feat/status-control-immune`): `polarity`, `controlClass`, `onExpire` and
      `control-immune` are built from 05 §8 and more-abilities §7. Kinds mapped to `controlClass`:
      hard control → `hard` (stun, crushed), control-lite → `soft` (concussion, blind), the rest
      `none`. `control-immune` refuses every `hard` status, so it also blocks `crushed`, which §7's
      kind calls hard control but its immunity list (stun, knockup, pulled, taunted) leaves out;
      and no `control-immune` follows `crushed`. Confirm or correct.
      Answered 2026-10-30 (DEC-99 (a)): `crushed` is hard control; `control-immune` blocks it. It
      also follows it (derived from more-abilities §7, not asked).
      (7) Still open after (6): a `stun` refreshed before it runs out (`refresh` restarts its
      timer) never expires, so `control-immune` never follows; a producer that reapplies every
      second keeps a 2 s stun up forever. What guarantees the recovery window: a hard status
      cannot be refreshed while active, a cap on total stun time, or something else?
      Answered 2026-10-30 (DEC-99 (b)): refresh stays; a re-applied stun restarts its timer.
  - Decision: DEC-40 to DEC-42 (`docs/reference/game-design/13-owner-decisions-log.md`,
    2026-10-16, PR #36). DEC-42's open questions are their own item (PR #36).
- [ ] **MS-28 — plan every AI-driven enemy in the minion plan (changes DEC-47's split).**
      SamarjitBhogal asked (2026-10-25) for the minion plan to cover enemy bots of every
      entity type. Proposed in doc 18 MS-28 and `docs/plan/minion-system-plan.md` (phases M6
      to M8, coverage table §1.1): camps and checkpoint assist spawns (3.4), bosses (3.6),
      A\* for Legends (3.2), and the Rover and bot ability use (3.7) move to the minion plan's
      breakdown. Nothing is dropped and the work still ships in Phase 3's weeks. Sprints 3.5
      and 3.8 stay in the Phase 3 plan, and turrets stay with the `Turret` (sprint 2.3). (1)
      Sign off the move, or keep DEC-47's split. (2) Which team do checkpoint defenders fight
      for: the zone's owner, the team being captured against, or neutral? (3) Does their leash
      follow the capture zone (doc 18 §7.1)?
  - Decision (SamarjitBhogal, chat, 2026-10-27): (1) signed off, except bosses: the minion
    system does not control bosses, so `BossController` stays in Phase 3 sprint 3.6 and the
    plan has no M7; every other mob type may be driven by the minion system. (2) The team that
    owns the checkpoint. Docs 18 MS-28 and §7.1, 07, 11 §4, the Phase 3 plan and the minion
    plan updated (PR #43). Awaits the decisions log.
- [ ] **Checkpoint defenders — leash (doc 18 §10, item 4).** Still open after the MS-28 answer.
      Does a defender's leash follow the capture zone (its radius; `Recommendation:`), or is it a
      radius of its own in the checkpoint table? And are the defenders of a point no team owns
      yet neutral (`Recommendation:`)? Nothing is built on this until M6.
- [ ] **Weapons — numbers and default weapons (SCRUM-183 / SCRUM-287, branch `feat/weapons`).**
      The weapon slice is built (05 §10 Implementation status), but no doc has per-weapon numbers
      (`balancing.md` only names `content/weapons/*.ts`). Placeholders shipped (2026-10-25, all
      `TUNE`, Claudio's pick): Legends have no attack of their own; Warrior → `raptor-talons`,
      Sentinel → `wuuthrad`, Magus → `magus-staff` (melee only), each with its class's
      `balancing.md` basic attack. Confirm or correct. (1) Weapon numbers (damage, reach, interval): do the
      `balancing.md` class numbers (Warrior 45 / 0.7 s, Sentinel 90 / 1.2 s, Magus 40 / 0.9 s)
      become each class's default weapon, or do you set them per weapon? Reach has no source.
      (2) Which weapon each Legend spawns with until loadouts exist (SCRUM-290): the unique ones are
      Short blades (MVP-if-time), Barricades (post-MVP) and the Magus Staff (needs ranged).
      (3) OK that the first slice is melee only? Ranged waits for projectiles (SCRUM-169);
      `onHit`, heavy and parry wait for the ability framework (4.2). SCRUM-287's "validation
      rejects a class-locked weapon in the wrong loadout" waits for `WeaponAllowedRule`
      (SCRUM-290).
  - Answered for point (2) (DEC-57, 2026-10-28; built by DEC-387 on `feat/start-weapons`,
    2026-11-26): each Legend spawns with the start weapon of its sub-class. The Zealot has the
    Raptor Talons, the Templar the dual blades, the Paladin the great sword, the Bulwark Wuuthrad
    and every Magus Legend the staff. The Colossus's Bastions wait for HC-Q118. This note does
    not answer points (1) and (3), so the box stays open.
- [x] **ObjectPool — pooled `GameEvents` payloads (SCRUM-427, branch `feat/object-pool`).** The
      `ObjectPool` base is built in `utils/` (phase 1 plan, sprint 1.2: "pool resets fields on
      acquire and nulls references on release"). The item's "done when" (high-frequency
      `GameEvents` payloads come from the pool) is **not wired**, because it clashes with how
      events work today: `GameEvents.emit` keeps every payload in the recent-events ring buffer
      (diagnostic reports), and handlers (`GameState`, `ProgressionSystem`, the client via
      `Simulation.on`) may keep a payload after `emit` returns. A recycled payload would silently
      change those records. Options: (1) pool only projectiles first (04 §11), and keep event
      payloads unpooled until profiling shows GC pauses (NFR-023 soak); (2) pool payloads and copy
      them into the ring buffer, with a rule that handlers never keep a payload. Which one?
      Option (1) also means updating 02-coding-principles (Object Pool row) and the phase 1 plan
      item, which list event payloads as pooled; 04 §11 already names only projectiles.
      Option (2) also needs a snapshot rule: payloads hold nested references (`DamageSource`,
      `memberIds`, `bars`), so the ring buffer would need a deep or immutable copy, not a shallow one.
  - Answered 2026-10-30 (DEC-94): option (1), pool projectiles only; payloads stay unpooled until
    profiling shows GC pauses.
- [ ] **PR #30 — schedule occupancy-driven cutaways** (owner: Gurshaan). A building's roof opens
      today only when it is clicked; no plan item has the roof open while a unit is inside it.
      The PR #30 notes said "Phase 2 sprints 2.1 and 2.4", but those sprints are the Structure
      family and walls/gates. Which sprint gets occupancy-driven cutaways, or are they post-MVP?
- [ ] **PR #30 — tick order in the design text (DEC-121 (c))** (owner: sholtzman). The code runs
      `MovementSystem` → `CollisionSystem` → `SpaceSystem` → `PathingSystem`, pinned by a test;
      architecture 10 §8/§9 and 18 §3.2 still put collision after pathing. Edit and apply Draft 1
      and the first §3.2 part of Draft 2 in the PR #30 review work folder
      (`pr30-g1-round3/design-drafts.md`).
- [ ] **PR #30 — tower-horde deploy in the design text (DEC-133)** (owner: sholtzman; doc 18
      owner SamarjitBhogal). A horde that spawns inside a tower walks straight out with no brain
      and stops deploying once its body stands wholly on walkable ground, or at its exit;
      architecture 18 §3.2/§5.2 still say the lane field leads it out. Edit and apply the rest of
      Draft 2 in the same file.
- [ ] **PR #64 better than the design? (critic round 6, 2026-11-03)** — `MatchBridge` finds each
      capture point's zone by position: core's `Simulation.spawnZones` puts a zone on its map
      feature's position, and the client relies on that (a whole-match test in
      `createBrowserMatch.test.ts` guards it). The critic suggests that a zone's `EntitySnapshot`
      carries its map feature id, as a map object carries `mapObjectId`. Then the link is a field,
      not an unwritten contract between the packages. It also settles two meanings of `pointId`:
      core's capture events name the zone's entity id, the HUD's `CapturePointStatus.pointId` is
      the feature id; they meet when architecture 12 §8 turns `capture-point-owner-changed` into
      `point-taken`. It is a core API change (`EntitySnapshot`). Build it on #64, or later with the
      `point-taken` wiring?
  - Answered 2026-11-09 (DEC-231): "build now", by the game-loop session. It is plan task GL-16
    (`refactor/map-feature-link`, stacked on GL-5). Close this item when that PR merges.
- [ ] **FR-071 still names the `returning` state (PR #56, DEC-155)** (owner: sholtzman,
      `docs/requirements/06-mvp-requirements.md`). FR-071 gives the minion FSM as
      `marching → engaging → returning`. Since DEC-155 it is `marching ⇄ engaging`: a leash break
      rests the mob at once and its movement walks it back. Its acceptance text ("returns to its
      lane when the leash expires") still holds. Update the FSM wording, or say to keep it.
- [ ] **PR #56 — your "edge dance" idea for guards, kept for when towers shoot (sprint 2.3)**
      (DEC-144). You asked whether a guard should be "more aggressive and willing to leave the
      circle a little" when a Legend dances at its edge, and return to its post if it still cannot
      hit it. You chose to skip it for now: with no rest and guards that defend each other, a melee
      dance does not pay, a ranged Legend dances farther than "a little", and tower fire answers
      it. When projectiles land, decide: (a) drop the idea, or (b) build it (a guard follows past
      the circle by a set distance for a set time, then walks back; doc 18 §7, the guard aggro
      content and `guard-within-leash` change). Or say what to do.
- [ ] **GL-Q22 — The sovereign's spawn request: Samarjit agrees its shape before GL-3 starts
      (asked 2026-10-31; blocks GL-3; game-loop plan §4.3).** GL-3 spawns each team's sovereign
      through `SpawnSystem`, which Samarjit owns with the minion system doc (18). No branch has
      the `spawn-requested` event yet: today `SpawnSystem` takes requests only from the
      `state.hordeRequests` queue (doc 18 §3.2, "queues one **horde request**"). The draft
      (`eternalus-agent-work/game-loop-plan/gl3-spawn-request-draft.md`) adds one event,
      `spawn-requested { team, definitionId, position }`. The `spawn-sovereigns` timeline action
      emits it on tick 0, once per Citadel. `SpawnSystem` keeps the request and, in its next pass,
      builds one unit through `EntityFactory`, counts it against the unit cap and announces it
      with `entity-spawned`, so the sovereigns exist from tick 1. No horde record, no reply event.
      (1) Post the draft's comment on PR #56 (Samarjit's M2c, which rewrites `SpawnSystem`'s
      spawn points), or say where. (2) The agent records Samarjit's answer here and lands it in
      doc 18 §3.2 with GL-3. (3) Your structures doc (07) §6 says "`SpawnSystem` walks every
      `Spawner` in id order and emits `spawn-requested` events that `EntityFactory` fulfils",
      but your match director doc (12) §2 says the director emits it and `SpawnSystem` fulfils
      it. Approve that GL-3 changes the 07 sentence to match 12 (it is not in the edits you
      accepted on 2026-10-29). **Recommendation:** post as drafted; approve (3).
  - Decision (2026-10-31): (1) "C1: INBOX + post on #56 (Recommended)": the comment goes on PR
    #56. (3) "Yes, match 12 (Recommended)": DEC-136, which also covers 07 §11's event list.
    **Open:** Samarjit's answer on #56. Tick this item when it is recorded here.
- [x] **Out-of-combat healing — five rules DEC-188 and DEC-215 leave open (2026-11-07,
      `feat/out-of-combat-heal`, critic r1).** Each stays as built until you answer. Reply per
      question (`Q-D: A`).
  - **Q-D:** A blocked or zero-damage hit on a structure (an unbreakable gate or Stronghold):
    does it mark that structure as under attack, which stops its heal bonus? (A) only hits that
    deal damage **[built, recommended]**; (B) any attack.
  - **Q-E:** The band in front of a Stronghold gate: (A) outside the heal zone **[built,
    recommended]**; (B) inside it.
  - **Q-F:** A human who hits an unbreakable gate or Stronghold deals no damage, so stays out of
    combat and heals while attacking (bots and minions skip such targets). (A) keep as built
    **[built]**; (B) any attack swing puts the attacker in combat.
  - **Q-G:** Is a hit on the `stronghold` palace map object (its own entity, 10000 health) a hit
    on "the Stronghold itself" (DEC-215 (2))? (A) no **[built]**; (B) yes.
  - **Q-H:** The heal zone is read once from the map, so the ground of a destroyed shield wall
    stays outside the zone. (A) keep **[built]**; (B) the ground joins the zone when the wall
    falls.
  - **Answered 2026-11-09 by DEC-225** (decision page 2): Q-D, Q-F, Q-G and Q-H (A), as built.
    Q-E: "only the area inside the stronghold. doors/gates not included. must be inside the
    structure (at least half the entity, as other areas are also done)": the centre-point rule
    of every zone, as built; no code change.
- [x] **Out-of-combat healing — better than the design, not built, for sign-off (DEC-139;
      2026-11-07, `feat/out-of-combat-heal`, critic r1 items (2) to (6)).** Approve each to
      schedule it, or say no.
  - (2) Inject `HealingZones` (or its shape strategies) from `DefaultSystemPipeline`; today
    `OutOfCombatHealingSystem` builds it in its constructor.
  - (3) Compute the fort boxes once and share them with `PathingSystem` (`fortBoxesOf`; INBOX
    C1/H1 on PR #75, `docs/playtest-rulings`): `MatchWorld` keeps a box per structure id, and
    `fort-box` stops building its outline each tick.
  - (4) One structure-spawn function for `Simulation.spawnStructures` and the test fixture
    `spawnMapStructures` (they already drifted once).
  - (5) One list of shield kinds in `map/` (`HealingZones.SHIELD_KINDS` and the
    `strongholdEnclosure` filter); take the rear edge from the cliff geometry
    (`strongholdCliffs`) or a side helper, not `x < width/2`.
  - (6) `zoneOf(shape, structure, team)`: the team comes from the structure; key the Stronghold
    interiors by feature id.
  - Critic r2 (2026-11-07) adds: (7) `CombatClock.isQuietFor(tick, ticks)`, so the
    out-of-combat test is written once (the system computes it twice; a bot Survive check, a HUD
    cue or aether regen would copy it). (8) A `state/` tally that writes the clock, as
    `AllyDamageTally` does, so "last fought" is a match fact and the heal system only reads it;
    today the clock exists only when the heal system runs. (9) `Entity.ensureComponent(type,
create)` for the find-or-add pattern (three copies: `StuckSystem`, `VeterancySystem`,
    `OutOfCombatHealingSystem`). (10) One production map-object factory for `Simulation` and the
    test fixtures (extends (4)).
  - Critic on the #64 merge (2026-11-08) adds: (11) One fort geometry for heal and capture. The
    heal `fort-box` zone is the tower's `Footprint` box (walls and gateways, DEC-215 (4)); the
    capture zone's `zoneAreaOf` rebuilds the fort court from `BUILDING_GEOMETRY.fort` (court
    only, DEC-145 (a)). The extents differ on purpose, but a fort size change in one place would
    not reach the other; derive the capture court as an inset of the same fort box.
  - **Answered 2026-11-09 by DEC-225:** (2) to (10) approved for the tidy PR (decision page 2);
    (11) approved, "One source" (question dialog): the capture court comes from the capture
    fort's drawn wall box, inset by the wall thickness, in the tidy PR.

## Requests for the agent - THESE SESSIONS ARE NO LONGER AROUND; THESE DECISIONS MUST BE MADE BY UPCOMING SESSIONS

- [ ] DEC-298 (5), (7) — Selected-subclass portrait follow-up. Carry the credited Juggernaut portrait with its notice intact for the class-project MVP and replace it after delivery. Build the selected, forward-facing character cutouts using the Oracle reference and propose their actual encoded bytes for review. DEC-378 (4) (2026-11-26) adds the five non-Magus sprite sheets of PR #170 (Zealot, Templar, Paladin, Colossus, Bulwark; 1x and 2x): they ship for the class project, and they are replaced after the MVP too.
- [ ] **Build DEC-420 (4), (7) and (9): no ability casts in the air, the Fury dash on Q, one
      movement path (2026-11-27).** Owners: (4) the session that merges the second of PR #183
      (the jump) and PR #123 (the ability framework) into phase/3; (7) and (9) the session that
      merges the second of PR #183 and PR #136 (the Vanguard kit). (4) A Legend in the air (`Jump`
      is airborne) casts no ability; attacks stay allowed. Put the check in #123's
      `CastValidator`, the one place that refuses casts. (7) Space always jumps; the Fury dash
      (`granted`, PR #136) moves from Space to Q. (9) Jump momentum, the dash and knockback move
      a Legend through one shared path; build the "held in place" check (the countdown hold or
      `cannot-move`) once there, as `JumpSystem` and `MovementSystem` now each have their own.
      The knockback is `Movement.pushBy` (#164): today a push moves a Legend in the air once and
      the Legend keeps its takeoff velocity (`MovementSystem`). That is today's behaviour, not an
      owner ruling: the shared path keeps it until doc 10 §3's impulse model or an owner call
      changes it.
      Traps: #136 binds `granted: Space` on its own line of `keybindings.ts`, so the merge shows
      no text conflict and leaves two actions on Space; `InputMapper.test.ts` uses `KeyQ` as its
      unbound sample key (move the sample to another unbound key; keep the test). **Owner answer
      needed first:** `knockup` (#123) and `furyWindup` (#136) carry `cannot-move`, so after the
      merge a knock-up or the Fury windup ends a jump in the air as a stun does (DEC-420 (5)); the
      owner has not ruled on that. Done when the three are built with tests and the PRs are in
      phase/3.

- [ ] **Make the tower horde test and the Duel kill-target test faster (DEC-289, 2026-11-20;
      widened to both slow whole-match tests by DEC-325, 2026-11-22).** Owner: to be assigned.
      Both core tests build a whole map and match, then play for many ticks.
      `Simulation.mapObjects.test.ts`, "walks every tower horde out of its tower and on up its
      lane within 12 seconds (DEC-133, seed %i)", does this for each of its three seeds (1, 2,
      10): the countdown, then up to 12 s of play. One seed takes about 3 s locally without coverage,
      but up to 65 s under coverage on the windows-latest CI runner (PR #122, run 44714237495,
      2026-11-20). `Simulation.duel.test.ts`, "ends the match for the first team to reach the
      kill target", fights a Duel to two kills; it took up to 61.7 s under coverage on the
      ubuntu-latest runner (PR #122, run 44872612846, 2026-11-21). DEC-289 and DEC-325 gave the
      two tests their own 120 s time limits (`HORDE_WALK_TIMEOUT_MS`, `KILL_TARGET_TIMEOUT_MS`)
      until they are faster. A CPU profile of the slow Duel tests (2026-11-21) puts most of the
      time in building the map: `WorldMap.stampFootprint` and `cellsInside`, and
      `LaneFlowFields`; DEC-227's 2.5 m nav cells made that build about 3 times slower. Done when
      both tests run well under 60 s on both CI runners and both constants are removed, with every
      assertion kept, all three horde seeds kept (seed 10 covers critic round 3, M-A) and the Duel
      still fought to its kill target.
  - **2026-11-22, horde test step 1 done (`chore/horde-test-speed`, into PR #152):** the A\*
    queue keeps each queued cell's estimate, so a queue compare no longer computes the heuristic
    again (HC-B32 moved that key into the shared queue); state hashes do not change. Horde test,
    local, with coverage, per seed: 12.2-12.6 s before, 8.6-9.0 s after. The rest of the cost:
    after the tower hordes spawn, no straight line is clear, so every bot Legend decision runs an
    A\* search to its goal. Next step: remove `HORDE_WALK_TIMEOUT_MS` after PR #84 (bot A\*
    waypoint cache) reaches PR #152's line (both together: 5.0-5.1 s locally), with CI times on
    both runners as the proof. The Duel test part is not started.
- [ ] **PR #30 renderer follow-up** — Owner: Gurshaan. Separate caching/batching and close-view
      material detail from the map PR; retain all renderer-specific tests with that change.
      Keep draw order inside SceneView, address renderer file length and the capture layer,
      and measure Match.render p95 while the camera moves at 1080p, DPR 2 (target ≤ 8 ms).
      Depends on the map PR landing; preserve the stable Match explorer signatures. See
      [round-2 B3](https://github.com/SamarjitBhogal/eternalus/pull/30#pullrequestreview-5708899077).
- [ ] **PR #22 input follow-up** — Owner: sholtzman, HUD/character-select branch. Arbitrate raw
      left-click roof toggles against the attack binding after PR #30 merges.
- [ ] **PR #22 toolbar follow-up** — Owner: sholtzman, HUD/character-select branch. Move map
      toolbar state from game/useMatch into the bridge after PR #30 merges.
- [ ] **PR #64 density follow-up** — Owner: sholtzman, HUD/character-select branch, after PR #64
      merges. Show each team's density % (its share of `CaptureSnapshot.presence`) in
      `ObjectiveTracker` while the player's Legend stands in a zone (DEC-145 (c), owner answer A).
      The HUD branch's snapshot fixtures also need the new fields: `EntitySnapshot.area` and
      `CaptureSnapshot.presence`. Whichever of PR #64 and the HUD PR lands second makes
      `ZoneArea.contains` and the HUD PR's `findBuildingAt` (its DEC-149 (6)) share one
      point-in-footprint predicate (`footprint.some(isPointInPolygon)`). Share the predicate, not
      `findBuildingAt` itself: a zone asks whether a point is on its own floor, and `find` returns
      only the first of two overlapping footprints. (2026-11-03: done on #64 after the HUD PR
      merged into it: `isPointInAnyPolygon` in `utils/geometry.ts`. The density % part is open.)
- [ ] **GL-15 capture and hold points (DEC-214)** — Owner: sholtzman, `feat/capture-scoring`
      (base `feat/match-scoring`). FR-007's capture points (3 team-only points per checkpoint a
      team's push reaches) and hold points (1 team-only point per full minute of pooled held
      time) at DEC-131's values; present Legends' `checkpointsWon`. The owner approved a separate
      PR only if it is assured to happen: its PR opens after GL-4's and merges right after it.
      Close this item when that PR merges.
- [ ] **GL-16 map-feature link (DEC-221 (3); GL-5 critic round 3, B1)** — Owner: sholtzman,
      `refactor/map-feature-link` (base `feat/results-flow`; built now, DEC-231). A `MapFeatureLink`
      component, set from a placement's map feature id, on structures and capture zones. The
      snapshots read it instead of `instanceof Structure`, and `MatchBridge` binds a capture site
      to its zone by that id, not by position. Close this item when its PR merges.
      Its critic round 1 better-than-design items (one feature may back several entities; one
      `MatchBridge.byFeature` helper) were answered 2026-11-09 (DEC-233): "A: build both
      (Recommended)", built in GL-16.
- [ ] **GL-17 entity component query (DEC-229; GL-15 critic round 2, better than the design)** —
      Owner: sholtzman, `refactor/entity-component-query` (base: the phase branch after #79 and
      #85 merge; they change `EntityStore`). A read-only query port on `EntityStore` for the
      entities that carry a given component, beside `SpaceQuery` and `PathQuery`.
      `CaptureHoldRule` takes it instead of the whole `GameState`, and the capture-point lookups
      of `CaptureHoldRule`, `CaptureProgressBoundsInvariant` and `CaptureSystem` move to it. Close
      this item when its PR merges.

- [ ] **Session C → Sam (2026-10-08, `feat/player-input`):** the keyboard now produces an
      `InputIntent`, but core's `intent` command is still `UnsupportedCommandHandler`
      (`TODO(sholtzman)`), so `Match` turns the intent into `move`/`stop` itself (09 §11). Should I
      write `PlayerController` + the `intent` handler (11 §4.1) in core, or is it yours? Either is
      fine; until then WASD works through `move`/`stop`.
- [ ] **Session C → Sam (2026-10-08), better than the design? (optional, no pressure):** (a) the
      focus-loss release (`blur`/`visibilitychange`) lives in `useMatch` instead of `Match`
      (09 §2), so `Match` uses no browser API (09 §10); (b) devices are polled and mapped inside
      `DeviceIntentSource` behind `Match`'s `IntentSource` port instead of in `Match.tick()`
      (13 §6.2), so `Match` never knows which devices exist. Yes → I update 09 §2 and 13 §6.2;
      no → I move both into `Match`.

- [ ] **Session A (from session B, updated 2026-10-07):** PR #13 merged the phase branch with
      `feat/map-generator`: B's files and `components/TeamMembership.ts` now use `Team` from
      `teams/teams.types.ts`, `polarPoint` and the wall-ring test call
      `utils/deterministicMath.ts`, and `index.ts` exports only `config/`'s `MapConfig`. Left for
      session A, the stand-in swap: `DEFAULT_MAP_CONFIG` → `createDefaultGameConfig().map`;
      `validateMapConfig` → `validateGameConfig` (same rules plus `navCellSize`); `MapRandom` /
      `map/Rng.types.ts` → `SeededRandom` and `utils/Rng.types.ts` (`next()` is `nextFloat()`);
      `DEFAULT_MAP_LAYOUT.navCellSize` → `config.map.navCellSize`; then delete the local
      `MapConfig` in `map/MapGenerator.types.ts`.
- [ ] **Session C (from session B, 2026-10-07; owner-approved, DEC-20):** the simulation kernel
      (PR #13) leaves these to session C. The B-owned lines named here are C's to change, an
      exception to the ownership table (`docs/agents/prompts/2026-10-03-ultracode-sessions.md`
      §2.6). Read 03 §12 and 15 §13 ("Implementation status") first.
      (1) `Simulation.ts`: pass `createDefaultEntityRegistry()` to its `EntityFactory` (marked
      `TODO`) so `dev-spawn` finds kinds; make `systems/defaultSystemPipeline.ts` (02 §9) the
      default of its `systems` parameter; wire `DebugConfig` there too, and if that takes the
      constructor past four parameters switch to `SimulationOptions` (03 §6, CONTRIBUTING §4)
      and tell session H in this file.
      (2) `commands/defaultCommandHandlers.ts` and `commands/handlers/`: replace the
      `UnsupportedCommandHandler` lines for `move` and `stop` with real handlers when
      `MovementSystem` lands (recipe R16); the other unsupported commands wait for their systems.
      `commands/` may not import `components/` (02 §2): reach `Movement` through a `state/`
      helper, as `EntityStore.countOnTeam` reaches `TeamMembership`, or ask Sam here to widen
      `commands/`'s imports first.
      (3) `commands/handlers/DevRemoveEntityHandler.ts`: hand removal to your `DeathSystem` (marked
      `TODO`; 03 §4 makes it the only `entity-removed` emitter). `DevSpawnHandler` keeps spawning
      directly until `SpawnSystem` exists (a later phase).
      (4) `state/StateHasher.ts`: add every new component's simulation fields to `fieldsOf`
      (03 §9).
      (5) `entities/EntityFactory.ts`: take ids from `utils/IdGenerator` (03 §2).
      (6) With the `InvariantRunner`: add `GameState.recentCommands` (recorded by
      `Simulation.step()`), typed structurally like `GameEventMap`'s `command-rejected`
      (`{ tick: number; command: { readonly type: string } }`) because `state/` may not import
      `commands/` (03 §4); add `LogRecord.context` in `diagnostics/Logger.types.ts`; report
      violations with the `invariant-violated` `DiagnosticEvent` already declared (15 §4–§5).
      (7) `state/GameEvents.types.ts`: import `ShieldBar` from `components/Health.types.ts` once
      `Health` has shields.
      **Status (session C, 2026-10-07, branch `feat/entity-systems`):** (1), (2), (4), (5), (6)
      and (7) done. `Simulation` now takes `SimulationOptions` (`config`, `seed`, `logger`,
      `systems?`, `debug?`, `content?`) and builds `DefaultSystemPipeline` (movement, death,
      invariants) when `systems` is omitted; its factory uses `createDefaultEntityRegistry()` and
      `loadDefaultContent()` (PR #14, DEC-21/22). (2) steers through
      `EntityStore.steer`; new reject reasons `invalid-direction` and `not-movable`. (6) ships
      `no-removal-without-cause`, `health-within-bounds` and `finite-transforms` (the 15 §3 name
      for the prompt's NaN-transform check). **(3) is still open**: see the request below.
- [ ] **Session C → Sam (2026-10-07): deferring `dev-remove-entity` to `DeathSystem`.** Routing
      the removal through `DeathSystem` (a removal request in `state/`, drained by the system)
      changes when the entity leaves within the tick, so `wanderSeed7.replay.ts` checkpoints
      change. Options: (a) **Recommended** — do it and re-record the fixture in the same PR;
      (b) keep the handler's immediate removal (today; `DeathSystem` removes only the dead).
      Also a question: the invariants in `diagnostics/` read `components/` (`Health`,
      `Transform`, `Movement`), which 15 §3 needs but 02 §2 does not list. May `diagnostics/`
      import `components/`? If yes, I'll update 02 §2 and the core folder table together.
- [ ] **Session C → session H (2026-10-07): `Simulation` takes one options object.** Call
      `new Simulation({ config, seed, logger })` instead of passing four arguments; omit
      `systems` to get the default pipeline and pass `debug` for the invariant level (architecture
      03 §6, 15 §2). Branch `feat/entity-systems`.

- [ ] **Session C → Sam (2026-10-07, PR #17): 2 optional ideas, no pressure.** Yes, no or "not
      now" are all fine; a no means I switch back to the documented design. 1. **`DefaultSystemPipeline` and `DefaultInvariantRunner` are classes** instead of the
      `defaultSystemPipeline.ts` / `createDefaultInvariants()` functions in 02 §9 and 15 §2. 2. **`InvariantViolationError` carries the seed, and each `Violation` its severity**, so a
      test failure prints everything needed to reproduce it (15 §2).

- [ ] **Session C → Sam (2026-10-08, PR #14 review): proposed, design text unchanged until you
      answer.** Each one is how the code works today; say yes (I update the doc) or no (I change
      the code).
  - (1) `passiveOptions`: a class chooses between passives (Magus: Studious or Necromancy),
    while 04 §5 has a single `passiveId`.
    Update 2026-11-23 (DEC-330): a spec now has one `passiveId`, taken from its class's
    `passiveOptions` (Studious is now Erudition).
  - (2) `obstacleType`: `ObstacleDefinition.kind` stays `'obstacle'` (the entity class) and
    tree/rock/bridge go to `obstacleType`. It fixes the conflict between 04 §1/§5 and 07 §9.
  - (3) `Collider` fields: 04 §3 → 10 §4's `isStatic`/`isEnabled`/`isUnbreakable`.
  - (4) Shield naming: 04 §3 → 07 §2's `shields`/`addShield`/`removeShield`.
  - (5) **Doc conflict:** 10 §4 puts collider shapes in `physics/`, but 02 §2 forbids
    `components/` → `physics/`. Meanwhile they stay in `components/Collider.types.ts`.
  - (6) `packages/core/AGENTS.md` folder table: `content/` is "Data only", but it now also has
    `ContentCatalogue`, the validator and `loadDefaultContent()`. Proposed wording: "Definitions
    keyed by kebab-case id, plus the catalogue, its rules and the loader".
  - (7) 03 §12 "Implementation status" is out of date, and PRs #14 and #17 leave it unchanged
    until you approve new text. Proposed replacement for its bullets:
    - `Simulation` takes `SimulationOptions` (`config`, `seed`, `logger`, `systems?`, `debug?`,
      `content?`); `content` is a `DefinitionSource`, `loadDefaultContent(config.tickRate)` by
      default. Its `EntityFactory` uses `createDefaultEntityRegistry()`; omitting `systems` gives
      `DefaultSystemPipeline` (movement, death, invariants). No `exportReplay()` or `dispose()`.
    - `move` and `stop` steer through `EntityStore.steer`; `attack-target`, `cast-ability`,
      `intent` and `dev-set-controller` stay `not-supported` until their systems exist.
    - `DeathSystem` removes only entities whose health reached 0 until `dev-remove-entity` is
      routed through it (open below) and `SpawnSystem` exists.
    - `Movement` works per tick: `advance()` accelerates along the heading with no `|dv|` clamp,
      and without a heading slows by `acceleration` per tick instead of friction (10 §2);
      impulses, friction and the clamp arrive with knockback (Phase 2).
    - `GameState` keeps `recentCommands` and the seed for diagnostic reports; no `world`,
      `teams` or `hordes` yet.
  - (8) The core lint (ADR 0013) comes back as its own PR with an ADR for your sign-off, encoding
    02 §2's per-folder import lists, not rings.
  - (9) 07 §13 still says shield bars stay in "source id order"; per your optional item they now
    keep tower creation order (DEC-20). Proposed: reword that note.
  - (10) 04 §13: `EntityFactory.create(kind, definitionId, placement)` stands in for 04 §6's
    `spawn` (it resolves the definition and checks its kind once; adding to the store stays with
    the caller until `SpawnSystem`). Proposed: add that as an implementation-status note.

- [ ] **Session H → Sam and session F (2026-10-07, PR #18): two notes, no pressure.** (1) The log
      sinks (`SinkLogger`, `ConsoleSink`, `RingBufferSink`) are new files in
      `apps/client/src/data/logging/`, where 15 §4 puts them; that folder is session F's, so F
      should know they exist. (2) `GameLoop`'s first frame only sets the time origin, so 08 §3's
      `runFrames(2, 16.7)` example gives 0 ticks, not 1 (recorded in 08 §11). OK to keep?

- [ ] **Session C/H → Sam (2026-10-09, PRs #18 and #19): proposed "Implementation status" notes
      for 08 (§11) and 09 (§11).** AGENTS.md asks for one, your #14 rule asks for approval first,
      so the docs stay unchanged until you say yes. Interim differences in #18:
  - `FrameScheduler`, `RafFrameScheduler`, `FakeFrameScheduler` and `GameLoop` live in
    `game/engine/loop/`; the `Clock` is session D's `SessionClock`. `useMatch` stamps log
    records with `performance.now()` until it is wired.
  - `Camera` keeps `lookAt`/`visibleArea` and adds `track`, `zoomTo` (clamped), `contains` and
    `worldToScreen`/`screenToWorld` with an explicit `Viewport`; `MinimapProjection` arrives
    with the minimap work (SCRUM-151), which also draws entity markers.
  - `ViewRegistry` resolves kind, then family, then `DefaultEntityView` and reports each
    unknown kind once (built by `views/defaultViewRegistry.ts`); `LegendView` is a placeholder.
  - `Match` takes the player's intent through an `IntentSource` port; no `MatchBridge`,
    `PerfMonitor` or `MatchScreen` yet. `GameCanvas` owns the `Match` through `useMatch`. The
    player's Legend spawns with `dev-spawn` until `SpawnSystem` exists.
  - The first frame after `start()` only sets the time origin (asked below).
  - `Match.destroy()` stops the loop and its subscription; `useMatch` destroys the injected
    renderer and camera. `EntityLayer` does not cull yet.
  - The log sinks live in `data/logging/` (15 §4); the overlay cannot read the ring buffer yet.
  - `Canvas2dRenderer` scales X and Y separately, so a window that is not 16:9 stretches the
    64 × 36 m view.

  In #19 (input), 08 §11 would add that `Match` implements input's `Projection` port
  (`screenToWorld` only) over the camera and takes the intent from `DeviceIntentSource`; and 09
  §11 would record:
  - `InputSnapshot` has `keys`, `keyLabels`, `mouseButtons` and `pointer`; `wheel` and
    `gamepads` come with what needs them. No `poll()` and no `FakeInputDevice` yet; the
    `describeInputDevice` contract suite runs for both devices.
  - `InputMapper` indexes chords by `chordKey` itself (no injected `BindingResolver`) and has no
    `clientActions` yet. `Projection` lives in `engine/input/` with only `screenToWorld`
    (02 §3 lets `game/input/` import `engine/input/` types only). `ActionState` carries the
    pointer so `toIntent` can project it.
  - `Match` turns the intent's `move` into `move`/`stop` and drops `aim` and `triggered` until
    core's `PlayerController` handles `intent` (11 §4.1).
  - `useMatch` releases the devices on `blur`/hidden `visibilitychange` and binds the `wasd`
    preset until settings supply saved bindings. A minimap click is also an `attack` press until
    the minimap consumes its clicks (SCRUM-151).

- [ ] **F → G (2026-10-06): mount the pause overlay.** `ui/screens/MatchScreen.tsx` renders
      `<PauseOverlay />` from `ui/hud/PauseOverlay.tsx` unconditionally; it renders nothing
      unless `session.overlay` is `'pause'` or `'settings'`.
- [ ] **F → session H / the `Match` owner (2026-10-09): settings in the match.** PR #19 merged
      before F, so F's merge took F's input layer (DEC-26) and adapted `DeviceIntentSource` to its
      snapshot (`mouseButtons` is a `Set` of `MouseEvent.button` numbers, no `keyLabels`). Left
      for `Match`/`useMatch`: start from the player's bindings instead of `PRESETS.wasd`, re-read
      them on each `settings` bus event (`mapper.setBindings(s.bindings)`), and toggle the pause
      overlay on a `pause-menu` press edge (`open-overlay` / `close-overlay`), so the pause key is
      the player's binding.

- [x] **Fix PR `fix/horde-leave-stronghold` → Sam (2026-10-30), better than the design, please
      sign off:** hordes spawn inside the Stronghold's blocking footprint (doc 18 §3.2), and §5.2's
      "no heading onto unwalkable ground" then held every minion forever. The PR (1) lets a mob
      standing on unwalkable ground walk straight out to its slot, and (2) when separation would
      push a mob onto unwalkable ground, keeps its own heading instead of holding (crowds at a
      wall deadlocked). Doc 18 §5.2 is updated in the same PR. Yes / no / change?
  - Decision (sholtzman, chat, 2026-10-30): accepted as an interim fix on the phase branch
    (DEC-126). The #38 fix (`fix/minion-m1-review`) replaces (1) with the flow field that leads
    out of every blocked corridor cell (MS-31) and (2) with the turn at a wall (MS-35); doc 18
    §5.2 and doc 10 §9 and §12 say so.
- [x] **#38 fix → Sam (2026-10-30), better than the design:** doc 18 §4 holds a horde's anchor
      only while its leader fights, so the anchor marched on while other members fought. The fix
      holds it while any member has an attack target; in the 900 s soak (seed 1) skipped spawns
      fell from 66 % to 33 %.
  - Decision (sholtzman, chat, 2026-10-30, Call 5): "fix and get the fighting / proceeding
    working"; the critic ruled this rule better than the design. Built as MS-33 on
    `fix/minion-m1-review`; doc 18 §1 and §4 and the minion plan §3 updated.
- [ ] **HC-B10 hook tests in `npm run check` (DEC-276 critic; better than the design, owner
      approved 2026-11-19)** — Owner: sholtzman, a `chore/` harness PR after
      `chore/stop-hook-changed-files` merges. Run `node --test scripts/**/*.test.mjs` (the hook
      tests and `scripts/coderabbit/`) from `npm run check`, so CI runs them on Linux and Windows.
      First make them pass on Windows: with `shell: true`, cmd.exe drops the quotes in the first
      test of `scripts/hooks/hookInput.test.mjs`; the signal test is POSIX-only and skips itself
      on Windows. Update the CI gate row in `docs/process/guardrails.md` and doc 16. Close this
      item when its PR merges.
- [ ] **HC-B11 guard on progress entry files (DEC-277 critic; better than the design, owner
      approved 2026-11-19)** — Owner: sholtzman, a `chore/` harness PR after
      `chore/progress-entry-files` merges. A check in `npm run check` that fails when a commit
      edits an entry file in `docs/plan/progress/` that already exists on the base branch (new
      files pass), plus a `.coderabbit.yaml` path rule for `docs/plan/progress/**` that says
      entries are append-only records. The same check fails on any file in `docs/plan/progress/`
      other than `README.md` whose name does not match the entry pattern (critic round 2, owner
      sign-off pending). Update the docs check row in `docs/process/guardrails.md`. Close this
      item when its PR merges.

- [ ] **Bot path cache (DEC-240, 2026-11-10)** — Owner: unassigned, own branch. A bot searches
      A\* again on each blocked decision. On 2.5 m cells (DEC-227 (Q-A)) a search costs about 4
      times what it cost on 5 m cells: with a horde at every lane tower, 13.6 ms a tick against
      5.2 ms (a full normal match shows no change). Keep each bot's path and re-plan only when its
      goal moves or `WorldMap.version` changes (architecture 11 §6 names this as the next step).
      Note: on seed 1, nine routes of 650 to 810 m between tower forts on opposite sides of the map
      still settle more than 24000 cells; no bot took such a route in the test. Also (critic r3
      BTD2): one A\* work budget a tick, counted in searched cells and shared by bot searches and
      `StuckSystem` plans; `maxDecisionsPerTick` and `STUCK_DETECTION.maxPlansPerTick` count
      searches, and DEC-240 makes one failed search up to 4 times dearer. Evidence:
      `eternalus-agent-work/tower-ruins-and-routes/astar-finding-2026-11-10.md`.

## Feedback

- [ ] Answered below questions, or called out in section header.
- NEW REQUIREMENTS:
  - By the end of Sprint 3, two new items must be implemented, and therefore we must plan for them:
    - 1. Multiplayer support
      - We must be able to have at least 1 player playing against another.
      - We have decided the best way to have this work is to do a second game mode called "Duel"
      - Duel has matchmaking, looking for any other player currently waiting in a Duel queue
      - Duel spawns both players inside the Cathedral where the doors are closed and the surrounding world is deactivated to no longer spawn units or carry structures (environmental buildings, trees, etc., unaffected)
      - The players compete in a 1v1, first-to-10-kills match with a match-point system
      - After each kill, like in a standard fighting game, the players reset. any damage done to the map during this battle remains in place; only the players reset.
      - Ultimate abilities have continuous cooldown, while other abilities do not
        - Meaning: Your cooldown for an ultimate persists through life and death, where your other abilities have standard cooldown and reset to fully cooled down upon death
      - We would like to set up a simple database in the future where we can track player's profiles, game IDs, stats, etc
      - Tracking stats / history will allow us to also implement performance-based matchmaking, prioritizing better players against better players (more wins against better players, fewer losses against worse players, win streak, losing streak, number of total matches played online and offline, etc)
    2. Speed and Support
    - Our second requirement is to make a server capable of supporting hundreds or thousands of concurrent players
    - This would mean that scalability is now something that needs to be considered
    - e.g., 50 players doing solo 10v10 battles against bots, 10 players in 1v1 duels, 6 players idle on home screen, 3 logging in, 1 logging off, etc.
    - Prep for this will also put us on the right track to eventually have the 10 v 10 games being all players, while still supporting the large legions of mobs.
    - This should actively be planned for, but is not yet a hard requirement (not until sprint 3)

## Done

- 2026-12-06 — **Your answers HC-B81 and HC-Q169: the #150 join keeps what is built (DEC-478,
  DEC-479)** (`feat/vanguard-veil-hamstring`, PR #150): (HC-B81) "A: 7.5 m, as built": the
  Greater Boss's leash check allows 7.5 m, so a fight with a Berserk Sentinel does not report a
  false fault; play does not change. (HC-Q169) "A: both parts, as built": Berserk makes both
  parts of the Sentinel's speed-up 20% faster, the fast part to walk speed and the slow ramp to
  full speed. Nothing new is built. Design doc changed: architecture 05 §18 (the `acceleration`
  stat). Decision: DEC-478, DEC-479.

- 2026-11-27 — **Your answer HC-Q131: the 2-level limit of a mini boss kill includes the corner
  camp's clear bonus (DEC-423)** (`feat/corner-camp-clear-bonus`, with DEC-393): nothing changes
  in play. A new test in `xpSources.test.ts` fails if a later tuning lets the corner boss's XP
  plus the corner camp's bonus give a Legend a third level. Decision: DEC-423.

- 2026-11-27 — **Your answers HC-B55 and PR153 (1b), (2b) and (2c): the corner camp pays the clear
  bonus too (DEC-393)** (`feat/corner-camp-clear-bonus`, a follow-up to PR #153): DEC-375 stands
  (only the Legend that killed the camp's last mob gets the bonus), and the corner camp now pays
  it like a forest camp. Its mini boss still pays its XP to the whole team. Your "near the camp"
  defaults (PR153 (1b)) are recorded; under DEC-375 they change nothing. Decision: DEC-393.

- 2026-11-27 — **Your answers HC-B54 and HC-B50: a unit plans again when the map changes
  (DEC-379, DEC-392)** (`fix/bot-replan-on-map-change`, a follow-up to PR #84): your v98 answer
  on the bot path cache stands over DEC-373 (HC-B54 A), and stuck detours follow the same rule
  (HC-B50 B). A bot's cached waypoint and a stuck unit's detour waypoint both keep the map's
  version, and a new version plans the way again. Replaces DEC-373. Decision: DEC-379, DEC-392.

- 2026-11-27 — **HC-B64: the snapshot names the jump height `elevation` (DEC-420)** (`feat/legend-jump`,
  PR #183): you chose B, rename now. The snapshot group is `elevation: { height }`; the `jump`
  command, the `Jump` component and the `jump` input action keep their names. Decision: DEC-420.

- 2026-11-27 — **HC-B65: one movement path for jump, dash and knockback (DEC-420)**
  (`feat/legend-jump`, PR #183): you chose A. The second of PR #183 and PR #136 to merge builds
  the one shared path. Decision: DEC-420.

- 2026-11-27 — **Your answer on HC-B58: the corner boss levels (DEC-402)**
  (`fix/corner-boss-levels`): "A: the corner boss levels, like the other neutral mobs". The
  `corner-camp` guard plan now has `canLevel: true`, so the corner boss gains veteran levels from
  its kills of minions, guards and camp mobs, as the other neutral mobs do. This changes (d) of
  DEC-376 (next entry). Design doc changed: architecture 18 (the minion XP rules and the M6c
  paragraph). Decision: DEC-402.

- 2026-11-27 — **Your answers on HC-Q132: Avalanche, three cases (DEC-425)** (`feat/class-passives`):
  (1) "B: the building loses 5%; the Sentinel is not stunned and loses no health"; (2) "A: full
  speed until Avalanche ends (6 s) — tuneable post game-testing"; (3) "A: it bounces back 3 m and
  is not stunned". During Avalanche, a hit on a tower or the Stronghold takes 5% of its health, and
  the Sentinel is not stunned and loses no health. After a wall breaks, the Sentinel keeps full
  speed until Avalanche ends (6 s, a tuning value). A wall that cannot break bounces it back 3 m,
  with no stun. Not built yet: Avalanche comes with the Sentinel ultimates. Decision: DEC-425.

- 2026-11-27 — **Your pick on HC-B51, one way for an ability step to put on a status**
  (`feat/magus-passives`, PR #166): "A: keep it (built, recommended)", recorded as DEC-419. A step
  puts on a status only through `CastContext.applyStatus`, which credits the caster and always
  stretches the time. Architecture 05 §18 now says signed off.

- 2026-11-27 — **Your answer on HC-Q117: Avalanche at a wall (DEC-404)** (`feat/class-passives`):
  "A: Avalanche breaks the wall segment or gate at once and goes through. The Sentinel loses no
  health". During Avalanche, a hit on a breakable wall segment or gate breaks it at once, and the
  Sentinel goes through. That hit costs the Sentinel no health. Outside Avalanche, the DEC-367 rules
  apply. Not built yet: Avalanche comes with the Sentinel ultimates. Decision: DEC-404.
  Still open (the card did not ask): tower and Stronghold hits during Avalanche; the speed after
  the breach; a hit on a wall that cannot break. Owner Calls card HC-Q132 asked them: see the
  DEC-425 entry.

- 2026-11-26 — **Minion M6c interpretations approved as built (DEC-376)**
  (`feat/minion-m6c-defender-followups`, PR #173): you approved (a) to (g) as built (the 10 m from
  where the last defender fell, the damage-biased share with an even split when Legends dealt
  none, the clearing team by the last killer, no corner-boss levelling, `rallied` for levelling
  guards, no XP for a set emptied by cancels, and the owner-change pass rule). Decision: DEC-376.
  (d) is changed by DEC-402 (2026-11-27): the corner boss levels.

- 2026-11-26 — **Camp rewards: the clearing Legend is the last killer; the three critic refactors
  are dropped (DEC-375)** (`feat/camp-rewards`, PR #153): you chose "as built" for who gets the
  camp clear bonus (the Legend that killed the camp's last mob; nobody when a minion or turret
  does) and dropped B1 to B3. Closes "Camp rewards" and "`feat/camp-rewards` critic (2026-11-22),
  better than the design". Decision: DEC-375.

- 2026-11-26 — **Bot path cache: "one leg late" accepted (DEC-373)** (`feat/minion-bot-path-cache`,
  PR #84): you chose (a), accept as built. The cache holds no grid version; a way that opens while
  a bot walks a cached leg is found at most one leg late. Doc 11 §6 states it. Decision: DEC-373.

- 2026-11-26 — **Your answers on HC-B44, the three follow-ups to the frame checks**
  (`docs/rule7-frame-latency`, PR #149): recorded as DEC-368. (1) "None, but do not count the
  first frame after a start or a pause, and allow one frame of up to 50 ms when the terrain
  changes". (2) "Yes, round first and pick the limit from the page". (3) "Write "two 60 Hz
  frames"". `PerfMonitor` is not built, so the change is docs only. These are your design docs:
  architecture 08 §9 (new "Two 60 Hz frames" and "Missed-frame count" terms; `PerfMonitor` does
  not record the skipped interval, rounds each interval and takes the first edge from
  `crossOriginIsolated`); phase 6 sprint 6.1 (the oldest-laptop gate, the bridge test); phase 3
  sprint 3.2 (terrain gates: at most one missed frame); and pointers to the count in the plan
  README, phase 1 and phase 6. Five points are not your words, so DEC-368 records them as
  readings: the zero limit is now yours, not a `Recommendation:` number; a pause also covers a
  hidden tab; a terrain change is a destruction (a structure, an obstacle or a felled tree), not
  a gate that opens or closes, because gates open many times a minute; the 50 ms allowance is one
  frame for each terrain change; "two 60 Hz frames" is 33.6 ms in the game.

- 2026-11-25 — **Your pick on HC-B28, frame checks** (`docs/rule7-frame-latency`, PR #149):
  recorded as DEC-336. "Fix all three: bucket edges at one frame, 25 ms (missed) and 50 ms; one
  definition in 08 §9; the gates count missed frames". `PerfMonitor` is not built, so the change
  is docs only. These are your design docs: architecture 08 §9 (the two definitions, the new
  histogram edges, the frame-time budget row), architecture 15 §6 (points to the new edges), the
  plan README §5 "Render frame rate" row, phase 1 (sprint 1.4: the success metric and the
  `PerfOverlay` task; the phase table), phase 6 (sprint 6.1 success metric and the phase table)
  and rule 7 of the UI enhancements plan (a pointer to 08 §9). Seven points are not your words,
  so DEC-336 records them as defaults: the gates keep the median and add "no missed frame"; the
  limit is zero missed frames in the 60 s segment (a `Recommendation:` number); in the game "one
  60 Hz frame" means at most 16.8 ms as Chrome reads it, because the game page is not
  cross-origin isolated; the tick and render histograms of architecture 15 keep their buckets;
  rule 7 points to 08 §9; a bucket holds the frames up to and including its edge; the overlay
  reads the median from the first bucket. The critic's three follow-ups are card HC-B44 (open,
  above) (answered 2026-11-26: DEC-368).

- 2026-11-23 — **Your answers on the five Cathedral gem cards (DEC-346)** (`feat/cathedral-gem-hittable`,
  PR #132): recorded as DEC-346. The gem blocks movement (an unbreakable plinth under it) and a
  touch no longer strikes; a death by the gem counts for the victim's last enemy damager within the
  30 s assist window, else nobody's kill or XP; both "tick" readings stay; the Cathedral interior
  builder is split and camps and the gem share one "never damaged" entry. Closes "The Cathedral
  gem: four rules DEC-292 leaves open", "split the Cathedral interior builder" and "one shared
  'never damaged' structure entry". Decision: DEC-346. The Duel design (circle strike, laser) is a
  follow-up PR once the six "GEM duel" cards are answered; your camp question is a new item.

- 2026-11-23 — **Your answers on the wall turret cards HC-Q90, HC-Q91 and HC-Q94** (PR 4, #163,
  `feat/wall-turrets`): recorded as DEC-341. HC-Q90: a turret takes damage only after 2 of the 3
  buff towers of its side are down, like its wall (as built). HC-Q91: a destroyed turret's pylon
  stays as a ruin and blocks; a fallen tower's fort now also draws as ruins (one rule for every
  structure body). HC-Q94: the turret switches at once to an enemy Legend that hits your Legend
  (as built); FR-073 now says so. HC-Q92 and HC-Q93 stay open above with notes.

- 2026-11-22 — **Your pick on HC-B22, how rule 7 measures performance** (`docs/rule7-frame-latency`):
  recorded as DEC-328. Option A: rule 7 is now "p95 within one 60 Hz frame, and no more missed
  frames (intervals over 25 ms) with the enhancements on than in the control with them off". The
  test page is served cross-origin isolated, so the 16.8 ms pass of DEC-299 (3) ends. The other
  frame-time targets now read "one 60 Hz frame": architecture 08 §9, the plan README §5, phase 1
  and phase 6. These are your design docs. Three points are not your words, so DEC-328 records
  them as defaults: missed frames are compared at the same CPU speed, over the same number of runs
  for each condition, with on and off runs alternating; "one 60 Hz frame" means ≤ 16.67 ms; the
  page is isolated with the COOP and COEP headers.

- 2026-11-21 — **Rule 7 frame latency, your question on DEC-299 (3)** (`docs/rule7-frame-latency`):
  the 16.8 ms readings are not latency. Chrome rounds the timestamps of a page that is not
  cross-origin isolated to 0.1 ms, with jitter, so a 60 Hz frame (16.67 ms) reads 16.5 to 16.8 ms.
  A blank page with no game code reads the same spread as the HUD test page, and the mean interval
  is 16.666 ms on both (one HUD run 16.71: one missed frame); a cross-origin-isolated blank page
  (0.005 ms steps) reads 16.66 to 16.67 ms. Two of 40 runs at CPU ×4 missed one frame (33 ms), one
  of them on the quiet machine in the control with every enhancement off: not explained. The three
  long tasks at CPU ×4 are the test page loading, before any measured frame, so they do not touch
  rule 7. Each is 11 to 14 ms at full speed and about 50 ms at ×4, the long-task limit, so a run
  counts 2 or 3 of them (49.2 and 49.9 ms were not counted). Why the first runs counted none is not
  found: replayed today in their order (warm-up on the HUD soak scene first), runs count 0, 1 or 2
  (9 runs, one 0), against 2 or 3 when warmed up on the countdown scene, so the order changes the
  count; how is not known. In the UI enhancements plan, rule 7 (your text) now gives the reason in place
  of the pointer to this request. HC-B22 asks whether rule 7 should count missed frames. Details:
  `docs/plan/PROGRESS.md`, 2026-11-21.

- 2026-11-21 — **Your picks on the Cathedral gem (DEC-291, DEC-292)** (`feat/cathedral-gem-hittable`,
  PR #132, which now also carries PR #124): recorded as DEC-291 and DEC-292. The gem keeps its
  10 × 16 diamond and shows the holder's colour (blue Light, blood-red-purple Dark, purple-violet
  neutral); it is its own unbreakable body; a hit or a touch stuns and burns the hitter, and the gem
  pulses and glows purple, brighter and wider with more hits. Closes "The Cathedral gem's look",
  "The gem's lightning on attackers: 11 open rules" and "a general retaliation rule vs a gem-only
  one" (built gem-only, with its statuses and glow as content: `CATHEDRAL_GEM`). Three rules the
  ruling leaves open are a new item under Decisions.

- 2026-11-21 — **Your pick on HC-B17, a browser-support line** (`refactor/countdown-hud-units`):
  recorded as DEC-316. Architecture 13 §7 "Styling" now says, in your words: browser support is a
  baseline, plus newer CSS behind `@supports` with a fallback, as DEC-312 does. You named no
  baseline, so no browser versions are listed.

- 2026-11-20 — **Your pick on HC-B15, one fit source for the HUD and the countdown**
  (`refactor/countdown-hud-units`): recorded as DEC-312. (c) CSS typed arithmetic: the match-start
  numeral is in HUD units again and off the select artboard, so the HUD has one fit source; its
  glow still grows with it. Your "sure keep it" keeps a fallback for browsers without typed
  arithmetic (Safari before 26, Firefox before 158): there the numeral is a 216 HUD-unit font and its
  glow stays at the select size. Architecture 13 §3 and reference 15 CD-49 are amended.

- 2026-11-20 — **Your answers on the countdown pull request #138** (`feat/match-start-countdown`):
  recorded as DEC-299. UE-01's look stays as built. The match-start numeral is the character
  select's numeral enlarged on the select artboard, so its glow grows with it, at a 216 px font
  size (10 % smaller than 240). Rule 7's limit is one 60 Hz frame, so 16.8 ms passes; why frames read
  16.8 ms is the request "Rule 7 frame latency". The structural tests stand for the screen-reader
  lines, and the pull request says no screen reader was run. Reference 15 amends CD-48 and CD-49.

- 2026-11-20 — **Built under your standing rule for better-than-design items (DEC-223, DEC-232)**
  (`feat/match-start-countdown`): the countdown critic's BTD2, BTD3, BTD5 and BTD6, recorded as
  DEC-286, and BTD4, recorded inside DEC-285. BTD5 appends one bullet to your design text,
  architecture 13 §7 "Screen-reader lines": one live region, and every screen-reader line goes in
  through `useLiveRegion`.

- 2026-11-20 — **Your answers on the DEC-278 critic, round 1 (the match-start countdown)**
  (`feat/match-start-countdown`): recorded as DEC-282 in
  `docs/reference/game-design/13-owner-decisions-log.md`. The phase marks count from the
  countdown's end; core's `MatchResult.matchTicks` is the match time; one shared countdown with
  UE-01's urgency on the character select and the match-start overlay, with UE-03 and the
  `uiEnhancements` switch built in the same PR; the bridge's countdown derivation is signed off.
  Reference 15 registers UE-01 as CD-48.

- 2026-11-20 — **Legend respawn, interim (`fix/legend-respawn`, PR #100, GL-12).** Answered by
  DEC-295 (owner, 2026-11-20): the same Legend object waits and returns reset (full health and
  aether; ultimate charge kept apart), a bot laner re-plans its lane by the current threat, a
  returning Legend ignores every cap, and a fallen Legend's body stays on the map greyed out. Built
  in PR #100, with DEC-186's "pay on respawn". Critic items (a) `createWithId` and (d) the
  factory coupling are gone with the redesign; (b) the ultimate charge waits for #123, which the
  kept Legend object carries through death; (c) the loadout survives death, and of the cooldowns only the ultimate's charge and cooldown do, other abilities coming back fully cooled down (FR-117, no ability cooldown state exists yet); (e)
  polling just before `DeathSystem` stays (it also keeps XP earned later in the same tick).

- 2026-11-03 — **PR #56 — the `returning` state (DEC-144 G).** Decision (SamarjitBhogal,
  2026-11-03, recorded as DEC-155): (b) merge it into the resting state. `LeashBehaviour`, `MinionController` and
  `GuardController` now run `marching ⇄ engaging` and `holding ⇄ engaging`; a leash break rests
  the mob at once and its movement walks it back. `isHome`, `isAtSlot`, `reformDistance` and the
  minion controller's `formations` content are gone. Doc 18 §5.2, §6.1, §7 and §9 follow.

- 2026-11-02 — **Hordes pile up at a gate that is not breakable yet (PR #56 soak, 2026-10-31)**,
  closed with no option chosen, as the decision page said unless the owner objected. The pile-up
  came mostly from opposing hordes walking through each other after a short fight, not only from
  MS-12's hold at the gate. The fix is MS-36 (DEC-144, "distance, then time"), PR #56. The same
  soak after the fix (seed 1, bots, 3 lanes, 900 s, cap 300) skips 0 % of horde spawns for both
  teams (dark was 15.78 %), with 0 crossings in 300 s with and without bots. The opening hordes
  now meet and fight at the lane centre. Options (a) to (c) stay available if a soak shows a pile
  again.

- 2026-11-02 — **Your answers on the HUD PR's critic loop 3 (HC-Q34)** (`feat/hud-plan-b6`):
  recorded as DEC-153 (a click on the building the Legend stands in attacks; one narrow re-check
  of the loop-3 fix, which approved) in `docs/reference/game-design/13-owner-decisions-log.md`.
  HC-Q34 is ticked.
- 2026-11-02 — **Your answers on the HUD PR's critic loop 2 (HC-Q33)** (`feat/hud-plan-b6`):
  recorded as DEC-150 (a plain click on the world attacks with the explorer shown), DEC-151 (three
  code tidies, built) and DEC-152 (a crash report's replay keeps the map inline) in
  `docs/reference/game-design/13-owner-decisions-log.md`. HC-Q33 is ticked.
- 2026-11-02 — **Your answers on the HUD PR's critic loop 1 (HC-Q31, HC-Q32)**
  (`feat/hud-plan-b6`): recorded as DEC-147 (the minimap toggle stays as a player option, sprint
  5.4), DEC-148 (the leave-interior task is dropped) and DEC-149 (six better-than-design items
  built; the player's Legend id stays with the game-loop lane) in
  `docs/reference/game-design/13-owner-decisions-log.md`. HC-Q31 and HC-Q32 are ticked.
- 2026-11-02 — **Your answers on the crash popup (HC-Q30) and the doc-edit rows (HC-T1)**
  (`feat/hud-plan-b5`): recorded as DEC-139 to DEC-143 and DEC-154 in
  `docs/reference/game-design/13-owner-decisions-log.md`. Code: `62652b0` (your texts, and the move
  from pre-launch to the menu for a crash). Docs: 52 rows applied in `da57c29`; T-199 changed
  (DEC-143) and is redrafted with the phase merge. HC-Q30 and HC-T1 are ticked.
- 2026-10-30 — **Your acceptance of the crash-report ADR and your HC-B4 answer**
  (`feat/hud-plan-b5`): recorded as DEC-124 (ADR 0025 accepted, its three open questions answered
  as recommended) and DEC-125 (an optional field that old saves lack needs no new save version) in
  `docs/reference/game-design/13-owner-decisions-log.md`, with notes on DEC-115 and DEC-116. ADR
  0025 says accepted, and each open question carries your answer. HC-Q27 and HC-B4 are answered
  and ticked, with notes under HC-Q8, HC-Q25 and HC-Q26; the persistence architecture's status
  note records DEC-125. HC-T1: T-202, T-203 and T-207 redrafted, T-208's status changed, 14 new
  rows (T-213 to T-226), 53 pending. Build-plan step 12 (the core replay export, the writer, the
  popup) is now being built in `feat/hud-plan-b5`.
- 2026-10-30 — **The critic's check of batches 3 and 4 (loop 3, the last)** (`feat/hud-plan-b3a`):
  the test of which user agents count as Apple devices is back (`game/isAppleUserAgent.ts`), a
  test pins the order the controller keeps, and two doc nits. Nothing new to decide; HC-Q27 and
  HC-B4 are still open.
- 2026-10-30 — **The critic's check of batches 3 and 4 (loop 2)** (`feat/hud-plan-b3a`): the
  platform read for the developer camera chords moved out of `game/input/` into `main.tsx`, and
  `SettingsController` lists the platform's own chord first (DEC-118 and HC-Q28 have dated notes;
  the decision is unchanged). ADR 0025 (proposed, HC-Q27) gains a `Host` check against DNS
  rebinding and no longer says its middleware runs before Vite's own. Nothing new to decide; HC-Q27
  and HC-B4 are still open.
- 2026-10-30 — **The critic's check of batches 3 and 4 (loop 1)** (`feat/hud-plan-b3a`): the code
  fixes (the one-shot table in `MatchHost`, the order of the two developer camera chords, a test
  that ties the stored chord modifiers to `ChordModifier`, a comment on the interim crash banner)
  and the docs: DEC-117 and DEC-118 in `docs/reference/game-design/13-owner-decisions-log.md`, with
  notes on DEC-57, DEC-62 and DEC-105; HC-B3, HC-Q28 and HC-Q29 are answered and ticked; HC-T1
  T-196 redrafted and T-209 to T-212 new (39 pending); status notes in architecture 13 §10, 06 §10
  and 14 §14; register row CD-47 (the destroyed structure look, DEC-69). New to decide: HC-B4 (the
  saved chord modifiers and the settings `schemaVersion`).
- 2026-10-30 — **Your answers Q1 to Q3 to the pickup session, and batches 3 and 4 of the build
  plan** (`feat/hud-plan-b3a`): recorded as DEC-114 to DEC-116 in
  `docs/reference/game-design/13-owner-decisions-log.md` (DEC-113 is the game-loop plan's), with a
  note on DEC-101 and on register rows CD-05, CD-38 and OD-37, and under HC-F2, HC-F6, HC-F8, HC-Q4
  and HC-Q8; HC-Q24 to HC-Q26 are ticked. Built: the Coming Soon void (`180601d`), the empty live kit
  (`80a9689`), destroyed structures (`cf7efbe`), the crash returns to the menu (`cca838d`), the
  developer camera hotkey (`e84c8aa`) and the art that fits the Legend (`1f5cb75`). HC-T1: T-184
  redrafted and 17 new rows (T-192 to T-208), 35 pending. New for you: HC-Q27, the crash-report ADR.
- 2026-10-30 — **The critic's check of batch 2 (loop 1 of 3)** (`feat/hud-plan-b2`): the code
  fixes (the Legend portraits that View Details lacked on the alternate layout, a `pause-menu`
  mouse button while View Details is open, the roster's random stream, a class details test) and
  the docs: HC-T1 T-12 redrafted without `cancel-match` and T-191 new (18 pending); notes on
  register rows CD-42 and CD-45 (HC-C1) and on HC-Q15's sizes; two items in the PR register's
  "Integration recipe". New for you: HC-B2 (a view over a selection step, and its name) and HC-Q23
  (a DOM test environment).
- 2026-10-30 — **Your answer on the alternate class layout, and batch 2 of the build plan**
  (`feat/hud-plan-b2`): recorded as DEC-109 in `docs/reference/game-design/13-owner-decisions-log.md`,
  with notes on DEC-52 and DEC-109 and under HC-F1, HC-F7, HC-Q5, HC-Q9 and HC-C1. Built: the bot
  rosters, the timeout popup, the locked view, the Ultimate / Abilities rows and View Details on
  every layout. HC-T1: 5 rows redrafted and 10 new (T-181 to T-190), 17 pending; register rows
  CD-39 to CD-46. Nothing is ticked: HC-Q5 keeps two open points.
- 2026-10-29 — **Game loop: the GL-1 critic points closed** (the item "GL — points from the
  GL-1 critic round"), recorded as DEC-84 in
  `docs/reference/game-design/13-owner-decisions-log.md`. Your answer in chat: "A: Default
  accepted. B: Yes to bothdefault accepted. C: Aryan built capture points in PR 49. … D: this
  should be in PR 38; however, the citadel host groups should spawn in at the start of the game,
  1 per lane, at the base of their lane. … E. Sign-off on all." Attacks and casts work during the
  countdown; each team's table shows its total and FR-007's points stay; Aryan builds capture
  points; the tower-wave start stays in the minion code, and the opening Hosts wait at the base of
  their lanes until the countdown ends; the countdown is 10 s; the four better-than-design GL-1
  changes are signed off, and the match-director doc follows in the GL-1 PR. You also said to tell
  Samarjit and Gurshaan about the game-loop changes that touch their code.
- 2026-10-29 — **Game loop: the open points closed; ADR 0021 accepted** (the item "GL — what the
  game-loop answers left open"), recorded as DEC-83 in
  `docs/reference/game-design/13-owner-decisions-log.md`. Your answer in chat: "all accepted.
  continue". Every default stands: the gem looks the same until it erupts (FR-112) for the MVP;
  the three placeholder verdict lines; the Citadel/Acolyte/Host code rename after the minion stack
  and the structure branch merge, before 2026-11-20; no bonus sovereign damage against Host units;
  the code names `ObjectiveLostCondition`, `WinObjective`, `Sovereign` and `Monarch`. ADR 0021
  (`docs/decisions/0021-sovereign-is-the-win-objective.md`) is accepted, and so are the plan §6
  design-doc edits; each lands with the plan task that builds it.
- 2026-10-29 — **Your answers to the build plan of `feat/hud-and-character-select`** (questions P1
  to P11 in three dialogs, and the enhancement review page in chat): recorded with your words as
  DEC-100 to DEC-108 in `docs/reference/game-design/13-owner-decisions-log.md` (numbering in its
  batch intro), with notes on DEC-48, DEC-51, DEC-53, DEC-57, DEC-59 to DEC-62, DEC-65, DEC-66 and
  DEC-69, and under HC-F1, HC-F2, HC-F6, HC-F8, HC-Q4, HC-Q5, HC-Q7, HC-Q8, HC-Q20 and HC-S1 to
  HC-S5. HC-T1 T-155 to T-163 and T-180 applied (7 rows pending); HC-Q16 ticked; HC-Q18 (1) applied.
  Your instruction: "Answers must be documented in the code so I do not need to make these decisions
  again."
- 2026-10-28 — **The critic's check of the doc rows applied on 2026-10-28 (loop 1 of 3)**: 3
  should-fix findings and 7 nits, all fixed as HC-T1 rows T-164 to T-179; ADR 0023 records your
  HC-Q18 (4) answer (every content id) for CP-13; DEC-61 and DEC-62 gain notes that label the
  recorder's interim defaults (the bots' random Legends, the weapon panel) `Recommendation:`.
  Nothing new to decide; HC-T1 flags T-12's `cancel-match`.
- 2026-10-28 — **Your 42 answers to the non-blocking questions of `feat/hud-and-character-select`**
  (a second decision page, answered in chat; the PR register lists every answer): recorded under
  each item above with your words, as DEC-58 to DEC-70 in
  `docs/reference/game-design/13-owner-decisions-log.md` (with notes on DEC-48, DEC-49, DEC-51 and
  DEC-57), and in ADR 0022 (FR-111). Ticked: HC-F4, HC-F5, HC-F7, HC-F9, HC-Q6, HC-Q10, HC-Q12,
  HC-Q14, HC-Q15. 49 more HC-T1 rows applied and A-1 and A-2 accepted; 16 rows pending. Open for
  you: the bots' Legends (HC-F1), the weapon panel (HC-F6), CD-25's mask (HC-C1), the Magus
  description (HC-Q5), HC-Q7 (1) and (4), which enhancements (HC-S5), HC-T1 T-155 to T-157 and
  T-162, T-163; the rest waits for the build or for next sprint. DEC-58 to DEC-70 and ADR 0022 were
  checked free on every branch.
- 2026-10-28 — **Your answers to the merge decisions of `feat/hud-and-character-select`** (a
  decision page, items D1 to D8, answered in chat): HC-T1 group (i) approved and applied, and 24
  more HC-T1 rows that HC-B1 and ADR 0019 cleared; HC-B1 approved (DEC-22's appended note); ADR 0019
  and ADR 0020 accepted; HC-Q7 (1) answered (DEC-51's appended note; FR-111 reworded); HC-Q21 (b),
  the minion stack and `feat/weapons` merge first; a merge commit for this pull request; HC-Q22
  answered (DEC-57, the start weapons). DEC-57 was re-checked free on every branch. Still open: the
  rest of HC-T1, HC-Q7 (1)'s tool terms, (2), (4), (5) and the credit drafted in (3) for your
  confirmation.
- 2026-10-25 — **Sub-classes are MVP: you accepted ADR 0018 as you corrected it** (HC-Q1 (5)),
  recorded as DEC-56 in `docs/reference/game-design/13-owner-decisions-log.md` with your words.
  You chose "Accept (Recommended)" on 2026-10-24, when the coordinating session put the pre-PR
  critic's blocker on the Legend pick to you, and corrected the draft on 2026-10-25: "Sub-classes
  are not post-mvp. We allow them to be selected today"; "these may change again in the future so
  they (and the subclass legend names e.g. Elarion) should not be a difficult thing to alter.
  Changing a roster, for example, is reflected where the roster is mentioned"; "code may use them,
  but right now there are no saves, nor any release. if i choose to change them next week, nothing
  should explode". ADR 0018 is retitled "Sub-classes (Legends) are MVP" and accepted. Applied on
  `feat/hud-and-character-select`: ADR 0006's Status line ("amended by 0018: sub-classes are
  MVP"); FR-057 keeps only mid-match class switching, and the new FR-119 (MVP) covers sub-classes
  with its traceability rows, naming the content files instead of the roster; architecture 04 §9,
  17 R2 and the architecture README's D11 row; the phase 2 and phase 4 plan items (HC-T1 rows
  T-49 to T-49b, T-52 to T-53b, T-60, T-60a and T-91 to T-99). Still open: the phase for sub-class
  gameplay (HC-Q17) and the id wording of `AGENTS.md`, 04 §10 and 17 R26 (HC-T1 T-100 to T-102).
  FR-119 and DEC-56 were re-checked free on every branch on 2026-10-25.
- 2026-10-24 — **Your playtest of the integrated character select and HUD**
  (`feat/hud-and-character-select` with both screens registered): character select works
  (hover, the arrow keys, Select Class, the Legend cards, LOCK IN), the HUD shows over the live
  map, and Esc pause, Resume and Leave match work. You said visual polish and some HUD changes
  will follow later, nothing for now (HC-S5). Recorded as acceptance of the flow in play, not of
  the final look.
- 2026-10-20 — Recorded the owner's 2026-10-16 approval in [PR #30 round-1 review](https://github.com/SamarjitBhogal/eternalus/pull/30#pullrequestreview-5554590031): same-world roof cutaways supersede the separate cathedral scene; oval palaces, furnished side rooms, throne aisles and the cathedral north door are accepted. The dated amendments in architecture 06 and reference 05 preserve the earlier design and explain DEC-36 integration.
- 2026-10-17 — **The owner's decisions for the Figma character select and HUD (chat 2026-10-16
  and 2026-10-17)** recorded in `docs/reference/game-design/13-owner-decisions-log.md` (batch
  2026-10-17): DEC-48 (display names; Harbinger shown locked), DEC-49 (the Legend pick, and the
  Legends' ids, sub-class titles and names), DEC-50 (`SessionController` owns the `Match`
  lifetime; answers audit AS-7 C2 / AC-25 and plan question 46), DEC-51 (asset provenance,
  Phosphor MIT, Cinzel OFL), DEC-52 (62:70 as a data-selected alternate), DEC-53 (creative changes
  only beside a live original), DEC-54 (Figma renders on a scratch page; two effects renderers)
  and DEC-55 (two contrast sets). Numbered from DEC-48 because DEC-43 to DEC-47 are the minion
  rulings on `docs/minion-system-design` (PR #33). Recorded on `feat/hud-and-character-select`,
  with the proposed ADR 0018 and the register
  `docs/reference/game-design/15-figma-frames-and-creative-decisions.md`. What each still needs
  is open above (HC-F1 to HC-S3).
  - **HC-A1, may an agent write to your Figma file** (answered 2026-10-17, DEC-54): yes, on one
    new page only, `zz agent scratch - R1 exports (safe to delete)`, holding duplicates of
    62:125, 62:70, 58:271 and 62:231; the original frames and every other page are never
    modified, and every write and export is logged. Both paths are built: Figma's own renders as
    plates, and a CSS approximation, chosen by the content value `effectsRenderer`
    (`'figma-raster'` by default, or `'css'`), with `?dev=1&fx=css` or `fx=raster` to compare
    them. The raster path is held to the pixel audit; the CSS path is audited and reported beside
    it. No fallback masks.
  - **HC-Q13, the HUD colours below the contrast minimums** (answered 2026-10-17, DEC-55): both.
    The Figma colours are the default (`contrastMode: 'figma'`), with the failing pairs listed as
    exceptions: letters A 2.52:1, B 3.02:1 and C 4.09:1 on their shields; health fill against its
    rest 1.34:1 and aether 1.41:1 (the 1.4 px marker carries the level, 9.13:1 against the rest);
    the white value numeral on the health peak 3.89:1 and on the aether peak 3.08:1; status fill
    against its track 2.10:1; the enemy structure icon 1.14:1 (register CD-21). The
    `contrastMode: 'minimums'` set, also chosen by the OS setting `prefers-contrast: more`, swaps
    only those tokens for values meeting architecture 13 §7 (4.5:1 text, 3:1 bars and icons); the
    branch adds the values and their ratios to CD-21.
  - **HC-Q1, the answered part: the Legends** (answered 2026-10-17, DEC-49). Ids and sub-class
    titles: Magus `catalyst` Catalyst, `oracle` Oracle (replaces Cantor, with the Figma's Cantor
    data), `necromancer` Necromancer (replaces Gravecaller); Legionnaire `assassin` Velite,
    `knight` Centurion, `paladin` Praetorian; Sentinel `colossus` Colossus and the new
    `juggernaut` Juggernaut, with your descriptions. Sub-class titles are the same on both teams.
    Legend names exist only for the three Magus Legends and differ by team (mirror universes: the
    Dark name is the Light name spelled backwards): Elarion / Noirale and Avedrin / Nirdeva as you
    stated them; Veridan's Dark name is asked in HC-Q16. The Legionnaire and Sentinel Legends have
    no names yet, only their class and sub-class titles, so their cards show the title alone (what
    is still open is HC-Q1 above). Your words: "this should only apply to the "names" not the
    subclass "titles". Praetorian is a subclass title. I have no names for [any] Legionnaire or
    Sentinel Legend, only the class and subclass titles. the names of the characters have only
    been provided for Magus".
- 2026-10-10 — **Your chat clarifications of 2026-10-10 (DEC-11) and the source of the new
  requirements** recorded in `docs/reference/game-design/13-owner-decisions-log.md` (appended to
  DEC-11, DEC-36 and DEC-37) and applied to reference 01, 06, 08, 11, `more-abilities.md` and
  `docs/plan/legend-team-brief-2026-10-10.md`. Branch `docs/sprint-2-requirements-and-planning`,
  on top of `8d0d308` (your answers), `045ecc3` (the DEC records and the brief) and `3923124`
  (proposed ADR 0016 and ADR 0017, and the multiplayer plan).
  - **DEC-11 (1), pool or rule change, and does Sentinel keep Rip & Tear** (impact Q3): confirmed
    in chat, "a player chooses 3 abilities and 1 ultimate from the set of abilities and ultimates
    that are available to their class when selecting/creating their loadout". The "3 + 1" rule
    stands and the class set is a pool. Rip & Tear stays: the approvals come "on top of the
    abilities that i had originally put forward in the reference docs".
  - **DEC-11 (2), do Meteor Fall and Nova stay MVP** (impact Q4): confirmed in chat, yes. Every
    class keeps its game-doc kit (Warrior Veil, Blade Runner, Fury; Sentinel Rip & Tear, Slam,
    Berserk, Meteor Fall; Magus Imbue, Shockwave, Death Ray, Nova), all MVP, next to Eclipse,
    Avalanche and Last Rites.
  - **MVP status of Fan of Sorrows, Sunder, Colossus Roar, Aether Lance and the Sunder–Sanctuary
    combo:** confirmed in chat, "all of these for MVP".
  - **DEC-36 and DEC-37** were set by the course instructor ("our prof", an intentional
    curveball): planned now; must be implemented by the end of Sprint 3 (2026-11-13).
  - **Correction to the entry below:** the Session D follow-up (approving the SD-1/SD-2 text) was
    left only in Done; it is now an open item above. The open items above also gain the DEC-11
    architecture approvals, ADR 0016 and ADR 0017.
- 2026-10-10 — **The owner's answers of 2026-10-09 (`8d0d308`)** recorded in
  `docs/reference/game-design/13-owner-decisions-log.md` (batch 2026-10-10) and folded into the
  reference docs and `docs/plan/legend-team-brief-2026-10-10.md`. Branch
  `docs/sprint-2-requirements-and-planning`. What each item still needs stays open above.
  - **Session D — no `useAppDispatch`, and the 13 §2 `character-select` row** (DEC-34), fully
    answered: "Accept recommended option if it is cleaner long-term. For D, set to whichever is
    cleaner in the long-term." The edits to architecture 13 §2, §5 and `apps/client/AGENTS.md`
    wait for your approval of their text (impact review SD-1, SD-2).
  - **DEC-11**, the answered part: Hamstring and Fan of Sorrows (Warrior), Shield Wall, Sunder and
    Colossus Roar with fear (Sentinel), Sanctuary and Aether Lance (Magus), the alternate
    ultimates Eclipse, Avalanche and Last Rites, and "Sunder shatters Sanctuary", all MVP.
  - **DEC-12**, the answered part: both crystal timers are `TUNE` starting values; crystals turn
    volatile once the centre boss spawns; `insanity` is a description and an icon only for now.
  - **DEC-13**, the answered part: the planned match is 30 minutes, no hard time limit.
    `plannedMatchSeconds` in `packages/core/src/config/defaultGameConfig.ts` is not changed by this
    docs branch.
  - **DEC-15**, the answered part: camp classes by position in the corridor, positions drawn per
    side, equal counts per class on each side.
  - **PROTO-01**, the answered part (DEC-35): the escort is deleted this sprint in favour of real
    hordes; `AiSystem` means the game's bot AI.
  - **New requirements** (Feedback): Duel multiplayer (DEC-36) and server scalability (DEC-37)
    recorded; their questions are in `docs/plan/multiplayer-and-scalability-plan.md`.
- 2026-10-09 — **PR #24 review (SamarjitBhogal), reuse requests**: approved by sholtzman in chat
  for whatever is in line with or better than the architecture. Recorded as DEC-30 (`chordKey`
  moves to `bridge/`, better than the design) and DEC-31 (one shared `readOrQuarantine` instead of
  14 §8's private method per repository, also better than the design). The shared DTO helpers
  (`dto/dtoCheck.ts`) wait for S2's second DTO, as the review suggests; only `DtoCheck<T>` moved
  now, because `readOrQuarantine` needs it.
- 2026-10-09 — **Session C → session F: `Binding.types.ts` has the 13 §6.1 shapes** (PR #19):
  superseded by DEC-26 in F's merge `a82e098`. F's flat `InputChord` is kept, `INPUT_ACTIONS`
  lives in `game/input/keybindings.ts`, and #19's `DeviceIntentSource` builds F's snapshot.
- 2026-10-08 — **Session F owner decisions DEC-25…DEC-29** (agent pushes, canonical input layer,
  `SettingsController`, snapshot shape, conflict-free edits) recorded in
  `docs/reference/game-design/13-owner-decisions-log.md` and folded into ADR 0015 and
  architecture 02, 09 and 13 on `feat/settings-keybindings`.
- 2026-10-08 — **F → D: settings wiring in `main.tsx` and `ui/App.tsx`**: done on
  `feat/settings-keybindings` (owner-approved: the second branch to merge adds it, PR #12).
- 2026-10-08 — **F → D: settings intents and the `settings` event** (session F's request of
  2026-10-06): `update-binding` `onConflict`, per-action `reset-bindings`, `update-settings`,
  `BridgeEventMap.settings` and the `connectBusToStore` line landed in D's 5accc85 (PR #12).
- 2026-10-08 — **Session C's optional ideas** answered in the PR #14 review and done: one
  `EntityModule` per family declined (back to `createDefaultEntityRegistry()`, DEC-21);
  `ContentValidator` with rule classes accepted with fixes (rules get the catalogue, listed in
  `content/defaultContentRules.ts`, run once from `loadDefaultContent()`, DEC-22, folded into 04 §5
  and 05 §2–§3); `applyDamage` returning `{ toShields, toBase, overflow }` accepted (DEC-23, 07 §2);
  ADR 0013 split into its own PR (DEC-24). Recorded in
  `docs/reference/game-design/13-owner-decisions-log.md`. Branch
  `feat/entity-collider-and-concrete-kinds` (PR #14).
- 2026-10-08 — **DEC-16** (lint ignores agent worktrees) accepted by the owner in chat:
  `eslint.config.js` adds `.worktrees/` and `.claude/worktrees/` to `globalIgnores`; recorded in
  `docs/reference/game-design/13-owner-decisions-log.md` and ADR 0014. Branch
  `chore/lint-ignore-worktrees` (PR #20).
- 2026-10-07 — **Session B's simulation kernel items** signed off and done: the snapshot shape
  (DEC-17) and the `makeLogRecord` options object (DEC-18) folded into 03 §5 and 15 §4; the
  determinism lint (DEC-19, ADR 0012) added; the kernel's design differences (DEC-20) folded into
  02, 03, 15 and 17 R16, with "Implementation status" sections in 03 and 15; the replay fixture
  format written into 15 §7. Recorded in `docs/reference/game-design/13-owner-decisions-log.md`.
  Branch `feat/sim-kernel` (PR #13).
- 2026-10-07 — **Session A's requests to session B** done: `utils/deterministicMath.ts` (now used
  by `polarPoint`), `GameConfig.map` keeps the field names of the map's local `MapConfig`, and the
  nav cell size lives in `config.map.navCellSize`. Branch `feat/sim-kernel` (PR #13).
- 2026-10-06 — **DEC-14** (map generator refinements a–d) signed off by the owner; recorded in
  `docs/reference/game-design/13-owner-decisions-log.md` and folded into
  `docs/architecture/06-map-and-minimap.md`. Branch `feat/map-generator` (PR #8).
- 2026-10-03 — **DEC-01…DEC-10 and the discrepancy answers** recorded in
  `docs/reference/game-design/13-owner-decisions-log.md`; plan re-cut to four two-week sprints
  ending 2026-11-27 (`docs/plan/README.md` §0); ADR 0004/0006/0009 statuses updated; 32
  discrepancy rows marked decided; the owner's interface flow written up in
  `docs/reference/game-design/14-interface-and-screen-flow.md`; `SessionPhase` extended with
  `character-select` / `pre-launch` / `match-loading` in `docs/architecture/13-game-interface.md`;
  Assault → **Warrior** adopted (class `Warrior`, content id `warrior`); new ideas (Tower
  Guardians, weapon upgrades, level visuals, team skins) logged with MVP status. Branch
  `docs/inbox-decisions-2026-10-03`.
- 2026-09-30 — Phase 0 documentation + harness written on `docs/phase-0-foundation`
  (merged as PR #3; see `docs/changelog/2026-09-30-phase-0-foundation.md`).
