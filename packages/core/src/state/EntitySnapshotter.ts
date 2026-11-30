import { Aether } from '../components/Aether';
import { Aura } from '../components/Aura';
import { Capturable } from '../components/Capturable';
import { CathedralGemState } from '../components/CathedralGemState';
import { Combat } from '../components/Combat';
import { CombatHitbox } from '../components/CombatHitbox';
import { Footprint } from '../components/Footprint';
import { Health } from '../components/Health';
import { Jump } from '../components/Jump';
import { MapFeatureLink } from '../components/MapFeatureLink';
import { MapObjectBody } from '../components/MapObjectBody';
import { Progression } from '../components/Progression';
import { ProjectileFlight } from '../components/ProjectileFlight';
import { ProjectilePayload } from '../components/ProjectilePayload';
import { StatusEffects } from '../components/StatusEffects';
import { TeamMembership } from '../components/TeamMembership';
import { Transform } from '../components/Transform';
import { ZoneArea } from '../components/ZoneArea';
import type { ContentCatalogue } from '../content/ContentCatalogue';
import type { LevelCurveDefinition } from '../content/progression/progression.types';
import type { Entity } from '../entities/Entity';
import { Legend } from '../entities/Legend';
import { Structure } from '../entities/structures/Structure';
import { distance } from '../utils/geometry';
import { outlineBoxOf } from './outlineBoxOf';
import type { EntitySnapshot, ProjectileSnapshot, StatusSnapshot } from './Snapshot.types';

/**
 * Projects one entity into its `EntitySnapshot` (architecture 03 §5): one group per component,
 * `null` when the entity has no such component (DEC-17); `mapObjectId`, `mapFeatureId`, `specId`,
 * `combatHitbox`, `isHidden` and `outline` are left out instead. A new component group is added
 * here, never in `GameState` (DEC-232).
 */
export class EntitySnapshotter {
  /**
   * @param checkpoints - How many checkpoints a full capture passes (`GameConfig.match.capturePoints`).
   * @param curves - The level curves a `Progression` levels along (the catalogue
   *   `ProgressionSystem` uses), to report the XP inside each level.
   * @param tick - The tick the snapshot shows (`GameState.tick`), to time the statuses.
   */
  public constructor(
    private readonly checkpoints: number,
    private readonly curves: Pick<ContentCatalogue<LevelCurveDefinition>, 'get'>,
    private readonly tick: number,
  ) {}

  /** The entity as plain, structured-clone-safe data. */
  public snapshotOf(entity: Entity): EntitySnapshot {
    const transform = entity.findComponent(Transform);
    const hitbox = entity.findComponent(CombatHitbox);
    const health = entity.findComponent(Health);
    const jump = entity.findComponent(Jump);
    const progression = entity.findComponent(Progression);
    const aether = entity.findComponent(Aether);
    const capture = entity.findComponent(Capturable);
    const aura = entity.findComponent(Aura);
    const auraBox = aura === undefined ? undefined : outlineBoxOf(entity);
    const link = entity.findComponent(MapFeatureLink);
    // A structure's outline comes from its map object, which the map draws.
    const outline = entity instanceof Structure ? undefined : entity.findComponent(Footprint);
    const gem = entity.findComponent(CathedralGemState);
    return {
      id: entity.id,
      kind: entity.kind,
      family: entity.family,
      definitionId: entity.definitionId,
      ...(entity.findComponent(MapObjectBody) === undefined
        ? {}
        : { mapObjectId: entity.getComponent(MapObjectBody).object.id }),
      ...(link !== undefined && { mapFeatureId: link.featureId }),
      ...(entity instanceof Legend && entity.specId !== null && { specId: entity.specId }),
      ...(hitbox !== undefined &&
        transform !== undefined && {
          combatHitbox: hitbox.polygonAt(transform.position, transform.facing),
        }),
      ...(entity.findComponent(StatusEffects)?.has('hidden') === true && { isHidden: true }),
      ...(outline !== undefined && { outline: outline.polygons }),
      team: entity.findComponent(TeamMembership)?.team ?? null,
      transform:
        transform === undefined
          ? null
          : {
              x: transform.position.x,
              y: transform.position.y,
              radius: transform.radius,
              facing: { x: transform.facing.x, y: transform.facing.y },
            },
      elevation: jump === undefined ? null : { height: jump.height },
      health: health === undefined ? null : { current: health.current, max: health.max },
      progression:
        progression === undefined
          ? null
          : {
              level: progression.level,
              ...progression.levelProgress(this.curves.get(progression.curveId)),
            },
      aether: aether === undefined ? null : { current: aether.current, max: aether.max },
      area: entity.findComponent(ZoneArea)?.polygons ?? null,
      capture:
        capture === undefined
          ? null
          : {
              owner: capture.owner,
              progress: capture.progress,
              checkpoint: capture.checkpoint,
              checkpoints: this.checkpoints,
              lockedBy: capture.lockedBy,
              presence: capture.presence,
            },
      statuses: this.statusesOf(entity.findComponent(StatusEffects)),
      projectile: this.projectileOf(entity, transform),
      aura:
        aura === undefined || auraBox === undefined
          ? null
          : { radius: aura.definition.radius, box: auraBox },
      gem:
        gem === undefined
          ? null
          : {
              holder: gem.holder,
              glowTicksLeft: gem.glowTicksLeft,
              glowHits: gem.glowHits,
              ticksSinceHit: gem.ticksSinceHit,
            },
      // `Combat.recordSwing` keeps a copy and replaces it on each swing, so it is shared as is.
      swing: entity.findComponent(Combat)?.lastSwing ?? null,
    };
  }

  /**
   * A fired shot as plain data: its flown share, whether it is an arc shot and its range (both
   * `ProjectileFlight`'s), whether it is lit (`ProjectileFlight.isLit`), its blast radius
   * (`ProjectilePayload.blastRadius`) and its ending; `null` for an entity that is not one (no
   * `ProjectileFlight`, `ProjectilePayload` or `Transform`).
   */
  private projectileOf(
    entity: Entity,
    transform: Transform | undefined,
  ): ProjectileSnapshot | null {
    const flight = entity.findComponent(ProjectileFlight);
    const payload = entity.findComponent(ProjectilePayload);
    if (flight === undefined || payload === undefined || transform === undefined) {
      return null;
    }
    return {
      flownShare:
        flight.range === 0
          ? 1
          : Math.min(1, distance(payload.origin, transform.position) / flight.range),
      isArc: flight.isArc,
      range: flight.range,
      blastRadius: payload.blastRadius,
      ending: flight.isEnded ? flight.endingShare : null,
      isLit: flight.isLit,
    };
  }

  /**
   * The active statuses as plain data, less a broken one (it stopped counting at the hit, DEC-267);
   * one shared empty list for none, so most allocate none.
   */
  private statusesOf(statuses: StatusEffects | undefined): readonly StatusSnapshot[] | null {
    const { tick } = this;
    if (statuses === undefined) {
      return null;
    }
    const { active } = statuses;
    return active.length === 0
      ? NO_STATUSES
      : active
          .filter(({ isBroken }) => !isBroken)
          .map(({ definition, periodAnchorTick, expiresTick }) => ({
            id: definition.id,
            ticksActive: tick - periodAnchorTick,
            ticksLeft: expiresTick === null ? null : expiresTick - tick,
          }));
  }
}

const NO_STATUSES: readonly StatusSnapshot[] = [];
