import { describe, expect, it, type Mock, vi } from 'vitest';

import { Canvas2dRenderer } from './Canvas2dRenderer';
import type { DrawContext } from './Canvas2dRenderer.types';

/**
 * A 384 x 640 atlas of 6 x 10 cells, 64 x 64 px each (the shipped 1x Legend sheet's shape), whose
 * feet stand on the cell's bottom edge.
 */
const ORACLE = {
  image: { width: 384, height: 640, close: vi.fn() },
  columns: 6,
  rows: 10,
  groundOffset: 0,
};

/** A renderer holding `atlases` on a 100 x 100 screen that shows a 10 x 10 world (scale 10). */
const createSpriteRenderer = (
  context: DrawContext,
  atlases: ConstructorParameters<typeof Canvas2dRenderer>[1] = { oracle: ORACLE },
): Canvas2dRenderer => {
  const renderer = new Canvas2dRenderer(context, atlases);
  renderer.resize(100, 100);
  renderer.showWorldArea({ x: 0, y: 0, width: 10, height: 10 });
  return renderer;
};

describe('Canvas2dRenderer sprites', () => {
  it('draws one frame from its source cell with smoothing off, its feet on the given point', () => {
    const { context } = createFakeContext();
    const smoothingDuringDraw: boolean[] = [];
    const drawImage = vi.fn(() => {
      smoothingDuringDraw.push(context.imageSmoothingEnabled);
    });
    context.drawImage = drawImage;
    const renderer = createSpriteRenderer(context);

    // Frame 7 is column 1, row 1: source (64, 64). Two world units wide at scale 10 is 20 px;
    // the anchor (5, 5) is the screen point (50, 50), so the box starts 10 px left and 20 px up.
    renderer.drawSprite({ atlasId: 'oracle', frame: 7 }, { x: 5, y: 5 }, 2);

    expect(drawImage.mock.calls).toEqual([[ORACLE.image, 64, 64, 64, 64, 40, 30, 20, 20]]);
    expect(smoothingDuringDraw).toEqual([false]);
    // The context's own setting comes back, so later drawings are not changed.
    expect(context.imageSmoothingEnabled).toBe(true);
  });

  it('takes the height from the shape of the cell, so a tall cell is not squashed', () => {
    const { context, spies } = createFakeContext();
    const tall = { ...ORACLE, image: { width: 384, height: 1280, close: vi.fn() } };
    createSpriteRenderer(context, { tall }).drawSprite(
      { atlasId: 'tall', frame: 0 },
      { x: 5, y: 5 },
      2,
    );

    // A 64 x 128 cell drawn 20 px wide is 40 px tall, and ends on the anchor.
    expect(spies.drawImage.mock.calls).toEqual([[tall.image, 0, 0, 64, 128, 40, 10, 20, 40]]);
  });

  it("stands the sprite on its feet: the sheet's ground offset, not the cell's bottom edge", () => {
    const { context, spies } = createFakeContext();
    const raised = { ...ORACLE, groundOffset: 0.25 };
    const renderer = createSpriteRenderer(context, { raised });
    renderer.drawSprite({ atlasId: 'raised', frame: 0 }, { x: 5, y: 5 }, 2);

    // The 20 px cell's feet stand 5 px above its bottom edge, so it starts 15 px above (50, 50).
    expect(spies.drawImage.mock.calls).toEqual([[raised.image, 0, 0, 64, 64, 40, 35, 20, 20]]);
    expect(renderer.spriteTop({ atlasId: 'raised', frame: 0 }, 2)).toBe(1.5);
    expect(renderer.spriteTop({ atlasId: 'missing', frame: 0 }, 2)).toBeNull();
  });

  it('has a sprite only for an injected atlas and a whole frame inside its grid', () => {
    const { context, spies } = createFakeContext();
    const renderer = createSpriteRenderer(context);
    const has = (atlasId: string, frame: number): boolean => renderer.hasSprite({ atlasId, frame });

    expect([has('oracle', 0), has('oracle', 59)]).toEqual([true, true]);
    expect([has('missing', 0), has('oracle', 60), has('oracle', -1), has('oracle', 1.5)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
    renderer.drawSprite({ atlasId: 'missing', frame: 0 }, { x: 5, y: 5 }, 2);
    renderer.drawSprite({ atlasId: 'oracle', frame: 60 }, { x: 5, y: 5 }, 2);
    expect(spies.drawImage).not.toHaveBeenCalled();
  });

  it('gets its atlases from fromCanvas, and drops them on destroy', () => {
    const { context, spies } = createFakeContext();
    const renderer = Canvas2dRenderer.fromCanvas({ getContext: () => context }, { oracle: ORACLE });
    expect(renderer?.hasSprite({ atlasId: 'oracle', frame: 0 })).toBe(true);

    renderer?.destroy();
    renderer?.drawSprite({ atlasId: 'oracle', frame: 0 }, { x: 5, y: 5 }, 2);

    expect(renderer?.hasSprite({ atlasId: 'oracle', frame: 0 })).toBe(false);
    expect(spies.drawImage).not.toHaveBeenCalled();
  });
});

/** The canvas drawing tools the tests watch. */
type DrawMethod =
  | 'beginPath'
  | 'clip'
  | 'closePath'
  | 'drawImage'
  | 'ellipse'
  | 'fill'
  | 'fillRect'
  | 'fillText'
  | 'lineTo'
  | 'moveTo'
  | 'rect'
  | 'restore'
  | 'save'
  | 'stroke'
  | 'strokeRect'
  | 'strokeText';

/** A pretend canvas plus a spy for each drawing tool. */
type FakeContext = {
  readonly context: DrawContext;
  readonly spies: Readonly<Record<DrawMethod, Mock>>;
};

/**
 * A pretend canvas. Tests run without a browser, so each drawing tool is a spy that
 * records every call. `spies` lets tests check what was drawn and where.
 */
const createFakeContext = (): FakeContext => {
  const spies = {
    beginPath: vi.fn(),
    clip: vi.fn(),
    closePath: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    rect: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(),
    stroke: vi.fn(),
    strokeRect: vi.fn(),
    strokeText: vi.fn(),
    drawImage: vi.fn(),
    imageSmoothingEnabled: true,
  };
  const context: DrawContext = {
    ...spies,
    fillStyle: '',
    globalAlpha: 1,
    strokeStyle: '',
    lineWidth: 1,
    lineJoin: 'miter',
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };
  return { context, spies };
};

/**
 * A 1000 x 500 screen showing a 100 x 100 world on the 500 x 500 square in its middle. The scale
 * is 5 (500 / 100) and there is a 250 px gap on the left ((1000 - 500) / 2).
 * Most tests below use these numbers.
 */
const createFittedRenderer = (context: DrawContext): Canvas2dRenderer => {
  const renderer = new Canvas2dRenderer(context);
  renderer.resize(1000, 500);
  renderer.showWorldArea(
    { x: 0, y: 0, width: 100, height: 100 },
    { x: 250, y: 0, width: 500, height: 500 },
  );
  return renderer;
};

describe('Canvas2dRenderer', () => {
  it('scales and places the shown world in its area of the screen', () => {
    const renderer = createFittedRenderer(createFakeContext().context);

    // Top-left of the world lands after the 250 px gap.
    expect(renderer.toScreen({ x: 0, y: 0 })).toEqual({ x: 250, y: 0 });
    // Bottom-right: 250 + 100 x 5 = 750 across, 100 x 5 = 500 down.
    expect(renderer.toScreen({ x: 100, y: 100 })).toEqual({ x: 750, y: 500 });
  });

  it('clears the whole screen with one colour', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).clear('#000000');

    // The whole 1000 x 500 screen is painted in the given colour.
    expect(context.fillStyle).toBe('#000000');
    expect(spies.fillRect).toHaveBeenCalledWith(0, 0, 1000, 500);
  });

  it('fills a polygon through its screen points', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).fillPolygon(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
      ],
      '#ff0000',
    );

    // Each world point becomes a screen point: 250 + x * 5, y * 5.
    expect(spies.moveTo).toHaveBeenCalledWith(250, 0);
    expect(spies.lineTo).toHaveBeenCalledWith(300, 0);
    expect(spies.lineTo).toHaveBeenCalledWith(300, 50);
    // A filled shape is closed back to its start, then filled once.
    expect(spies.closePath).toHaveBeenCalledOnce();
    expect(spies.fill).toHaveBeenCalledOnce();
    expect(context.fillStyle).toBe('#ff0000');
  });

  it('strokes a path with a screen-pixel width', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).strokePath(
      [
        { x: 0, y: 50 },
        { x: 100, y: 50 },
      ],
      '#00ff00',
      3,
    );

    // A line (like a lane) is drawn but NOT closed into a loop.
    expect(spies.stroke).toHaveBeenCalledOnce();
    expect(spies.closePath).not.toHaveBeenCalled();
    // Line width stays 3 pixels no matter how zoomed in the world is.
    expect(context.lineWidth).toBe(3);
    expect(context.strokeStyle).toBe('#00ff00');
  });

  it('draws text centred on its screen point, sized in world units, outline under the fill', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    renderer.resize(1000, 500, 2);
    renderer.drawText(
      '125',
      { x: 10, y: 20 },
      {
        font: 'Cinzel, serif',
        weight: 700,
        size: 2,
        color: '#ffffff',
        outline: { color: '#000000', width: 1.5 },
      },
    );

    // 2 world units x 5 = 10 px high; (10, 20) is (250 + 50, 100) on screen.
    expect(context.font).toBe('700 10px Cinzel, serif');
    expect(context.textAlign).toBe('center');
    expect(context.textBaseline).toBe('middle');
    expect(spies.strokeText).toHaveBeenCalledWith('125', 300, 100);
    expect(spies.fillText).toHaveBeenCalledWith('125', 300, 100);
    // The outline is 1.5 CSS px at pixel ratio 2, and goes under the fill.
    expect(context.lineWidth).toBe(3);
    expect(spies.strokeText.mock.invocationCallOrder[0]).toBeLessThan(
      spies.fillText.mock.invocationCallOrder[0] ?? 0,
    );
    expect(context.fillStyle).toBe('#ffffff');
    expect(context.strokeStyle).toBe('#000000');
  });

  it('draws nothing for an empty shape or path', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    renderer.fillPolygon([], '#ff0000');
    renderer.strokePath([], '#ff0000', 1);

    // No points means no drawing at all, and no crash.
    expect(spies.beginPath).not.toHaveBeenCalled();
  });

  it('fills a square glyph sized in world units, centred on a world position', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).drawWorldGlyph(
      { shape: 'square', size: 10 },
      { x: 50, y: 50 },
      '#0000ff',
    );

    // A 10-unit square centred at (50, 50) has its top-left at (45, 45) in the world,
    // which is (250 + 45 x 5, 45 x 5) = (475, 225) on screen, and 10 x 5 = 50 px wide.
    expect(spies.rect).toHaveBeenCalledWith(475, 225, 50, 50);
    expect(spies.fill).toHaveBeenCalledOnce();
    expect(context.fillStyle).toBe('#0000ff');
  });

  it('sizes minimap glyphs in CSS pixels, scaled by the pixel ratio, not the zoom', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    renderer.resize(1000, 500, 2);
    renderer.drawGlyph({ shape: 'dot', size: 4 }, { x: 50, y: 50 }, '#00ff00');

    // A 4 px dot at pixel ratio 2 has a radius of 4 device pixels, whatever the zoom (5x).
    expect(spies.ellipse).toHaveBeenCalledWith(500, 250, 4, 4, 0, 0, 2 * Math.PI);
    expect(spies.fill).toHaveBeenCalledOnce();
  });

  it('outlines ring glyphs instead of filling them', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).drawGlyph({ shape: 'ring', size: 6 }, { x: 0, y: 0 }, '#ff0000');

    expect(spies.stroke).toHaveBeenCalledOnce();
    expect(spies.fill).not.toHaveBeenCalled();
    expect(context.strokeStyle).toBe('#ff0000');
  });

  it('traces diamond glyphs through their four tips', () => {
    const { context, spies } = createFakeContext();
    createFittedRenderer(context).drawGlyph(
      { shape: 'diamond', size: 10 },
      { x: 0, y: 0 },
      '#ff0000',
    );

    // Centre (0, 0) is (250, 0) on screen; the tips are 5 px away.
    expect(spies.moveTo).toHaveBeenCalledWith(250, -5);
    expect(spies.lineTo).toHaveBeenCalledWith(255, 0);
    expect(spies.lineTo).toHaveBeenCalledWith(250, 5);
    expect(spies.lineTo).toHaveBeenCalledWith(245, 0);
    expect(spies.closePath).toHaveBeenCalledOnce();
  });

  it('shows a part of the world inside one area of the screen, like the mini map', () => {
    const renderer = createFittedRenderer(createFakeContext().context);
    renderer.showWorldArea(
      { x: 20, y: 10, width: 200, height: 100 },
      { x: 400, y: 100, width: 100, height: 50 },
    );

    // The part's corners land on the area's corners.
    expect(renderer.toScreen({ x: 20, y: 10 })).toEqual({ x: 400, y: 100 });
    expect(renderer.toScreen({ x: 220, y: 110 })).toEqual({ x: 500, y: 150 });
  });

  it('fills and outlines rectangles given in screen pixels', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    const area = { x: 10, y: 20, width: 30, height: 40 };
    // The mini map's dark panel is a filled screen rectangle.
    renderer.fillScreenRect(area, '#111111');
    renderer.strokeScreenRect(area, '#222222', 2);

    // Screen rectangles are drawn exactly as given; no zoom is applied.
    expect(spies.fillRect).toHaveBeenCalledWith(10, 20, 30, 40);
    expect(spies.strokeRect).toHaveBeenCalledWith(10, 20, 30, 40);
    expect(context.strokeStyle).toBe('#222222');
    expect(context.lineWidth).toBe(2);
  });

  it('clips drawing to the ellipse that fills an area, then restores the context', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    const order: string[] = [];
    for (const step of ['save', 'beginPath', 'ellipse', 'clip', 'restore'] as const) {
      spies[step].mockImplementation(() => order.push(step));
    }
    // The minimap ring's box: a 200 x 80 ellipse whose centre is (200, 90).
    renderer.clipToEllipse({ x: 100, y: 50, width: 200, height: 80 }, () => order.push('draw'));

    expect(spies.ellipse).toHaveBeenCalledWith(200, 90, 100, 40, 0, 0, 2 * Math.PI);
    expect(order).toEqual(['save', 'beginPath', 'ellipse', 'clip', 'draw', 'restore']);
  });

  it('restores the context even when the clipped drawing throws', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    const fail = (): void => {
      throw new Error('draw failed');
    };

    const clipFailing = (): void => {
      renderer.clipToEllipse({ x: 0, y: 0, width: 10, height: 10 }, fail);
    };

    expect(clipFailing).toThrow('draw failed');
    expect(spies.save).toHaveBeenCalledOnce();
    expect(spies.restore).toHaveBeenCalledOnce();
  });

  it('draws see-through by multiplying the current opacity, then restores the context', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    const order: string[] = [];
    for (const step of ['save', 'restore'] as const) {
      spies[step].mockImplementation(() => order.push(step));
    }
    context.globalAlpha = 0.8;

    renderer.withOpacity(0.5, () => order.push(`draw at ${String(context.globalAlpha)}`));

    expect(order).toEqual(['save', 'draw at 0.4', 'restore']);
  });

  it('restores the context even when the see-through drawing throws', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);

    const drawFailing = (): void => {
      renderer.withOpacity(0.5, () => {
        throw new Error('draw failed');
      });
    };

    expect(drawFailing).toThrow('draw failed');
    expect(spies.save).toHaveBeenCalledOnce();
    expect(spies.restore).toHaveBeenCalledOnce();
  });

  it('shows one part of the world across the whole screen', () => {
    const renderer = createFittedRenderer(createFakeContext().context);
    // Zoom in on a 200 x 100 part of the world, like the camera does.
    renderer.showWorldArea({ x: 20, y: 10, width: 200, height: 100 });

    // That part's top-left fills the screen's top-left, and its bottom-right
    // fills the screen's bottom-right.
    expect(renderer.toScreen({ x: 20, y: 10 })).toEqual({ x: 0, y: 0 });
    expect(renderer.toScreen({ x: 220, y: 110 })).toEqual({ x: 1000, y: 500 });
  });

  // NEW: checks the "tall, not wide" camera view.
  it('can show more height than width by scaling each direction separately', () => {
    const { context, spies } = createFakeContext();
    const renderer = createFittedRenderer(context);
    // Show a square 100 x 100 part of the world on the wide 1000 x 500 screen.
    renderer.showWorldArea({ x: 0, y: 0, width: 100, height: 100 });
    renderer.drawWorldGlyph({ shape: 'square', size: 10 }, { x: 50, y: 50 }, '#0000ff');

    // Left-right is stretched 10x (1000 / 100) but up-down only 5x (500 / 100),
    // so the whole area still fills the screen...
    expect(renderer.toScreen({ x: 100, y: 100 })).toEqual({ x: 1000, y: 500 });
    // ...and a square is drawn twice as wide as it is tall (100 x 50 px).
    expect(spies.rect).toHaveBeenCalledWith(450, 225, 100, 50);
  });

  it('returns null when the canvas has no 2D context', () => {
    // A pretend canvas that can't draw, like a very old browser.
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;

    // The renderer says "can't draw" instead of crashing.
    expect(Canvas2dRenderer.fromCanvas(canvas)).toBeNull();
  });
});
