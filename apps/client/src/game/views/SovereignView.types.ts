/** The colour role of one part of the King's drawing (`SOVEREIGN_PALETTE`). */
export type SovereignPartColor = 'metal' | 'cloth' | 'trim' | 'dark' | 'blade';

/**
 * One part of the King's drawing. `inset` is the part's box inside the drawing box, as percent
 * from the top, right, bottom and left edges (CSS `inset` order). `outline` is the part's
 * shape as `[x, y]` percent of its own box, or `null` for an ellipse that fills the box.
 * `turn` is a turn about the box centre in degrees (negative is anticlockwise on screen).
 */
export type SovereignPart = {
  readonly color: SovereignPartColor;
  readonly inset: readonly [number, number, number, number];
  readonly outline: readonly (readonly [number, number])[] | null;
  readonly turn?: number;
  readonly isOutlined: boolean;
};

/** A box in world units: the King's drawing box, or a part's box inside it. */
export type Box = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
};
