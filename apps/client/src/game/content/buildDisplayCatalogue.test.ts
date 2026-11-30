import { loadDisplayContent } from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import type { EffectsRenderer, LegendClassCard } from '../../bridge/catalogue.types';
import { ASSET_MANIFEST } from '../../data/resources/AssetManifest';
import { buildDisplayCatalogue } from './buildDisplayCatalogue';
import type { CataloguePresentation, DisplayOverrides } from './CataloguePresentation.types';
import { CLASS_PRESENTATION } from './classPresentation';
import { HUD_PRESENTATION } from './hudPresentation';
import { CATALOGUE_PRESENTATION } from './screenPresentation';

const CONTENT = loadDisplayContent();
const KNOWN = new Set(ASSET_MANIFEST.assets.map((entry) => entry.id));
const NONE: DisplayOverrides = { effectsRenderer: null, uiEnhancements: null };

function build(
  change: {
    readonly content?: Partial<typeof CONTENT>;
    readonly presentation?: Partial<CataloguePresentation>;
    readonly known?: ReadonlySet<string>;
    readonly renderer?: EffectsRenderer | null;
  } = {},
) {
  return buildDisplayCatalogue({
    content: { ...CONTENT, ...change.content },
    presentation: { ...CATALOGUE_PRESENTATION, ...change.presentation },
    knownAssetIds: change.known ?? KNOWN,
    overrides: change.renderer === undefined ? NONE : { ...NONE, effectsRenderer: change.renderer },
  });
}

const classCard = (cards: readonly LegendClassCard[], classId: string): LegendClassCard => {
  const card = cards.find((candidate) => candidate.classId === classId);
  if (card === undefined) throw new Error(`no class ${classId}`);
  return card;
};
const CORE_HARBINGER = CONTENT.lockedClasses.find((locked) => locked.id === 'harbinger');
if (CORE_HARBINGER === undefined) throw new Error('content has no harbinger locked class');
/** The locked fourth card as the screens show it: core's name, blurb and role label (DEC-48). */
const HARBINGER_CARD: LegendClassCard = {
  classId: 'harbinger',
  displayName: CORE_HARBINGER.displayName,
  blurb: CORE_HARBINGER.roleBlurb,
  status: 'locked',
  roleLabel: CORE_HARBINGER.roleLabel,
  tagline: null,
  description: null,
  accentToken: '--class-harbinger-accent',
  details: [
    { slot: 'signature', displayName: null, description: null, iconAssetId: null },
    { slot: 'proficiency', displayName: null, description: null, iconAssetId: null },
    { slot: 'specialty', displayName: null, description: null, iconAssetId: null },
  ],
  art: {
    card: 'harbinger-card-art',
    sigil: 'harbinger-sigil',
    model: null,
    cardPlates: { idle: 'harbinger-card-plate-idle' },
    rowPlate: null,
  },
  specs: [],
  hud: null,
  layoutOverrides: {},
};

const without = (id: string): ReadonlySet<string> => new Set([...KNOWN].filter((k) => k !== id));
const omit = <T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([candidate]) => candidate !== key));

const coreClass = (id: string) => {
  const legend = CONTENT.legends.find((candidate) => candidate.id === id);
  if (legend === undefined) throw new Error(`content has no class ${id}`);
  return legend;
};

describe('buildDisplayCatalogue', () => {
  it('joins core detail names with presentation icons in slot order', () => {
    const magusPresentation = CLASS_PRESENTATION.magus;
    if (magusPresentation === undefined) throw new Error('no magus presentation');
    // Icons listed in reverse: the rows still follow the panel's slot order.
    const reversed = {
      ...magusPresentation,
      detailIcons: {
        specialty: 'magus-detail-arcane-intellect',
        proficiency: 'magus-detail-staff',
        signature: 'magus-detail-aetheric-recall',
      },
    };
    const magus = classCard(
      build({ presentation: { classes: { ...CLASS_PRESENTATION, magus: reversed } } })
        .legendClasses,
      'magus',
    );
    const { detailDescriptions } = coreClass('magus');
    expect(magus.details).toEqual([
      {
        slot: 'signature',
        displayName: 'Aetheric Recall',
        description: detailDescriptions.signature,
        iconAssetId: 'magus-detail-aetheric-recall',
      },
      {
        slot: 'proficiency',
        displayName: 'Staff Proficiency',
        description: detailDescriptions.proficiency,
        iconAssetId: 'magus-detail-staff',
      },
      {
        slot: 'specialty',
        displayName: 'Arcane Intellect',
        description: detailDescriptions.specialty,
        iconAssetId: 'magus-detail-arcane-intellect',
      },
    ]);
    expect(magus.layoutOverrides.alternate?.details?.map((row) => row.iconAssetId)).toEqual([
      'magus-detail-aetheric-recall',
      'magus-detail-staff',
      'magus-detail-arcane-intellect-flame',
    ]);
    expect(magus.layoutOverrides.alternate?.details?.[2]?.displayName).toBe('Arcane Intellect');
    expect(magus.layoutOverrides.alternate?.description).toMatch(/^The masters of Aether/);
    // The Legend whose detail rows core names; presentation gives them icons. Ultimate on top,
    // then abilities 1 to 3, no Aetheric Recall (DEC-65); Unison Ward is ability 1 (DEC-103); then
    // the Magus's weapon proficiency (DEC-445), with no icon.
    const detailed = CONTENT.specs.find((spec) => spec.detailNames.ultimate !== null);
    expect(magus.specs.find((spec) => spec.specId === detailed?.id)?.details).toEqual([
      {
        slot: 'ultimate',
        displayName: 'Severed Accord',
        description: null,
        iconAssetId: 'oracle-detail-severed-accord',
      },
      {
        slot: 'ability-1',
        displayName: 'Unison Ward',
        description: null,
        iconAssetId: 'oracle-detail-unison-ward',
      },
      { slot: 'ability-2', displayName: null, description: null, iconAssetId: null },
      { slot: 'ability-3', displayName: null, description: null, iconAssetId: null },
      {
        slot: 'proficiency',
        displayName: 'Staff Proficiency',
        description: detailDescriptions.proficiency,
        iconAssetId: null,
      },
    ]);
  });

  it("passes each row's core description through, the Legend's weapon proficiency last", () => {
    const legends = CONTENT.legends.map((legend) =>
      legend.id === 'warrior'
        ? { ...legend, detailDescriptions: { signature: 'S.', proficiency: 'P.', specialty: null } }
        : legend,
    );
    const specs = CONTENT.specs.map((spec) =>
      spec.id === 'assassin'
        ? { ...spec, detailDescriptions: { ...spec.detailDescriptions, 'ability-2': 'A2.' } }
        : spec,
    );
    const warrior = classCard(build({ content: { legends, specs } }).legendClasses, 'warrior');
    const zealot = warrior.specs.find((spec) => spec.specId === 'assassin');

    expect(warrior.details.map((row) => [row.slot, row.description])).toEqual([
      ['signature', 'S.'],
      ['proficiency', 'P.'],
      ['specialty', null],
    ]);
    expect(zealot?.details.map((row) => [row.slot, row.description])).toEqual([
      ['ultimate', null],
      ['ability-1', null],
      ['ability-2', 'A2.'],
      ['ability-3', null],
      [
        'proficiency',
        CONTENT.specs.find((spec) => spec.id === 'assassin')?.detailDescriptions.proficiency,
      ],
    ]);
  });

  it('draws one row for each detail name core gives a class or a Legend', () => {
    const cards = build().legendClasses;

    for (const legend of CONTENT.legends) {
      const card = classCard(cards, legend.id);

      expect(card.details.map((row) => row.slot).sort()).toEqual(
        Object.keys(legend.detailNames).sort(),
      );
      for (const spec of CONTENT.specs.filter((candidate) => candidate.classId === legend.id)) {
        const shown = card.specs.find((candidate) => candidate.specId === spec.id);

        expect(shown?.details.map((row) => row.slot).sort()).toEqual(
          Object.keys(spec.detailNames).sort(),
        );
      }
    }
  });

  it('takes the alternate layout description from core, next to the layout icons', () => {
    const legends = CONTENT.legends.map((legend) => ({
      ...legend,
      alternateLayoutDescription: `${legend.id} in the alternate frame`,
    }));
    const cards = build({ content: { legends } }).legendClasses;

    expect(classCard(cards, 'magus').layoutOverrides.alternate).toMatchObject({
      description: 'magus in the alternate frame',
      details: [{ slot: 'signature' }, { slot: 'proficiency' }, { slot: 'specialty' }],
    });
    expect(classCard(cards, 'warrior').layoutOverrides).toEqual({
      alternate: { description: 'warrior in the alternate frame' },
    });
    expect(classCard(build().legendClasses, 'warrior').layoutOverrides).toEqual({});
  });

  it('names HUD kinds from core, the aggregated wall tile after its first named kind', () => {
    expect(CONTENT.mapFeatures.find((feature) => feature.kind === 'gate')?.displayName).toBeNull();
    const { hud } = build();
    expect(hud.structureKinds.map((entry) => [entry.kind, entry.displayName])).toEqual([
      ['stronghold', 'Stronghold'],
      ['wall-segment', 'Wall'],
      ['gate', 'Wall'],
      ['buff-tower', 'Buff Tower'],
      ['spawner-tower', 'Production Tower'],
    ]);
    expect(hud.objectiveKinds).toEqual([
      { kind: 'capture-point', displayName: 'Capture Point' },
      { kind: 'cathedral', displayName: 'Cathedral' },
    ]);
    expect(hud.chrome).toBe(HUD_PRESENTATION.chrome);
    expect(hud.weaponArt).toBe(HUD_PRESENTATION.weaponArt);
  });

  it('throws naming the id of a class or spec without presentation', () => {
    expect(() => build({ presentation: { classes: omit(CLASS_PRESENTATION, 'magus') } })).toThrow(
      'class "magus" has no presentation',
    );
    const [spec] = CONTENT.specs;
    if (spec === undefined) throw new Error('content has no Legend');
    expect(() =>
      build({ presentation: { specs: omit(CATALOGUE_PRESENTATION.specs, spec.id) } }),
    ).toThrow(`spec "${spec.id}" has no presentation`);
  });

  it('throws naming a presentation key left without a content entry (a renamed or removed id)', () => {
    const [legend, spec, locked] = [CONTENT.legends[0], CONTENT.specs[0], CONTENT.lockedClasses[0]];
    if (legend === undefined || spec === undefined || locked === undefined) {
      throw new Error('content has no class, spec or locked class');
    }
    expect(() =>
      build({ content: { legends: CONTENT.legends.filter((entry) => entry !== legend) } }),
    ).toThrow(`class presentation "${legend.id}" has no content entry`);
    expect(() =>
      build({ content: { specs: CONTENT.specs.filter((entry) => entry !== spec) } }),
    ).toThrow(`spec presentation "${spec.id}" has no content entry`);
    expect(() => build({ content: { lockedClasses: [] } })).toThrow(
      `locked class presentation "${locked.id}" has no content entry`,
    );
  });

  it('throws naming a weapon-art key that names no core weapon (DEC-354 (2))', () => {
    const weaponArt = { ...HUD_PRESENTATION.weaponArt, 'old-axe': 'warrior-weapon-battle-axe' };
    expect(() => build({ presentation: { hud: { ...HUD_PRESENTATION, weaponArt } } })).toThrow(
      'weapon art presentation "old-axe" has no content entry',
    );
    expect(() =>
      build({ content: { weapons: CONTENT.weapons.filter(({ id }) => id !== 'wuuthrad') } }),
    ).toThrow('weapon art presentation "wuuthrad" has no content entry');
  });

  it('throws naming a HUD kind or group without a core name', () => {
    const withKinds = (extra: HudPresentationKinds): Partial<CataloguePresentation> => ({
      hud: { ...HUD_PRESENTATION, structureKinds: [...HUD_PRESENTATION.structureKinds, ...extra] },
    });
    const turret = {
      kind: 'turret',
      tileGroup: 'turret',
      iconAssetId: 'structure-wall',
      order: 4,
    } as const;
    expect(() => build({ presentation: withKinds([{ ...turret, isAggregated: false }]) })).toThrow(
      'HUD kind "turret" (group "turret") has no core display name',
    );
    expect(() =>
      build({
        presentation: withKinds([
          { ...turret, kind: 'camp', tileGroup: 'camps', isAggregated: true },
          { ...turret, kind: 'corner-camp', tileGroup: 'camps', isAggregated: true },
        ]),
      }),
    ).toThrow('(group "camps")');
    expect(() =>
      build({ presentation: { hud: { ...HUD_PRESENTATION, objectiveKinds: [{ kind: 'gate' }] } } }),
    ).toThrow('HUD objective kind "gate" has no core display name');
  });

  it('throws naming an asset id that is not in the manifest', () => {
    expect(() => build({ known: without('magus-sigil') })).toThrow(
      'asset "magus-sigil" is not in the asset manifest',
    );
    expect(() => build({ known: without('warrior-hud-emblem') })).toThrow(
      'asset "warrior-hud-emblem"',
    );
    expect(() => build({ known: without('warrior-weapon-battle-axe') })).toThrow(
      'asset "warrior-weapon-battle-axe"',
    );
    expect(() => build({ known: without('selection-backdrop') })).toThrow('"selection-backdrop"');
  });

  it('lists core classes in order with their specs in core order, then the locked classes', () => {
    const catalogue = build({ content: { specs: [...CONTENT.specs].reverse() } });
    expect(catalogue.legendClasses.map((card) => card.classId)).toEqual([
      'warrior',
      'sentinel',
      'magus',
      'harbinger',
    ]);
    expect(catalogue.legendClasses.at(-1)).toEqual(HARBINGER_CARD);
    expect(classCard(catalogue.legendClasses, 'magus').specs.map((spec) => spec.specId)).toEqual(
      CONTENT.specs
        .filter((spec) => spec.classId === 'magus')
        .map((spec) => spec.id)
        .reverse(),
    );
  });

  it('names a locked card from core and draws it from presentation', () => {
    const skyborn = {
      id: 'harbinger',
      displayName: 'Skyborn',
      roleBlurb: 'Rides the wind.',
      roleLabel: 'aloft',
    };
    expect(build({ content: { lockedClasses: [skyborn] } }).legendClasses.at(-1)).toEqual({
      ...HARBINGER_CARD,
      displayName: 'Skyborn',
      blurb: 'Rides the wind.',
      roleLabel: 'aloft',
    });
  });

  it('throws naming the id of a locked class without presentation', () => {
    const burrowing = {
      id: 'burrowing',
      displayName: 'Delver',
      roleBlurb: 'Digs.',
      roleLabel: 'under',
    };
    expect(() => build({ content: { lockedClasses: [burrowing] } })).toThrow(
      'locked class "burrowing" has no presentation',
    );
  });

  it('carries the core lane minions (the developer menu mob picker)', () => {
    expect(build().laneMinions).toBe(CONTENT.laneMinions);
  });

  it('carries the core team names', () => {
    const teamNames = { light: 'Lux', dark: 'Umbra' };
    expect(build({ content: { teamNames } }).teamNames).toBe(teamNames);
    expect(build().teamNames).toEqual(CONTENT.teamNames);
  });

  it('carries the core verdict lines and sovereign names', () => {
    const verdictLines = {
      'objective-lost': { victory: 'Won.', defeat: 'Lost.', draw: 'Even.' },
    } as const;
    const sovereignNames = { light: 'Queen', dark: 'Tyrant' };
    const built = build({ content: { verdictLines, sovereignNames } });
    expect(built.verdictLines).toBe(verdictLines);
    expect(built.sovereignNames).toBe(sovereignNames);
  });

  it('carries the core bot roster (DEC-61, DEC-102)', () => {
    const botRoster = {
      id: 'test',
      laners: ['magus'],
      enemyRover: 'mirror-player',
      difficulties: { laner: 'normal', rover: 'rover' },
    } as const;
    expect(build({ content: { botRoster } }).botRoster).toBe(botRoster);
  });

  it("maps core's isSelectable to the Legend status: true is available, false is locked", () => {
    const statuses = (isSelectable: boolean) =>
      build({ content: { specs: CONTENT.specs.map((spec) => ({ ...spec, isSelectable })) } })
        .legendClasses.flatMap((card) => card.specs)
        .map((spec) => spec.status);
    expect(new Set(statuses(true))).toEqual(new Set(['available']));
    expect(new Set(statuses(false))).toEqual(new Set(['locked']));
  });

  it('carries the core profile display name', () => {
    expect(build({ content: { profileDisplayName: 'Annals' } }).profileDisplayName).toBe('Annals');
    expect(build().profileDisplayName).toBe(CONTENT.profileDisplayName);
  });

  it('carries the core title and the per-team Legend name object', () => {
    const core = CONTENT.specs.find(
      (spec) => spec.legendName !== null && spec.roleRatings !== null,
    );
    if (core === undefined) throw new Error('content has no named Legend with ratings');
    const card = classCard(build().legendClasses, core.classId).specs.find(
      (spec) => spec.specId === core.id,
    );
    expect(card?.legendName).toBe(core.legendName);
    expect(card?.legendName).toEqual({
      light: expect.any(String) as string,
      dark: expect.any(String) as string,
    });
    expect(card?.displayName).toBe(core.displayName);
    expect(card?.ratings).toBe(core.roleRatings);
  });

  it('keeps the plates on figma-raster and empties every plate on css', () => {
    const raster = build();
    expect(raster.effectsRenderer).toBe('figma-raster');
    expect(classCard(raster.legendClasses, 'magus').art).toMatchObject({
      cardPlates: { picked: 'magus-card-plate-picked' },
      rowPlate: 'class-row-plate-magus',
    });
    expect(raster.selectClassChromeAssetId).toBe('select-class-chrome');
    expect(raster.lockInChromeAssetId).toBe('lock-in-chrome');

    const css = build({ renderer: 'css' });
    expect(css.effectsRenderer).toBe('css');
    expect(css.legendClasses.every((card) => Object.keys(card.art.cardPlates).length === 0)).toBe(
      true,
    );
    expect(css.legendClasses.every((card) => card.art.rowPlate === null)).toBe(true);
    expect(
      css.legendClasses.flatMap((card) => card.specs).every((spec) => spec.art.rowPlate === null),
    ).toBe(true);
    expect([css.selectClassChromeAssetId, css.lockInChromeAssetId]).toEqual([null, null]);
    expect(classCard(css.legendClasses, 'magus').art.card).toBe('magus-card-art');

    const overridden = build({
      presentation: { effectsRenderer: 'css' },
      renderer: 'figma-raster',
    });
    expect(overridden.effectsRenderer).toBe('figma-raster');
    expect(overridden.lockInChromeAssetId).toBe('lock-in-chrome');
    expect(build({ presentation: { effectsRenderer: 'css' } }).lockInChromeAssetId).toBeNull();
  });

  it('validates plate ids on both renderers and copies the contrast mode', () => {
    for (const renderer of ['figma-raster', 'css'] as const) {
      expect(() => build({ known: without('class-row-plate-magus'), renderer })).toThrow(
        '"class-row-plate-magus"',
      );
      expect(() => build({ known: without('lock-in-chrome'), renderer })).toThrow(
        '"lock-in-chrome"',
      );
    }
    expect(build().contrastMode).toBe('figma');
    expect(build({ presentation: { contrastMode: 'minimums' } }).contrastMode).toBe('minimums');
  });

  // ui-enhancements-plan §2 rule 1: the content list, or the developer's `ui=` list in its place.
  it('copies the UI enhancements from content unless the developer override lists its own', () => {
    const listed = (
      presentation: CataloguePresentation['uiEnhancements'],
      override: DisplayOverrides['uiEnhancements'],
    ) =>
      buildDisplayCatalogue({
        content: CONTENT,
        presentation: { ...CATALOGUE_PRESENTATION, uiEnhancements: presentation },
        knownAssetIds: KNOWN,
        overrides: { ...NONE, uiEnhancements: override },
      }).uiEnhancements;

    expect(listed(['countdown-urgency'], null)).toEqual(['countdown-urgency']);
    expect(listed([], null)).toEqual([]);
    expect(listed(['countdown-urgency'], [])).toEqual([]);
    expect(listed([], ['countdown-urgency'])).toEqual(['countdown-urgency']);
  });
});

type HudPresentationKinds = CataloguePresentation['hud']['structureKinds'];
