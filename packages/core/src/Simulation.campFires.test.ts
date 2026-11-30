import { describe, expect, it } from 'vitest';

import { NO_ABILITY_SHOTS } from './abilities/__fixtures__/noAbilityShots';
import { DamagePipeline } from './combat/DamagePipeline';
import { damageStepsWithoutLaneProgress } from './combat/__fixtures__/damageSteps';
import { Health } from './components/Health';
import { MapFeatureLink } from './components/MapFeatureLink';
import { MapObjectBody } from './components/MapObjectBody';
import { ProjectileFlight } from './components/ProjectileFlight';
import { ProjectilePayload } from './components/ProjectilePayload';
import { Transform } from './components/Transform';
import { createDefaultGameConfig } from './config/defaultGameConfig';
import { loadProjectiles } from './content/projectiles/loadProjectiles';
import type { RangedAttack } from './content/units/units.types';
import { NullLogger } from './diagnostics/NullLogger';
import type { Entity } from './entities/Entity';
import { Projectile } from './entities/Projectile';
import { Structure } from './entities/structures/Structure';
import { MapGenerator } from './map/MapGenerator';
import { MapObjectBuilder } from './map/MapObjectBuilder';
import { MapPresentationBuilder } from './map/MapPresentationBuilder';
import { Simulation } from './Simulation';
import { AreaHitQuery } from './state/AreaHitQuery';
import type { GameState } from './state/GameState';
import { createDefaultProjectileImpacts } from './systems/defaultProjectileImpacts';
import { ProjectileSystem } from './systems/ProjectileSystem';
import type { Vec2 } from './utils/geometry.types';

/*
 * Arrows across the real camp fires of the seed 1 match, as `Simulation` builds them: the fire's
 * body (`WorldObjectStore`), the camp's home at the fire's centre (`spawnStructures`) and the
 * fire's stones in the match's collision rule (HC-Q105, DEC-386, HC-Q115). A corner camp's fire
 * sits on its stone altar: the altar stops arrows, and the fire lights none (HC-Q139 A, DEC-428).
 * At a corner camp these tests check that the arrow stops, unlit; not which body stops it.
 */

const CONFIG = createDefaultGameConfig();
const ARROW = loadProjectiles(CONFIG.tickRate).get('arrow');
const ATTACK: RangedAttack = {
  strategy: 'ranged-projectile',
  damage: 10,
  reach: 100,
  interval: 27,
  projectile: { projectileId: 'arrow', falloff: null },
};
/** A forest camp and a corner camp. Each has its camp structure at its fire's centre. */
const FOREST_CAMP = 'west-camp-corridor-0-0';
const CORNER_CAMP = 'west-corner-camp-0';

/** The seed 1 match before its first tick, with a projectile system of its own. */
const match = () => {
  const map = new MapGenerator().generate(CONFIG, 1);
  const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
  const simulation = new Simulation({
    config: CONFIG,
    seed: 1,
    logger: new NullLogger(),
    map,
    mapObjects,
  });
  const { state } = simulation as unknown as { readonly state: GameState };
  // The countdown holds every shot. The shots here fly before the first tick, so no camp mob
  // stands in their way.
  state.match.holdIdle(false);
  const areas = new AreaHitQuery();
  const projectiles = new ProjectileSystem(
    createDefaultProjectileImpacts(
      new DamagePipeline(damageStepsWithoutLaneProgress()),
      null,
      areas,
      NO_ABILITY_SHOTS,
    ),
    areas,
  );
  /** The camp's centre, its fire's body and its camp structure. */
  const campOf = (featureId: string) => {
    const centre = map.features.find(({ id }) => id === featureId)?.position;
    let fire: Entity | undefined;
    let camp: Entity | undefined;
    state.entities.forEach((entity) => {
      if (entity.findComponent(MapObjectBody)?.object.id === `${featureId}-camp-fire`) {
        fire = entity;
      }
      if (
        entity instanceof Structure &&
        entity.findComponent(MapFeatureLink)?.featureId === featureId
      ) {
        camp = entity;
      }
    });
    if (centre === undefined || fire === undefined) {
      throw new Error(`The seed 1 map has no camp fire at "${featureId}".`);
    }
    return { centre, fire, camp };
  };
  let counter = 0;
  /**
   * A light arrow at `centre + from` (default 8 m west), moved to `centre - from` this tick: across
   * the fire's stones (8 m wide) and its centre, clear of the tents. Aimed at `targetId`, or at
   * nothing. `flight` is read before the move: a shot that stops is retired, and retiring drops
   * its components.
   */
  const shootAcross = (
    centre: Vec2,
    targetId: string | null = null,
    from: Vec2 = { x: -8, y: 0 },
  ): { readonly shot: Projectile; readonly flight: ProjectileFlight } => {
    counter += 1;
    const origin = { x: centre.x + from.x, y: centre.y + from.y };
    const shot = new Projectile(`shot-${String(counter)}`, ARROW.id);
    shot.spawn({ definition: ARROW, position: origin, team: 'light' });
    shot.addComponent(
      new ProjectilePayload({
        ownerId: 'archer',
        team: 'light',
        ownerLevel: 1,
        source: { attackerId: 'archer', kind: 'weapon', definitionId: 'bow' },
        targetId,
        impact: { kind: 'weapon', attack: ATTACK },
        origin,
      }),
    );
    state.entities.add(shot);
    const flight = shot.getComponent(ProjectileFlight);
    shot.getComponent(Transform).moveBy({ x: -2 * from.x, y: -2 * from.y });
    projectiles.update({ state, logger: new NullLogger() });
    return { shot, flight };
  };
  const healthOf = (entity: Entity): number => entity.getComponent(Health).current;
  /** The map feature id of every camp fire on the map, in map order. */
  const campIds = (): readonly string[] =>
    mapObjects
      .filter(({ id }) => id.endsWith('-camp-fire'))
      .map(({ id }) => id.slice(0, -'-camp-fire'.length));
  return { state, campOf, campIds, shootAcross, healthOf };
};

describe('Simulation: arrows over the camp fires (HC-Q105, DEC-386, HC-Q115, DEC-428)', () => {
  it('flies an arrow not aimed at the camp over every forest camp fire and lights it, and stops it, unlit, at every corner camp', () => {
    const { state, campOf, campIds, shootAcross, healthOf } = match();
    expect(campIds()).toHaveLength(16);

    const results = campIds().map((featureId) => {
      const { centre, fire, camp } = campOf(featureId);
      const { shot, flight } = shootAcross(centre);
      const box = fire.getComponent(MapObjectBody).bounds;
      // A forest camp's arrow flies on, lit (DEC-409 (1)). At a corner camp the arrow stops, unlit:
      // the fire sits on the stone altar (HC-Q139 A, DEC-428).
      const isForest = !featureId.includes('corner-camp');
      return {
        featureId,
        isHomeAtCentre:
          camp?.getComponent(Transform).position.x === centre.x &&
          camp.getComponent(Transform).position.y === centre.y,
        // Call 10 = A: the fire is back at the centre of every camp.
        isFireAtCentre:
          Math.abs(box.x + box.width / 2 - centre.x) < 1e-9 &&
          Math.abs(box.y + box.height / 2 - centre.y) < 1e-9,
        isShotAsExpected: state.entities.has(shot.id) === isForest,
        isLitAsExpected: flight.isLit === isForest,
        isFireUnharmed: healthOf(fire) === fire.getComponent(Health).max,
      };
    });

    expect(
      results.filter(
        (r) =>
          !(
            r.isHomeAtCentre &&
            r.isFireAtCentre &&
            r.isShotAsExpected &&
            r.isLitAsExpected &&
            r.isFireUnharmed
          ),
      ),
    ).toEqual([]);
  });

  it('stops an arrow not aimed at anything from every side of a corner camp, unlit, with no harm to the fire (HC-Q139 A, DEC-428)', () => {
    const { state, campOf, shootAcross, healthOf } = match();
    const { centre, fire, camp } = campOf(CORNER_CAMP);
    // 30 m out, so each arrow starts outside the shrine and crosses all of it.
    const sides = {
      west: { x: -30, y: 0 },
      east: { x: 30, y: 0 },
      north: { x: 0, y: -30 },
      south: { x: 0, y: 30 },
    };

    const failing = Object.entries(sides)
      .filter(([, from]) => {
        const { shot, flight } = shootAcross(centre, null, from);
        return state.entities.has(shot.id) || flight.isLit;
      })
      .map(([side]) => side);

    expect(camp?.getComponent(Transform).position).toEqual(centre);
    expect(failing).toEqual([]);
    expect(healthOf(fire)).toBe(fire.getComponent(Health).max);
  });

  it('lands an arrow aimed at the fire on the fire, and stops one aimed at the camp on the camp with no damage', () => {
    const { state, campOf, shootAcross, healthOf } = match();
    const { centre, fire, camp } = campOf(FOREST_CAMP);
    if (camp === undefined) throw new Error(`No camp structure at "${FOREST_CAMP}".`);

    const { shot: atCamp } = shootAcross(centre, camp.id);
    const fireAfterCampShot = healthOf(fire);
    const { shot: atFire } = shootAcross(centre, fire.id);

    expect(state.entities.has(atCamp.id)).toBe(false);
    expect(fireAfterCampShot).toBe(fire.getComponent(Health).max);
    expect(healthOf(camp)).toBe(camp.getComponent(Health).max);
    expect(state.entities.has(atFire.id)).toBe(false);
    expect(healthOf(fire)).toBe(fire.getComponent(Health).max - ATTACK.damage);
  });
});
