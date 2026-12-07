import { Health } from '../components/Health';
import { Transform } from '../components/Transform';
import type {
  CheckpointDefenderPlanDefinition,
  GuardPlanDefinition,
} from '../content/structures/structures.types';
import type { Entity } from '../entities/Entity';
import type { DefinitionSource } from '../entities/EntityFactory.types';
import type { EntityFactory } from '../entities/EntityFactory';
import { Structure } from '../entities/structures/Structure';
import { cappedUnitsOf } from '../entities/unitCap';
import { Zone } from '../entities/Zone';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { GuardSlot } from '../state/GuardStore.types';
import type { Team } from '../teams/teams.types';
import { guardOutward } from '../state/guardOutward';
import { compareById } from '../utils/compareById';
import { growRect, pointRect } from '../utils/geometry';
import { CheckpointGuardRespawn } from './CheckpointGuardRespawn';
import { countDefenders } from './checkpointDefenders';
import { cos, sin } from '../utils/deterministicMath';
import { clearGuardPost } from './clearGuardPost';
import { EachGuardRespawn } from './EachGuardRespawn';
import { GroupGuardRespawn } from './GroupGuardRespawn';
import { GUARD_FIRST_TICKS, GUARD_POST_ANCHORS } from './GuardRoster.constants';
import type {
  ActivationKind,
  ActivationOf,
  FirstTickRules,
  GuardRespawnRule,
  PostLayout,
} from './GuardRoster.types';
import { NeverGuardRespawn } from './NeverGuardRespawn';
import { ringTurns } from './ringTurns';

/**
 * Runs every home's guard plan for `SpawnSystem` (architecture 18 §7, 07 §6). A home is a
 * structure or a zone; a zone's edge is its anchor (home radius 0) and, having no `Health`, it
 * always stands. It lays out one post per guard on a ring around the home, or around its team's
 * Sovereign's throne point when the plan's `anchor` says so (DEC-72: the Citadel's Host), spread
 * over the part of the ring inside the leash (`ringTurns`, DEC-461), in `state.guards`; each
 * tick a post whose guard died or left the post's team (`team-changed`) empties, and an empty post
 * whose time has come is filled while its home stands and the unit cap has room. When an emptied
 * post comes back is its plan's respawn rule (`each`, `group` or `never`, DEC-168), which also
 * announces a cleared home. A row with `shrink` keeps `count` fewer posts per lost structure of
 * the kind it names (DISC-21: the Stronghold's light guards per lost SpawnerTower); a guard on a
 * dropped post stays until it dies. A home's plans are the plans whose `home` (filled by
 * `loadGuardPlans`) is its definition id (DEC-454: the Stronghold has two), and each post keeps its
 * plan's key; a capture point's checkpoint defenders (`defend`, 07 §7) are posts of their own,
 * marked with their checkpoint and set, which never refill, stay when the point changes owner
 * (DEC-261) and are announced cleared by `CheckpointGuardRespawn`. A point holds at most
 * `defenderLimit` of them, living or waiting for room under the unit cap; a team's waiting ones are
 * cancelled when the point changes owner (`cancelWaitingDefenders`, DEC-350).
 */
export class GuardRoster {
  /** Each plan's respawn rule, by its `respawn.kind` (DEC-168). */
  private readonly respawns: Readonly<
    Record<GuardPlanDefinition['respawn']['kind'], GuardRespawnRule>
  > = {
    each: new EachGuardRespawn(),
    group: new GroupGuardRespawn((planId) => this.plans[planId]?.respawn.kind === 'group'),
    never: new NeverGuardRespawn(),
  };

  /** The checkpoint defenders' respawn rule: never, announcing a cleared set (07 §7). */
  private readonly defenderRespawn = new CheckpointGuardRespawn();

  /**
   * @param factory - Builds the guards.
   * @param definitions - Where each guard's mob definition, and so its kind, is looked up.
   * @param plans - The guard plans by plan id, each with its `home` filled by `loadGuardPlans`
   *   (content, loaded in ticks).
   * @param defenders - Each capture-point checkpoint's defenders, keyed by checkpoint (content).
   * @param defenderLimit - The most checkpoint defenders one capture point holds (content,
   *   DEC-350).
   */
  public constructor(
    private readonly factory: EntityFactory,
    private readonly definitions: DefinitionSource,
    private readonly plans: Readonly<Record<string, GuardPlanDefinition>>,
    private readonly defenders: Readonly<Record<number, CheckpointDefenderPlanDefinition>>,
    private readonly defenderLimit: number,
  ) {}

  /** Whether `entity` can be a guard home: a structure or a zone (18 §7.1). */
  public static isHome(entity: Entity): entity is Structure | Zone {
    return entity instanceof Structure || entity instanceof Zone;
  }

  /**
   * Lays out one post per guard of every home's plans, in home id order, then plan order. A plan
   * keyed by its home's definition id posts as `<home id>:<n>`, any other as
   * `<home id>:<plan id>:<n>`.
   */
  public layOut(state: GameState): void {
    const plansOf = (home: Entity): [string, GuardPlanDefinition][] =>
      Object.entries(this.plans).filter(([, plan]) => plan.home === home.definitionId);
    const homes: (Structure | Zone)[] = [];
    state.entities.forEach((entity) => {
      if (GuardRoster.isHome(entity) && plansOf(entity).length > 0) {
        homes.push(entity);
      }
    });
    for (const home of homes.sort((a, b) => compareById(a.id, b.id))) {
      const team = state.entities.teamOf(home.id);
      if (team === undefined || home.findComponent(Transform) === undefined) {
        continue;
      }
      for (const [planId, plan] of plansOf(home)) {
        this.layOutPlan(state, home, team, planId, plan);
      }
    }
  }

  /** Lays out the posts of `home`'s plan `planId` for `team`; none when its anchor is missing. */
  private layOutPlan(
    state: GameState,
    home: Structure | Zone,
    team: Team,
    planId: string,
    plan: GuardPlanDefinition,
  ): void {
    const anchor = GUARD_POST_ANCHORS[plan.anchor ?? 'home'](state, home, team);
    if (anchor === null) {
      return;
    }
    this.addPosts(state, {
      home,
      team,
      planId,
      idPrefix: planId === home.definitionId ? home.id : `${home.id}:${planId}`,
      table: plan.table,
      center: { x: anchor.center.x, y: anchor.center.y },
      ring: anchor.radius + plan.postGap,
      homeBox: anchor.box,
      homeRadius: anchor.radius,
      leashRadius: plan.leashRadius,
      leashTolerance: plan.leashTolerance,
      // A `never` post is never refilled, so it has no respawn delay.
      respawnTicks: plan.respawn.kind === 'never' ? 0 : plan.respawn.ticks,
      firstTick: GuardRoster.firstTick(state, plan.activation),
      canLevel: plan.canLevel,
    });
  }

  /**
   * Adds the posts of `checkpoint`'s defenders around capture point `pointId` (07 §7, 18 §7.1),
   * filled on this pass, for `team`: the point's owner when the checkpoint was reached (`neutral`
   * while no team did, DEC-257). The leash is the zone's reach from its centre (DEC-257). The posts never refill and
   * outlive an owner change (DEC-261). A checkpoint with no defender row adds nothing. Only the
   * defenders that fit under the point's `defenderLimit` are added, in table order (DEC-350). Post
   * ids carry the tick, as a checkpoint can be reached again.
   */
  public defend(state: GameState, pointId: EntityId, checkpoint: number, team: Team): void {
    const plan = this.defenders[checkpoint];
    const home = state.entities.get(pointId);
    const transform = home?.findComponent(Transform);
    if (plan === undefined || home === undefined || transform === undefined) {
      return;
    }
    let room = this.defenderLimit - countDefenders(state, pointId);
    const table = plan.table.flatMap((row) => {
      const count = Math.min(row.count, Math.max(room, 0));
      room -= count;
      return count > 0 ? [{ ...row, count }] : [];
    });
    if (table.length === 0) {
      return;
    }
    const defenceId = `${home.id}:${String(state.tick)}:checkpoint-${String(checkpoint)}`;
    this.addPosts(state, {
      home,
      team,
      table,
      center: transform.position,
      ring: plan.postGap,
      homeBox: pointRect(transform.position),
      homeRadius: 0,
      leashRadius: transform.radius,
      leashTolerance: plan.leashTolerance,
      respawnTicks: 0,
      firstTick: state.tick,
      canLevel: plan.canLevel,
      checkpoint,
      idPrefix: defenceId,
    });
  }

  /** Lays out one post per row entry of `posts.table` on a ring around `posts.home`. */
  private addPosts(state: GameState, posts: PostLayout): void {
    const { home, team, table, center, ring, firstTick, checkpoint } = posts;
    const total = table.reduce((sum, row) => sum + row.count, 0);
    const leash = growRect(posts.homeBox, posts.homeRadius + posts.leashRadius);
    const turns = ringTurns(center, ring, leash, total);
    const prefix = posts.idPrefix ?? home.id;
    let post = 0;
    table.forEach((row, rowIndex) => {
      const body = this.bodyRadius(row.mobId);
      for (let indexInRow = 0; indexInRow < row.count; indexInRow += 1, post += 1) {
        const turn = turns[post] ?? 0;
        // A post that waits for `activate` (the gem's eruption) keeps its ring point: what blocks
        // it at load-in (the gem's plinth) is gone when it fills (12 §3).
        const at =
          firstTick === null
            ? { x: center.x + ring * cos(turn), y: center.y + ring * sin(turn) }
            : clearGuardPost(state, center, turn, ring, posts, body);
        state.guards.add(
          {
            id: `${prefix}:${String(post)}`,
            homeId: home.id,
            ...(posts.planId === undefined ? {} : { planId: posts.planId }),
            team,
            mobId: row.mobId,
            row: rowIndex,
            indexInRow,
            postX: at.x,
            postY: at.y,
            homeX: center.x,
            homeY: center.y,
            homeBox: posts.homeBox,
            homeRadius: posts.homeRadius,
            leashRadius: posts.leashRadius,
            leashTolerance: posts.leashTolerance,
            respawnTicks: posts.respawnTicks,
            canLevel: posts.canLevel,
            ...(checkpoint === undefined ? {} : { checkpoint, defenceId: prefix }),
          },
          firstTick,
        );
      }
    });
  }

  /**
   * Hands each post whose guard was lost to its plan's respawn rule, then fills the posts whose
   * respawn time has come.
   */
  public update(state: GameState): void {
    state.guards.forEach((slot, index) => {
      if (slot.guardId !== null && GuardRoster.isLost(state, slot.guardId, slot)) {
        // A checkpoint defender's post never refills (DEC-261); a post whose home is gone has no
        // plan to look up, and `each` releases it, never to refill.
        const rule =
          slot.checkpoint === undefined
            ? this.respawns[this.planOf(state, slot)?.respawn.kind ?? 'each']
            : this.defenderRespawn;
        rule.release(state, index, slot);
      }
    });
    state.guards.forEach((slot, index) => {
      this.fill(state, slot, index);
    });
  }

  /**
   * Fills now every empty `mobId` post of the plans that wait for the gem eruption (12 §3: the gem
   * summons `mobId`), and returns the guards it placed (none past the unit cap). Called once, on
   * the eruption; an id no such plan posts places nothing.
   */
  public activate(state: GameState, mobId: string): readonly Entity[] {
    const placed: Entity[] = [];
    state.guards.forEach((slot, index) => {
      if (
        slot.guardId !== null ||
        slot.mobId !== mobId ||
        this.planOf(state, slot)?.activation.at !== 'gem-eruption'
      ) {
        return;
      }
      state.guards.vacate(index, state.tick);
      const guard = this.fill(state, { ...slot, respawnAtTick: state.tick }, index);
      if (guard !== null) placed.push(guard);
    });
    return placed;
  }

  /** Fills post `index` if its time has come, its home stands and the cap has room. */
  private fill(state: GameState, slot: GuardSlot, index: number): Entity | null {
    if (
      slot.guardId !== null ||
      slot.respawnAtTick === null ||
      state.tick < slot.respawnAtTick ||
      // DEC-162: a fallen structure's posts are not refilled; its living guards stay at their
      // posts until killed and still count against the unit cap.
      !GuardRoster.isStanding(state, slot.homeId) ||
      !this.isPostKept(state, slot)
    ) {
      return null;
    }
    // The cap count walks the entity store, so it runs last, after the cheap checks; neutral
    // camps count against no team's unit cap (18 §7.1).
    if (
      slot.team !== 'neutral' &&
      cappedUnitsOf(state.entities, slot.team) >= state.config.limits.maxUnitsPerTeam
    ) {
      // A post comes due at its respawn tick, so a refill the cap blocks is counted then, once,
      // not again on each tick it waits (18 §3.4).
      if (state.tick === slot.respawnAtTick) {
        state.recordSpawnRequest(slot.team, 1, 0);
      }
      return null;
    }
    const { kind } = this.definitions.get(slot.mobId);
    // On guard, until it first moves or attacks: a tower guard (the Stronghold's too, doc 18's
    // entity legend) faces out from its home's centre (DEC-216 (6)), a camp mob out from the
    // camp centre (DEC-220 (2)).
    const guard = this.factory.create(kind, slot.mobId, {
      team: slot.team,
      position: { x: slot.postX, y: slot.postY },
      facing: guardOutward(slot, { x: 0, y: 0 }),
    });
    state.entities.add(guard);
    state.guards.fill(index, guard.id);
    if (slot.team !== 'neutral') {
      // DEC-169: a refill that succeeds counts too, so the suppressed share is blocked / all.
      state.recordSpawnRequest(slot.team, 1, 1);
    }
    state.events.emit('entity-spawned', { entityId: guard.id, kind, team: slot.team });
    return guard;
  }

  /**
   * Whether post `slot` lost `guardId`: it died, or it left the post's team (`team-changed`, a
   * conversion, DEC-128), so a converted guard is not steered back to its old post.
   */
  private static isLost(state: GameState, guardId: EntityId, slot: GuardSlot): boolean {
    return !state.entities.isAlive(guardId) || state.entities.teamOf(guardId) !== slot.team;
  }

  /**
   * The tick a plan's posts are first filled (its `activation`), or `null`: `activate` fills them.
   */
  private static firstTick<K extends ActivationKind>(
    state: GameState,
    activation: ActivationOf<K>,
  ): number | null {
    const rule: FirstTickRules[K] = GUARD_FIRST_TICKS[activation.at];
    return rule(state, activation);
  }

  /**
   * Whether home `homeId` stands: it is in the match and not dead. A home without `Health` (a
   * zone) always stands.
   */
  private static isStanding(state: GameState, homeId: string): boolean {
    const home = state.entities.get(homeId);
    return home !== undefined && home.findComponent(Health)?.isDead !== true;
  }

  /**
   * The guard plan of `slot` while its home is in the match; none for a checkpoint defender's post.
   */
  private planOf(state: GameState, slot: GuardSlot): GuardPlanDefinition | undefined {
    return slot.planId === undefined || !state.entities.has(slot.homeId)
      ? undefined
      : this.plans[slot.planId];
  }

  /** A guard mob's body radius, from its definition's `footprintRadius`. */
  private bodyRadius(mobId: string): number {
    const definition = this.definitions.get(mobId);
    return 'footprintRadius' in definition && typeof definition.footprintRadius === 'number'
      ? definition.footprintRadius
      : 0;
  }

  /** False for a post its row gave up for lost structures of `shrink.perLost` (DISC-21). */
  private isPostKept(state: GameState, slot: GuardSlot): boolean {
    const row = this.planOf(state, slot)?.table[slot.row];
    const shrink = row?.shrink;
    if (row === undefined || shrink === undefined || slot.team === 'neutral') {
      return true;
    }
    const lost = state.laneStructures.lostCount(slot.team, shrink.perLost, state.entities);
    return slot.indexInRow < row.count - shrink.count * lost;
  }
}
