// A click on a shopfront opens the shop's card.
//
// The notice it opens is an ordinary LandmarkNotice with a `shop`, so everything that manages the one bottom card
// (hold, close, highlight, a question opening) works on it unchanged; only the drawing differs: the overlay's
// ShopCard, because its links must be links. Which shop a click means is decided in shopDirectory/pick.ts, what the
// card says in shopDirectory/card.ts.
import { articleCard } from '../buildingArticles';
import { describeBuilding, saysNothingKnown } from '../buildingCard';
import { factsIdOf } from '../engine/labelPand';
import { shopCardModel, type ShopCardModel } from '../shopDirectory/card';
import { inDutch } from '../shopDirectory/dutch';
import type { ShopEntry } from '../shopDirectory/format';
import { FRONT_HEIGHT_M, SHOP_FLOOR_M, frontWall, shopAt, shopForLabel, wholeFront } from '../shopDirectory/pick';
import { language } from '../../i18n/index.ts';
import { cardWithheldNames, screenCardText, textSpoils } from './cardSpoilers';
import type { NoticeSource } from './driveByTrigger';
import type { LandmarkHost } from './host';
import type { NoticeHold } from './landmarkNotice';
import { manualPoiBuildingIds } from './manualPoiCatalog';
import { canShowTeachingCard } from './teachingSurface';
import type { BuildingHit, LandmarkNotice } from './worldTypes';

/** The overlay card's place on screen, CSS px. */
export interface ShopCardBox { left: number; bottom: number; width: number; maxHeight: number }
const CARD_W = 480, REFRESH_MS = 1000;

export interface GameShopRuntime extends LandmarkHost {
  _overlay?: import('../overlay/mount.ts').CanalOverlayHandle;
  _showLandmarkNotice(notice: LandmarkNotice, hold: NoticeHold, source?: NoticeSource): void;
  _mapLabelNames?: Set<string>;
  _isPlaceKnown?(name: string, x: number, y: number): boolean;
  _shopAsk?: object | null;
  _shopCardKey?: string;
  _shopCardAt?: number;
}

export class GameShopRuntime {
  /** Opens the card of the shop under a click. False when there is none, or its tile is still to come: the card then opens when it lands. */
  _openShopUnder(building: BuildingHit | null): boolean {
    const ask = this._shopAsk = {}, tiles = this._shopTiles;
    const at = building?.poi ? building.lngLat : building?.surface?.lngLat;
    if (!tiles || !building || !at || (!building.poi && !(building.surface!.heightM <= SHOP_FLOOR_M))) return false;
    const find = (): ShopEntry | null => {
      const shops = tiles.near(at[0], at[1]);
      if (!shops) return null;
      if (!building.poi) return shopAt(shops, { at, heightM: building.surface!.heightM, from: building.surface!.from, buildingId: building.id });
      const row = this._clickPoiInfo?.named?.(building.name || '', building.lngLat);
      return shopForLabel(shops, { name: building.name || '', at, osm: row?.[0] });
    };
    if (tiles.near(at[0], at[1])) {
      const shop = find();
      if (shop) this._showShop(shop, building);
      return !!shop;
    }
    const wait = Promise.resolve().then(() => {
      // What this same click opened meanwhile (the building's card, or nothing); a later click or a closed card wins.
      const open = this._landmarkNotice?.id;
      return tiles.ensure(at[0], at[1]).then(() => {
        if (this._shopAsk !== ask || this._landmarkNotice?.id !== open || this.quizPromptName || this._utilityOpen) return;
        const shop = find();
        if (shop) this._showShop(shop, building);
      });
    });
    void wait;
    return false;
  }

  _showShop(entry: ShopEntry, building: BuildingHit | null): void {
    const pand = building?.poi ? building.pand : building, footprint = pand?.footprint;
    const wall = wholeFront(this._shopTiles?.near(entry.at[0], entry.at[1]) ?? [], entry) ?? frontWall(entry, building?.surface?.lngLat ?? entry.at, footprint as BuildingHit['footprint']);
    const notice: LandmarkNotice = {
      id: `shop:${entry.key}`, name: entry.name, type: 'shop', lngLat: entry.at,
      wikipediaUrl: entry.wikipedia ?? '', sourceUrl: entry.website ?? '',
      shop: { entry, building },
      ...(wall ? { front: { wall, heightM: FRONT_HEIGHT_M } } : { featureTarget: (pand?.featureTarget as BuildingHit['featureTarget']) ?? null }),
    };
    this.quizFeedback = '';
    if (this._prompt) this._prompt.style.display = 'none';
    this._showLandmarkNotice(notice, { kind: 'sticky' }, 'click');
    this.vectorMap.setActiveLandmark(notice);
    this._shopCardAt = 0;
    const id = pand?.id;
    if (id != null) void this._buildingFacts?.ensureAt?.(entry.at[0], entry.at[1])?.then(() => { this._shopCardAt = 0; });
  }

  /**
   * Whether the card may say where the shop is, by the map labels' own rule: on a ride with questions only a street
   * the player has been told or knows here is named. Free Ride asks nothing.
   */
  _shopHeld(entry: ShopEntry, withheld: readonly string[]): ShopCardModel['held'] {
    return this._streetHeld(entry.address.replace(/\s+\d.*$/, ''), entry.at, withheld);
  }

  _streetHeld(street: string, lngLat: readonly [number, number], withheld: readonly string[]): ShopCardModel['held'] {
    if ((this as { _delivery?: unknown })._delivery) return 'delivery';
    if (this.freeRide) return '';
    const at = (this.osmLoader as { latLngToWorld?(lat: number, lng: number): { x: number; y: number } } | undefined)?.latLngToWorld?.(lngLat[1], lngLat[0]);
    if (!street || textSpoils(street, withheld)) return 'street';
    const onPlaque = (this as { _lastPlaqueName?: string })._lastPlaqueName === street;
    return onPlaque || this._mapLabelNames?.has(street) || (at && this._isPlaceKnown?.(street, at.x, at.y)) ? '' : 'street';
  }

  /** Opens a shop's card by its directory key (shops/index.json), e.g. on arriving at a searched shop. False when it is not there. */
  async _openShopByKey(key: string, lng: number, lat: number): Promise<boolean> {
    const ask = this._shopAsk = {};
    await this._shopTiles?.ensure(lng, lat);
    const found = this._shopTiles?.near(lng, lat)?.find(s => s.shop.key === key);
    if (!found || this._shopAsk !== ask || this.quizPromptName || this._utilityOpen) return false;
    this._showShop(found.shop, { id: `NL.IMBAG.Pand.${found.pand}`, lngLat: found.shop.at, featureTarget: null });
    return true;
  }

  /** The building's own story, for the card's second part; null when nothing is known. */
  _shopBuildingStory(building: BuildingHit | null): { text: string; href: string } | null {
    const pand = building?.poi ? building.pand : building;
    if (!pand || pand.id == null) return null;
    const id = String(pand.id), mark = this.landmarks.find(l => l.id === id || l.id === (building as BuildingHit).landmarkId || manualPoiBuildingIds(l.id, l.buildingIds ?? []).includes(id));
    const facts = describeBuilding(this._buildingFacts?.lookup(factsIdOf(building!)) ?? null);
    const own = saysNothingKnown(facts.detail) ? '' : facts.detail;
    if (mark?.detail) return { text: `${mark.name}. ${mark.detail}`, href: mark.wikipediaUrl || '' };
    const article = this._buildingFacts?.article?.(pand.id);
    if (article) {
      const card = articleCard(article, facts);
      return { text: `${card.name}. ${card.detail}`, href: article.u };
    }
    return own ? { text: own, href: '' } : null;
  }

  /** Puts the open shop's card on the overlay, or takes it down. Called every frame; does work only when something may have changed. */
  _syncShopCard(): void {
    const store = this._overlay?.store;
    if (!store?.setShop) return;
    const notice = this._landmarkNotice, shop = notice?.shop;
    if (!shop || !canShowTeachingCard(this._teachingGate())) {
      if (this._shopCardKey) { this._shopCardKey = ''; store.setShop(null); }
      return;
    }
    const now = performance.now();
    if (this._shopCardKey && this._shopCardAt && now - this._shopCardAt < REFRESH_MS) return;
    this._shopCardAt = now;
    const withheld = cardWithheldNames(this);
    const model: ShopCardModel = shopCardModel(language() === 'nl' ? inDutch(shop.entry) : shop.entry, {
      now: new Date(), compact: this.viewport?.mode === 'compact',
      held: this._shopHeld(shop.entry, withheld),
      mask: text => screenCardText({ name: text }, withheld).name ?? '',
      building: this._shopBuildingStory(shop.building),
    });
    const box = this._shopCardBox();
    const key = JSON.stringify([model, box]);
    if (key === this._shopCardKey) return;
    this._shopCardKey = key;
    store.setShop({ model, box });
  }

  /** The bottom card's slot (hudLayout), in CSS px. */
  _shopCardBox(): ShopCardBox {
    const ui = window.CanalRecallUi, compact = this.viewport?.mode === 'compact', wantedWidth = ui.landmarkCardWidth(this.viewport, CARD_W);
    const { landmark } = ui.hudLayout({ viewport: this.viewport, tripWidth: 180, landmarkWidth: wantedWidth, landmarkHeight: compact ? 2000 : 220,
      neighborhoodVisible: !!this.currentNeighborhood, touchHintVisible: false });
    const rect = this.canvas.getBoundingClientRect(), k = rect.width / (this.viewport?.width || rect.width);
    return {
      left: Math.round(rect.left + landmark.x * k), width: Math.round(landmark.width * k),
      bottom: Math.round(window.innerHeight - (rect.top + (landmark.y + landmark.height) * k)),
      maxHeight: Math.round(compact ? landmark.height * k : rect.height * 0.6),
    };
  }
}

export function installShops(target: { prototype: object }): void {
  for (const name of Object.getOwnPropertyNames(GameShopRuntime.prototype)) {
    if (name !== 'constructor') Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameShopRuntime.prototype, name)!);
  }
}
