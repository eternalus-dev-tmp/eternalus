/**
 * The farthest any unit's body reaches from its centre, in metres: its collider circle
 * (`footprintRadius`), or its body outline when it has one (`bodyShape.outline`, DEC-381). Attack
 * reach counts to that body (`EntityStore.isInReach`), so a search of the neighbour index, which
 * holds only centres, widens by it (DEC-480 (6)). Today the largest is the Greater Boss's outline
 * (`content/mobs/greaterBoss.ts`). `largestBodyRadius.test.ts` checks the value against every
 * unit in content.
 */
export const LARGEST_BODY_RADIUS = 22;
