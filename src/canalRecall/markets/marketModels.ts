/** Every market part's mesh by id: the stall kit's own and the ones built in their own modules. Pure. */
import { hallenGateModel } from './hallenEntrance.js';
import { poffertjesModel } from './poffertjesStand.js';
import {
  booksModel, booksNear, fleaModel, fleaNear, plantsModel, plantsNear, railsModel, railsNear, snacksModel, snacksNear, wagonModel,
} from './squareGoods.js';
import { boltsNear, cheeseNear, dressNear, fabricNear, fishNear, flowersNear, generalNear, produceNear, rackNear } from './stallGoodsNear.js';
import { KIT_MODELS, Soup, type MarketMesh, type MarketPartId } from './stallKit.js';
import { hallenSignModel, signSkirtModel, signTopModel } from './stallSigns.js';
import { shedBooksModel, shedClothesModel, shedModel } from './waterlooSheds.js';

export const MARKET_MODELS: Readonly<Record<MarketPartId, () => MarketMesh>> = {
  ...KIT_MODELS,
  wagon: wagonModel, 'goods-flea': fleaModel, 'goods-rails': railsModel, 'goods-books': booksModel, 'goods-plants': plantsModel, 'goods-snacks': snacksModel,
  // Close up only (NEAR_MODELS).
  'stall-dress': () => new Soup().done('stall-dress'),
  'sign-top': signTopModel, 'sign-skirt': signSkirtModel, poffertjes: poffertjesModel, 'hallen-gate': hallenGateModel, 'hallen-sign': hallenSignModel,
  shed: shedModel, 'shed-clothes': shedClothesModel, 'shed-books': shedBooksModel,
};

/** Detail that replaces (or, for `stall-dress`, joins) a part on the stalls near the rider. */
export const NEAR_MODELS: Readonly<Partial<Record<MarketPartId, () => MarketMesh>>> = {
  'goods-produce': produceNear, 'goods-cheese': cheeseNear, 'goods-flowers': flowersNear, 'goods-fish': fishNear, 'goods-fabric': fabricNear,
  'goods-rack': rackNear, 'goods-bolts': boltsNear, 'goods-general': generalNear, 'stall-dress': dressNear,
  'goods-flea': fleaNear, 'goods-rails': railsNear, 'goods-books': booksNear, 'goods-plants': plantsNear, 'goods-snacks': snacksNear,
};
/** Triangle cap of one close-up part; a few dozen stalls draw them at once (marketLayer.ts NEAR_M). */
export const NEAR_TRI_CAP = 5000;
