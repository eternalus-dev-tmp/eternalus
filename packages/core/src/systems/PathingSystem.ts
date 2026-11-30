import { ChaseWatch } from '../components/ChaseWatch';
import { Combat } from '../components/Combat';
import { CombatHitbox } from '../components/CombatHitbox';
import { Deploying } from '../components/Deploying';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import type { FormationDefinition } from '../content/mobs/formations/formations.types';
import type { StrategyRegistry } from '../entities/strategies/defaultStrategyRegistry';
import type {
  FlowQuery,
  MovementContext,
  MovementStrategy,
} from '../entities/strategies/MovementStrategy.types';
import type { LaneFlowFields } from '../map/LaneFlowFields';
import type { WorldMap } from '../map/WorldMap';
import { formationSlot } from '../state/formationSlot';
import { guardOutward } from '../state/guardOutward';
import type { ReachQuery } from '../state/ReachQuery';
import type { SpaceQuery } from '../state/SpaceQuery.types';
import { isPointInRect } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';
import type { MutableVec2 } from '../utils/vec2.types';
import type { CourtMove, PathingWorld } from './PathingSystem.types';
import type { System, SystemContext } from './System.types';

/**
 * Sets next tick's heading of every horde member and every guard (architecture 10 §9, 18 §5): it
 * lays each horde's formation out around its anchor (a member with an attack target chases it
 * instead, stopping at attack reach, and holding at blocked ground rather than following the lane
 * flow field, which leads to the lane's end, not to the target) and asks each mob's
 * `MovementStrategy` how to reach its slot, with neighbours from `state.space`. Runs after
 * `SpaceSystem`, so it reads this tick's positions. Allocates nothing per unit once its scratch has
 * grown to the crowd.
 *
 * Slots are `formationSlot`'s (18 §5.1), by each formation's shape, counting every follower in
 * `memberIds` order.
 *
 * A chase that `StuckSystem` found stuck heads for its `ChaseWatch` waypoint instead, the A\* way
 * round to its target (owner 2026-11-05, DEC-193), so blocked terrain holds it only until then.
 *
 * A marching horde member inside a lane tower's court follows its lane field, which runs through
 * the court by the west and east doorways (DEC-315). Any other mob there (`WorldMap.isCourtSideAt`:
 * court ground, or a wall cell beside it) that does not chase a target inside the same fort box
 * leaves by the court's doorways (DEC-217 (15)): it heads for its `ChaseWatch` waypoint, or else
 * for `AStarPathfinder.exitWaypoint`, and steers by no lane field. Other blocked ground in a fort
 * box (the palace's) is not a court.
 *
 * A guard back at its post with nothing to chase faces outward again, on guard (DEC-220 (3)).
 */
export class PathingSystem implements System {
  public readonly name = 'pathing';
  private readonly target: MutableVec2 = { x: 0, y: 0 };
  private readonly out: MutableVec2 = { x: 0, y: 0 };
  private readonly forward: MutableVec2 = { x: 0, y: 0 };
  private readonly anchor: MutableVec2 = { x: 0, y: 0 };
  /** Scratch for the way a guard at its post faces (`guardOutward`). */
  private readonly outward: MutableVec2 = { x: 0, y: 0 };
  /** Scratch for the lane field's direction under a mob in a court (`courtMove`). */
  private readonly heading: MutableVec2 = { x: 0, y: 0 };
  /** The last `chase`'s target blocked depth (`chase`). */
  private depth = 0;
  private found = new Int32Array(0);
  private readonly flowFields: LaneFlowFields | null;
  private readonly forts: readonly Rect[];

  /**
   * @param strategies - Every movement strategy by id; a mob's `Movement.strategyId` picks one.
   * @param formations - Every formation, by id.
   * @param slotArrivalRadius - A mob this close to its formation slot is there.
   * @param reach - The match's one aim rule (`Simulation`'s): the point a chase heads for, and
   *   whether a big boss already reaches its target (DEC-421).
   * @param world - The lane flow fields and the fort boxes (`PathingWorld`); none of either by
   *   default.
   */
  public constructor(
    private readonly strategies: StrategyRegistry['movement'],
    private readonly formations: Readonly<Record<string, FormationDefinition>>,
    private readonly slotArrivalRadius: number,
    private readonly reach: Pick<ReachQuery, 'aimPointOf' | 'isInReach'>,
    { flowFields = null, forts = [] }: PathingWorld = {},
  ) {
    this.flowFields = flowFields;
    this.forts = forts;
  }

  /**
   * Points `target` at the unit `memberId` attacks (18 §5.2, engaging) and returns the distance
   * from it at which the target is in reach; `undefined` when it attacks nothing or its target is
   * untargetable (Veil, DEC-266: no chase after a unit it cannot pick). The target point
   * is `ReachQuery.aimPointOf`'s, the one `isInReach` measures to: on the outline of a target that
   * has one (a map object; a lane tower's fort or the Stronghold's outer walls and throne,
   * DEC-185), or the unit's own position when it stands inside that outline, so it holds there
   * (DEC-234), else its centre. For an outline, and for a unit standing inside a fort's box,
   * `depth` is how far the blocked nav ground under the target reaches back toward the attacker:
   * the grid blocks a fort's whole court, but its walls stop no one at the doorways (owner
   * 2026-11-04: units may enter towers). Otherwise `depth` is 0. A stuck chase's detour waypoint
   * (DEC-193) replaces the target, reached like a slot. A unit with a body shape (a big boss) holds
   * once the target is in reach of its drawn body (`ReachQuery.isInReach`, DEC-421), so it does not
   * walk on to its feet circle.
   */
  private chase(state: SystemContext['state'], memberId: string): number | undefined {
    const attacker = state.entities.get(memberId);
    const combat = attacker?.findComponent(Combat);
    const targetId = combat?.targetId;
    const self = attacker?.findComponent(Transform);
    const other =
      targetId == null ? undefined : state.entities.get(targetId)?.findComponent(Transform);
    this.depth = 0;
    if (
      combat === undefined ||
      self === undefined ||
      targetId == null ||
      other === undefined ||
      state.entities.isUntargetable(targetId)
    ) {
      return undefined;
    }
    const way = attacker?.findComponent(ChaseWatch)?.waypoint;
    if (way != null) {
      this.target.x = way.x;
      this.target.y = way.y;
      return this.slotArrivalRadius;
    }
    const aimed = this.reach.aimPointOf(state.entities, targetId, self.position, this.target);
    if (aimed === null) {
      return undefined;
    }
    if (
      attacker?.hasComponent(CombatHitbox) === true &&
      this.reach.isInReach(state.entities, memberId, targetId)
    ) {
      return Number.POSITIVE_INFINITY; // a big boss hits from its drawn body: it holds (DEC-421)
    }
    const { x, y } = self.position;
    const grid = state.world?.grid;
    if (aimed !== 'centre') {
      this.depth = grid?.blockedRun(this.target.x, this.target.y, x, y) ?? 0;
      return self.radius + combat.attack.reach;
    }
    if (grid !== undefined && this.fortAt(other.position) !== undefined) {
      this.depth = grid.blockedRun(this.target.x, this.target.y, x, y);
    }
    return self.radius + other.radius + combat.attack.reach;
  }

  /**
   * The first fort box `point` lies in (`PathingWorld.forts`: a lane tower's fort, the box round
   * the Stronghold's outer walls and throne, DEC-217 (16)), or `undefined`.
   */
  private fortAt(point: Vec2): Rect | undefined {
    return this.forts.find((box) => isPointInRect(point, box));
  }

  /**
   * How mob `id` moves if it stands in a fort court (`CourtMove`, DEC-217 (15)). A march whose lane
   * field `flow` has a direction where it stands stays on it: court ground is routable, so the
   * field leads through the court by its doorways (DEC-315). For `exit`, writes the court's way out
   * into `this.target`; `this.target` otherwise holds what `chase` or the caller set (the chased
   * point, a waypoint, the slot or post).
   */
  private courtMove(
    state: SystemContext['state'],
    id: string,
    isChasing: boolean,
    flow: FlowQuery | null,
  ): CourtMove {
    const entity = state.entities.get(id);
    const self = entity?.findComponent(Transform)?.position;
    const grid = state.world?.grid;
    const box = self === undefined ? undefined : this.fortAt(self);
    if (self === undefined || box === undefined || grid?.isCourtSideAt(self.x, self.y) !== true) {
      return 'stay';
    }
    if (entity?.findComponent(ChaseWatch)?.waypoint != null) {
      return 'waypoint';
    }
    if (!isChasing && flow?.directionAt(self.x, self.y, this.heading) === true) {
      return 'stay';
    }
    if (isChasing && isPointInRect(this.target, box)) {
      return 'stay';
    }
    return state.paths?.exitWaypoint(self, this.target) === true ? 'exit' : 'stay';
  }

  /**
   * Steers one mob for the next tick: toward the unit it attacks, stopping at reach, else toward
   * `this.target` (its slot or post), which the caller has set. The one rule horde members and
   * guards share.
   */
  private steer(
    state: SystemContext['state'],
    id: string,
    index: number,
    movement: Movement,
    strategy: MovementStrategy,
    context: { flow: FlowQuery | null } & Omit<MovementContext, 'flow'>,
  ): void {
    const reach = this.chase(state, id);
    context.arrivalRadius = reach ?? this.slotArrivalRadius;
    context.isChasing = reach !== undefined;
    context.targetBlockedDepth = this.depth;
    const move = this.courtMove(state, id, context.isChasing, context.flow);
    if (move === 'exit') {
      context.arrivalRadius = this.slotArrivalRadius;
      context.isChasing = false;
      context.targetBlockedDepth = 0;
    }
    const { flow } = context;
    context.flow = move === 'stay' ? flow : null;
    movement.steer(strategy.desiredVelocity(index, context));
    context.flow = flow;
  }

  /**
   * Steers a mob that spawned inside its structure straight to its exit (DEC-133), with no lane
   * field and no ground check, since it starts on blocked ground. Returns `true`, steering
   * nothing, once its body stands wholly on walkable ground or it is at its exit, whichever is
   * first, so neither a unit on the exit nor blocked ground past the opening holds it.
   *
   * @remarks ponytail: the body test checks its bounding box's corners, exact while a body is no
   * wider than a nav cell; test every cell under the box when bodies grow past that.
   */
  private steerOut(
    { exit }: Deploying,
    { position: { x, y }, radius }: Transform,
    grid: WorldMap | undefined,
    index: number,
    strategy: MovementStrategy,
    context: { flow: FlowQuery | null } & Omit<MovementContext, 'flow'>,
  ): boolean {
    const isClear =
      grid !== undefined &&
      grid.isWalkableAt(x - radius, y - radius) &&
      grid.isWalkableAt(x + radius, y - radius) &&
      grid.isWalkableAt(x - radius, y + radius) &&
      grid.isWalkableAt(x + radius, y + radius);
    const dx = exit.x - x;
    const dy = exit.y - y;
    if (isClear || dx * dx + dy * dy <= this.slotArrivalRadius * this.slotArrivalRadius) {
      return true;
    }
    this.target.x = exit.x;
    this.target.y = exit.y;
    context.arrivalRadius = this.slotArrivalRadius;
    context.isChasing = false;
    context.targetBlockedDepth = 0;
    const { flow } = context;
    context.flow = null;
    // The strategy writes the heading into `this.out`, which the caller hands to the mob.
    strategy.desiredVelocity(index, context);
    context.flow = flow;
    return false;
  }

  /** Rebuilds dirty flow fields, then steers every horde member for the next tick. */
  public update({ state }: SystemContext): void {
    this.flowFields?.rebuildDirty(state.config.map.flowFieldCellBudget);
    const routes = state.world?.routes;
    const grid = state.world?.grid;
    const { space } = state;
    if (
      routes === undefined ||
      space === null ||
      (state.hordes.size === 0 && state.guards.size === 0)
    ) {
      return;
    }
    if (this.found.length < space.count) {
      this.found = new Int32Array(Math.max(space.count, 2 * this.found.length));
    }
    // One context per tick; each horde sets its own lane's field, so nothing is built per horde.
    const context: { flow: FlowQuery | null } & Omit<MovementContext, 'flow'> = {
      flow: null,
      positions: space.positions,
      neighbours: space,
      found: this.found,
      target: this.target,
      arrivalRadius: this.slotArrivalRadius,
      isChasing: false,
      out: this.out,
    };
    state.hordes.forEach((horde) => {
      const formation = this.formations[horde.formationId];
      if (formation === undefined) {
        return;
      }
      context.flow = this.flowFields?.field(horde.lane, horde.team) ?? null;
      routes.pose(horde.lane, horde.team, horde.progress, this.anchor, this.forward);
      let follower = 0;
      for (const memberId of horde.memberIds) {
        // Count every follower, moving or not, so a skipped member never shifts the slots behind
        // it (`followerIndex`, 18 §5.1).
        const isLeader = memberId === horde.leaderId;
        const slot = isLeader ? -1 : follower;
        follower += isLeader ? 0 : 1;
        const index = space.indexOf(memberId);
        const entity = state.entities.get(memberId);
        const movement = entity?.findComponent(Movement);
        const strategyId = movement?.strategyId;
        const strategy = strategyId === undefined ? undefined : this.strategies[strategyId];
        if (
          entity === undefined ||
          index === undefined ||
          movement === undefined ||
          strategy === undefined
        ) {
          continue;
        }
        const deploying = entity.findComponent(Deploying);
        if (deploying !== undefined) {
          const body = entity.getComponent(Transform);
          if (!this.steerOut(deploying, body, grid, index, strategy, context)) {
            movement.steer(this.out);
            continue;
          }
          entity.removeComponent(Deploying);
        }
        formationSlot(this.anchor, this.forward, slot, formation, this.target);
        this.steer(state, memberId, index, movement, strategy, context);
      }
    });
    context.flow = null;
    this.steerGuards(state, space, context);
  }

  /**
   * Steers every guard (18 §7) toward the unit it chases, or its post; never along a lane field.
   * Only `GuardController`'s: a boss holding a post steers itself.
   * A guard at its post with nothing to chase turns to face outward, on guard again after a chase
   * or a leash return (DEC-220 (3)): at its post as the strategy's arrival counts it. A guard that
   * cannot move (stunned) does not turn (DEC-216 (7)).
   */
  private steerGuards(
    state: SystemContext['state'],
    space: SpaceQuery,
    context: { flow: FlowQuery | null } & Omit<MovementContext, 'flow'>,
  ): void {
    const { positions } = context;
    state.guards.forEach((post) => {
      const { guardId } = post;
      const index = guardId === null ? undefined : space.indexOf(guardId);
      const guard = guardId === null ? undefined : state.entities.get(guardId);
      const movement = guard?.findComponent(Movement);
      const strategyId = movement?.strategyId;
      const strategy = strategyId === undefined ? undefined : this.strategies[strategyId];
      if (
        guard === undefined ||
        index === undefined ||
        movement === undefined ||
        strategy === undefined
      ) {
        return;
      }
      this.target.x = post.postX;
      this.target.y = post.postY;
      this.steer(state, guard.id, index, movement, strategy, context);
      const dx = (positions[2 * index] ?? 0) - post.postX;
      const dy = (positions[2 * index + 1] ?? 0) - post.postY;
      if (
        !context.isChasing &&
        dx * dx + dy * dy <= this.slotArrivalRadius ** 2 &&
        guard.findComponent(StatusEffects)?.has('cannot-move') !== true
      ) {
        guard.findComponent(Transform)?.face(guardOutward(post, this.outward));
      }
    });
  }
}
