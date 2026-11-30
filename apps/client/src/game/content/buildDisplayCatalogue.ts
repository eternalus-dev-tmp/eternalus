import type {
  ClassDetailNames,
  DisplayContent,
  LegendDefinition,
  LegendSpecDefinition,
  MapFeatureKind,
} from '@eternalus/core';

import type {
  AssetId,
  ClassLayoutOverride,
  DetailRow,
  DetailSlot,
  DisplayCatalogue,
  EffectsRenderer,
  HudCatalogue,
  LegendClassCard,
  LegendSpecCard,
} from '../../bridge/catalogue.types';
import type {
  CataloguePresentation,
  ClassPresentation,
  DetailIcons,
  DisplayOverrides,
  HudPresentation,
} from './CataloguePresentation.types';

/** Panel order of a class's detail rows (72:757). */
const CLASS_ROW_ORDER: readonly (keyof ClassDetailNames)[] = [
  'signature',
  'proficiency',
  'specialty',
];

/**
 * Panel order of a Legend's detail rows: the ultimate on top, then abilities 1 to 3 (DEC-65), then
 * its weapon proficiency (DEC-445). The step panel draws the first four; View Details draws all.
 */
const SPEC_ROW_ORDER: readonly (keyof LegendSpecDefinition['detailNames'])[] = [
  'ultimate',
  'ability-1',
  'ability-2',
  'ability-3',
  'proficiency',
];

/** The class slots, unnamed and undescribed. */
const NO_CLASS_TEXT: ClassDetailNames = { signature: null, proficiency: null, specialty: null };

/** A locked card's detail text: the class slots, empty, so its rows are placeholder rows. */
const LOCKED_DETAILS = { detailNames: NO_CLASS_TEXT, detailDescriptions: NO_CLASS_TEXT };

/** The core names and descriptions of a card's detail rows, by slot; a Legend describes fewer. */
type DetailText<TSlot extends DetailSlot> = {
  readonly detailNames: Readonly<Record<TSlot, string | null>>;
  readonly detailDescriptions: Readonly<Partial<Record<TSlot, string | null>>>;
};

/** What each effects renderer keeps of the full catalogue (DEC-54; a new renderer is one entry). */
const RENDERER_VIEWS: Readonly<
  Record<EffectsRenderer, (full: DisplayCatalogue) => DisplayCatalogue>
> = {
  'figma-raster': (full) => full,
  css: (full) => ({
    ...full,
    legendClasses: full.legendClasses.map((card) => ({
      ...card,
      art: { ...card.art, cardPlates: {}, rowPlate: null },
      specs: card.specs.map((spec) => ({ ...spec, art: { ...spec.art, rowPlate: null } })),
    })),
    selectClassChromeAssetId: null,
    lockInChromeAssetId: null,
  }),
};

/** Throws the boot-time content error, naming the id. */
const fail = (problem: string): never => {
  throw new Error(`buildDisplayCatalogue: ${problem}`);
};

/** Core names and descriptions × presentation icons, in the given panel order. */
function detailRows<TSlot extends DetailSlot>(
  order: readonly TSlot[],
  text: DetailText<TSlot>,
  icons: DetailIcons,
): readonly DetailRow[] {
  return order.map((slot) => ({
    slot,
    displayName: text.detailNames[slot],
    description: text.detailDescriptions[slot] ?? null,
    iconAssetId: icons[slot] ?? null,
  }));
}

/**
 * A layout's own icons (its rows keep core names, with its icons over the class's), and the
 * alternate layout's own copy, core's `alternateLayoutDescription` (62:82).
 */
function layoutOverrides(
  legend: LegendDefinition,
  shown: ClassPresentation,
): LegendClassCard['layoutOverrides'] {
  const overrides = Object.fromEntries(
    Object.entries(shown.layoutOverrides).map(
      ([layout, { detailIcons }]): [string, ClassLayoutOverride] => [
        layout,
        detailIcons === undefined
          ? {}
          : {
              details: detailRows(CLASS_ROW_ORDER, legend, {
                ...shown.detailIcons,
                ...detailIcons,
              }),
            },
      ],
    ),
  );
  const description = legend.alternateLayoutDescription;
  return description === null
    ? overrides
    : { ...overrides, alternate: { description, ...overrides.alternate } };
}

/**
 * A core Legend with its presentation: the title and per-team names stay core's objects, and core's
 * `isSelectable` gives the status (DEC-49).
 */
function toSpecCard(
  spec: LegendSpecDefinition,
  presentation: CataloguePresentation,
): LegendSpecCard {
  const shown = presentation.specs[spec.id] ?? fail(`spec "${spec.id}" has no presentation`);
  return {
    specId: spec.id,
    displayName: spec.displayName,
    legendName: spec.legendName,
    roleLabel: spec.roleLabel,
    description: spec.description,
    status: spec.isSelectable ? 'available' : 'locked',
    accentToken: shown.accentToken,
    ratings: spec.roleRatings,
    details: detailRows(SPEC_ROW_ORDER, spec, shown.detailIcons),
    art: shown.art,
  };
}

/** A core class with its presentation and its Legends in core order (always available). */
function toClassCard(
  legend: LegendDefinition,
  content: DisplayContent,
  presentation: CataloguePresentation,
): LegendClassCard {
  const shown = presentation.classes[legend.id] ?? fail(`class "${legend.id}" has no presentation`);
  return {
    classId: legend.id,
    displayName: legend.displayName,
    blurb: legend.roleBlurb,
    status: 'available',
    roleLabel: legend.roleLabel,
    tagline: legend.tagline,
    description: legend.description,
    accentToken: shown.accentToken,
    details: detailRows(CLASS_ROW_ORDER, legend, shown.detailIcons),
    art: shown.art,
    specs: content.specs
      .filter((spec) => spec.classId === legend.id)
      .map((spec) => toSpecCard(spec, presentation)),
    hud: shown.hud,
    layoutOverrides: layoutOverrides(legend, shown),
  };
}

/** A core locked class with its presentation: shown, never picked, no Legends or kit (DEC-48). */
function toLockedCard(
  locked: DisplayContent['lockedClasses'][number],
  presentation: CataloguePresentation,
): LegendClassCard {
  const shown =
    presentation.lockedClasses[locked.id] ??
    fail(`locked class "${locked.id}" has no presentation`);
  return {
    classId: locked.id,
    displayName: locked.displayName,
    blurb: locked.roleBlurb,
    status: 'locked',
    roleLabel: locked.roleLabel,
    tagline: null,
    description: null,
    accentToken: shown.accentToken,
    details: detailRows(CLASS_ROW_ORDER, LOCKED_DETAILS, {}),
    art: shown.art,
    specs: [],
    hud: null,
    layoutOverrides: {},
  };
}

/** Throws naming a presentation key with no content entry (left behind by a content id change). */
function checkNoLeftoverPresentation(
  content: DisplayContent,
  presentation: CataloguePresentation,
): void {
  const keyed: readonly (readonly [string, object, readonly { readonly id: string }[]])[] = [
    ['class', presentation.classes, content.legends],
    ['spec', presentation.specs, content.specs],
    ['locked class', presentation.lockedClasses, content.lockedClasses],
    ['weapon art', presentation.hud.weaponArt, content.weapons],
  ];
  for (const [what, byId, entries] of keyed) {
    const leftover = Object.keys(byId).find((key) => !entries.some((entry) => entry.id === key));
    if (leftover !== undefined) fail(`${what} presentation "${leftover}" has no content entry`);
  }
}

/** HUD kinds named from core by kind; an aggregated group takes its first named kind's name. */
function hudCatalogue(
  mapFeatures: DisplayContent['mapFeatures'],
  hud: HudPresentation,
): HudCatalogue {
  const nameOf = (kind: MapFeatureKind): string | null =>
    mapFeatures.find((feature) => feature.kind === kind && feature.displayName !== null)
      ?.displayName ?? null;
  const groupName = (tileGroup: string): string | null =>
    hud.structureKinds
      .filter((entry) => entry.tileGroup === tileGroup)
      .map((entry) => nameOf(entry.kind))
      .find((name) => name !== null) ?? null;
  return {
    structureKinds: hud.structureKinds.map((entry) => ({
      ...entry,
      displayName:
        (entry.isAggregated ? groupName(entry.tileGroup) : nameOf(entry.kind)) ??
        fail(`HUD kind "${entry.kind}" (group "${entry.tileGroup}") has no core display name`),
    })),
    objectiveKinds: hud.objectiveKinds.map(({ kind }) => ({
      kind,
      displayName: nameOf(kind) ?? fail(`HUD objective kind "${kind}" has no core display name`),
    })),
    chrome: hud.chrome,
    weaponArt: hud.weaponArt,
  };
}

/** Every asset id a class card names, plates included. */
function classAssetIds(card: LegendClassCard): (AssetId | null)[] {
  const rows = [
    ...card.details,
    ...Object.values(card.layoutOverrides).flatMap((override) => override.details ?? []),
    ...card.specs.flatMap((spec) => spec.details),
  ];
  const { art } = card;
  return [
    art.card,
    art.sigil,
    art.model,
    ...Object.values(art.cardPlates),
    art.rowPlate,
    ...card.specs.flatMap((spec) => Object.values(spec.art)),
    ...rows.map((row) => row.iconAssetId),
    card.hud?.emblemAssetId ?? null,
    ...(card.hud?.slots.map((slot) => slot.iconAssetId) ?? []),
  ];
}

/** Every asset id the catalogue names, plates included, so both renderers validate them. */
function catalogueAssetIds(catalogue: DisplayCatalogue): AssetId[] {
  const chrome = catalogue.hud.chrome;
  return [
    ...catalogue.legendClasses.flatMap(classAssetIds),
    ...catalogue.backgroundSets.flatMap((set) =>
      set.layers.flatMap((layer) => ('assetId' in layer ? [layer.assetId] : [])),
    ),
    catalogue.selectionBannerAssetId,
    catalogue.selectClassChromeAssetId,
    catalogue.lockInChromeAssetId,
    ...catalogue.hud.structureKinds.map((entry) => entry.iconAssetId),
    ...Object.values(catalogue.hud.weaponArt),
    ...(chrome === null
      ? []
      : [
          chrome.minimapFrameAssetId,
          chrome.crystalAssetId,
          chrome.allegianceFlagAssetId,
          ...Object.values(chrome.objectiveShieldAssetIds),
        ]),
  ].filter((id): id is AssetId => id !== null);
}

/**
 * Joins core display content with client presentation. Detail rows: core names and descriptions ×
 * presentation icons, in panel order. HUD kinds: core names by kind (an aggregated group takes its
 * first named kind's name).
 * @throws Error naming the id: a core class, spec or locked class without presentation, a
 *   presentation key (a weapon-art key included) without a core entry, a HUD kind or group without
 *   a core name, or an asset id that is not in `knownAssetIds` (checked at boot).
 */
export function buildDisplayCatalogue(inputs: {
  readonly content: DisplayContent;
  readonly presentation: CataloguePresentation;
  readonly knownAssetIds: ReadonlySet<AssetId>;
  /**
   * The effects renderer is `overrides.effectsRenderer ?? presentation.effectsRenderer`; on `'css'`
   * every `cardPlates` is `{}` and every `rowPlate` and both chrome ids are `null` (DEC-54). Plate
   * ids are validated against `knownAssetIds` on both renderers. The UI enhancements are
   * `overrides.uiEnhancements ?? presentation.uiEnhancements`.
   */
  readonly overrides: DisplayOverrides;
}): DisplayCatalogue {
  const { content, presentation, knownAssetIds, overrides } = inputs;
  const effectsRenderer = overrides.effectsRenderer ?? presentation.effectsRenderer;
  const full: DisplayCatalogue = {
    legendClasses: [
      ...content.legends.map((legend) => toClassCard(legend, content, presentation)),
      ...content.lockedClasses.map((locked) => toLockedCard(locked, presentation)),
    ],
    backgroundSets: presentation.backgroundSets,
    profileDisplayName: content.profileDisplayName,
    classSelectLayout: presentation.classSelectLayout,
    selectionBannerAssetId: presentation.selectionBannerAssetId,
    selectClassChromeAssetId: presentation.selectClassChromeAssetId,
    lockInChromeAssetId: presentation.lockInChromeAssetId,
    effectsRenderer,
    contrastMode: presentation.contrastMode,
    uiEnhancements: overrides.uiEnhancements ?? presentation.uiEnhancements,
    hud: hudCatalogue(content.mapFeatures, presentation.hud),
    laneMinions: content.laneMinions,
    teamNames: content.teamNames,
    botRoster: content.botRoster,
    verdictLines: content.verdictLines,
    sovereignNames: content.sovereignNames,
  };
  checkNoLeftoverPresentation(content, presentation);
  const unknown = catalogueAssetIds(full).find((id) => !knownAssetIds.has(id));
  if (unknown !== undefined) fail(`asset "${unknown}" is not in the asset manifest`);
  return RENDERER_VIEWS[effectsRenderer](full);
}
