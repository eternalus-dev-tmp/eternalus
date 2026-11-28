import { AirborneView } from './AirborneView';
import type { EntityView } from './EntityView.types';
import { CapturePointView } from './CapturePointView';
import { CathedralGemView } from './CathedralGemView';
import { DefaultEntityView } from './DefaultEntityView';
import { LegendView } from './LegendView';
import { MobView } from './MobView';
import { MinionView } from './MinionView';
import { SovereignView } from './SovereignView';
import { StructureView } from './StructureView';
import { ViewRegistry } from './ViewRegistry';

/**
 * The registry with every shipped entity view (02 §4: `default<Registry>.ts` exporting
 * `createDefault<Registry>()`). The one place a view is registered.
 *
 * @param onUnknownKind - Told once per kind drawn with the default view.
 * @param legend - The Legend family's view (the match passes its sprite view from
 *   `LegendSprites`); the ordinary `LegendView` when left out.
 * @param sovereign - The King's view (the match passes one that hides him behind a roof); the
 *   ordinary `SovereignView` when left out.
 */
export const createDefaultViewRegistry = (
  onUnknownKind?: (kind: string) => void,
  legend?: EntityView,
  sovereign?: EntityView,
): ViewRegistry => {
  const registry = new ViewRegistry(new DefaultEntityView(), onUnknownKind);
  registry.registerFamily('legend', new AirborneView(legend ?? new LegendView()));
  registry.registerFamily('sovereign', sovereign ?? new SovereignView());
  registry.registerFamily('mob', new MobView());
  registry.registerKind('light-mob', new MinionView('light'));
  registry.registerKind('medium-mob', new MinionView('medium'));
  registry.registerKind('heavy-mob', new MinionView('heavy'));
  registry.registerFamily('structure', new StructureView());
  registry.registerKind('capture-point', new CapturePointView());
  registry.registerKind('cathedral-gem', new CathedralGemView());
  return registry;
};
