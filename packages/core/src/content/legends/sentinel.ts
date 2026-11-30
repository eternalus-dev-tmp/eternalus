import type { LegendDefinition } from './legends.types';

/**
 * Sentinel: heavy and powerful; one of the highest top speeds but very slow acceleration.
 *
 * TUNE: health and movement are placeholders. Movement is Wrecking Run (DEC-307, DEC-330):
 * momentum, so a turn slides and loses speed, a head-on hit stops it and it builds along a wall;
 * the build-up follows the game doc's "up to 1 minute of running straight to get to full speed",
 * shortened for the MVP map (balancing.md, "Sentinel wall sprint"). The radius is DEC-06.
 */
export const SENTINEL = {
  id: 'sentinel',
  kind: 'sentinel',
  displayName: 'Sentinel',
  roleBlurb: 'Heavy and powerful; needs a long runway to reach a very high top speed.',
  roleLabel: 'Tank', // Figma 72:859
  tagline: null,
  description: null,
  alternateLayoutDescription: null,
  detailNames: { signature: null, proficiency: null, specialty: null },
  baseHealth: 1200, // TUNE:
  meleeReach: 4, // TUNE: DEC-305
  baseAether: 80, // TUNE: balancing.md (level 1)
  weaponBias: 'heavy',
  damageFocus: 'physical',
  pickUp: 'grab',
  abilityPool: ['slam', 'rip-and-tear', 'shield-wall', 'berserk'], // DEC-198: every ability and ultimate of the class
  defaultKit: {
    abilities: ['slam', 'rip-and-tear', 'shield-wall'], // DEC-209 (2): keys 1-3, similar effects share a key
    ultimate: 'berserk', // DEC-209 (2): key 4
  },
  passiveOptions: ['wrecking-run'], // its movement is `movementProfile.momentum` below; the stun, self damage and barging are not built (05 §7, 10 §12)
  defaultPassiveId: 'wrecking-run', // every Sentinel (DEC-307, DEC-338 (5))
  statusImmunities: ['feared'], // DEC-207: Sentinels are immune to Fear, from any source
  defaultAction: null,
  referenceHeight: 4.6, // TUNE: ~15 ft (an elephant)
  spriteWidth: 13, // TUNE: tuneable after game testing (DEC-424: the body ratio of DEC-06; the Warrior's x 2.5)
  footprintRadius: 1.25, // DEC-06
  visionRadius: 25, // TUNE:
  movementProfile: {
    maxSpeed: 9, // TUNE: m/s, balancing.md (sprint max)
    acceleration: 3, // TUNE: m/s² up to walkSpeed, balancing.md (normal acceleration)
    mass: 6, // TUNE:
    momentum: {
      walkSpeed: 3.5, // TUNE: m/s, balancing.md (base speed); DEC-330 (W1): "Walk speed in about 1 s"
      rampDuration: 20, // TUNE: s from walkSpeed to maxSpeed; DEC-330 (W1): "then build to 9 m/s over 20 s more"
      grip: 8, // TUNE: m/s²; DEC-330 (W2): "a full reverse slides about 5 m in about 1.1 s"
    },
  },
  defaultLoadout: { primaryWeaponId: 'wuuthrad' }, // TUNE: default weapon (05 §10 table) until the owner picks one (INBOX)
  levelCurveId: 'legend',
  levelScaling: {
    healthPerLevel: 0.08, // TUNE: balancing.md
    aetherPerLevel: 10, // TUNE: balancing.md
    basicAttackPerLevel: 0.08, // TUNE: DEC-380 (2), keeps pace with health until playtests
    basicAttackPerLevelOnStructures: 0.04, // TUNE: DEC-405 default, HC-Q119 option C's example
  },
} as const satisfies LegendDefinition;
