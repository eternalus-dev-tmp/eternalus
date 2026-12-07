import type { DetailDescriptions } from '../legends.types';

/**
 * The three role-rating bars (Figma 58:323), each a fraction from 0 to 1; `RoleRatingRangeRule`
 * checks it.
 */
export type RoleRatings = {
  readonly damage: number;
  readonly support: number;
  readonly control: number;
};

/**
 * Display names of a Legend's selection-screen detail rows: "Ultimate / Abilities" (DEC-65), the
 * ultimate on top, then abilities 1 to 3, then the Legend's weapon proficiency (key order is panel
 * order). The class's default ability (Aetheric Recall) is not one of them. `null` until named; the
 * abilities are designed next sprint (DEC-70).
 */
type SpecDetailNames = {
  readonly ultimate: string | null;
  readonly 'ability-1': string | null;
  readonly 'ability-2': string | null;
  readonly 'ability-3': string | null;
  /**
   * The Legend's own weapon proficiency (DEC-63), the exact skill that the class row sums up
   * (DEC-445). Only View Details shows it: the step panel keeps DEC-65's four rows.
   */
  readonly proficiency: string | null;
};

/**
 * A Legend's own name on each team (DEC-49): the factions are mirror universes, so the Dark name is
 * the Light name spelled backwards. Both are stored; nothing computes one from the other.
 */
export type LegendName = {
  readonly light: string;
  readonly dark: string;
};

/**
 * A Legend: a named specialisation of a class (DEC-49; 17 R2). Display and setup data only (ADR
 * 0018): no stat modifiers or ability overrides until R2's gameplay lands, so picking
 * one changes nothing in the simulation.
 *
 * @remarks The sub-class title (`displayName`) and the Legend's name (`legendName`) are two
 * different things: the title is the same on both teams, the name is per team.
 */
export type LegendSpecDefinition = {
  /**
   * Kebab-case content id. Saved loadouts are keyed by it (DEC-354 (1)) and saves are on disk
   * (DEC-354 (5)), so it is never renamed (`AGENTS.md` naming rule, 17 R26).
   */
  readonly id: string;
  /**
   * The class's content id (kebab-case, like every id reference in content); `SpecClassExistsRule`
   * checks that it names a loaded Legend class.
   */
  readonly classId: string;
  /**
   * Whether a player can pick this Legend at character select (DEC-49: setup data); one that is not
   * shows as a locked card and cannot be locked in.
   */
  readonly isSelectable: boolean;
  /** The sub-class title players see ("Oracle"), the same on both teams; never mirrored. */
  readonly displayName: string;
  /** The Legend's name per team; `null` while the owner has named none. */
  readonly legendName: LegendName | null;
  /** Role line after the title ("Support"); `null` until written. */
  readonly roleLabel: string | null;
  /** Selection-screen lore paragraph; `null` until written. */
  readonly description: string | null;
  /** `null` while the owner has given none. */
  readonly roleRatings: RoleRatings | null;
  readonly detailNames: SpecDetailNames;
  /**
   * The description of the weapon proficiency row; `null` until written. The ultimate and ability
   * rows have no description here: the ability content gives it.
   */
  readonly detailDescriptions: DetailDescriptions<Pick<SpecDetailNames, 'proficiency'>>;
};
