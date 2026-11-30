import type {
  MapBuilding,
  MapDecoration,
  MapDefinition,
  MapFeature,
  MapFeatureKind,
} from '@eternalus/core';

import type { Renderer } from '../engine/render/Renderer';
import {
  FEATURE_STYLES,
  GROUND_COLOR,
  LANE_COLOR,
  LANE_WIDTH,
  MINIMAP_ROLE_COLORS,
  NEUTRAL_FEATURE_COLORS,
  TEAM_COLORS,
  TERRAIN_COLORS,
} from './MapView.constants';
import type { WorldLayer } from './SceneView.types';
import { SceneryView } from './SceneryView';
import type { WorldRect } from '../engine/render/Renderer.types';

/**
 * Draws a map layout: ground, then ground scenery, then terrain, then lanes, then features on top. Features are
 * drawn by looking their kind up in `FEATURE_STYLES` (main view) or by their own
 * `minimapGlyph` (mini map), so no code here branches on a feature kind.
 * It only reads map data and never changes it.
 */
export class MapView implements WorldLayer {
  private readonly map: MapDefinition;
  private readonly groundScenery: SceneryView;
  private readonly hasLaneSurfaces: boolean;
  private readonly dressedFeatures: ReadonlySet<string>;

  /**
   * Creates a view for one map; `scenery` supplies its ground-layer decorations, and
   * `featureSizes` the sizes core owns, which replace `FEATURE_STYLES`' by kind.
   * An explicitly sized gameplay ring also draws around authored dressing.
   */
  public constructor(
    map: MapDefinition,
    scenery: readonly MapDecoration[] = [],
    private readonly hiddenRoofs: ReadonlySet<string> = new Set(),
    detailArea?: () => WorldRect,
    private readonly buildings: readonly MapBuilding[] = [],
    private readonly isFallen: (id: string) => boolean = () => false,
    private readonly isRetired: (id: string) => boolean = () => false,
    private readonly featureSizes: Readonly<Partial<Record<MapFeatureKind, number>>> = {},
  ) {
    this.map = map;
    this.hasLaneSurfaces = scenery.some((piece) => piece.isLaneSurface === true);
    this.dressedFeatures = new Set(
      scenery.flatMap((piece) =>
        piece.replacesFeature === undefined ? [] : [piece.replacesFeature],
      ),
    );
    this.groundScenery = new SceneryView(scenery, 'ground', hiddenRoofs, detailArea, isFallen);
  }

  /** Draws the whole map for the main view. */
  public draw(renderer: Renderer): void {
    this.drawGround(renderer);
    for (const feature of this.map.features) {
      if (this.isGone(feature.id)) continue;
      const style = FEATURE_STYLES[feature.kind];
      const featureSize = this.featureSizes[feature.kind];
      if (
        this.dressedFeatures.has(feature.id) &&
        !(style.shape === 'ring' && featureSize !== undefined)
      )
        continue;
      if (this.hiddenRoofs.has(feature.id)) continue;
      if (this.buildings.some((building) => building.id === feature.id)) continue;
      if (style.shape === 'entity') continue;
      const color = MapView.featureColor(feature);
      if (style.shape === 'footprint') {
        renderer.fillPolygon(feature.footprint ?? [], color);
      } else {
        const size = featureSize ?? style.size;
        renderer.drawWorldGlyph({ shape: style.shape, size }, feature.position, color);
      }
    }
  }

  /** Draws the whole map for the mini map: the ground, then one marker per feature. */
  public drawMinimap(renderer: Renderer): void {
    this.drawGround(renderer, true);
    for (const feature of this.map.features) {
      if (this.isGone(feature.id)) continue;
      renderer.drawGlyph(feature.minimapGlyph, feature.position, MapView.minimapColor(feature));
    }
  }

  /**
   * A feature is gone when its map object has fallen (destroyed, or a ruin, DEC-341) or its
   * structure has fallen.
   */
  private isGone(id: string): boolean {
    return this.isFallen(id) || this.isRetired(id);
  }

  /** Team features use their team colour; neutral ones use the colour for their kind. */
  private static featureColor(feature: MapFeature): string {
    return feature.team === 'neutral'
      ? NEUTRAL_FEATURE_COLORS[feature.kind]
      : TEAM_COLORS[feature.team];
  }

  /** Team-role glyphs take the owner's colour; every other role has its own colour. */
  private static minimapColor(feature: MapFeature): string {
    const role = feature.minimapGlyph.colourRole;
    if (role === 'team' && feature.team !== 'neutral') {
      return TEAM_COLORS[feature.team];
    }
    return MINIMAP_ROLE_COLORS[role];
  }

  /** The ground, its scenery, the terrain shapes and the lanes, shared by both views. */
  private drawGround(renderer: Renderer, isMinimap = false): void {
    const { width, height } = this.map;
    renderer.fillPolygon(
      [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: width, y: height },
        { x: 0, y: height },
      ],
      GROUND_COLOR,
    );
    if (isMinimap) this.groundScenery.drawMinimap(renderer);
    else {
      this.groundScenery.draw(renderer);
    }
    for (const piece of this.map.terrain) {
      renderer.fillPolygon(piece.shape, TERRAIN_COLORS[piece.kind]);
    }
    for (const lane of isMinimap || !this.hasLaneSurfaces ? this.map.lanes : []) {
      renderer.strokePath(lane.path, LANE_COLOR, LANE_WIDTH);
    }
  }
}
