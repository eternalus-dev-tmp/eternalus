import type { BossProfileDefinition } from '../ai.types';
import { GREATER_BOSS_PROFILE } from './greaterBoss';

/** Every boss profile by id (architecture 11 §2); a boss names one with `aiProfile`. */
export const BOSS_PROFILES: Readonly<Record<string, BossProfileDefinition>> = {
  [GREATER_BOSS_PROFILE.id]: GREATER_BOSS_PROFILE,
};
