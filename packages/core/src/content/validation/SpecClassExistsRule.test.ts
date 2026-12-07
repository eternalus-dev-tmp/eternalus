import { describe, expect, it } from 'vitest';

import { LEGEND_CLASSES } from '../legends/legendCatalogue';
import type { LegendSpecDefinition } from '../legends/specs/legendSpecs.types';
import { SpecClassExistsRule } from './SpecClassExistsRule';

/** A Legend with no detail row named or described. */
const NO_ROWS = {
  ultimate: null,
  'ability-1': null,
  'ability-2': null,
  'ability-3': null,
  proficiency: null,
} as const;

const spec = (classId: string): LegendSpecDefinition => ({
  id: 'test-legend',
  classId,
  isSelectable: true,
  displayName: 'Test Legend',
  legendName: null,
  roleLabel: null,
  description: null,
  roleRatings: null,
  detailNames: NO_ROWS,
  detailDescriptions: NO_ROWS,
});

describe('SpecClassExistsRule', () => {
  it('accepts a spec whose class is a loaded Legend class', () => {
    expect(new SpecClassExistsRule(LEGEND_CLASSES).check(spec('magus'))).toEqual([]);
  });

  it('flags a class id with no Legend class, such as the reserved harbinger', () => {
    expect(new SpecClassExistsRule(LEGEND_CLASSES).check(spec('harbinger'))).toEqual([
      'classId "harbinger" is not a Legend class',
    ]);
  });
});
