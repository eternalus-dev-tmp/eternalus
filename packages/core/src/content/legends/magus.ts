import type { LegendDefinition } from './legends.types';

/**
 * Magus: magical; floats or walks; applies buffs or debuffs and can revive allies.
 *
 * TUNE: health and movement are placeholders (the game doc gives no Magus numbers). The radius
 * is DEC-06.
 */
export const MAGUS = {
  id: 'magus',
  kind: 'magus',
  displayName: 'Magus',
  roleBlurb: 'Magical; applies buffs or debuffs and can revive allies.',
  roleLabel: 'Ranged', // Figma 72:860
  tagline: 'Aether  ·  Ranged Support', // Figma 72:749: two spaces each side of U+00B7
  description:
    'With a mastery of Aether, the Magus bends reality into torrents of destructive energy. ' +
    'Channeling natural and arcane forces to decimate the enemy from afar and enhance nearby ' +
    'allies.', // Figma 72:748, verbatim
  // Figma 62:82 verbatim, with its hard line breaks (each line ends with a space; HC-Q5 picks the
  // canonical copy).
  alternateLayoutDescription:
    'The masters of Aether, Magus focus on the use of \n' +
    'abilities, while providing buffs for allies, and de-buffing \n' +
    'enemy units. Specializing in ranged attacks, Magus \n' +
    'aim to keep their distance from enemies to dish out \n' +
    'damage with high sustain. ',
  detailNames: {
    signature: 'Aetheric Recall', // Figma 72:773
    proficiency: 'Staff Proficiency', // Figma 72:767
    specialty: 'Arcane Intellect', // Figma 72:761
  },
  // Figma 145:150, 148:182 and 148:189 (View Details Example) without their "(PLEASE ENHANCE AND
  // MAKE THEMATIC)" note (DEC-468). The owner let an agent enhance them: each is an agent rewording
  // that keeps the frame's facts (148:189 is DEC-63's Arcane Intellect text). The "5 seconds" is
  // the frame's; no doc has that rule yet. 148:182 ends with ", ...": its list of staff effects is
  // open.
  detailDescriptions: {
    signature:
      'Draw an intact fallen ally Legend back through the Aether. For 5 seconds after they rise, ' +
      'they take reduced damage and de-buffs.', // DRAFT (DEC-443): agent text; Sam edits it before a release
    proficiency: 'Staves channel the Aether with greater force: more damage and longer range.', // DRAFT (DEC-443): agent text; Sam edits it before a release
    specialty:
      'Arcane study sharpens every spell: each ability grows stronger and costs less Aether as it ' +
      'levels up.', // DRAFT (DEC-443): agent text; Sam edits it before a release
  },
  baseHealth: 800, // TUNE:
  baseAether: 140, // TUNE: balancing.md (level 1)
  weaponBias: 'staff',
  damageFocus: 'magic',
  pickUp: 'levitate',
  passiveOptions: ['studious', 'necromancy'],
  defaultAction: 'revive',
  referenceHeight: 3, // TUNE: ~10 ft (Hades)
  spriteWidth: 7.8, // TUNE: tuneable after game testing (DEC-424: the body ratio of DEC-06; the Warrior's x 1.5)
  footprintRadius: 0.75, // DEC-06
  visionRadius: 25, // TUNE:
  movementProfile: {
    maxSpeed: 4.5, // TUNE: m/s
    acceleration: 22.5, // TUNE: m/s², top speed after 0.2 s (6 ticks)
    mass: 2, // TUNE:
  },
  defaultLoadout: { primaryWeaponId: 'magus-staff' }, // TUNE: default weapon (05 §10 table) until the owner picks one (INBOX)
  levelCurveId: 'legend',
  levelScaling: {
    healthPerLevel: 0.08, // TUNE: balancing.md
    aetherPerLevel: 10, // TUNE: balancing.md
    basicAttackPerLevel: 0.08, // TUNE: DEC-380 (2), keeps pace with health until playtests
    basicAttackPerLevelOnStructures: 0.04, // TUNE: DEC-405 default, HC-Q119 option C's example
  },
} as const satisfies LegendDefinition;
