import type { LegendSpecDefinition } from './legendSpecs.types';

/**
 * A warrior Legend whose sub-class title is its `displayName` (content id `paladin`; DEC-49). The title
 * is the same on both teams. The Legend has no name yet (`legendName: null`). Its description is the
 * game document's focus line (DEC-446) and its weapon proficiency is the owner's (DEC-63, DEC-445);
 * its role, ratings, ultimate and ability rows are not written.
 */
export const PALADIN = {
  id: 'paladin',
  classId: 'warrior',
  isSelectable: true,
  displayName: 'Paladin',
  legendName: null,
  roleLabel: null,
  description: 'Heavier, higher sustain damage', // DEC-446: the game document's focus line until the full text
  roleRatings: null,
  detailNames: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    proficiency: 'Heavy Weapon Proficiency', // DEC-63
  },
  detailDescriptions: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    // DEC-63, the owner's list.
    proficiency: 'Broad and great swords, battle axe, heavy bows and mace.',
  },
} as const satisfies LegendSpecDefinition;
