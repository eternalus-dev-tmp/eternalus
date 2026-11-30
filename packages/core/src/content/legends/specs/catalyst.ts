import { MAGUS } from '../magus';
import type { LegendSpecDefinition } from './legendSpecs.types';

/**
 * A Magus Legend whose sub-class title is "Catalyst" (DEC-49), the same on both teams. Its Legend
 * is Veridan on the Light team; the Dark name is derived from the mirror rule and confirmed by the
 * owner (DEC-58, INBOX HC-Q16). Its description is draft text (DEC-443), and its weapon proficiency
 * is the Magus's (DEC-63, DEC-445). Role, ratings, ultimate and ability rows are not written.
 */
export const CATALYST = {
  id: 'catalyst',
  classId: 'magus',
  isSelectable: true,
  displayName: 'Catalyst',
  legendName: {
    light: 'Veridan',
    dark: 'Nadirev',
  },
  roleLabel: null,
  description:
    'A spark in the Aether. The Catalyst feeds its own power into every spell, turning a ' +
    'single word into a storm of ruin.', // DRAFT (DEC-443): agent text; Sam edits it before a release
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
