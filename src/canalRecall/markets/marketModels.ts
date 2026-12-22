/** Every market part's mesh by id: the stall kit's own and the ones built in their own modules. Pure. */
import { hallenGateModel } from './hallenEntrance.js';
import { poffertjesModel } from './poffertjesStand.js';
import { KIT_MODELS, Soup, type MarketMesh, type MarketPartId } from './stallKit.js';
import { hallenSignModel, signSkirtModel, signTopModel } from './stallSigns.js';

export const MARKET_MODELS: Readonly<Record<MarketPartId, () => MarketMesh>> = {
  ...KIT_MODELS,
  // Close up only (stallGoodsNear.ts NEAR_MODELS).
  'stall-dress': () => new Soup().done('stall-dress'),
  'sign-top': signTopModel, 'sign-skirt': signSkirtModel, poffertjes: poffertjesModel, 'hallen-gate': hallenGateModel, 'hallen-sign': hallenSignModel,
};
