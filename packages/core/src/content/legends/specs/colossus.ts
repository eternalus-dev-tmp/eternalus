import type { LegendSpecDefinition } from './legendSpecs.types';

/**
 * A Sentinel Legend whose sub-class title is "Colossus" (DEC-49), the same on both teams. The
 * Legend has no name yet (`legendName: null`). The description is the owner's (DEC-49, as
 * relayed on 2026-10-17), and so is its weapon proficiency (DEC-63, DEC-445); role, ratings, ultimate
 * and ability rows are not written.
 */
export const COLOSSUS = {
  id: 'colossus',
  classId: 'sentinel',
  isSelectable: true,
  displayName: 'Colossus',
  legendName: null,
  roleLabel: null,
  description: 'Heaviest, slowest, strongest — a walking tank that specialises in fortifications.',
  roleRatings: null,
  detailNames: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    proficiency: 'Strong-Arm Proficiency', // DEC-63 ("name pending"), the name the DEC-445 card shows
  },
  detailDescriptions: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    // DEC-63, the owner's list; "TBD on others".
    proficiency: 'Bastions and default melee (fists).',
  },
} as const satisfies LegendSpecDefinition;
