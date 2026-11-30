import type { PlayableTeam } from '@eternalus/core';

import { FACING_CHEVRON, MOB_OUTLINE_COLOR, NEUTRAL_ENTITY_COLOR } from './entityViews.constants';
import { TEAM_COLORS } from './MapView.constants';
import type { SovereignPart, SovereignPartColor } from './SovereignView.types';

/** Width of the King's drawing in world units, independent of the simulation collider (DEC-238). */
// TUNE: owner 2026-11-20 (DEC-238): the King's size is provisional until final art lands
export const SOVEREIGN_VISUAL_WIDTH = 7;

/** Height of the King's drawing box as a multiple of its width. */
export const SOVEREIGN_ASPECT = 1.12;

/** How far down the drawing box the King's feet stand, as a share of the box height. */
export const SOVEREIGN_FEET_SHARE = 0.88;

/** How far the top of the King's drawing stands above his feet, in world units. */
export const SOVEREIGN_VISUAL_TOP =
  SOVEREIGN_VISUAL_WIDTH * SOVEREIGN_ASPECT * SOVEREIGN_FEET_SHARE;

/** Width of the outline on each part of the King's drawing, in screen pixels. */
export const SOVEREIGN_OUTLINE_WIDTH = 1;

/** The part colours both Kings share: gold trim (the facing chevron, DEC-192), outline, blade. */
const SHARED_PARTS = {
  trim: FACING_CHEVRON.color,
  dark: MOB_OUTLINE_COLOR,
  blade: NEUTRAL_ENTITY_COLOR,
} as const;

/**
 * Colours of the King's parts. `metal` and `cloth` differ by team, so the team never shows by hue
 * alone: the dark King's cape is purple, the light King's blue. `metal` is `TEAM_COLORS`; `cloth`
 * is the palette token `--team-light-accent` or `--team-dark-accent` of `styles/global.css`
 * (canvas views cannot read CSS tokens).
 */
export const SOVEREIGN_PALETTE: Readonly<
  Record<PlayableTeam, Readonly<Record<SovereignPartColor, string>>>
> = {
  light: { metal: TEAM_COLORS.light, cloth: '#3d6fd6', ...SHARED_PARTS },
  dark: { metal: TEAM_COLORS.dark, cloth: '#6b2fa0', ...SHARED_PARTS },
};

/**
 * Colour of the King's shield mark (DEC-433): `--team-neutral-primary`, the same for both teams.
 * The mark is a ring and a shield shape, so it never relies on colour alone (13 §7).
 */
export const SOVEREIGN_SHIELD_COLOR = '#9fb0c6';

/** Diameter of the ring of the King's shield mark, as a multiple of the drawing width. */
export const SOVEREIGN_SHIELD_RING_SCALE = 1.3;

/** How many straight pieces draw the ellipse of the King's ground shadow. */
export const SOVEREIGN_ELLIPSE_SEGMENTS = 16;

/**
 * The King's parts, back to front: ground shadow, cape, legs, shoulders, breastplate, insignia,
 * helm, visor, crown, sword. The shapes and boxes follow the CSS artwork the King had before the
 * canvas drew him (9e668ba4; stand-in art, DEC-238; DEC-434); colours come from
 * `SOVEREIGN_PALETTE`.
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
