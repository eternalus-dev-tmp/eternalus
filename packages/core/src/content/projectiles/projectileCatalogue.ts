import { ContentCatalogue } from '../ContentCatalogue';
import { ARROW } from './arrow';
import { HAMSTRING_BLADE } from './hamstringBlade';
import { MAGUS_BOLT } from './magusBolt';
import type { AuthoredProjectile } from './projectiles.types';
import { TOWER_ORB } from './towerOrb';
import { TURRET_BOLT } from './turretBolt';
import { TURRET_HEAVY_BOLT } from './turretHeavyBolt';

/** Every projectile as authored; a new one is a file and a line here, `loadProjectiles` loads them. */
export const PROJECTILES = new ContentCatalogue<AuthoredProjectile>([
  MAGUS_BOLT,
  ARROW,
  HAMSTRING_BLADE,
  TURRET_BOLT,
  TURRET_HEAVY_BOLT,
  TOWER_ORB,
]);
