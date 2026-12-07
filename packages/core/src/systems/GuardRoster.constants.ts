import { Transform } from '../components/Transform';
import { Zone } from '../entities/Zone';
import { pointRect } from '../utils/geometry';
import type { FirstTickRules, PostAnchor, PostAnchorRules } from './GuardRoster.types';

/** When each kind of guard plan activation first fills its posts (18 §7.1, 12 §3). */
export const GUARD_FIRST_TICKS: FirstTickRules = {
  'match-start': () => 0,
  'countdown-end': (state, { delayTicks }) => state.match.countdownEndTick + delayTicks,
  // `GuardRoster.activate` fills these posts when the gem erupts.
  'gem-eruption': () => null,
};

/**
 * What each kind of guard plan anchor puts the posts around (DEC-72): the home's own circle (its
 * centre, a box of no size there and its collider radius; a zone's edge is its anchor, radius 0),
 * or the throne room of the home team's Sovereign (`ThroneRoom`, set once at its spawn, DEC-461,
 * HC-B77 (1)): its throne point, its box and radius 0, so the room's box is the leash. A team whose
 * Sovereign has no throne room, or that has no Sovereign, gets no posts for a `sovereign` plan
 * (null): the Host guards the King (DEC-72), and DEC-454 puts no other guards round the palace.
 */
export const GUARD_POST_ANCHORS: PostAnchorRules = {
  home: (_state, home) => {
    const { position, radius } = home.getComponent(Transform);
    return {
      center: position,
      box: pointRect(position),
      radius: home instanceof Zone ? 0 : radius,
    };
  },
  sovereign: (state, _home, team) => {
    let room: PostAnchor | undefined;
    state.entities.forEach((entity) => {
      const throneRoom = state.entities.throneRoomOf(entity.id);
      if (
        room === undefined &&
        throneRoom !== undefined &&
        state.entities.teamOf(entity.id) === team
      ) {
        room = { center: throneRoom.throne, box: throneRoom.bounds, radius: 0 };
      }
    });
    return room ?? null;
  },
};
