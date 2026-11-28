import type { EntitySnapshot } from '@eternalus/core';

import type { Renderer } from '../engine/render/Renderer';
import type { WorldPoint } from '../engine/render/Renderer.types';
import { DefaultEntityView } from './DefaultEntityView';
import type { EntityDrawState } from './EntityView.types';
import {
  SOVEREIGN_ASPECT,
  SOVEREIGN_FEET_SHARE,
  SOVEREIGN_OUTLINE_WIDTH,
  SOVEREIGN_PALETTE,
  SOVEREIGN_SHIELD_COLOR,
  SOVEREIGN_SHIELD_RING_SCALE,
  SOVEREIGN_VISUAL_TOP,
  SOVEREIGN_VISUAL_WIDTH,
} from './entityViews.constants';
import {
  SOVEREIGN_ELLIPSE_SEGMENTS,
  SOVEREIGN_PARTS,
  SOVEREIGN_SHIELD_BOX,
  SOVEREIGN_SHIELD_SHAPE,
} from './SovereignView.constants';
import type { SovereignPart } from './SovereignView.types';

type Box = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
};

/**
 * Draws the King through the `Renderer` as filled shapes (DEC-434): a cape, armour, a crown and a
 * sword on a ground shadow, in his team's colours. While a BuffTower of his team stands
 * (`EntitySnapshot.isProtected`) it adds a ring and a shield shape (DEC-433). The King has no
 * mini map marker. `isVisible` hides him behind a roof.
 */
export class SovereignView extends DefaultEntityView {
  /** Receives the match's roof visibility rule; the King is always visible when it is left out. */
  public constructor(private readonly isVisible: (point: WorldPoint) => boolean = () => true) {
    super();
  }

  /** Returns half the drawing width, the pointer target radius. */
  public visualRadiusOf(): number {
    return SOVEREIGN_VISUAL_WIDTH / 2;
  }

  /** Returns how far the top of the crown stands above the King's feet. */
  public visualTopOf(): number {
    return SOVEREIGN_VISUAL_TOP;
  }

  /** Draws a living visible King at its interpolated match position. */
  public override draw({ entity, position }: EntityDrawState, renderer: Renderer): void {
    if ((entity.health?.current ?? 0) <= 0 || !this.isVisible(position)) return;
    const palette = SOVEREIGN_PALETTE[entity.team === 'dark' ? 'dark' : 'light'];
    const height = SOVEREIGN_VISUAL_WIDTH * SOVEREIGN_ASPECT;
    const box: Box = {
      left: position.x - SOVEREIGN_VISUAL_WIDTH / 2,
      top: position.y - height * SOVEREIGN_FEET_SHARE,
      width: SOVEREIGN_VISUAL_WIDTH,
      height,
    };
    for (const part of SOVEREIGN_PARTS) {
      this.drawPart(part, palette[part.color], box, renderer);
    }
    if (this.isShielded(entity)) this.drawShieldMark(box, position, renderer);
  }

  private isShielded(entity: EntitySnapshot): boolean {
    return entity.isProtected === true;
  }

  private drawPart(part: SovereignPart, color: string, box: Box, renderer: Renderer): void {
    const rect = this.insetBox(box, part.inset);
    const shape =
      part.outline === null
        ? this.ellipseOf(rect)
        : part.outline.map(([x, y]) => this.within(rect, x, y));
    const points = part.turn === undefined ? shape : this.turned(shape, rect, part.turn);
    renderer.fillPolygon(points, color);
    if (part.isOutlined) {
      renderer.strokePath(
        [...points, ...points.slice(0, 1)],
        SOVEREIGN_PALETTE.light.dark,
        SOVEREIGN_OUTLINE_WIDTH,
      );
    }
  }

  private drawShieldMark(box: Box, feet: WorldPoint, renderer: Renderer): void {
    renderer.drawWorldGlyph(
      { shape: 'ring', size: SOVEREIGN_VISUAL_WIDTH * SOVEREIGN_SHIELD_RING_SCALE },
      { x: feet.x, y: box.top + box.height / 2 },
      SOVEREIGN_SHIELD_COLOR,
    );
    const rect = this.insetBox(box, SOVEREIGN_SHIELD_BOX);
    const shield = SOVEREIGN_SHIELD_SHAPE.map(([x, y]) => this.within(rect, x, y));
    renderer.fillPolygon(shield, SOVEREIGN_SHIELD_COLOR);
    renderer.strokePath(
      [...shield, ...shield.slice(0, 1)],
      SOVEREIGN_PALETTE.light.dark,
      SOVEREIGN_OUTLINE_WIDTH,
    );
  }

  private insetBox(box: Box, [top, right, bottom, left]: SovereignPart['inset']): Box {
    return {
      left: box.left + (box.width * left) / 100,
      top: box.top + (box.height * top) / 100,
      width: (box.width * (100 - left - right)) / 100,
      height: (box.height * (100 - top - bottom)) / 100,
    };
  }

  private within(rect: Box, percentX: number, percentY: number): WorldPoint {
    return {
      x: rect.left + (rect.width * percentX) / 100,
      y: rect.top + (rect.height * percentY) / 100,
    };
  }

  private ellipseOf(rect: Box): WorldPoint[] {
    return Array.from({ length: SOVEREIGN_ELLIPSE_SEGMENTS }, (_, index) => {
      const angle = (index / SOVEREIGN_ELLIPSE_SEGMENTS) * 2 * Math.PI;
      return this.within(rect, 50 + 50 * Math.cos(angle), 50 + 50 * Math.sin(angle));
    });
  }

  private turned(points: readonly WorldPoint[], rect: Box, degrees: number): WorldPoint[] {
    const centre = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return points.map(({ x, y }) => ({
      x: centre.x + (x - centre.x) * cos - (y - centre.y) * sin,
      y: centre.y + (x - centre.x) * sin + (y - centre.y) * cos,
    }));
  }
}
