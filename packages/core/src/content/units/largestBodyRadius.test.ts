import { expect, it } from 'vitest';

import { loadDefaultContent } from '../loadDefaultContent';
import { LARGEST_BODY_RADIUS } from './largestBodyRadius';

it('covers every unit body: its collider circle and its body outline', () => {
  const tooLarge = loadDefaultContent(30)
    .all()
    .map(({ id, footprintRadius, bodyShape }) => ({
      id,
      radius: Math.max(
        footprintRadius,
        ...(bodyShape?.outline ?? []).map(({ x, y }) => Math.hypot(x, y)),
      ),
    }))
    .filter(({ radius }) => radius > LARGEST_BODY_RADIUS);

  expect(tooLarge).toEqual([]);
});
