import { describe, expect, it } from 'vitest';

import { ContentCatalogue } from './ContentCatalogue';
import {
  createDefaultContentRules,
  createLegendSpecRules,
  createLockedClassRules,
} from './defaultContentRules';
import { LEGEND_CLASSES } from './legends/legendCatalogue';
import { LEGEND_SPECS } from './legends/specs/legendSpecCatalogue';
import { ORACLE } from './legends/specs/oracle';
import { BodyShapeRule } from './validation/BodyShapeRule';
import { ContentValidator } from './validation/ContentValidator';
import { DefaultWeaponAllowedRule } from './validation/DefaultWeaponAllowedRule';
import { KebabCaseIdRule } from './validation/KebabCaseIdRule';
import { KitInPoolRule } from './validation/KitInPoolRule';
import { KnownAbilityRefsRule } from './validation/KnownAbilityRefsRule';
import { KnownLevelCurveRule } from './validation/KnownLevelCurveRule';
import { KnownProjectileRule } from './validation/KnownProjectileRule';
import { KnownSpecWeaponRule } from './validation/KnownSpecWeaponRule';
import { KnownStatusRefsRule } from './validation/KnownStatusRefsRule';
import { KnownWeaponRule } from './validation/KnownWeaponRule';
import { LevelScalingRule } from './validation/LevelScalingRule';
import { MomentumWalkSpeedRule } from './validation/MomentumWalkSpeedRule';
import { PassiveInOptionsRule } from './validation/PassiveInOptionsRule';
import { PositiveAetherRule } from './validation/PositiveAetherRule';
import { PositiveStatsRule } from './validation/PositiveStatsRule';
import { RoleRatingRangeRule } from './validation/RoleRatingRangeRule';
import { PositiveSpriteWidthRule } from './validation/PositiveSpriteWidthRule';
import { SecondaryWeaponRule } from './validation/SecondaryWeaponRule';
import { SpecClassExistsRule } from './validation/SpecClassExistsRule';
import { SpecWeaponAllowedRule } from './validation/SpecWeaponAllowedRule';
import type { WeaponDefinition } from './weapons/weapons.types';

describe('createDefaultContentRules', () => {
  it('lists every shipped rule', () => {
    const rules = createDefaultContentRules();

    expect(rules.map((rule) => rule.constructor)).toEqual([
      KebabCaseIdRule,
      PositiveStatsRule,
      MomentumWalkSpeedRule,
      PositiveAetherRule,
      PositiveSpriteWidthRule,
      KnownLevelCurveRule,
      LevelScalingRule,
      KnownWeaponRule,
      DefaultWeaponAllowedRule,
      KnownProjectileRule,
      KnownAbilityRefsRule,
      KitInPoolRule,
      PassiveInOptionsRule,
      BodyShapeRule,
      KnownStatusRefsRule,
    ]);
  });

  it('accepts every shipped Legend and reports each broken rule of a bad definition', () => {
    const validator = new ContentValidator(createDefaultContentRules());
    const broken = new ContentCatalogue([
      { ...LEGEND_CLASSES.get('warrior'), id: 'Bad_Id', baseHealth: 0 },
    ]);

    expect(() => {
      validator.validate(LEGEND_CLASSES);
    }).not.toThrow();
    expect(() => {
      validator.validate(broken);
    }).toThrow(
      'Invalid content: Bad_Id: id must be kebab-case; ' +
        'Bad_Id: baseHealth must be a positive finite number',
    );
  });

  it('rejects a Legend whose default weapon is not among the given weapons', () => {
    const validator = new ContentValidator(
      createDefaultContentRules(undefined, new ContentCatalogue<WeaponDefinition>([])),
    );
    const armed = new ContentCatalogue([
      { ...LEGEND_CLASSES.get('warrior'), defaultLoadout: { primaryWeaponId: 'test-talons' } },
    ]);

    expect(() => {
      validator.validate(armed);
    }).toThrow('warrior: defaultLoadout.primaryWeaponId "test-talons" names no weapon');
  });
});

describe('createLegendSpecRules', () => {
  it('lists every shipped Legend-spec rule', () => {
    const rules = createLegendSpecRules(LEGEND_CLASSES);

    expect(rules.map((rule) => rule.constructor)).toEqual([
      KebabCaseIdRule,
      SpecClassExistsRule,
      RoleRatingRangeRule,
      KnownAbilityRefsRule,
      KitInPoolRule,
      PassiveInOptionsRule,
      KnownSpecWeaponRule,
      SpecWeaponAllowedRule,
      SecondaryWeaponRule,
    ]);
  });

  it('accepts every shipped Legend and reports each broken rule of a bad spec', () => {
    const validator = new ContentValidator(createLegendSpecRules(LEGEND_CLASSES));
    const broken = new ContentCatalogue([
      {
        ...LEGEND_SPECS.get(ORACLE.id),
        id: 'Bad_Id',
        classId: 'harbinger',
        roleRatings: { damage: 0.5, support: 1.5, control: 0.5 },
        primaryWeaponId: 'nope',
      },
    ]);

    expect(() => {
      validator.validate(LEGEND_SPECS);
    }).not.toThrow();
    expect(() => {
      validator.validate(broken);
    }).toThrow(
      'Invalid content: Bad_Id: id must be kebab-case; ' +
        'Bad_Id: classId "harbinger" is not a Legend class; ' +
        'Bad_Id: roleRatings.support must be a fraction from 0 to 1; ' +
        'Bad_Id: primaryWeaponId "nope" names no weapon',
    );
  });
});

describe('createLockedClassRules', () => {
  it('lists every shipped locked-class rule', () => {
    expect(createLockedClassRules().map((rule) => rule.constructor)).toEqual([KebabCaseIdRule]);
  });
});
