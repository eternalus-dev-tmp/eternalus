import { ChaseWatch } from '../components/ChaseWatch';
import { Combat } from '../components/Combat';
import { ControllerBinding } from '../components/ControllerBinding';
import { Deploying } from '../components/Deploying';
import { Transform } from '../components/Transform';
import type { StuckDetectionRule } from '../content/ai/ai.types';
import type { Entity } from '../entities/Entity';
import type { GameState } from '../state/GameState';
import type { ReachQuery } from '../state/ReachQuery';
import { distance } from '../utils/geometry';
import type { Vec2 } from '../utils/geometry.types';
import type { MutableVec2 } from '../utils/vec2.types';
import type { System, SystemContext } from './System.types';

/**
 * Finds the AI units stuck on their way to their attack target and plans their way round (owner
 * 2026-11-05, DEC-193): every mob and bot Legend with a target keeps a `ChaseWatch` of how close it
 * has come to what it heads for: the point of its target it aims at (`ReachQuery.aimPointOf`, as
 * `PathingSystem` aims), or its detour waypoint. One that has not come
 * `minProgress` closer in `windowTicks`, and is not in reach, is stuck: it heads for the A\*
 * waypoint toward that point over the nav grid (`state.paths`), and asks again each time it comes
 * within `waypointRadius` of it, is stuck on the way, or the map changed since that plan (a wall
 * opened or closed: `PathQuery.version`, owner, DEC-392, as the bot path cache, DEC-379). A clear
 * straight line, no way, or (for a guard or camp mob) a waypoint outside its leash circle gives it
 * no waypoint, so it chases straight as before. A unit that stands in a pocket the nav grid closed
 * round it (no way out on the grid, though its body got in) first heads out of it (DEC-436). A
 * tower's court is court ground, which A\* walks (`WorldMap.isRoutable`), so a way to a unit
 * inside one goes in by a doorway (DEC-217 (15)); a lane's field runs through it by the west and
 * east doorways (DEC-315, amending owner 2026-11-05, A). Runs
 * after the positions are resolved and before `PathingSystem`, which steers mobs to the waypoint;
 * bot Legends read it on their next decision. At most `maxPlansPerTick` A\* plans run a tick (11
 * §6, cost control); a unit due one past that keeps it due (`ChaseWatch.isPlanDue`) and plans on a
 * later tick.
 *
 * @remarks ponytail: the due units are served in store order each tick, so a crowd that keeps
 * coming due ahead of a unit can hold it back; a round-robin cursor like `state.ai.cursor`
 * (AiSystem) serves the skipped first once that shows.
 */
export class StuckSystem implements System {
  public readonly name = 'stuck';
  private readonly aim: MutableVec2 = { x: 0, y: 0 };
  private readonly step: MutableVec2 = { x: 0, y: 0 };

  /**
   * @param rule - When a chase counts as stuck and how it goes round, from content, in ticks.
   * @param reach - The match's one aim rule (`Simulation`'s): the point a chase aims at.
   */
  public constructor(
    private readonly rule: StuckDetectionRule,
    private readonly reach: Pick<ReachQuery, 'aimPointOf' | 'isInReach'>,
  ) {}

  /**
   * Watches every AI unit with an attack target it may pick (not Veiled, DEC-266), in store order;
   * drops the watch of the rest.
   */
  public update({ state }: SystemContext): void {
    const window = {
      tick: state.tick,
      windowTicks: this.rule.windowTicks,
      minProgress: this.rule.minProgress,
    };
    let plans = this.rule.maxPlansPerTick;
    state.entities.forEach((entity) => {
      const targetId = entity.findComponent(Combat)?.targetId ?? null;
      const self = entity.findComponent(Transform);
      if (
        targetId === null ||
        state.entities.isUntargetable(targetId) ||
        self === undefined ||
        !entity.hasComponent(ControllerBinding) ||
        entity.hasComponent(Deploying) ||
        this.reach.aimPointOf(state.entities, targetId, self.position, this.aim) === null
      ) {
        entity.removeComponent(ChaseWatch);
        return;
      }
      let watch = entity.findComponent(ChaseWatch);
      if (watch === undefined) {
        watch = new ChaseWatch();
        entity.addComponent(watch);
      }
      const isInReach = this.reach.isInReach(state.entities, entity.id, targetId);
      const gap = distance(self.position, watch.waypointFor(targetId) ?? this.aim);
      const isStuck = watch.observe(targetId, gap, isInReach, window);
      const isAtWaypoint = watch.waypoint !== null && gap <= this.rule.waypointRadius;
      const isMapChanged = state.paths !== null && watch.isWayStale(state.paths.version);
      if (isStuck || isAtWaypoint || isMapChanged) {
        watch.requestPlan();
      }
      if (watch.isPlanDue && plans > 0) {
        plans -= 1;
        this.plan(state, entity, watch, self.position);
      }
    });
  }

  /**
   * Gives `watch` the next A\* waypoint toward `aim`, or none: when the straight line is clear (the
   * answer is `aim` itself, which a plain chase already heads for), when there is no way, or when
   * the waypoint lies outside a guard's leash circle (18 §7: a guard never leaves it). A unit in a
   * pocket the nav grid closed round it heads out of the pocket first (`PathQuery.detourWaypoint`).
   */
  private plan(state: GameState, entity: Entity, watch: ChaseWatch, from: Vec2): void {
    const { paths } = state;
    // DEC-436: a stuck unit plans from outside a pocket the nav grid closed round it.
    const isFound = paths?.detourWaypoint(from, this.aim, this.step) === true;
    const post = state.guards.slotOf(entity.id);
    const isInLeash =
      post === undefined ||
      distance(this.step, { x: post.homeX, y: post.homeY }) - post.homeRadius <= post.leashRadius;
    const isAim = this.step.x === this.aim.x && this.step.y === this.aim.y;
    if (isFound && isInLeash && !isAim) {
      watch.headFor(this.step.x, this.step.y, distance(from, this.step), state.tick, paths.version);
    } else {
      watch.dropWaypoint(distance(from, this.aim), state.tick);
    }
  }
}
