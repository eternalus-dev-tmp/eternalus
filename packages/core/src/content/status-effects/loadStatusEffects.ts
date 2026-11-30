import { TickRate } from '../../utils/TickRate';
import { ContentCatalogue } from '../ContentCatalogue';
import { ContentValidationError } from '../ContentValidationError';
import { stepInTicks, timeProblems } from '../timesInTicks';
import { STATUS_EFFECTS } from './statusEffectCatalogue';
import type {
  AuthoredStatusEffect,
  StatusEffectDefinition,
  StatusStat,
} from './statusEffects.types';

const KEBAB_ID = /^[a-z]+(-[a-z]+)*$/;

const isPositive = (value: number): boolean => value > 0 && Number.isFinite(value);

/**
 * The stats whose reader passes the holder's health to `StatusEffects.multiplier`
 * (`StatusModifierStep`), so the only ones a `byLostHealth` modifier may scale.
 */
const HEALTH_SCALED_STATS: ReadonlySet<StatusStat> = new Set(['damageDealt', 'damageTaken']);

/** What is wrong with `status` before (times) and after (caps) loading, or nothing. */
const problemsOf = (authored: AuthoredStatusEffect, status: StatusEffectDefinition): string[] => {
  const problems: string[] = [];
  if (authored.durationSeconds !== null && !isPositive(authored.durationSeconds)) {
    problems.push('durationSeconds must be positive');
  }
  const { maxDurationSeconds } = authored;
  if (
    maxDurationSeconds !== undefined &&
    (authored.durationSeconds === null || !(maxDurationSeconds >= authored.durationSeconds))
  ) {
    problems.push('maxDurationSeconds needs a durationSeconds no longer than it');
  }
  if (status.steering?.length === 0) problems.push('steering needs at least one form');
  if (authored.periodic !== null && !isPositive(authored.periodic.everySeconds)) {
    problems.push('everySeconds must be positive');
  }
  if (
    status.periodic?.effects.some(
      (spec) => !isPositive('amount' in spec ? spec.amount : spec.fractionOfMax),
    ) === true
  ) {
    problems.push('periodic amounts must be positive');
  }
  if (!KEBAB_ID.test(status.id)) problems.push('id must be kebab-case');
  if (!Number.isInteger(status.maxStacks) || status.maxStacks < 1)
    problems.push('maxStacks must be a whole number of at least 1');
  if (status.stacking === 'refresh' && status.maxStacks !== 1)
    problems.push('refresh needs maxStacks 1');
  if (status.modifiers.some(({ value }) => !isPositive(value))) {
    problems.push('modifier values must be positive');
  }
  for (const { stat, byLostHealth } of status.modifiers) {
    if (byLostHealth === undefined) continue;
    if (!HEALTH_SCALED_STATS.has(stat)) {
      problems.push(`byLostHealth on "${stat}" has no reader that knows the health`);
    }
    if (!(byLostHealth.fullAt >= 0 && byLostHealth.fullAt < 1)) {
      problems.push('byLostHealth fullAt must be at least 0 and below 1');
    }
  }
  if (status.periodic?.effects.length === 0) problems.push('periodic needs at least one effect');
  problems.push(...timeProblems(authored.onHit ?? [], 'onHit'));
  return problems.map((problem) => `Status "${status.id}": ${problem}.`);
};

const load = (
  status: AuthoredStatusEffect,
  rate: TickRate,
  structuresPerLane: number,
): StatusEffectDefinition => {
  const { durationSeconds, maxDurationSeconds, maxStacks, periodic, onHit, ...rest } = status;
  return {
    ...rest,
    durationTicks: durationSeconds === null ? null : rate.toTicks(durationSeconds),
    ...(maxDurationSeconds === undefined
      ? {}
      : { maxDurationTicks: rate.toTicks(maxDurationSeconds) }),
    maxStacks: maxStacks === 'structures-per-lane' ? structuresPerLane : maxStacks,
    periodic: periodic && {
      everyTicks: rate.toTicks(periodic.everySeconds),
      effects: periodic.effects,
    },
    ...(onHit === undefined ? {} : { onHit: onHit.map((step) => stepInTicks(step, rate)) }),
  };
};

/**
 * Loads the status effects: times from seconds to ticks (architecture 03 §8, DEC-241, as
 * `loadDefaultContent` does for units; an `onHit` step's as `loadAbilities` converts them),
 * config-derived caps resolved, then validated once. An `onHit` step's other fields and a `grants`
 * id are checked against the ability registry at boot (`abilities/checkStatusLinks`).
 *
 * @param tickRate - Ticks per second (`GameConfig.tickRate`).
 * @param structuresPerLane - `map.spawnTowersPerLane + map.buffTowersPerLane`.
 * @param authored - The statuses to load; the shipped set by default.
 * @throws ContentValidationError listing every broken rule.
 */
export const loadStatusEffects = (
  tickRate: number,
  structuresPerLane: number,
  authored: readonly AuthoredStatusEffect[] = STATUS_EFFECTS.all(),
): ContentCatalogue<StatusEffectDefinition> => {
  const rate = new TickRate(tickRate);
  const pairs = authored.map((status) => [status, load(status, rate, structuresPerLane)] as const);
  const ids = new Set(pairs.map(([status]) => status.id));
  const problems = pairs.flatMap(([status, loaded]) => [
    ...problemsOf(status, loaded),
    ...status.onExpire
      .filter(({ statusId }) => !ids.has(statusId))
      .map(({ statusId }) => `Status "${status.id}": onExpire names unknown status "${statusId}".`),
  ]);
  if (problems.length > 0) {
    throw new ContentValidationError(problems.join('\n'));
  }
  return new ContentCatalogue(pairs.map(([, loaded]) => loaded));
};
