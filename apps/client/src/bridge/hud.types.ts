/**
 * Display types of the match HUD (architecture 05 §15, 13 §3, §5): what `hud-state`,
 * `structure-state` and `capture-state` carry, and the view vocabulary several HUD files share.
 * A value the simulation cannot supply yet is `null` (core has no `Snapshot.player` yet, and walls
 * and turrets are not structures yet) and the HUD draws its "no data yet" state. Types only:
 * imports no slice and not events.ts (events.ts imports this file). A type is exported once a file
 * outside this one reads it (knip).
 */
import type { AbilityRejectReason, MapFeatureKind } from '@eternalus/core';

import type { HudSlotId } from './Binding.types';
import type { PlayableTeam, Team } from './domain.types';

/** One announcer line. */
export type Announcement = { readonly id: string; readonly text: string };

/**
 * Why a slot cannot cast now: core's `AbilityRejectReason` (05 §6). `unavailable` is an ability in
 * the kit that is not built yet; `not-charged` is the ultimate while its meter is not full.
 */
export type HudBlockReason = AbilityRejectReason;

/**
 * One slot at runtime (05 §15 `AbilitySlotSnapshot`); a slot without an entry has no data yet.
 * 05 §15's `varietyId` is dropped until a reader exists; `default-action` is excluded by `HudSlotId`.
 */
export type AbilitySlotStatus = {
  readonly slot: HudSlotId;
  readonly abilityId: string | null;
  readonly cooldownRemainingTicks: number;
  readonly cooldownTicks: number;
  /** Aether the cast costs now, after status modifiers (0 for the ultimate: the meter gates it). */
  readonly aetherCost: number;
  /** Ultimate meter 0..1 (`ability-4` only); `null` on the other slots. */
  readonly charge: number | null;
  readonly isReady: boolean;
  readonly blockedBy: HudBlockReason | null;
};

/**
 * The human Legend as the HUD shows it: `MatchBridge` joins the Legend's `EntitySnapshot` groups
 * (definition, health, aether, progression) with core's `Snapshot.player` (the slots) by
 * `entityId` (05 §15, DEC-232). A value is `null` while core has no group for it; the slots stay
 * `[]` while core has no `Snapshot.player`. `statusIds`, shield bars and the slots' `varietyId` are
 * added here with their first reader; `weaponProgress`/`ultimatePips` exist only here.
 */
export type PlayerHudSnapshot = {
  readonly entityId: string;
  readonly definitionId: string;
  readonly health: number | null;
  readonly maxHealth: number | null;
  readonly aether: number | null;
  readonly maxAether: number | null;
  readonly level: number | null;
  /**
   * XP earned inside the current level, and the XP that level needs (the badge ring); `xpToNext`
   * is `null` at the level cap, where the ring is full (DEC-224).
   */
  readonly xp: number | null;
  readonly xpToNext: number | null;
  /** Weapon level bar 0..1 (Figma 62:258): no rule defines it (OQ-63); always `null` live. */
  readonly weaponProgress: number | null;
  /** Ultimate charge indicators (Figma 62:250): no rule defines them (OQ-64); always `null` live. */
  readonly ultimatePips: { readonly filled: number; readonly total: number } | null;
  /** ability-1..4, gadget-1, gadget-2 (05 §15 order); `[]` while core has no `Snapshot.player`. */
  readonly slots: readonly AbilitySlotStatus[];
  /**
   * The ability a status grants the Legend now (the `granted` slot: Fury's dash), which has no HUD
   * slot; `null` while none is granted. The HUD prompt names it by id from the catalogue.
   */
  readonly grantedAbilityId: string | null;
};

/**
 * A team structure for the HUD strip: a team-owned map feature (07 §1) with the live health of the
 * structure core built from it, bound by `EntitySnapshot.mapFeatureId` (DEC-212).
 */
export type StructureStatus = {
  /** The map feature's id; a strip binds each bar to it, never to a screen position. */
  readonly structureId: string;
  readonly kind: MapFeatureKind;
  readonly team: PlayableTeam;
  /** The lane's `index`; `null` for structures without a lane (stronghold ring). */
  readonly laneIndex: number | null;
  /**
   * The live structure's health; `current` 0 is destroyed (DEC-69). `null` while core builds no
   * structure for the feature (walls and turrets, 07 §13).
   */
  readonly health: { readonly current: number; readonly max: number } | null;
};

/** One capture objective (07 §7 `Capturable`): the first definition of 13 §5's `CapturePointSnapshot`. */
export type CapturePointStatus = {
  /** The map feature's id (`MapFeature.id`); the zone's snapshot names it as `mapFeatureId`. */
  readonly pointId: string;
  readonly kind: MapFeatureKind;
  readonly laneIndex: number | null;
  /** `'neutral'` while no team owns it (reference 04: nobody owns them at the start). */
  readonly ownerTeam: Team;
  /** −1 (Dark) … 1 (Light) (07 §7); `null` for a point with no zone. */
  readonly progress: number | null;
};

/** Which strip a structure tile is in, seen from the player (shared, so it lives here). */
export type HudSide = 'allied' | 'enemy';
/** Who holds a capture point, seen from the player. */
export type HudAllegiance = 'ours' | 'theirs' | 'neutral';

/**
 * The Duel's scoreboard, as the player sees it (from `snapshot.match`): kills of the player's own
 * team and of the opponent, and the kills that win. Its countdown is the match clock's (DEC-278).
 */
export type DuelHudState = {
  readonly ownKills: number;
  readonly opponentKills: number;
  readonly killTarget: number;
};

/** The two names of the VERSUS screen: this player and the opponent. */
export type DuelVersus = { readonly own: string; readonly opponent: string };
