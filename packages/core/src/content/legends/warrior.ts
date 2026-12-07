import type { LegendDefinition } from './legends.types';

/**
 * Warrior (formerly Assault): lighter, lower health, faster. Its title is `displayName` (DEC-58).
 * The content id stays `warrior` (17 R26).
 *
 * TUNE: health and movement are placeholders that only keep the class ordering from
 * `01-classes-and-subclasses.md` (Warrior fastest to top speed, lightest). The radius is DEC-06.
 */
export const WARRIOR = {
  id: 'warrior',
  kind: 'warrior',
  displayName: 'Vanguard', // DEC-58
  roleBlurb: 'Lighter, lower health, faster.',
  roleLabel: 'Assault', // Figma 72:858: a role label, not the class name
  tagline: 'Aether  ·  Swift Assault', // DRAFT (DEC-443): agent text; Sam edits it before a release
  description:
    'Light and swift, the Vanguard strikes first and strikes fast. Wielding steel and Aether ' +
    'alike, it breaks the enemy line and rallies nearby allies to the charge.', // DRAFT (DEC-443): agent text; Sam edits it before a release
  alternateLayoutDescription: null,
  detailNames: {
    signature: 'Inspire Allies', // DEC-63
    // DEC-445: the class row sums up its Legends' skills; each Legend's View Details names its own.
    proficiency: 'Light to Heavy Arms', // DRAFT (DEC-443): agent text; Sam edits it before a release
    specialty: 'Warriors Calling', // DEC-63
  },
  detailDescriptions: {
    // Reworded after DEC-63 (articles added).
    signature:
      'Surrounding ally units get a small boost to movement speed and damage done, and a ' +
      'reduced effect of the fear debuff.',
    // The DEC-445 card's example.
    proficiency: 'Light, medium or heavy weapons, by Legend.', // DRAFT (DEC-443): agent text; Sam edits it before a release
    // Reworded after DEC-63 ("their" left out).
    specialty: 'Increases damage output, movement speed and health regeneration as they level up.',
  },
  baseHealth: 600, // TUNE:
  baseAether: 100, // TUNE: balancing.md (level 1)
  weaponBias: 'light',
  damageFocus: 'mixed',
  pickUp: 'pick-up',
  passiveOptions: [],
  defaultAction: null,
  referenceHeight: 2.1, // TUNE: ~7 ft (Master Chief)
  spriteWidth: 5.2, // TUNE: tuneable after game testing (DEC-424: the body ratio of DEC-06; DEC-238's size)
  footprintRadius: 0.5, // DEC-06
  visionRadius: 25, // TUNE:
  movementProfile: {
    maxSpeed: 6, // TUNE: m/s
    acceleration: 45, // TUNE: m/s², top speed after about 0.13 s (4 ticks)
    mass: 1, // TUNE:
  },
  defaultLoadout: { primaryWeaponId: 'raptor-talons' }, // TUNE: default weapon (05 §10 table) until the owner picks one (INBOX)
  levelCurveId: 'legend',
  levelScaling: {
    healthPerLevel: 0.08, // TUNE: balancing.md
    aetherPerLevel: 10, // TUNE: balancing.md
    basicAttackPerLevel: 0.08, // TUNE: DEC-380 (2), keeps pace with health until playtests
    basicAttackPerLevelOnStructures: 0.04, // TUNE: DEC-405 default, HC-Q119 option C's example
  },
} as const satisfies LegendDefinition;
