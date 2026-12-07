import { ContentCatalogue } from '../ContentCatalogue';
import { BERSERK } from './berserk';
import { BLEED } from './bleed';
import { BLIND } from './blind';
import { BURN } from './burn';
import { CONCUSSION } from './concussion';
import { CONTROL_IMMUNE } from './controlImmune';
import { CRUSHED } from './crushed';
import { ENRAGED } from './enraged';
import { ERUDITION } from './erudition';
import { FEARED } from './feared';
import { FURY } from './fury';
import { FURY_WINDUP } from './furyWindup';
import { GEM_BURN } from './gemBurn';
import { GEM_SHOCK } from './gemShock';
import { INVISIBLE } from './invisible';
import { KNOCKUP } from './knockup';
import { NECROMANCY } from './necromancy';
import type { AuthoredStatusEffect } from './statusEffects.types';
import { RALLIED } from './rallied';
import { STAGGERED } from './staggered';
import { STUN } from './stun';
import { SUNDERED } from './sundered';
import { TOWER_AURA_BUFF } from './towerAuraBuff';
import { TOWER_AURA_DEBUFF } from './towerAuraDebuff';
import { VETERAN } from './veteran';

/** Every status effect as authored (the MVP set of phase 2 sprint 2.2, then the knock-back statuses of the ability framework, then the Vanguard's buffs, its dash's wind-up and Veil's `invisible`, then the Sentinel's `berserk` and Fear, then the BuffTower aura statuses, then the Cathedral gem's statuses, then the lit arrow's burn, then the bow's sundered, then the Magus passives). A new status is a file and a line here; `loadStatusEffects` turns them into definitions. */
export const STATUS_EFFECTS = new ContentCatalogue<AuthoredStatusEffect>([
  BLEED,
  CONCUSSION,
  STUN,
  BLIND,
  ENRAGED,
  CRUSHED,
  CONTROL_IMMUNE,
  VETERAN,
  RALLIED,
  KNOCKUP,
  STAGGERED,
  FURY,
  FURY_WINDUP,
  INVISIBLE,
  BERSERK,
  FEARED,
  TOWER_AURA_BUFF,
  TOWER_AURA_DEBUFF,
  GEM_SHOCK,
  GEM_BURN,
  BURN,
  SUNDERED,
  ERUDITION,
  NECROMANCY,
]);
