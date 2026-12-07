import type { LegendDefinition } from './legends.types';

/**
 * Sentinel: heavy and powerful; one of the highest top speeds but very slow acceleration.
 *
 * TUNE: health and movement are placeholders. Acceleration follows the game doc's "up to 1
 * minute of running straight to get to full speed". The radius is DEC-06.
 */
export const SENTINEL = {
  id: 'sentinel',
  kind: 'sentinel',
  displayName: 'Sentinel',
  roleBlurb: 'Heavy and powerful; needs a long runway to reach a very high top speed.',
  roleLabel: 'Tank', // Figma 72:859
  tagline: 'Aether  ·  Melee Tank', // DRAFT (DEC-443): agent text; Sam edits it before a release
  description:
    'Vast and unyielding, the Sentinel is slow to start and hard to stop. At full stride it ' +
    'tramples the enemy line, and its Mountain Fall strikes fear into those who stand near.', // DRAFT (DEC-443): agent text; Sam edits it before a release
  alternateLayoutDescription: null,
  detailNames: {
    signature: 'Mountain Fall', // DEC-63; DEC-444: shown until the owner picks the final name
    // DEC-445: the class row sums up its Legends' skills; each Legend's View Details names its own.
    proficiency: 'Breaker / Strong-Arm', // DRAFT (DEC-443): agent text; Sam edits it before a release
    specialty: 'Enduring', // DEC-63; DEC-444: shown until the owner picks the full name
  },
  detailDescriptions: {
    // Reworded after DEC-63 ("+" written as "and").
    signature:
      'Inflict fear on nearby enemies and gain a short burst of movement speed and acceleration.',
    proficiency: 'Breaker or Strong-Arm weapons, by Legend.', // DRAFT (DEC-443): agent text; Sam edits it before a release
    // Reworded after DEC-63. DEC-473 picks 10% for its open "5 or 10% of health remaining".
    // TUNE: DEC-473 (10%).
    // ponytail: the 10% is in this text only, because no Enduring mechanic is built. Upgrade path:
    // the mechanic's number goes into content, and this text is built from it.
    specialty:
      'Increases armour strength when near death (10% of health remaining) and health ' +
      'regeneration out of combat. Immune to fear, and takes less poison damage.',
  },
  baseHealth: 1200, // TUNE:
  baseAether: 80, // TUNE: balancing.md (level 1)
  weaponBias: 'heavy',
  damageFocus: 'physical',
  pickUp: 'grab',
  passiveOptions: ['wrecking-run'],
  defaultAction: null,
  referenceHeight: 4.6, // TUNE: ~15 ft (an elephant)
  spriteWidth: 13, // TUNE: tuneable after game testing (DEC-424: the body ratio of DEC-06; the Warrior's x 2.5)
  footprintRadius: 1.25, // DEC-06
  visionRadius: 25, // TUNE:
  movementProfile: {
    maxSpeed: 9, // TUNE: m/s
    acceleration: 0.18, // TUNE: m/s², top speed after 50 s
    mass: 6, // TUNE:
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
