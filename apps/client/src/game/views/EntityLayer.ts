import type { EntitySnapshot, Snapshot } from '@eternalus/core';

import type { Renderer } from '../engine/render/Renderer';
import type { WorldPoint } from '../engine/render/Renderer.types';
import { HIDDEN_UNIT_OPACITY } from './EntityLayer.constants';
import type { HealthBarRule, VisibilityRule } from './EntityLayer.types';
import type { EntityDrawState } from './EntityView.types';
import { HealthBarView } from './HealthBarView';
import { lerpPoint } from './lerpPoint';
import type { WorldLayer } from './SceneView.types';
import type { StatusCueRegistry } from './StatusCueRegistry';
import type { ViewRegistry } from './ViewRegistry';

/**
 * The scene layer that draws every entity of the latest snapshot through the `ViewRegistry`
 * (architecture 08 §8), in the main view and on the mini map (06 §8). Each view gets the frame
 * time with the other draw data (`EntityDrawState.frameTick` and `time`). In the main view
 * positions, facings and jump heights (DEC-390) are interpolated between the previous and current
 * snapshot by `alpha`; an entity that appeared this tick draws where it is (no ghost from the
 * origin). It draws back to front by `y`. A mini map dot sits at the snapshot position (DEC-187
 * (C)). The visibility rule decides how a hidden (Veiled) unit shows (DEC-266): one it leaves out
 * is not drawn at all; a faded one draws see-through, body, cues, health bar and mini map dot
 * alike.
 */
export class EntityLayer implements WorldLayer {
  private states: readonly EntityDrawState[] = [];

  private readonly healthBars = new HealthBarView();

  /**
   * Creates the layer over a view registry and a status cue registry. `isDead` is the one dead rule
   * (DEC-151 (2)), injected by `Match`, because views import nothing from `bridge/`. `healthBarOf`
   * is the world health bar rule (`HealthBarVisibility`, DEC-195), injected because it reads the
   * simulation's events. `visibilityOf` is the viewer's rule for hidden units (`Viewer`, DEC-266).
   */
  public constructor(
    private readonly views: ViewRegistry,
    private readonly cues: StatusCueRegistry,
    private readonly isDead: (health: EntitySnapshot['health']) => boolean,
    private readonly healthBarOf: HealthBarRule,
    private readonly visibilityOf: VisibilityRule,
  ) {}

  /**
   * Sets what the next draw shows.
   *
   * @param previous - The snapshot before `current`, or `null` on the first tick.
   * @param current - The latest snapshot.
   * @param alpha - How far between `previous` and `current` this frame is, in [0, 1).
   * @param focusId - The id of the entity the player controls, or `null`.
   */
  public show(
    previous: Snapshot | null,
    current: Snapshot,
    alpha: number,
    focusId: string | null,
  ): void {
    const before = new Map(previous?.entities.map((entity) => [entity.id, entity]) ?? []);
    const frameTick = current.tick + alpha;
    const time =
      previous === null ? current.tick : previous.tick + (current.tick - previous.tick) * alpha;
    this.states = current.entities.flatMap((entity) => {
      const now = entity.transform;
      const isLeftOut = this.visibilityOf(entity) === 'hidden';
      if (entity.mapObjectId !== undefined || now === null || isLeftOut) return [];
      const earlier = before.get(entity.id);
      const then = earlier?.transform ?? now;
      const position = lerpPoint(then, now, alpha);
      const facing = EntityLayer.turn(then.facing, now.facing, alpha);
      const height = EntityLayer.mix(
        EntityLayer.heightOf(earlier ?? entity),
        EntityLayer.heightOf(entity),
        alpha,
      );
      return [
        {
          entity,
          position,
          facing,
          tick: current.tick,
          height,
          isFocused: entity.id === focusId,
          frameTick,
          time,
        },
      ];
    });
  }

  /**
   * Where `id` is drawn in the main view since the last `show` (its interpolated position), so
   * what is drawn around a unit sits on it; `null` when the layer does not draw it.
   */
  public drawnAt(id: string | null): WorldPoint | null {
    return this.states.find(({ entity }) => entity.id === id)?.position ?? null;
  }

  /**
   * Draws every entity, back to front by `y`, so lower entities overlap higher ones. What lies on
   * the ground (`EntityView.drawGround`, an aura field) comes before every entity, so no unit is
   * tinted by it. The status cues (each status's view in the `StatusCueRegistry`, such as the
   * wind-up rings of DEC-283) and then the health bars (`HealthBarView`) come after every entity of
   * this layer, so no entity hides them.
   */
  public draw(renderer: Renderer): void {
    const ordered = [...this.states].sort((a, b) => a.position.y - b.position.y);
    for (const state of ordered) {
      this.views.viewFor(state.entity).drawGround?.(state, renderer);
    }
    for (const state of ordered) {
      this.paint(state, renderer, () => {
        this.views.viewFor(state.entity).draw(state, renderer);
      });
    }
    for (const state of ordered) {
      for (const status of state.entity.statuses ?? []) {
        const cue = this.cues.viewFor(status.id);
        if (cue !== undefined) {
          this.paint(state, renderer, () => {
            cue.draw(state, status, renderer);
          });
        }
      }
    }
    for (const state of ordered) {
      const side = this.healthBarOf(state.entity);
      if (side !== null) {
        // The top of the art, else its radius; `HealthBarView` falls back to the footprint.
        const view = this.views.viewFor(state.entity);
        const above = view.visualTopOf?.(state) ?? view.visualRadiusOf?.(state.entity);
        this.paint(state, renderer, () => {
          this.healthBars.draw(state, side, renderer, above);
        });
      }
    }
  }

  /**
   * Draws each living entity's mini map marker through its view at its snapshot position, not the
   * interpolated one (DEC-187 (C)), except the player's own (the mini map's centre marker is the
   * player, DEC-187). Views on a higher `minimapLayer` draw last.
   */
  public drawMinimap(renderer: Renderer): void {
    const marked = this.states
      .filter((state) => !state.isFocused && !this.isDead(state.entity.health))
      .map((state) => ({ state, view: this.views.viewFor(state.entity) }))
      .sort((a, b) => (a.view.minimapLayer ?? 0) - (b.view.minimapLayer ?? 0));
    for (const { state, view } of marked) {
      const at = state.entity.transform;
      if (at !== null) {
        this.paint(state, renderer, () => {
          view.drawMinimap({ ...state, position: { x: at.x, y: at.y } }, renderer);
        });
      }
    }
  }

  /** Runs `draw` for `state`'s entity, see-through when the visibility rule fades it. */
  private paint(state: EntityDrawState, renderer: Renderer, draw: () => void): void {
    if (this.visibilityOf(state.entity) === 'faded') {
      renderer.withOpacity(HIDDEN_UNIT_OPACITY, draw);
    } else {
      draw();
    }
  }

  /** Height above the ground (a jump, DEC-390); 0 for an entity that cannot leave it. */
  private static heightOf(entity: EntitySnapshot): number {
    return entity.elevation?.height ?? 0;
  }

  private static mix(from: number, to: number, alpha: number): number {
    return from + (to - from) * alpha;
  }

  /**
   * The facing `alpha` of the way from `from` to `to`, kept a unit vector. Opposite facings snap at
   * the midpoint (a zero blend takes `to`).
   */
  private static turn(from: WorldPoint, to: WorldPoint, alpha: number): WorldPoint {
    const { x, y } = lerpPoint(from, to, alpha);
    const size = Math.hypot(x, y);
    return size === 0 ? to : { x: x / size, y: y / size };
  }
}
