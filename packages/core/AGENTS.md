# AGENTS.md: `@eternalus/core`

Package-specific rules. The root `AGENTS.md` still applies.

## Boundaries

- Pure, deterministic TypeScript. The tsconfig has no DOM or Node types on purpose: if you
  need `window`, `document`, `console`, `setTimeout` or a canvas, the code belongs in the client.
- Randomness comes only from a seeded RNG. Time is measured only in ticks (30 per second).
- The public API is `src/index.ts`. Export only what the client needs; keep systems internal.
  Adding an export is an API change: mention it in the PR.

## Folders

**Today** core contains the simulation kernel (`config/`, `utils/`, `state/`, `commands/`,
`diagnostics/`, `systems/` with the pipeline only, `match/` (director kernel, scoring), `Simulation.ts`), the first `components/` and
`entities/`, `teams/`, and the generated map (`map/`, `content/maps/`). The other folders below
are the **planned** layout; create them as code is added.

| Folder          | Holds                                                                                                           | May import                                                                                 |
| --------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `config/`       | `GameConfig`, defaults, validation, `MATCH_PHASES`, timeline types                                              | `utils/`, `teams/`                                                                         |
| `content/`      | Data only: tuning numbers, display names, keyed by kebab-case IDs                                               | `content/`, `utils/`, `teams/` and `config/` (types)                                       |
| `teams/`        | `PlayableTeam`, `Team` and their helpers, shared by every layer                                                 | nothing                                                                                    |
| `map/`          | `MapGenerator`, `MapBuilder`, `WorldMap`, lane and symmetry helpers                                             | `content/`, `teams/`, `utils/`                                                             |
| `utils/`        | Generic helpers: vector math, `SeededRandom`, constants                                                         | `utils/` only                                                                              |
| `components/`   | Data owned by entities (`Transform`, `Movement`)                                                                | `utils/`, `content/`, `teams/` (types)                                                     |
| `entities/`     | `Entity` root class and factories                                                                               | `components/`, `content/`, ...                                                             |
| `commands/`     | `Command` union, `CommandQueue`, `applyCommand` + handler registry                                              | `state/`, `entities/`, `utils/`                                                            |
| `state/`        | `GameState`, `EntityStore`, `GameEvents`, snapshots, `StateHasher`, `MatchRecord` and its `ScoreBook` (DEC-211) | lower layers                                                                               |
| `diagnostics/`  | `Logger` port and doubles, replay harness, random command streams                                               | `state/`, `components/`, `utils/`, types of `commands/` and `config/`                      |
| `match/`        | `MatchDirector`, `Scoring`, `MatchTimeline` and its actions, phases                                             | `state/`, `config/`, `components/`, `entities/` (types), `utils/`, `teams/`, content types |
| `systems/`      | Per-tick logic implementing `System`. Never import another system.                                              | everything except `ai/`                                                                    |
| `ai/`           | Bot controllers: return a `Decision`, never mutate state.                                                       | `state/`, `commands/`, `config/`, `teams/`, `utils/`, content types                        |
| `Simulation.ts` | Composes everything; the only thing the client drives                                                           | everything                                                                                 |
| `simulation/`   | The parts `Simulation.ts` composes the match from; imported only by it                                          | everything                                                                                 |

Every folder may import `teams/` (it imports nothing; DEC-171), whether or not its row names it.
`match/` also uses the `Logger` port, `makeLogRecord` and `DebugConfig` of `diagnostics/`, as
`systems/` do, so `diagnostics/` never imports `match/`.
These import rules are checked in review.

## Adding code

- New system: create `src/systems/<Name>System.ts` and its test, then register it in the
  simulation's list of systems (list order is execution order).
- New component: create `src/components/<Name>.ts` and its test.
- Each class gets its own file, with types and constants in `<ClassName>.types.ts` /
  `<ClassName>.constants.ts` (see `CONTRIBUTING.md` §3.1).
- New tuning value: add it to a file in `content/` with a `// TUNE:` comment if provisional.
- Inheritance: at most 3 levels below `Entity`. Prefer adding a component.

## Tests

- Each test sits next to its source file: `src/systems/MovementSystem.ts` +
  `src/systems/MovementSystem.test.ts`. Test files are excluded from the published types.
- `src/index.test.ts` pins the public API surface (the runtime exports of `src/index.ts`);
  update it in the same change whenever an export is added or removed.
- Coverage thresholds (85% lines/branches/functions/statements) live in `vitest.config.ts` and
  only go up.
