/** Every market part's mesh by id: the stall kit's own and the ones built in their own modules. Pure. */
import { hallenGateModel } from './hallenEntrance.js';
import { poffertjesModel } from './poffertjesStand.js';
import {
  booksModel, booksNear, fleaModel, fleaNear, plantsModel, plantsNear, railsModel, railsNear, snacksModel, snacksNear, wagonModel,
} from './squareGoods.js';
import { boltsNear, cheeseNear, dressNear, fabricNear, fishNear, flowersNear, generalNear, produceNear, rackNear } from './stallGoodsNear.js';
import { GOODS_KINDS, KIT_MODELS, Soup, goodsPart, type GoodsKind, type MarketMesh, type MarketPartId } from './stallKit.js';
import { hallenSignModel, signSkirtModel, signTopModel } from './stallSigns.js';
import {
  boltsLinen, booksFlat, chalkBoard, cheeseWall, dressLook, fabricDenim, fabricShirts, fishBoxes, fleaChina, flowersCrates, generalHousehold, generalToys,
  plantsHerbs, produceBowls, produceFarm, rackCoats, rackDresses, railsSurplus, snacksFries, tentModel, trailerModel,
} from './stallLooks.js';
import { churrosStand, friedFish, souvenirs } from './officialLooks.js';
import * as trade from './tradeGoods.js';
import { shedBooksModel, shedClothesModel, shedModel } from './waterlooSheds.js';

export const MARKET_MODELS: Readonly<Record<MarketPartId, () => MarketMesh>> = {
  ...KIT_MODELS,
  wagon: wagonModel, 'goods-flea': fleaModel, 'goods-rails': railsModel, 'goods-books': booksModel, 'goods-plants': plantsModel, 'goods-snacks': snacksModel,
  // Close up only (NEAR_MODELS).
  'stall-dress': () => new Soup().done('stall-dress'),
  'sign-top': signTopModel, 'sign-skirt': signSkirtModel, poffertjes: poffertjesModel, 'hallen-gate': hallenGateModel, 'hallen-sign': hallenSignModel,
  shed: shedModel, 'shed-clothes': shedClothesModel, 'shed-books': shedBooksModel,
  'goods-bread': trade.breadModel, 'goods-nuts': trade.nutsModel, 'goods-olives': trade.olivesModel, 'goods-waffles': trade.wafflesModel, 'goods-juice': trade.juiceModel, 'goods-spices': trade.spicesModel, 'goods-care': trade.careModel, 'goods-socks': trade.socksModel, 'goods-phones': trade.phonesModel, 'goods-sausage': trade.sausageModel, 'goods-hotfood': trade.hotfoodModel, 'goods-wool': trade.woolModel, 'goods-bags': trade.bagsModel, 'goods-jewels': trade.jewelsModel, 'goods-coffee': trade.coffeeModel,
  trailer: trailerModel, 'roof-tent': tentModel, 'chalk-board': () => new Soup().done('chalk-board'),
};

/**
 * Detail that replaces (or, for `stall-dress` and `chalk-board`, joins) a part on the stalls near the rider: one model per
 * look, picked by the instance's `look`. The far model is the same for all looks of a part.
 */
export const NEAR_LOOKS: Readonly<Partial<Record<MarketPartId, readonly (() => MarketMesh)[]>>> = {
  'goods-produce': [produceNear, produceBowls, produceFarm], 'goods-cheese': [cheeseNear, cheeseWall], 'goods-flowers': [flowersNear, flowersCrates],
  'goods-fish': [fishNear, fishBoxes, friedFish], 'goods-fabric': [fabricNear, fabricDenim, fabricShirts], 'goods-rack': [rackNear, rackDresses, rackCoats],
  'goods-bolts': [boltsNear, boltsLinen], 'goods-general': [generalNear, generalHousehold, generalToys, souvenirs],
  'goods-flea': [fleaNear, fleaChina], 'goods-rails': [railsNear, railsSurplus], 'goods-books': [booksNear, booksFlat], 'goods-plants': [plantsNear, plantsHerbs], 'goods-snacks': [snacksNear, snacksFries],
  'goods-bread': [trade.breadNear], 'goods-nuts': [trade.nutsNear], 'goods-olives': [trade.olivesNear], 'goods-waffles': [trade.wafflesNear, churrosStand], 'goods-juice': [trade.juiceNear], 'goods-spices': [trade.spicesNear], 'goods-care': [trade.careNear], 'goods-socks': [trade.socksNear], 'goods-phones': [trade.phonesNear], 'goods-sausage': [trade.sausageNear], 'goods-hotfood': [trade.hotfoodNear], 'goods-wool': [trade.woolNear], 'goods-bags': [trade.bagsNear], 'goods-jewels': [trade.jewelsNear], 'goods-coffee': [trade.coffeeNear],
  'stall-dress': [0, 1, 2, 3].map(k => () => dressLook(k)),
  'chalk-board': [() => chalkBoard(1, 0), () => chalkBoard(-1, 1), () => chalkBoard(1, 2)],
};
/** How many looks each trade has. */
export const LOOKS = Object.fromEntries(GOODS_KINDS.map(k => [k, NEAR_LOOKS[goodsPart(k)]!.length])) as Readonly<Record<GoodsKind, number>>;
/** The looks a market picks from by chance; the rest only stand where the city's decision names them (pitchPlan.ts). */
export const CHANCE_LOOKS: Readonly<Record<GoodsKind, number>> = { ...LOOKS, fish: 2, general: 3, waffles: 1 };
/** Triangle cap of one close-up part; a few dozen stalls draw them at once (marketLayer.ts NEAR_M). */
export const NEAR_TRI_CAP = 5000;
