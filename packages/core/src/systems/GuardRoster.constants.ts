import { Transform } from '../components/Transform';
import type { Entity } from '../entities/Entity';
import { Sovereign } from '../entities/Sovereign';
import { Zone } from '../entities/Zone';
import type { FirstTickRules, PostAnchor, PostAnchorRules } from './GuardRoster.types';

/** When each kind of guard plan activation first fills its posts (18 §7.1, 12 §3). */
export const GUARD_FIRST_TICKS: FirstTickRules = {
  'match-start': () => 0,
  'countdown-end': (state, { delayTicks }) => state.match.countdownEndTick + delayTicks,
  // `GuardRoster.activate` fills these posts when the gem erupts.
  'gem-eruption': () => null,
};

/** A home's own circle: its centre and collider radius; a zone's edge is its anchor (radius 0). */
const homeAnchor = (home: Entity): PostAnchor => {
  const { position, radius } = home.getComponent(Transform);
  return { center: position, radius: home instanceof Zone ? 0 : radius };
};

/**
 * What each kind of guard plan anchor puts the posts around (DEC-72): the home, or the throne point
 * of the home team's Sovereign (where it stands when the posts are laid out, at match start), with
 * radius 0. A team with no Sovereign has no throne room, so a `sovereign` plan gets no posts (null):
 * the Host guards the King (DEC-72), and DEC-454 puts no other guards round the palace.
 */
export const GUARD_POST_ANCHORS: PostAnchorRules = {
  home: (_state, home) => homeAnchor(home),
  sovereign: (state, _home, team) => {
    let throne: PostAnchor | undefined;
    state.entities.forEach((entity) => {
      if (
        throne === undefined &&
        entity instanceof Sovereign &&
        state.entities.teamOf(entity.id) === team
      ) {
        throne = { center: entity.getComponent(Transform).position, radius: 0 };
      }
    });
    return throne ?? null;
  },
};
