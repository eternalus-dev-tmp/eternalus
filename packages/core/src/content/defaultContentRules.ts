import { BOT_DIFFICULTIES } from './ai/difficulties/botDifficulties';
import type { ContentCatalogue } from './ContentCatalogue';
import type { LegendDefinition } from './legends/legends.types';
import type { LockedClassDefinition } from './legends/locked/lockedClasses.types';
import type { LegendSpecDefinition } from './legends/specs/legendSpecs.types';
import { LEVEL_CURVE_CATALOGUE } from './progression/levelCurveCatalogue';
import type { LevelCurveDefinition } from './progression/progression.types';
import type { BotRosterDefinition } from './teams/botRoster.types';
import { BodyShapeRule } from './validation/BodyShapeRule';
import { BotRosterClassRule } from './validation/BotRosterClassRule';
import { BotRosterDifficultyRule } from './validation/BotRosterDifficultyRule';
import type { ContentRule, UnitDefinitionRule } from './validation/ContentValidator.types';
import { DefaultWeaponAllowedRule } from './validation/DefaultWeaponAllowedRule';
import { KebabCaseIdRule } from './validation/KebabCaseIdRule';
import { KnownLevelCurveRule } from './validation/KnownLevelCurveRule';
import { KnownWeaponRule } from './validation/KnownWeaponRule';
import { LevelScalingRule } from './validation/LevelScalingRule';
import { PositiveAetherRule } from './validation/PositiveAetherRule';
import { PositiveSpriteWidthRule } from './validation/PositiveSpriteWidthRule';
import { PositiveStatsRule } from './validation/PositiveStatsRule';
import { RoleRatingRangeRule } from './validation/RoleRatingRangeRule';
import { SpecClassExistsRule } from './validation/SpecClassExistsRule';
import { WEAPONS } from './weapons/weaponCatalogue';
import type { WeaponDefinition } from './weapons/weapons.types';

/**
 * Every shipped content rule. The one place that lists them: a new rule is one line here.
 *
 * @param curves - The level curves a Legend may name; the shipped set by default.
 * @param weapons - The weapons a Legend's default weapon must name; the shipped set by default.
 */
export const createDefaultContentRules = (
  curves: Pick<ContentCatalogue<LevelCurveDefinition>, 'has'> = LEVEL_CURVE_CATALOGUE,
  weapons: Pick<ContentCatalogue<WeaponDefinition>, 'has' | 'get'> = WEAPONS,
): readonly UnitDefinitionRule[] => [
  new KebabCaseIdRule(),
  new PositiveStatsRule(),
  new PositiveAetherRule(),
  new PositiveSpriteWidthRule(),
  new KnownLevelCurveRule(curves),
  new LevelScalingRule(),
  new KnownWeaponRule(weapons),
  new DefaultWeaponAllowedRule(weapons),
  new BodyShapeRule(),
];

/**
 * Every shipped Legend-spec rule. A new spec rule is one line here.
 *
 * @param legends - The loaded Legend classes a spec's `classId` must name.
 */
export const createLegendSpecRules = (
  legends: ContentCatalogue<LegendDefinition>,
): readonly ContentRule<LegendSpecDefinition>[] => [
  new KebabCaseIdRule(),
  new SpecClassExistsRule(legends),
  new RoleRatingRangeRule(),
];

/** Every shipped locked-class rule. A new locked-class rule is one line here. */
export const createLockedClassRules = (): readonly ContentRule<LockedClassDefinition>[] => [
  new KebabCaseIdRule(),
];

/**
 * Every shipped bot-roster rule. A new bot-roster rule is one line here.
 *
 * @param legends - The loaded Legend classes every laner must name.
 * @param difficulties - The loaded bot difficulties each role must name (DEC-149).
 */
export const createBotRosterRules = (
  legends: ContentCatalogue<LegendDefinition>,
  difficulties: Readonly<Record<string, unknown>> = BOT_DIFFICULTIES,
): readonly ContentRule<BotRosterDefinition>[] => [
  new KebabCaseIdRule(),
  new BotRosterClassRule(legends),
  new BotRosterDifficultyRule(difficulties),
];
