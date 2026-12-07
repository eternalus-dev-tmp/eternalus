/**
 * The guard leashes and post gap (architecture 18 §7, 07 §6), named once so the guard plans and
 * the guard aggro profiles derive from the same numbers (AI56-F4, DEC-168). Metres.
 */
export const GUARD_LEASH = {
  tower: 8, // TUNE: balancing.md "leash radius 8 m"
  camp: 6, // TUNE: balancing.md camp leash
  postGap: 2, // TUNE: no reference value; just outside the footprint
  checkpointPostRing: 2, // TUNE: no reference value; defenders' posts around a capture point's centre
  // TUNE: balancing.md GreaterBoss "centre zone, radius 25 m", from the Cathedral's centre
  greaterBossZone: 25,
  // TUNE: provisional, DEC-432, kept by DEC-455. The throne room (DEC-72) from the throne point:
  // the Sovereign's zone and its guard Host's leash. The throne furniture stands about 10 m behind
  // the throne point on the generated map, so the room reaches the throne.
  throneRoom: 10,
  // TUNE: provisional, DEC-432, kept by DEC-455. The throne-room Host's posts stand on a ring this
  // far from the throne point.
  throneRoomPostRing: 4,
} as const;
