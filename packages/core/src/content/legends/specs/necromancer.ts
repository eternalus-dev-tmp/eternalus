import { MAGUS } from '../magus';
import type { LegendSpecDefinition } from './legendSpecs.types';

/**
 * A Magus Legend whose sub-class title is its `displayName` (DEC-49; it replaces the Figma's
 * "Gravecaller"), the same on both teams. Its Legend is Avedrin on the Light team and Nirdeva on
 * the Dark team (both owner-stated). Its description is draft text (DEC-443), and its weapon
 * proficiency is the Magus's (DEC-63, DEC-445). Role, ratings, ultimate and ability rows are not
 * written.
 */
export const NECROMANCER = {
  id: 'necromancer',
  classId: 'magus',
  isSelectable: true,
  displayName: 'Heretic',
  legendName: { light: 'Avedrin', dark: 'Nirdeva' },
  roleLabel: null,
  description:
    'A forbidden voice in the Aether. The Heretic withers the enemy with curses and calls ' +
    'the fallen back to fight for its side.', // DRAFT (DEC-443): agent text; Sam edits it before a release
  roleRatings: null,
  detailNames: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    proficiency: MAGUS.detailNames.proficiency, // DEC-63: every Magus Legend
  },
  detailDescriptions: {
    ultimate: null,
    'ability-1': null,
    'ability-2': null,
    'ability-3': null,
    // The Magus's (DEC-63: every Magus Legend).
    proficiency: MAGUS.detailDescriptions.proficiency,
  },
} as const satisfies LegendSpecDefinition;
