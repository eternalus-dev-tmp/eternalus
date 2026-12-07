/**
 * What `sovereign-in-room` reads from each Sovereign AI profile, by profile id: how far past its
 * throne room's box the centre of the Sovereign may stand (`roomTolerance`, content, injected).
 */
export type SovereignRoomTolerances = Readonly<Record<string, { readonly roomTolerance: number }>>;
