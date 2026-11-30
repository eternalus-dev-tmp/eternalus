import type { LegendSpecDefinition } from './legendSpecs.types';

/**
 * A warrior Legend whose sub-class title is its `displayName` (content id `knight`; DEC-49). The title
 * is the same on both teams. The Legend has no name yet (`legendName: null`). Its description is the
 * game document's focus line (DEC-446) and its weapon proficiency is the owner's (DEC-63, DEC-445);
 * its role, ratings, ultimate and ability rows are not written.
 */
export const KNIGHT = {
  id: 'knight',
  classId: 'warrior',
  isSelectable: true,
  displayName: 'Templar',
  legendName: null,
  roleLabel: null,
  description: 'Balanced weight, balanced damage', // DEC-446: the game document's focus line until the full text
  roleRatings: null,
  detailNames: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    proficiency: 'Medium Melee Proficiency', // DEC-63
  },
  detailDescriptions: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    // DEC-63, the owner's list.
    proficiency: 'Dual blades, short axe, spear, medium swords and regular bows.',
  },
} as const satisfies LegendSpecDefinition;
