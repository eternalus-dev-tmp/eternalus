import type { SovereignPart } from './SovereignView.types';

/** How many straight pieces draw the ellipse of the King's ground shadow. */
export const SOVEREIGN_ELLIPSE_SEGMENTS = 16;

/**
 * The King's parts, back to front: ground shadow, cape, legs, shoulders, breastplate, insignia,
 * helm, visor, crown, sword. The shapes and boxes follow the owner-accepted artwork the King had
 * before the canvas drew him (DEC-434); colours come from `SOVEREIGN_PALETTE`.
 */
// TUNE: owner 2026-11-20 (DEC-238): the King's look is provisional until final art lands
export const SOVEREIGN_PARTS: readonly SovereignPart[] = [
  { color: 'dark', inset: [84, 12, 7, 12], outline: null, isOutlined: false },
  {
    color: 'cloth',
    inset: [32, 10, 11, 10],
    outline: [
      [24, 0],
      [76, 0],
      [100, 100],
      [61, 91],
      [47, 100],
      [27, 92],
      [0, 100],
    ],
    isOutlined: true,
  },
  {
    color: 'metal',
    inset: [60, 29, 12, 29],
    outline: [
      [12, 0],
      [88, 0],
      [91, 78],
      [100, 94],
      [88, 100],
      [59, 100],
      [51, 29],
      [46, 29],
      [40, 100],
      [0, 100],
      [0, 93],
      [10, 78],
    ],
    isOutlined: true,
  },
  {
    color: 'metal',
    inset: [33, 13, 47, 13],
    outline: [
      [12, 0],
      [32, 12],
      [68, 12],
      [88, 0],
      [100, 63],
      [88, 100],
      [72, 82],
      [28, 82],
      [12, 100],
      [0, 63],
    ],
    isOutlined: true,
  },
  {
    color: 'metal',
    inset: [35, 27, 31, 27],
    outline: [
      [11, 0],
      [89, 0],
      [100, 26],
      [78, 60],
      [86, 82],
      [50, 100],
      [14, 82],
      [22, 60],
      [0, 26],
    ],
    isOutlined: true,
  },
  {
    color: 'trim',
    inset: [43, 46, 44, 46],
    outline: [
      [50, 0],
      [100, 35],
      [60, 100],
      [40, 100],
      [0, 35],
    ],
    isOutlined: false,
  },
  {
    color: 'metal',
    inset: [17, 36, 60, 36],
    outline: [
      [20, 0],
      [80, 0],
      [100, 32],
      [88, 77],
      [50, 100],
      [12, 77],
      [0, 32],
    ],
    isOutlined: true,
  },
  {
    color: 'dark',
    inset: [26, 38, 69, 38],
    outline: [
      [0, 0],
      [50, 49],
      [100, 0],
      [86, 75],
      [51, 100],
      [14, 75],
    ],
    isOutlined: false,
  },
  {
    color: 'trim',
    inset: [10, 34, 73, 34],
    outline: [
      [0, 16],
      [27, 52],
      [32, 12],
      [44, 44],
      [50, 0],
      [56, 44],
      [68, 12],
      [73, 52],
      [100, 16],
      [85, 100],
      [15, 100],
    ],
    isOutlined: true,
  },
  {
    color: 'blade',
    inset: [49, 18, 8, 70],
    turn: -14,
    outline: [
      [39, 0],
      [61, 0],
      [61, 17],
      [100, 15],
      [96, 24],
      [70, 27],
      [68, 85],
      [50, 100],
      [32, 85],
      [30, 27],
      [4, 24],
      [0, 15],
      [39, 17],
    ],
    isOutlined: true,
  },
];

/**
 * The shield mark's shield shape (DEC-433), as `[x, y]` percent of its box; `SOVEREIGN_SHIELD_BOX`
 * puts that box to the left of the King, at the height of his hip, opposite his sword.
 */
export const SOVEREIGN_SHIELD_SHAPE: readonly (readonly [number, number])[] = [
  [0, 0],
  [50, 12],
  [100, 0],
  [100, 55],
  [50, 100],
  [0, 55],
];

/** The shield shape's box in the drawing box, as percent inset from the top, right, bottom, left. */
export const SOVEREIGN_SHIELD_BOX: readonly [number, number, number, number] = [48, 80, 22, 0];
