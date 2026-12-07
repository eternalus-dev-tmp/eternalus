import { CaptureProgressBoundsInvariant } from './invariants/CaptureProgressBoundsInvariant';
import { FiniteTransformsInvariant } from './invariants/FiniteTransformsInvariant';
import { HealthWithinBoundsInvariant } from './invariants/HealthWithinBoundsInvariant';
import { GuardWithinLeashInvariant } from './invariants/GuardWithinLeashInvariant';
import { HordeMembershipConsistentInvariant } from './invariants/HordeMembershipConsistentInvariant';
import { MapFeatureGroupsUniqueInvariant } from './invariants/MapFeatureGroupsUniqueInvariant';
import { LevelMatchesXpInvariant } from './invariants/LevelMatchesXpInvariant';
import { NoDeathWithoutKillerInvariant } from './invariants/NoDeathWithoutKillerInvariant';
import { NoMapObjectOverlapInvariant } from './invariants/NoMapObjectOverlapInvariant';
import { NoRemovalWithoutCauseInvariant } from './invariants/NoRemovalWithoutCauseInvariant';
import { OneSovereignPerTeamInvariant } from './invariants/OneSovereignPerTeamInvariant';
import { PhaseMonotonicInvariant } from './invariants/PhaseMonotonicInvariant';
import { SovereignInRoomInvariant } from './invariants/SovereignInRoomInvariant';
import { StatusStacksWithinMaxInvariant } from './invariants/StatusStacksWithinMaxInvariant';
import type { DefaultInvariantRunnerOptions } from './DefaultInvariantRunner.types';
import { InvariantRunner } from './InvariantRunner';

/** The runner with every built-in invariant. This is the one place that lists them (02 §9). */
export class DefaultInvariantRunner extends InvariantRunner {
  /** Creates a runner with every built-in invariant (`DefaultInvariantRunnerOptions`). */
  public constructor({
    debug,
    logger,
    curves,
    sovereigns,
    phaseOrder,
    terminalPhases,
  }: DefaultInvariantRunnerOptions) {
    super(
      [
        new NoRemovalWithoutCauseInvariant(),
        new NoDeathWithoutKillerInvariant(),
        new NoMapObjectOverlapInvariant(),
        new HealthWithinBoundsInvariant(),
        new FiniteTransformsInvariant(),
        new HordeMembershipConsistentInvariant(),
        new GuardWithinLeashInvariant(),
        new OneSovereignPerTeamInvariant(),
        new SovereignInRoomInvariant(sovereigns),
        new LevelMatchesXpInvariant(curves),
        new StatusStacksWithinMaxInvariant(),
        new CaptureProgressBoundsInvariant(),
        new MapFeatureGroupsUniqueInvariant(),
        new PhaseMonotonicInvariant(phaseOrder, terminalPhases),
      ],
      debug,
      logger,
    );
  }
}
