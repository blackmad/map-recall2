// Landmarks, neighborhood postcards and the encyclopedia cards.
//
// This file is the browser-facing half of the subsystem: clicks, timers,
// fetches, images and canvas. Everything that decides *what* the player is
// told lives in `landmarkData.ts`, where it is tested without a canvas. Keep
// that split — a rule about which buildings are nameable belongs there, not in
// a method that also measures a card.
//
// Methods are copied onto `Game.prototype` by `game.js`, so `this` is the Game
// instance. The interface merged into the class below is what types it.

import { rideHudOn } from './rideHud';
import { PLACE_PICTURES, pictureStyle, PlacePictures } from './placePictures';
import { noticeOpacity, noticePlace, withoutPronunciation, type NoticeCardModel } from './noticeCard';
import { noteCardShown, sharedLedger } from './labelDrawLedger';
import { cardTitleSpoils, cardWithheldNames, screenCardText, type CardSpoilerSource } from './cardSpoilers';
import {
  buildBridges,
  type WaterLineFeature,
  buildLandmarks,
  buildNeighborhoods,
  isWorthACard,
  neighborhoodAt,
} from './landmarkData';
import type { RoadSegment } from './collaborators';
import { ClickPoiIndex, osmUrl, poiChipLabel, type ClickPoiFile } from '../clickPoiInfo';
import { artHasSubstance, hasCardSubstance } from '../poiCardPolicy';
import type { ClickPoiRow } from '../clickPoiInfo';
import type {
  BoundaryFeature,
  BridgeCrossingIndex,
  BridgeFeature,
  LandmarkFeature,
  LatLng,
  NeighborhoodEnrichment,
  StreetKnowledgeEntry,
} from './extracts';
import {
  advanceNotice,
  DEFAULT_NOTICE_CONFIG,
  openNotice,
  LEAVE_METRES,
  type NoticeHold,
} from './landmarkNotice';
import {
  buildFactIndex,
  commitShownFact,
  factCardText,
  keepDutchLede,
  type FactIndex,
  loadRotationState,
} from '../facts/factStore';
import { factText, type FactsFile } from '../facts/factTypes';
import type { ToldSentence } from '../facts/factRotation';
import type { LandmarkHost } from './host';
import type { BuildingHit, Landmark, LandmarkNotice, Neighborhood, WorldPoint } from './worldTypes';
import { factsIdOf } from '../engine/labelPand';
import { isBuildingLandmark } from './landmarkKind';
import { beyondOrigin, buildRouteKnowledgeIndex, originTurn, routeCardId, routeKnowledgeFor, shouldOfferStreetKnowledge, streetCardLedByStory, streetCardText, streetCardWithRotatedFact, type StreetNameOrigin } from './routeKnowledge';
import { streetStoryLine } from './streetStory';
import { mayOpenTriviaCard, slimTriviaCard } from './freeRideTrivia';
import { canShowMiniMap, canShowPostcard, canShowTeachingCard } from './teachingSurface';
import { drawPassportStamp } from './freeRideCollectionDraw';
import { isTransit } from './modes';
import { describeBuilding, saysNothingKnown } from '../buildingCard';
import { BuildingFactStore } from '../buildingFacts';
import { articleCard, type BuildingArticle } from '../buildingArticles';
import { moreOfFact, rideMoreLoader, type RideMore } from '../facts/rideMore';
import { originsOfRideNames, rideFactsName, rideNamesName, type RideLanguage, type RideNames } from '../facts/rideText';
import { factIdForArticle, withArticleFacts, withOwnDescription } from '../facts/articleFacts';
import { StreetArtIndex, streetArtCard, streetArtKindPhrase, type StreetArtFile } from '../streetArt';
import { manualPoiBuildingIds, mergeManualPoiFeatures } from './manualPoiCatalog';
import { withDisplayNames } from './placeNames';
import { plaqueBuurtAt } from './placeBuurt';
import type { BridgeRegisterFile } from '../bridgeRegister';
import { cardCollapsed, foldedCardLine, FOLDED_BODY_LINES } from './teachingPacer';
import { drawCardAction } from '../noticeCards';
import { loadEntryCounts, postcardForLull, postcardOnEntry, recordEntry } from './postcardPacing';
import { footprintFromGeoJson } from './landmarkFrontage';
import { landmarkApproachAlong } from './driveByTrigger';
import { BUILDING_SIGHT_M, SightWatch, type SightView } from './landmarkSight';
import { DRIVE_BY_RADIUS, driveByGapElapsed, mayReplaceNotice, pathAhead, pickDriveBy, type NoticeSource, type Rider } from './driveByTrigger';
import { language, subscribe, t as tr } from '../../i18n/index.ts';
import { localisedPlaces, placeName } from './landmarkNamesNl.ts';
import { kindLabel } from '../cardKindLabel.ts';
import { GameLandmarkQuestionRuntime, installLandmarkQuestion } from './landmarkQuestionRuntime';
import { GameShopRuntime, installShops } from './shopRuntime';
import { ShopTiles } from '../shopDirectory/tiles';
import {
  buildCorridorStreetIndex,
  distanceToPath,
  type CorridorStreetFeature,
} from '../transit/corridorStreets';

/** Seconds a clicked card stays up. A drive-by card is held by proximity
 *  instead — see `landmarkNotice.ts`. */

async function readJson<T>(response: Response, fallback: T): Promise<T> {
  if (!response.ok) return fallback;
  try {
    return (await response.json()) as T;
  } catch {
    // Vite/Express history fallbacks can answer a missing optional JSON file
    // with index.html and HTTP 200. Optional enrichment must never take the
    // required landmark and boundary data down with it.
    return fallback;
  }
}

export interface GameLandmarkRuntime extends LandmarkHost, GameLandmarkQuestionRuntime, GameShopRuntime {}

/** Whether a card may open by itself: not when all that is known is a plain record (`interest` 1), kept for a tap. */
function worthOpening(id: string, facts: FactIndex | null | undefined): boolean {
  const known = facts?.get(id)?.facts;
  return !known?.length || known.some(fact => ((fact as { interest?: number }).interest ?? 2) >= 2);
}

/** Walking the sightlines of a few landmarks is cheap, not free. */
const SIGHT_EVERY_SECONDS = 0.2;

/** Files the ride start waits for, in the order `_loadLandmarks` reads them. */
export const START_EXTRACTS = [
  'landmarks.json', 'boundaries.json', 'neighborhoods-enriched.json',
  'bridges.json', 'bridge-crossings.json', 'streets.json', 'water.json',
] as const;

/** The game's state while its loading screen is up (`GameState.LOADING`). */
const LOADING_STATE = 2;
/** A card asked for before its text arrived still opens within this time; later the moment has passed. */
const WAITING_CARD_MS = 8000;

/** Resolves once the loading screen has made way for the first view. */
async function rideBegun(loading: () => boolean): Promise<void> {
  while (loading()) await new Promise(resolve => setTimeout(resolve, 200));
}

/** The mapped row a tapped POI label stands for, from its text and point. */
function safeLabelRow(host: { _clickPoiInfo?: ClickPoiIndex | null }, name: string, building: BuildingHit): ClickPoiRow | null {
  return name ? host._clickPoiInfo?.named?.(name, building.lngLat) ?? null : null;
}

export class GameLandmarkRuntime {
  // ---- Clicking a building ----

  _inspectBuildingAt(clientX: number, clientY: number): void {
    if (!this.player || this.quizPromptName || this._utilityOpen) return;
    const rect = this.canvas.getBoundingClientRect();
    const building = this.vectorMap.inspectBuilding(clientX - rect.left, clientY - rect.top, rect);

    // A shopfront answers with its business; the floors above it, with the building.
    if (this._openShopUnder?.(building)) return;

    // Exact mesh/label identity wins. Screen proximity to a ground centroid
    // cannot identify a facade under a pitched camera.
    let nearest: LandmarkNotice | null = building?.landmarkId
      ? this.landmarks.find(landmark => landmark.id === building.landmarkId) ?? null
      : null;
    const owner = building && building.id != null
      ? this.landmarks.find(landmark => manualPoiBuildingIds(landmark.id, landmark.buildingIds ?? []).includes(String(building.id)))
      : undefined;
    if (owner && !nearest) nearest = owner;
    if (!nearest || !isWorthACard(nearest)) {
      if (building) nearest = this._cardForClickedBuilding(building);
    }
    // Nothing built under the pointer: a statue, mural or memorial standing
    // on the ground here (streetArt.ts) answers the click instead.
    if (!nearest || !isWorthACard(nearest)) {
      const art = this._streetArtAt(clientX - rect.left, clientY - rect.top, rect);
      if (art) nearest = art;
    }
    if (!nearest || !isWorthACard(nearest)) {
      this.vectorMap.setActiveLandmark(null);
      this._landmarkNotice = null;
      // Respect the deliberate deselection before offering another automatic
      // nearby card. Otherwise the next frame highlights an unrelated POI.
      this._lastDriveByAt = this.raceTime;
      return;
    }
    // An explicit request for information replaces lingering mission/answer
    // feedback. Otherwise the teaching mutex hides the card while the new
    // yellow highlight appears, leaving a selection with no visible content.
    this.quizFeedback = '';
    if (this._prompt) this._prompt.style.display = 'none';
    this._showLandmarkNotice(nearest, { kind: 'sticky' }, 'click');
    this.vectorMap.setActiveLandmark(nearest);
  }

  /** Open a landmark card, saying why it is up — which is what decides when it
   *  comes down.
   *
   *  Both ways a card can open — clicking a building and driving past one —
   *  come through here, which is why the fact rotation is applied at this seam
   *  rather than at either caller. It is also the first moment the card is
   *  certain to be shown, and a fact must not be spent on a card that never
   *  appears: `factCardText` chooses, and `commitShownFact` is what marks the
   *  sentence as told. */
  _showLandmarkNotice(notice: LandmarkNotice, hold: NoticeHold, source: NoticeSource = 'click', streetEntry?: StreetKnowledgeEntry): void {
    if (this._landmarkNotice) this.vectorMap?.setActiveLandmark(null);
    // One bottom card: the landmark card takes the slot from a postcard.
    if (this._neighborhoodNotice) {
      this._neighborhoodNotice = null;
      this._neighborhoodNoticeTimer = 0;
    }
    this._landmarkNotice = this._withRotatedFact(notice, streetEntry);
    this._landmarkNoticeHold = hold.kind === 'sticky' && source !== 'arrival' && this.player
      ? { ...hold, leave: { from: { x: this.player.x, y: this.player.y }, radius: LEAVE_METRES * PIXELS_PER_METER } } : hold;
    this._landmarkNoticeSource = source;
    this._landmarkNoticeState = openNotice();
    if (source !== 'arrival') this._lastTriviaAt = this.raceTime;
    // A card that names a landmark keeps it out of the landmark question for a minute (#281).
    // Tapped, it is the rider who asks: a question that was coming about it is dropped, and its card says the name.
    if ((source === 'drive-by' || source === 'click') && notice.name) noteCardShown(sharedLedger(window as never), notice.name, performance.now());
    if (source === 'click') this._releaseLandmarkApproach();
    // A deliberate request must be readable immediately, even when slow
    // rendering advances the capped simulation clock only a little per frame.
    // Automatic cards retain their normal fade-in.
    if (source === 'click') this._landmarkNoticeState.elapsed = DEFAULT_NOTICE_CONFIG.fadeSeconds;
    this._landmarkNoticeAlpha = source === 'click' ? 1 : 0;
    // Street/water encyclopedia cards arrive here without a proximity prefetch,
    // so kick the image load as soon as the notice opens.
    this._ensureLandmarkImage(this._landmarkNotice);
  }

  /**
   * Replace the card's lede with the next fact in this feature's rotation,
   * keeping a same-article opening sentence ahead of the trivia so the
   * punchline stays in context.
   *
   * Returns the card unchanged when the feature has no generated facts, which
   * is the normal case until a batch has been reviewed and published — the
   * Wikipedia lede is the fallback, not an error.
   */
  _withRotatedFact(notice: LandmarkNotice, streetEntry?: StreetKnowledgeEntry): LandmarkNotice {
    if (!this._facts || !this._facts.size) return notice;
    // Prefer the catalog opening; fall back to the encyclopedia lede already
    // on this notice before rotation overwrites `detail`.
    const articleFacts = streetEntry ? '' : this._articleFactId(notice);
    const chosen = factCardText(
      articleFacts || notice.id,
      this._facts,
      this._factRotation,
      notice.detail || notice.longDetail,
    );
    if (!chosen) return notice;
    // The Dutch game keeps a Dutch lede over a fact with no Dutch text (#307).
    if (!streetEntry && keepDutchLede(chosen.choice.fact, notice.extractLang)) return notice;
    // A street's name origin takes its turn among the stories; on that turn no story is spent.
    const origin = streetEntry ? originTurn(notice.id, streetEntry, this._factRotation, chosen.choice) : null;
    this._commitFact(origin ?? chosen.choice);
    // Which story the card tells, for its longer version behind More; a name's origin has none.
    const toldFact = origin ? undefined : { featureId: articleFacts || notice.id, text: chosen.choice.fact.text };
    if (articleFacts) return { ...withArticleFacts(notice, chosen.text), toldFact, extractLang: chosen.choice.fact.textNl ? language() : 'en' };
    // The description is English, so the Dutch game shows the facts alone.
    if (!streetEntry && this._facts.get(notice.id)?.ownDescription) {
      return { ...notice, toldFact, ...(language() === 'en' ? withOwnDescription(chosen.text, notice.longDetail || notice.detail) : chosen.text) };
    }
    if (!streetEntry) return { ...notice, toldFact, ...chosen.text };
    return { ...notice, toldFact, ...(origin || !streetEntry.nameOrigin
      ? streetCardWithRotatedFact(streetEntry, chosen.text) : streetCardLedByStory(streetEntry, factText(chosen.choice.fact), chosen.text)) };
  }

  /** A clicked building is known by its register number; its facts, by the article they were read from. */
  _articleFactId(notice: LandmarkNotice): string {
    return this._facts && !this._facts.has(notice.id) && notice.id.startsWith('clicked-')
      ? factIdForArticle(this._facts, notice.wikipediaUrl) : '';
  }

  /** The stories have arrived: a card that opened before them gets its own now. */
  _tellWaitingCard(): void {
    const waiting = this._waitingKnowledge;
    this._waitingKnowledge = null;
    const open = this._landmarkNotice;
    if (waiting && performance.now() - waiting.at < WAITING_CARD_MS && !this.quizPromptName && (!open || open.id === waiting.id)) {
      this._seenStreetKnowledge?.delete(waiting.id);
      this._showStreetKnowledge(waiting.name, waiting.type, true, waiting.originTold);
    } else if (open && !open.shop && !open.factKind && this._landmarkNoticeSource !== 'street') {
      const told = this._withRotatedFact(open);
      if (told !== open) this._landmarkNotice = told;
    }
  }

  _commitFact(choice: ToldSentence): void {
    this._factRotation = commitShownFact(
      typeof localStorage === 'undefined' ? null : localStorage,
      this._factRotation,
      choice,
    );
  }

  _clearLandmarkNotice(): void {
    // The yellow building belongs to the card: closing the card any way at
    // all (a question opening, a new route) takes the highlight down with it.
    // Only the fade-out path cleared it, so a building stayed yellow with no
    // card on screen (user report 2026-09-29).
    if (this._landmarkNotice) this.vectorMap?.setActiveLandmark(null);
    this._landmarkNotice = null;
    this._landmarkNoticeState = openNotice();
    this._landmarkNoticeAlpha = 0;
    this._landmarkCardBounds = null;
    this._landmarkCloseBounds = null;
    this._syncShopCard?.();
  }

  /** The piece of street art under a ground click, as a card; null when none is near. */
  _streetArtAt(cssX: number, cssY: number, rect: DOMRect): LandmarkNotice | null {
    const index = this._streetArt;
    const loader = this.osmLoader;
    if (!index?.size || loader._lastCenterLat == null || loader._lastCenterLng == null) return null;
    const world = this.vectorMap.screenToWorld?.(cssX, cssY, rect, loader);
    if (!world) return null;
    // Inverse of the route projection (`toWorld` in _loadLandmarks).
    const centerLat = loader._lastCenterLat, centerLng = loader._lastCenterLng;
    const lng = (world.x - loader._lastOffsetX) / (111320 * Math.cos(centerLat * Math.PI / 180) * PIXELS_PER_METER) + centerLng;
    const lat = centerLat - (world.y - loader._lastOffsetY) / (111320 * PIXELS_PER_METER);
    const point = index.nearest(lng, lat);
    if (!point) return null;
    const spoils = (this.vectorMap as { _spoils?: (name: string) => boolean })._spoils;
    return streetArtCard(point, !!spoils?.call(this.vectorMap, point.name));
  }

  /** Exact researched owner first, then mapped places inside the actual plan. */
  _cardForClickedBuilding(building: BuildingHit): LandmarkNotice | null {
    const buildingName = building.name || '';
    const matched = this.landmarks.find(landmark => landmark.id === String(building.id)
      || manualPoiBuildingIds(landmark.id, landmark.buildingIds ?? []).includes(String(building.id)));
    if (matched && isWorthACard(matched)) return { ...matched, featureTarget: building.featureTarget };
    // A Wikipedia article about this very building (buildingArticles.ts):
    // an apartment ring or a church no landmark or POI layer ever claimed.
    // Older facts objects (and the click-selection check's fake) carry no article index.
    const article = typeof this._buildingFacts?.article === 'function' ? this._buildingFacts.article(building.id) ?? null : null;
    const spoils = (this.vectorMap as { _spoils?: (name: string) => boolean })._spoils;
    const mapped = this._clickPoiInfo?.card(building);
    if (mapped) {
      // The article tile may still be in flight: the POI card gains the lede on arrival.
      if (!article) this._requestBuildingFacts(building);
      return article ? this._poiCardWithArticle(mapped, article) : mapped;
    }
    // Not a landmark: its address, and what the register can tell beyond a year.
    // A monument's own name can carry a quiz answer ("Pakhuis Prinsengracht");
    // screen it like every other label before it becomes a title.
    // A tapped POI label stands on a building the view resolved (engine/labelPand.ts): its facts are that
    // pand's, under the place's name (#258 follow-up).
    // A POI label that has nothing to say beyond its kind (an artwork named only
    // "Brettensuite 11/20") is not a card: street art for the same OSM id speaks
    // for it, else the tap lands on the building under the label, else nothing
    // (lane D1, user 2026-11-09 "why are so many things an artwork?").
    if (building.poi && !building.footprint) {
      const labelled = safeLabelRow(this, buildingName, building);
      if (labelled && !hasCardSubstance(labelled, this._streetArt?.byId(labelled[0]))) {
        const under = building.pand;
        if (!under) return null;
        return this._cardForClickedBuilding({ id: under.id, lngLat: building.lngLat, footprint: under.footprint as BuildingHit['footprint'],
          height: under.height, featureTarget: under.featureTarget as BuildingHit['featureTarget'] ?? null });
      }
      const art = labelled && labelled[4] === 'art' ? this._streetArt?.byId(labelled[0]) : null;
      if (art && artHasSubstance(art)) return { ...streetArtCard(art, !!spoils?.call(this.vectorMap, art.name)), featureTarget: building.featureTarget ?? null };
    }
    const pand = building.poi ? building.pand : undefined;
    let row = this._buildingFacts?.lookup(factsIdOf(building)) ?? null;
    const monument = row && row.length > 3 ? row[3] : undefined;
    if (row && monument?.n && spoils?.call(this.vectorMap, monument.n)) {
      const { n: _hidden, ...rest } = monument;
      row = [row[0], row[1], row[2], rest];
    }
    // A street-chunk pand reports its address as its name; an address names
    // a street the game may be about to ask for.
    const safeName = buildingName && spoils?.call(this.vectorMap, buildingName) ? '' : buildingName;
    // A tap on a drawn POI label (labelLayer.ts hitTest) carries the label's
    // text and point but no footprint, so `card` above cannot place it; its
    // mapped row says what the place is. The label's text titled the card
    // over "no name or date" (user shot 2026-11-08, the Sloterdijk gurdwara).
    const labelRow = safeName && building.poi && !building.footprint
      ? this._clickPoiInfo?.named?.(safeName, building.lngLat) ?? null : null;
    const labelArt = labelRow && labelRow[4] === 'art' ? this._streetArt?.byId(labelRow[0]) : null;
    const place = labelRow ? { name: labelRow[1], kind: labelArt && labelArt.k !== 'artwork' ? streetArtKindPhrase(labelArt.k) : labelRow[5], address: labelRow[6] }
      : safeName && building.poi ? { name: safeName } : null;
    const address = this._shownAddress?.(factsIdOf(building), building.lngLat) ?? '';
    const facts = describeBuilding(row, safeName, place, address);
    // Places that do not title this building (a restaurant in a slab) follow its own facts (C1, #367).
    const inside = this._clickPoiInfo?.inside?.(building, name => !!spoils?.call(this.vectorMap, name)) ?? '';
    if (inside) facts.detail = saysNothingKnown(facts.detail) ? `${inside}.` : `${facts.detail} ${inside}.`;
    // Every drawn building answers a click (user report 2026-10-10, "why does
    // this building not let me click on it?"), if only with its address.
    if (!row || !article) this._requestBuildingFacts(building);
    const id = `clicked-${building.id || building.lngLat.join('-')}`;
    // The label's building takes the highlight a tap on its walls would.
    const featureTarget = building.featureTarget ?? (pand?.featureTarget as BuildingHit['featureTarget'] | undefined) ?? null;
    if (article) {
      // The article names the building and opens the card; the register line
      // follows in the expanded panel. Its title is screened like any label.
      return {
        id, type: 'building', lngLat: building.lngLat, featureTarget: building.featureTarget,
        ...articleCard(article, facts, !!spoils?.call(this.vectorMap, article.t)),
      };
    }
    return {
      id,
      name: facts.name,
      type: labelRow ? labelRow[4] : 'building',
      ...(labelRow ? { typeLabel: poiChipLabel(labelRow) } : {}),
      detail: facts.detail,
      lngLat: building.lngLat,
      featureTarget,
      ...(labelRow ? { sourceUrl: osmUrl(labelRow[0]) } : {}),
    };
  }

  /** A building's address, unless the ride may still ask for its street (the shop card's rule). */
  _shownAddress(id: string | number | undefined, at: readonly [number, number] | undefined): string {
    const address = this._buildingFacts?.address?.(id);
    return address && at && !this._streetHeld(address.street, at, cardWithheldNames(this)) ? address.text : '';
  }

  /** A mapped venue whose building also has an article: the lede leads, the
   *  mapped places follow, and the card gains the Wikipedia link and photo. */
  _poiCardWithArticle(mapped: LandmarkNotice, article: BuildingArticle): LandmarkNotice {
    return {
      ...mapped,
      detail: article.e,
      longDetail: [article.e, mapped.longDetail || ''].filter(Boolean).join('\n\n'),
      factTexts: [article.e, ...(mapped.factTexts ?? [])],
      wikipediaUrl: article.u,
      imageUrl: mapped.imageUrl || article.i || '',
      extractLang: article.l ?? 'en',
      ...(article.q ? { wikidata: article.q } : {}),
    };
  }

  /** The card opens at once with what is known; when the clicked building's
   *  tiles were not resident yet, its address and facts fill in on arrival. */
  _requestBuildingFacts(building: BuildingHit): void {
    const store = this._buildingFacts;
    if (!store || !building.lngLat || typeof store.ensureAt !== 'function') return;
    // The plain card or the mapped place's card: either one is refreshed in place.
    const plainId = `clicked-${building.id || building.lngLat.join('-')}`;
    const cardIds = new Set([plainId, `clicked-poi-${building.id}`]);
    const stillOpen = () => !!this._landmarkNotice && cardIds.has(this._landmarkNotice.id);
    // One request per card: the refresh below rebuilds the card through
    // `_cardForClickedBuilding`, which asks again whenever the row has no
    // article, and a resident tile resolves at once — without this guard the
    // microtasks chained forever and the page hung (2026-11-01,
    // buildingFactsRequest.test.ts).
    const inFlight = this._factsInFlight ??= new Set<string>();
    if (inFlight.has(plainId)) return;
    inFlight.add(plainId);
    void store.ensureAt(building.lngLat[0], building.lngLat[1]).then(() => {
      if (!stillOpen() || (!store.lookup(factsIdOf(building)) && !store.article(building.id) && !store.address?.(factsIdOf(building)))) return;
      const plain = this._cardForClickedBuilding(building);
      const open = this._landmarkNotice;
      // A card that already tells a fact keeps it: rebuilding would swap it for the next one.
      if (!plain || !open || !cardIds.has(open.id) || open.factKind) return;
      const card = this._facts ? this._withRotatedFact(plain) : plain;
      // The article's name, lede, link and photo land with the tile too.
      const { name, detail, longDetail, factTexts, factKind, toldFact, wikipediaUrl, imageUrl, extractLang, wikidata } = card;
      this._landmarkNotice = { ...open, name, detail, longDetail, factTexts, factKind, toldFact, wikipediaUrl, imageUrl, extractLang, wikidata };
      this._ensureLandmarkImage(this._landmarkNotice);
    }).finally(() => inFlight.delete(plainId));
  }

  // ---- Encyclopedia text ----

  /** The extract carries a Wikipedia URL for 236 of its 300 landmarks, which
   *  the canvas card cannot make clickable — so it is offered on a key. */
  _openLandmarkArticle(): void {
    const notice = this._landmarkNotice;
    const source = notice?.wikipediaUrl || notice?.sourceUrl;
    if (!source) return;
    window.open(source, '_blank', 'noopener');
  }

  /**
   * Show a shipped encyclopedia card for a named street or waterway.
   *
   * Text comes only from the published extract (`streets.json` / `water.json` /
   * `street-knowledge.json`), filled offline by `enrich:amsterdam-wikipedia`
   * and made English by `enrich:english`. Missing coverage stays silent — the
   * game must not fetch Wikipedia at runtime (that path shipped Dutch ledes
   * with an NL badge).
   */
  _showStreetKnowledge(name: string, type: 'street' | 'water' | 'bridge' | 'line' = 'street', replaceOpenCard = false, originTold = false): void {
    // Transit lines/stops are not in the street/water encyclopedia extract yet.
    if (type === 'line') return;
    const key = this._normaliseCanalName(name);
    const known = routeKnowledgeFor(this.streetKnowledge, name, type,
      (value) => this._normaliseCanalName(value));
    // Asked before the names have arrived: told as soon as they do (`_tellWaitingCard`).
    if (this._rideTextReady === false) {
      this._waitingKnowledge = { name, type, id: routeCardId(known, type, key), at: performance.now(), originTold };
    }
    // The line under the sign says why it is called that (streetStory.ts): the card has the rest, or does not open.
    const entry = originTold && streetStoryLine(known)
      ? beyondOrigin(this.streetKnowledge, name, type, value => this._normaliseCanalName(value), id => !!this._facts?.has(id)) : known;
    if (!entry) return;
    const noticeId = routeCardId(entry, type, key);
    this._seenStreetKnowledge = this._seenStreetKnowledge || new Set();
    if (!shouldOfferStreetKnowledge({
      hasExtract: !!(entry.wikipediaUrl || entry.wikipediaExtract || entry.nameOrigin || entry.structureFact) || !!this._facts?.has(noticeId),
      alreadyShownThisDrive: this._seenStreetKnowledge.has(noticeId),
      quizOpen: !!this.quizPromptName,
      landmarkCardOpen: !!this._landmarkNotice,
      replaceOpenCard,
    })) return;
    this._seenStreetKnowledge.add(noticeId);
    const split = streetCardText(entry);
    this._showLandmarkNotice({
      id: noticeId,
      name: entry.name || name,
      type: type === 'bridge' ? 'bridge' : 'street',
      detail: split.detail,
      longDetail: split.longDetail,
      imageUrl: entry.wikipediaImageUrl || '',
      wikipediaUrl: entry.wikipediaUrl || '',
      extractLang: entry.wikipediaExtractLang || 'en',
    }, { kind: 'sticky' }, 'street', entry);
  }

  // ---- Loading the extract ----

  /**
   * Warm the HTTP cache with the files the ride start waits for, while the
   * player is still on the setup screen. They are the same for every ride in
   * a city and served with max-age=3600, so the start then reads them from
   * cache: "Building street network…" spent 2.7 s on a 4 Mbps link fetching
   * them (2026-10-01). Low priority, once per city, failures ignored.
   */
  _prefetchCityExtracts(this: LandmarkHost): void {
    const Prefs = window.CanalRecallPreferences;
    const cityId = this.cityId || (Prefs && Prefs.DEFAULT_CITY_ID) || 'amsterdam';
    if (this._prefetchedCityId === cityId || typeof fetch !== 'function') return;
    this._prefetchedCityId = cityId;
    const city = Prefs && Prefs.cityById ? Prefs.cityById(cityId) : { extractPath: '../data/extracts/amsterdam' };
    for (const name of START_EXTRACTS) {
      fetch(new URL(`${city.extractPath}/${name}`, window.location.href), { priority: 'low' } as RequestInit).catch(() => {});
    }
  }

  async _loadLandmarks(
    this: LandmarkHost,
    centerLat: number,
    centerLng: number,
    segments: RoadSegment[],
  ): Promise<void> {
    try {
      const Prefs = window.CanalRecallPreferences;
      const city = Prefs && Prefs.cityById
        ? Prefs.cityById(this.cityId || Prefs.DEFAULT_CITY_ID || 'amsterdam')
        : { extractPath: '../data/extracts/amsterdam' };
      const base = window.location.href;
      const url = (name: string) => new URL(`${city.extractPath}/${name}`, base);
      const factBase = new URL(`${city.extractPath}/`, base).href;
      this._placePictures = new PlacePictures(`${factBase}${PLACE_PICTURES}`);
      this._clickPoiInfo = null;
      this._streetArt = null;
      if (this._buildingFacts) this._buildingFacts.setBase(factBase);
      else this._buildingFacts = new BuildingFactStore(factBase);
      if (this._shopTiles) this._shopTiles.setBase(factBase);
      else this._shopTiles = new ShopTiles(factBase);
      // Only what the start needs is awaited (START_EXTRACTS): the places,
      // areas and bridges the first seconds use, and every street and water
      // name, which must reach the spoiler list before any label is drawn.
      const [
        landmarkResponse, boundaryResponse, neighborhoodEnrichedResponse,
        bridgeResponse, crossingResponse, streetResponse, waterResponse,
      ] = await Promise.all(START_EXTRACTS.map((name) => fetch(url(name))));
      if (!landmarkResponse.ok || !boundaryResponse.ok) throw new Error('Cached place data unavailable');

      const [rawFeatures, boundaries, neighborhoodEnriched, bridgeFeatures, crossingIndex,
        streetFeatures, waterFeatures] =
        await Promise.all([
          landmarkResponse.json() as Promise<LandmarkFeature[]>,
          boundaryResponse.json() as Promise<BoundaryFeature[]>,
          readJson<NeighborhoodEnrichment[]>(neighborhoodEnrichedResponse, []),
          readJson<BridgeFeature[]>(bridgeResponse, []),
          readJson<BridgeCrossingIndex>(crossingResponse, { bridges: {} }),
          readJson<StreetKnowledgeEntry[]>(streetResponse, []),
          readJson<StreetKnowledgeEntry[]>(waterResponse, []),
        ]);
      // One spelling per place (#284): every surface below reads the display name.
      const features = withDisplayNames(mergeManualPoiFeatures(rawFeatures, this.cityId || 'amsterdam'));
      const streetKnowledge: StreetKnowledgeEntry[] = [];

      this._facts = buildFactIndex(null);
      this._factRotation = loadRotationState(
        typeof localStorage === 'undefined' ? null : localStorage);

      const normalise = (name: string) => this._normaliseCanalName(name);
      this.streetKnowledge = buildRouteKnowledgeIndex(streetKnowledge, streetFeatures, waterFeatures, normalise, [], {}, bridgeFeatures);
      // The bridge register, encyclopedia ledes, brand dots and building links:
      // nothing in the first seconds needs them, so they merge in when they
      // arrive, unless another load has replaced this one.
      const load = this._landmarkLoad = {};
      let more: { encyclopedia: StreetKnowledgeEntry[]; bridges: NonNullable<BridgeRegisterFile['bridges']> } = { encyclopedia: [], bridges: {} };
      let origins: StreetNameOrigin[] = [];
      const joinKnowledge = () => {
        this.streetKnowledge = buildRouteKnowledgeIndex(
          more.encyclopedia, streetFeatures, waterFeatures, normalise, origins, more.bridges, bridgeFeatures);
      };
      const deferredJson = <T>(name: string) => fetch(url(name))
        .then(response => readJson<T | null>(response, null))
        .catch(() => null);
      const deferredSliceOn = (() => { try { return new URLSearchParams(window.location.search).get('deferredSlice') !== '0'; } catch { return true; } })();
      const nextTurn = () => deferredSliceOn ? new Promise<void>(resolve => setTimeout(resolve, 0)) : Promise.resolve();
      void Promise.all([
        deferredJson<BridgeRegisterFile>('bridge-register.json'),
        deferredJson<StreetKnowledgeEntry[]>('street-knowledge.json'),
        deferredJson<unknown[]>('branded-pois.json'),
        deferredJson<{ buildings?: Record<string, string[]> }>('landmark-buildings.json'),
        deferredJson<ClickPoiFile>('click-poi-info.json'),
        deferredJson<StreetArtFile>('street-art.json'),
      ]).then(async ([bridgeRegister, encyclopedia, brandedPois, landmarkBuildings, clickPoiInfo, streetArt]) => {
        // Another load replaced this one: its own merge will run.
        if (this._landmarkLoad !== load) return;
        this._clickPoiInfo = new ClickPoiIndex(clickPoiInfo);
        await nextTurn();
        if (this._landmarkLoad !== load) return;
        this._streetArt = new StreetArtIndex(streetArt);
        await nextTurn();
        if (this._landmarkLoad !== load) return;
        more = { encyclopedia: encyclopedia ?? [], bridges: bridgeRegister?.bridges ?? {} };
        joinKnowledge();
        await nextTurn();
        if (this._landmarkLoad !== load) return;
        if (brandedPois) this.vectorMap.setBrandedPois(brandedPois);
        // With the resolved file, a landmark it does not list has no building
        // (a tree, a statue) and keeps its dot; without it, the map guesses.
        // The highlight reads buildingIds when it draws, so late is fine.
        if (landmarkBuildings?.buildings && this.landmarks === landmarks) {
          for (const landmark of landmarks) landmark.buildingIds = manualPoiBuildingIds(landmark.id, [
            ...(landmark.buildingIds ?? []), ...(landmarkBuildings.buildings[landmark.id] ?? []),
          ]);
        }
      });
      // The stories and the reasons behind the names wait until the ride has
      // begun, so that they never compete with the first view (rideText.ts).
      this._rideTextReady = false;
      this._rideMore = rideMoreLoader(name => deferredJson(name));
      const takeRideText = async (languageNow: RideLanguage) => {
        const [names, facts] = await Promise.all([
          deferredJson<RideNames>(rideNamesName(languageNow)), deferredJson<FactsFile>(rideFactsName(languageNow)),
        ]);
        if (this._landmarkLoad !== load || languageNow !== language()) return;
        if (names) { origins = originsOfRideNames(names); await nextTurn(); if (this._landmarkLoad !== load || languageNow !== language()) return; joinKnowledge(); }
        await nextTurn();
        if (this._landmarkLoad !== load || languageNow !== language()) return;
        if (facts) this._facts = buildFactIndex(facts);
        this._rideTextReady = true;
        this._tellWaitingCard();
      };
      this._rideTextLanguage?.();
      this._rideTextLanguage = null;
      void rideBegun(() => this.state === LOADING_STATE).then(() => {
        if (this._landmarkLoad !== load) return;
        // The files hold one language: a switch during the ride fetches the other.
        this._rideTextLanguage = subscribe(next => { void takeRideText(next); });
        return takeRideText(language());
      });
      // Everything the game can ask about, so no orientation label says it
      // first. Stops join in transit mode, where a stop name is the answer.
      const transitStops = (this.osmLoader as { transitLoad?: { stops?: Array<{ name?: string }> } })
        ?.transitLoad?.stops || [];
      this.vectorMap.setSpoilerNames([
        ...streetFeatures, ...waterFeatures, ...bridgeFeatures, ...transitStops,
        // A bridge's official spelling is an answer too.
        ...bridgeFeatures.map(bridge => ({ name: bridge.displayName })),
      ].map(item => (item as { name?: string }).name || '').filter(Boolean));
      // Map and 3D labels name a landmark as every card does (placeName, #307).
      this.vectorMap.setPlaces(localisedPlaces(features), boundaries);

      const metersPerDegreeLat = 111320;
      const metersPerDegreeLng = 111320 * Math.cos(centerLat * Math.PI / 180);
      const toWorld = ([lat, lng]: LatLng): WorldPoint => ({
        x: (lng - centerLng) * metersPerDegreeLng * PIXELS_PER_METER + this.osmLoader._lastOffsetX,
        y: -(lat - centerLat) * metersPerDegreeLat * PIXELS_PER_METER + this.osmLoader._lastOffsetY,
      });
      // Transit corridors must not snap landmarks onto the rails — that pulled
      // off-corridor museums onto the tram shape. Boat/bike still snap so a
      // landmark standing beside a named way lands on the mapped network.
      this.landmarks = buildLandmarks(features, (lat, lng, feature) => (
        feature.manualPoi || isTransit(this.travelMode)
          ? toWorld([lat, lng])
          : this.osmLoader.latLngToGamePoint(lat, lng, centerLat, centerLng, segments, false)
      ));
      // Free Ride pins stand at the landmark itself, not at the road/canal point the route targets snap to (S5, #333).
      if (!isTransit(this.travelMode)) {
        for (const landmark of this.landmarks) {
          if (!landmark.lngLat) continue;
          const own = toWorld([landmark.lngLat[1], landmark.lngLat[0]]);
          landmark.ownX = own.x;
          landmark.ownY = own.y;
          const outline = footprintFromGeoJson(landmark.geojson?.features, ([lng, lat]) => toWorld([lat, lng]));
          if (outline.length) landmark.footprint = outline;
        }
      }
      const landmarks = this.landmarks;

      // Photos are fetched as the player approaches, not up front. Preloading
      // the 50 most prominent landmarks in the city meant 229 landmarks had a
      // Wikipedia photo and only the top 50 could ever show it: DeLaMar ranks
      // 89th and its card came up bare. It also spent bandwidth on the
      // Rijksmuseum for a route that never goes near it.
      this._landmarkImages = new Map();
      this._landmarkImageRequests = new Set();

      this.neighborhoods = buildNeighborhoods(boundaries, neighborhoodEnriched, toWorld);
      // Water centrelines go in too: a street crossing asks only when the
      // rider's track actually crosses the water (recallRules.findWaterCrossing).
      this.bridges = buildBridges(bridgeFeatures, crossingIndex, toWorld, waterFeatures as WaterLineFeature[]);

      // Read-only street centrelines for transit corridor quizzes — never
      // driveable, only nearest-name lookup along the rails.
      if (isTransit(this.travelMode)) {
        const corridorStreets: CorridorStreetFeature[] = streetFeatures.map((street) => ({
          name: street.name,
          paths: (street.paths || (street.path ? [street.path] : []))
            .map((path) => path.map(([lat, lng]) => [lat, lng] as [number, number])),
          distractors: street.distractors,
        }));
        this._corridorStreetIndex = buildCorridorStreetIndex(
          corridorStreets,
          (lat, lng) => toWorld([lat, lng]),
        );
      } else {
        this._corridorStreetIndex = null;
      }

      // Postcard images load on demand — see _warmRouteNeighborhoodImages.
      // Preloading the whole city cost ~26 fetches per route for postcards
      // most trips never reach.
      this._neighborhoodImages = new Map();
      this._neighborhoodLetterArt = new Map();
      this._neighborhoodImageRequests = new Set();
    } catch (error) {
      console.warn('Landmark notes unavailable:', error);
      this.landmarks = [];
      this._corridorStreetIndex = null;
    }
  }

  // ---- Per-frame ----

  _updateLandmarks(dt: number): void {
    // While a delivery's customer is at the bike, theirs are the only words on screen.
    if ((this as { _delivery?: { phase: string } | null })._delivery?.phase === 'door') { if (this._landmarkNotice) this._clearLandmarkNotice(); return; }
    // Keep the clicked-building facts for the tiles around the rider loaded.
    if (this._buildingFacts && this.player && this._toLatLon) {
      const at = this._toLatLon(this.player.x, this.player.y);
      if (at) {
        this._buildingFacts.prefetchAround(at[1], at[0]);
        this._shopTiles?.follow(at[1], at[0]);
      }
    }
    if (this._neighborhoodNoticeTimer > 0) this._neighborhoodNoticeTimer -= dt;
    if (this._landmarkNotice) {
      const visibility = advanceNotice(
        this._landmarkNoticeState, this._landmarkNoticeHold, this.player, dt);
      this._landmarkNoticeState = visibility.state;
      this._landmarkNoticeAlpha = visibility.alpha;
      if (!visibility.visible) {
        this._clearLandmarkNotice();
      }
    }
    if (!this.player) return;

    // The plaque's rule (placeBuurt.ts): the finest buurt holding the rider,
    // or, standing at a Free Ride checklist place, the buurt of its list.
    const buurtCache = (this as unknown as {
      _plaqueBuurtCache?: { x: number; y: number; hoods: unknown; free: boolean; value: string | null };
      _buurtCacheOn?: boolean;
    });
    if (buurtCache._buurtCacheOn === undefined) {
      try { buurtCache._buurtCacheOn = new URLSearchParams(window.location.search).get('buurtCache') !== '0'; } catch { buurtCache._buurtCacheOn = true; }
    }
    const prevBuurt = buurtCache._plaqueBuurtCache;
    let plaqueHood: string | null;
    if (buurtCache._buurtCacheOn && prevBuurt && prevBuurt.hoods === this.neighborhoods && prevBuurt.free === !!this.freeRide
      && Math.hypot(this.player.x - prevBuurt.x, this.player.y - prevBuurt.y) < 4.5) {
      plaqueHood = prevBuurt.value;
    } else {
      plaqueHood = plaqueBuurtAt(this.neighborhoods, this.player.x, this.player.y,
        this._freeRidePlaceAnchors?.(this.player.x, this.player.y) ?? []);
      buurtCache._plaqueBuurtCache = { x: this.player.x, y: this.player.y, hoods: this.neighborhoods, free: !!this.freeRide, value: plaqueHood };
    }
    const detectedHood = plaqueHood ? this.neighborhoods.find(area => area.name === plaqueHood) ?? null : null;
    const transition = CanalRecallNeighborhood.advanceNeighborhood({
      current: this.currentNeighborhood,
      candidate: this._neighborhoodCandidate,
      candidateSeconds: this._neighborhoodCandidateTimer,
    }, detectedHood ? detectedHood.name : '', dt);
    this.currentNeighborhood = transition.state.current;
    this._neighborhoodCandidate = transition.state.candidate;
    this._neighborhoodCandidateTimer = transition.state.candidateSeconds;

    const hood = this.neighborhoods.find(area => area.name === this.currentNeighborhood) || detectedHood;
    if (this.currentNeighborhood) this._visitedNeighborhoods.add(this.currentNeighborhood);
    // Arriving somewhere is worth a postcard the first time too. Previously an
    // empty `_previousNeighborhood` swallowed the opening entry, so the card
    // for the neighborhood the route starts in never appeared at all.
    //
    // Whether the entry is worth a postcard is `postcardPacing`'s call: always
    // for the first few entries, otherwise only after a stretch without
    // trivia. A worthwhile postcard waits for the band to be free rather than
    // being lost to a quiz that happened to be open at the boundary.
    if (this.currentNeighborhood && this.currentNeighborhood !== this._previousNeighborhood) {
      // Where the ride starts is on the street sign already; the photo card is for riding into somewhere.
      const startedHere = rideHudOn() && !this.freeRide && !this._previousNeighborhood;
      this._previousNeighborhood = this.currentNeighborhood;
      this._neighborhoodEnteredAt = this.raceTime;
      const cityId = this.cityId || 'amsterdam';
      if (this._neighborhoodEntries?.cityId !== cityId) {
        this._neighborhoodEntries = { cityId, counts: loadEntryCounts(typeof localStorage === 'undefined' ? null : localStorage, cityId) };
      }
      const priorEntries = recordEntry(typeof localStorage === 'undefined' ? null : localStorage,
        cityId, this._neighborhoodEntries.counts, this.currentNeighborhood);
      // Free Ride's collection: every entry to a neighbourhood with a checklist says how far along it is.
      const checklistEntry = !!this.freeRide && !!this._freeRideChecklistCaption?.(this.currentNeighborhood);
      this._postcardPending = checklistEntry || !startedHere && postcardOnEntry({
        now: this.raceTime, priorEntries, lastTriviaAt: this._lastTriviaAt ?? null, lastPostcardAt: this._lastPostcardAt ?? null,
      }) ? this.currentNeighborhood : null;
    } else if (this.currentNeighborhood && !this._postcardPending && postcardForLull({
      now: this.raceTime, enteredAt: this._neighborhoodEnteredAt ?? 0,
      lastTriviaAt: this._lastTriviaAt ?? null, lastPostcardAt: this._lastPostcardAt ?? null,
    })) {
      this._postcardPending = this.currentNeighborhood;
    }
    // An oliebollen order is found by looking at the street: no card over it.
    if ((this as { _delivery?: unknown })._delivery && rideHudOn()) this._postcardPending = null;
    // One bottom card at a time, in every mode (G4's rule, #284): a landmark
    // card closes a postcard that is up (`_showLandmarkNotice`); a postcard
    // waits while a landmark card is open (and is dropped if the rider
    // leaves). A postcard whose time is up is no longer active.
    if (this._neighborhoodNotice && (this._neighborhoodNoticeTimer <= 0 || this._landmarkNotice)) {
      this._neighborhoodNoticeTimer = 0;
      this._neighborhoodNotice = null;
    }
    if (this._postcardPending && this._postcardPending === this.currentNeighborhood
      && !this._landmarkNotice
      // A phone keeps entry postcards off its bottom band, but not the stamp:
      // finishing a buurt's checklist is the once-per-buurt reward (#286).
      && (this.viewport?.mode !== 'compact' || !!this._freeRideStampWaiting?.(this._postcardPending))
      && canShowPostcard(this.viewport?.mode, this._teachingGate()) && this.raceTime > NEIGHBORHOOD_NOTICE_GRACE) {
      this._postcardPending = null;
      this._lastPostcardAt = this.raceTime;
      if (hood) this._ensureNeighborhoodImage(hood);
      const stamped = !!this._freeRideTakeStampPostcard?.(this.currentNeighborhood);
      this._neighborhoodNotice = { ...(hood || { name: this.currentNeighborhood }), stamped };
      this._neighborhoodNoticeTimer = NEIGHBORHOOD_NOTICE_SECONDS;
    }

    const routePath = this.routePath;
    const landmarkRouteRadiusPx = isTransit(this.travelMode)
      ? (window.CanalRecallTransit?.TRANSIT_LANDMARK_ROUTE_RADIUS_M ?? 120) * PIXELS_PER_METER
      : Infinity;
    const candidates: Landmark[] = [];
    const player = this.player as Rider;
    const ahead = pathAhead(player, routePath);
    const reach = ahead.reduce((sum, point, i) => i ? sum + Math.hypot(point.x - ahead[i - 1].x, point.y - ahead[i - 1].y) : 0, 0)
      + DRIVE_BY_RADIUS;
    // The outline may start this close while the centre of a large building is still far off.
    const sightReach = Math.max(reach, BUILDING_SIGHT_M * 3 * PIXELS_PER_METER);
    // Most of the city's landmarks are farther than anything below asks for: two subtractions settle those.
    const { x: riderX, y: riderY } = this.player, far = Math.max(sightReach, LANDMARK_IMAGE_PREFETCH_RADIUS);
    for (const landmark of this.landmarks) {
      if ((Math.abs(landmark.x - riderX) > far || Math.abs(landmark.y - riderY) > far)
        && (landmark.ownX === undefined || Math.abs(landmark.ownX - riderX) > far || Math.abs(landmark.ownY! - riderY) > far)) continue;
      // The street point can be the next street over (the Krijtberg snaps to the Herengracht); the building counts too.
      const distance = Math.min(Math.hypot(landmark.x - this.player.x, landmark.y - this.player.y),
        landmark.ownX === undefined ? Infinity : Math.hypot(landmark.ownX - this.player.x, landmark.ownY! - this.player.y));
      if (distance < LANDMARK_IMAGE_PREFETCH_RADIUS) this._ensureLandmarkImage(landmark);
      if (this._seenLandmarks.has(landmark.id)) continue;
      // A card with nothing but a name interrupts the driving corridor to teach
      // nothing. Clicking such a building still answers; driving past it does not.
      if (!isWorthACard(landmark) || !worthOpening(landmark.id, this._facts)) continue;
      if (distance > sightReach) continue;
      if (isTransit(this.travelMode) && routePath && routePath.length >= 2) {
        if (distanceToPath(routePath, landmark.x, landmark.y) > landmarkRouteRadiusPx) continue;
      }
      candidates.push(landmark);
    }
    // A modelled landmark in view may be asked about before its card opens
    // (landmarkQuestionRuntime.ts); the question then owns the slot.
    if (this._tryLandmarkQuestion()) return;
    // Free Ride asks nothing and tells the same facts (freeRideTrivia.ts).
    const free = !!this.freeRide;
    if (!mayOpenTriviaCard(free, this.viewport?.mode, this._teachingGate())) return;
    if (!driveByGapElapsed(this._lastDriveByAt, this.raceTime)) return;
    if (this._landmarkNotice && !mayReplaceNotice(
      this._landmarkNoticeSource ?? null, this._landmarkNoticeHold, this._landmarkNoticeState.elapsed)) return;
    // A phone reads one thing at a time: how to set off, then the line under the sign (streetStory.ts), then a card.
    if (this.viewport?.mode === 'compact' && (this.viewport.parked || this._streetStoryCue?.pending)) return;
    // Look ahead along where the rider is going, so the card is up before
    // they reach the landmark rather than as they pass it.
    // The landmark being approached for a question is not named by a card first (#281).
    const approached = this._landmarkApproach?.landmark.id;
    // Nor is a landmark whose title says the street under question (design review 2026-12-17, Spuistraat).
    const withheld = cardWithheldNames(this);
    const open = candidates.filter(landmark => landmark.id !== approached && !cardTitleSpoils(landmark, withheld));
    // What the rider can see now (landmarkSight.ts); by the path alone in transit, and while the city is still loading.
    if (this.raceTime >= (this._sightAt ?? 0) && this.raceTime - (this._sightAt ?? -1) < SIGHT_EVERY_SECONDS) return;
    this._sightAt = this.raceTime;
    const inView = isTransit(this.travelMode) ? undefined : this._landmarkInView(open);
    const nearest = inView !== undefined ? inView
      : pickDriveBy(open, ahead, landmark => landmarkApproachAlong(ahead, landmark, PIXELS_PER_METER));
    if (nearest && nearest.id !== this._landmarkNotice?.id) {
      this._seenLandmarks.add(nearest.id);
      this._seenLandmarkNames.add(nearest.name);
      // Held until the player closes it or another card takes the slot: it
      // used to fade once the rider was 480 px past, often mid-sentence (user
      // request 2026-10-03, "leave the trivia cards onscreen longer").
      this._showLandmarkNotice(nearest, { kind: 'sticky' }, 'drive-by');
      this._lastDriveByAt = this.raceTime;
      this.vectorMap.setActiveLandmark(nearest);
    } else if (free) this._freeRideStreetOrigin?.();
  }

  _sightWatch?: SightWatch<Landmark>;
  _sightAt?: number;

  /** The nearest landmark in view; undefined when the engine cannot tell (yet). */
  _landmarkInView(candidates: readonly Landmark[]): Landmark | null | undefined {
    const map = this.vectorMap, loader = this.osmLoader;
    if (!map?.pinSightBlocked || !loader || !this.player) return undefined;
    const now = this.raceTime;
    const view: SightView = {
      width: CANVAS_W, height: CANVAS_H, pxPerMetre: PIXELS_PER_METER,
      toScreen: point => this.camera.worldToScreen(point.x, point.y),
      blocked: (key, point) => map.pinSightBlocked!(`card:${key}`, point.x, point.y, loader),
      built: point => !!map.isFootprint?.(point.x, point.y, loader),
    };
    return (this._sightWatch ||= new SightWatch<Landmark>()).pick(this.player, candidates, now, isBuildingLandmark, view);
  }

  _neighborhoodAt(x: number, y: number): Neighborhood | null {
    return neighborhoodAt(this.neighborhoods, x, y);
  }

  // ---- Images ----

  /**
   * Fetch a landmark photo once, on demand. Every landmark the extract has a
   * Wikipedia image for can show one; the card falls back to text until it
   * arrives, and a failure is remembered so it is not retried every frame.
   */
  _ensureLandmarkImage(landmark: Landmark | LandmarkNotice | null): void {
    if (!landmark || !landmark.imageUrl) return;
    if (!this._landmarkImageRequests) this._landmarkImageRequests = new Set();
    if (this._landmarkImageRequests.has(landmark.id)) return;
    this._landmarkImageRequests.add(landmark.id);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => this._landmarkImages.set(landmark.id, img);
    img.onerror = () => console.warn('Landmark image unavailable:', landmark.name, landmark.imageUrl);
    img.src = landmark.imageUrl;
  }

  /** The postcard renderer falls back to its typographic composition until the
   *  image lands, so this can stay lazy. */
  _ensureNeighborhoodImage(hood: { name: string; imageUrl?: string } | null): void {
    if (!hood || !hood.imageUrl) return;
    if (!this._neighborhoodImageRequests) this._neighborhoodImageRequests = new Set();
    if (this._neighborhoodImageRequests.has(hood.name)) return;
    this._neighborhoodImageRequests.add(hood.name);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => this._neighborhoodImages.set(hood.name, img);
    img.onerror = () => console.warn('Neighborhood image unavailable:', hood.name, hood.imageUrl);
    img.src = hood.imageUrl;
  }

  // ---- Cards ----

  _renderLandmarkNotice(): void {
    // A card already up when its street becomes the question keeps showing, with that name masked.
    const lm = this._landmarkNotice && screenCardText(this._landmarkNotice, this._namesOffCard());
    // The card is its own hit target, so the bounds only exist for as long as
    // it is actually on screen. A stale rectangle would keep swallowing clicks
    // over open map after the card faded out.
    this._landmarkCardBounds = null;
    this._landmarkCloseBounds = null;
    this._landmarkActionBounds = null;
    this._noticeModel = null;
    this._syncShopCard?.();
    // A shop's card is the overlay's (overlay/ShopCard.tsx).
    if (!lm || lm.shop) return;
    if (!canShowTeachingCard(this._teachingGate())) return;
    const ctx = this.ctx;
    const alpha = this._landmarkNoticeAlpha;
    if (alpha <= 0) return;

    // A card that opened by itself folds after a while, so it stops competing
    // with the corridor: no photo, and only its fact in two lines
    // (teachingPacer.foldedCardLine); a title alone read as "no info". Presentation only: the notice
    // keeps its full text for the expanded panel, and a card the rider
    // clicked open never folds (see teachingPacer.cardCollapsed).
    // On a phone a Free Ride card is folded from the start: a full one lies over the bike (freeRideTrivia.ts).
    const slim = slimTriviaCard(!!this.freeRide, this.viewport?.mode, this._landmarkNoticeSource);
    const collapsed = slim || cardCollapsed(this._landmarkNoticeSource, this._landmarkNoticeState.elapsed);
    // A short phone has no room under the bike for a photo and a body: the card is one row with the
    // Noticed pill beside the name (390×664, #292). Taller phones and desktop keep the full card.
    const shortPhone = this.viewport?.mode === 'compact' && (this.viewport?.height ?? Infinity) < 800 && !!this._landmarkCardAction();
    const img = collapsed || shortPhone ? null : this._landmarkImages && this._landmarkImages.get(lm.id);
    const hasImage = !!(img && img.complete && img.naturalWidth > 0);
    const cards = window.CanalRecallCards;
    if (rideHudOn()) {
      const action = this._landmarkCardAction();
      const full = withoutPronunciation(lm.longDetail || lm.detail
        || cards.placeOnlyDetail(lm.type, this.currentNeighborhood, this._cityDisplayName()) || '');
      const body = withoutPronunciation(foldedCardLine(lm)) || full;
      const foreign = lm.extractLang && lm.extractLang !== 'en' && lm.extractLang !== language() ? lm.extractLang.toUpperCase() : '';
      const compact = this.viewport.mode === 'compact';
      // The fact, whole: it is written short enough for the card. The rest of the story is behind the tap.
      const lines = 0;
      this._noticeModel = {
        kind: 'landmark',
        label: foreign,
        name: placeName(lm.name || ''), body, lines,
        photoUrl: hasImage && img ? img.currentSrc || img.src : '',
        picture: this._placePictures?.of(this._articleFactId(lm) || lm.id),
        more: lm.wikipediaUrl || lm.sourceUrl || lm.researchDetail || (lm.factTexts?.length ?? 0) > 1 || full.length > body.length + 20 ? tr('card.more') : '',
        action, inline: false, stamped: false, opacity: noticeOpacity(alpha),
        place: this._noticePlace(),
      };
      return;
    }
    const measure = (text: string, font: string): number => { ctx.font = font; return ctx.measureText(text).width; };
    // A drive-by card offers "Noticed" (G3): one tap counts it toward the buurt's passport.
    const action = this._landmarkCardAction();
    const card = cards.measureLandmarkCard({
      name: placeName(lm.name || ''),
      body: collapsed ? foldedCardLine(lm) : lm.longDetail || lm.detail || cards.placeOnlyDetail(
        lm.type,
        this.currentNeighborhood,
        this._cityDisplayName(),
      ),
      category: lm.type ? kindLabel(lm.type) : '',
      factKind: lm.factKind,
      extractLang: lm.extractLang,
      hasArticle: !!(lm.wikipediaUrl || lm.sourceUrl),
      articleLabel: lm.wikipediaUrl ? tr('card.wikipedia') : tr('card.source'),
      hasImage,
      ...(collapsed ? { maxBodyLines: FOLDED_BODY_LINES, hasMore: (lm.longDetail || lm.detail || '').trim() !== foldedCardLine(lm) } : {}),
      ...(action ? { action: action.label } : {}),
      // A finger, not a pointer: the pill is a 44 px tap target on a phone (#286).
      // Three body lines then, so the taller pill does not push the card over the bike (414×896, #286).
      ...(action && (this.viewport?.touch || this.viewport?.mode === 'compact')
        ? { actionHeight: cards.TOUCH_ACTION_HEIGHT, ...(collapsed ? {} : { maxBodyLines: 3 }) } : {}),
      ...(shortPhone ? { inlineAction: true } : {}),
    }, measure, window.CanalRecallUi.landmarkCardWidth(this.viewport));

    // Trivia belongs at the bottom of the screen. Across the top it sat exactly
    // where the player is looking to see what is coming, so a card about a
    // church already passed hid the junction ahead.
    const postcardShowing = !!(this._neighborhoodNotice && this._neighborhoodNoticeTimer > 0)
      && canShowTeachingCard(this._teachingGate());
    const bottomLayout = window.CanalRecallUi.hudLayout({
      viewport: this.viewport,
      tripWidth: 180, postcardVisible: postcardShowing,
      landmarkWidth: card.width, landmarkHeight: card.height,
      feedbackVisible: !!this.quizFeedback,
      neighborhoodVisible: !!this.currentNeighborhood,
      minimapVisible: canShowMiniMap(this.showMiniMap, this._teachingGate()),
      zoomVisible: this._zoomBadgeTimer > 0,
      controlsVisible: !this.input.isMobile && this.raceTime < CONTROLS_HINT_DURATION,
      touchHintVisible: !!this._touchHintShowing?.(),
    });
    // On a phone the card spans the width it is given rather than its measured
    // desktop width, so a 480 px card cannot hang off a 390 px screen.
    const cardX = bottomLayout.landmark.x;
    const cardY = bottomLayout.landmark.y;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    this.renderer.drawLandmarkCard(ctx, card, cardX, cardY, hasImage && img ? img : null);
    if (action && card.action) drawCardAction(ctx, card.action, cardX, cardY, action.label, action.done);
    ctx.restore();
    this._landmarkActionBounds = action && card.action
      ? { x: cardX + card.action.x, y: cardY + card.action.y, w: card.action.width, h: card.action.height } : null;
    this._landmarkCardBounds = { x: cardX, y: cardY, w: card.width, h: card.height };
    this._landmarkCloseBounds = { x: cardX + card.closeHit.x, y: cardY + card.closeHit.y, w: card.closeHit.width, h: card.closeHit.height };
  }

  /**
   * The expanded card. `measureLandmarkCard` cuts the body to three or four
   * lines so the driving corridor stays visible; this is where the rest of the
   * extract lives, in HTML, where it can scroll and carry a real link.
   *
   * Opening it goes through the utility-panel machinery, so it pauses the
   * controls and closes on Esc like the help and settings panels do.
   */
  _expandLandmarkNotice(): boolean {
    const lm = this._landmarkNotice;
    const panel = this._landmarkPanel;
    if (!lm || !panel) return false;

    const cards = window.CanalRecallCards;
    // One fact per paragraph when these are generated facts: the panel is
    // `pre-wrap`, and four unrelated sentences run together read as one
    // rambling one.
    const originalBody = (lm.factTexts && lm.factTexts.length ? lm.factTexts.join('\n\n') : '')
      || lm.longDetail || lm.detail
      || cards.placeOnlyDetail(lm.type, this.currentNeighborhood, this._cityDisplayName());
    const body = lm.researchDetail && !originalBody.includes(lm.researchDetail)
      ? `${originalBody}\n\n${lm.researchDetail}` : originalBody;

    const badges = panel.querySelector('#landmark-panel-badges') as HTMLElement;
    badges.textContent = '';
    const pushBadge = (label: string, kind: string) => {
      const chip = document.createElement('span');
      chip.dataset.kind = kind;
      chip.textContent = label;
      badges.appendChild(chip);
    };
    // "Landmark" over a drawn landmark says nothing; a kind of its own ("Museum") does.
    if (lm.typeLabel) pushBadge(lm.typeLabel, 'category');
    else if (lm.type && lm.type !== 'landmark') pushBadge(kindLabel(lm.type), 'category');
    if (lm.extractLang && lm.extractLang !== 'en' && lm.extractLang !== language()) {
      // Say plainly that this is not the English article rather than leaving
      // the reader to work out why the text is Dutch.
      pushBadge(tr('card.notTranslated', { lang: lm.extractLang.toUpperCase() }), 'lang');
    }

    const screened = screenCardText({ name: lm.name || '', detail: withoutPronunciation(body) }, this._namesOffCard());
    (panel.querySelector('#landmark-panel-title') as HTMLElement).textContent = placeName(screened.name || '');
    const story = panel.querySelector('#landmark-panel-body') as HTMLElement;
    story.textContent = '';
    // The fact the card told comes first, so the card seems to grow.
    const told = screened.detail && lm.factTexts?.length ? foldedCardLine(screenCardText(lm, this._namesOffCard())) : '';
    const paragraphs = (screened.detail || '').split(/\n\s*\n/).filter(Boolean);
    if (paragraphs.includes(told)) paragraphs.unshift(...paragraphs.splice(paragraphs.indexOf(told), 1));
    for (const text of paragraphs) story.appendChild(document.createElement('p')).textContent = text;
    this._tellLongerStory(lm, story);

    const drawn = panel.querySelector('#landmark-panel-picture') as HTMLElement | null;
    const picture = drawn && this._placePictures?.of(this._articleFactId(lm) || lm.id);
    if (drawn) {
      drawn.hidden = !picture;
      if (picture) Object.assign(drawn.style, pictureStyle(picture, { width: 168, height: 190 }));
    }

    const image = panel.querySelector('#landmark-panel-image') as HTMLImageElement;
    // A photo that does not come is no photo, not the browser's mark for one.
    image.onerror = () => { image.hidden = true; };
    if (lm.imageUrl && !picture) {
      image.src = lm.imageUrl;
      image.alt = placeName(lm.name || '');
      image.hidden = false;
    } else {
      image.removeAttribute('src');
      image.hidden = true;
    }

    const link = panel.querySelector('#landmark-panel-link') as HTMLAnchorElement;
    if (lm.wikipediaUrl || lm.sourceUrl) {
      link.href = lm.wikipediaUrl || lm.sourceUrl!;
      link.textContent = lm.wikipediaUrl ? tr('ride.wikipediaLink') : tr('ride.researchSource');
      link.hidden = false;
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }

    let research = panel.querySelector('#landmark-panel-research-source') as HTMLAnchorElement | null;
    if (!research) {
      research = document.createElement('a');
      research.id = 'landmark-panel-research-source';
      research.target = '_blank';
      research.rel = 'noopener';
      research.style.marginLeft = '12px';
      link.insertAdjacentElement('afterend', research);
    }
    const researchUrl = lm.researchSourceUrl;
    research.hidden = !researchUrl || researchUrl === (lm.wikipediaUrl || lm.sourceUrl);
    if (researchUrl) research.href = researchUrl;
    else research.removeAttribute('href');
    research.textContent = tr('ride.researchSource');

    // Pulled down again by its grip, the card closes as it opened.
    const grip = panel.querySelector('#landmark-panel-grip') as HTMLElement | null;
    if (grip && !grip.onpointerdown) {
      let from: number | null = null;
      grip.onpointerdown = event => { from = event.clientY; grip.setPointerCapture?.(event.pointerId); };
      grip.onpointerup = grip.onpointercancel = () => { from = null; };
      grip.onpointermove = event => {
        if (from === null || event.clientY - from < 40) return;
        from = null;
        (panel.querySelector('.utility-close') as HTMLElement | null)?.click();
      };
    }

    (panel.querySelector('#landmark-panel-scroll') as HTMLElement).scrollTop = 0;
    this._toggleUtilityPanel(panel);
    return true;
  }

  /** The rest of the told story, under it, once its file is here: few riders ask, so it is fetched on the first More. */
  _tellLongerStory(notice: LandmarkNotice, story: HTMLElement): void {
    const told = notice.toldFact, first = story.firstElementChild;
    if (!told || !first) return;
    void this._rideMore?.(language()).then(file => {
      const text = screenCardText({ name: '', detail: moreOfFact(file, told.featureId, told) }, this._namesOffCard()).detail;
      // Another card may have opened in the meantime: then this paragraph is no longer in the panel.
      if (!text || first.parentElement !== story) return;
      const rest = document.createElement('p');
      rest.textContent = text;
      first.insertAdjacentElement('afterend', rest);
    });
  }

  _rideMore?: (language: RideLanguage) => Promise<RideMore>;
  _noticeModel?: NoticeCardModel | null;
  _noticeKey?: string;
  _placePictures?: PlacePictures;
  _noticeMeasureAt?: number;
  _noticeRect?: { x: number; y: number; w: number; h: number } | null;

  /** One place for both cards, whichever is up. */
  _noticePlace(): NoticeCardModel['place'] {
    const layout = window.CanalRecallUi.hudLayout({
      viewport: this.viewport, tripWidth: 180,
      landmarkWidth: window.CanalRecallUi.landmarkCardWidth(this.viewport), landmarkHeight: 100,
      neighborhoodVisible: !!this.currentNeighborhood,
      minimapVisible: canShowMiniMap(this.showMiniMap, this._teachingGate()),
      touchHintVisible: !!this._touchHintShowing?.(),
    });
    return noticePlace(layout.landmark, this.canvas.getBoundingClientRect(), { width: CANVAS_W, height: CANVAS_H }, window.innerHeight);
  }

  /** Hand the card to the overlay when its words change, and keep its rectangle for whatever has to stay clear of it. */
  _syncNotice(model: NoticeCardModel | null): void {
    const key = model ? JSON.stringify(model) : '';
    const now = performance.now();
    if (key !== (this._noticeKey || '')) {
      this._noticeKey = key;
      this._overlay?.store?.setNotice?.(model);
      this._noticeMeasureAt = 0;
    }
    if (!model) { this._noticeRect = null; this._liftTurnButtons(0); return; }
    if (now >= (this._noticeMeasureAt ?? 0)) {
      this._noticeMeasureAt = this._noticeMeasureAt === 0 ? now + 60 : now + 500;
      const card = document.getElementById('notice-card')?.getBoundingClientRect();
      const canvas = this.canvas.getBoundingClientRect();
      const kx = CANVAS_W / canvas.width, ky = CANVAS_H / canvas.height;
      this._noticeRect = card ? { x: (card.left - canvas.left) * kx, y: (card.top - canvas.top) * ky, w: card.width * kx, h: card.height * ky } : null;
      this._liftTurnButtons(card && model.kind === 'landmark' ? Math.round((canvas.bottom - card.top) * ky) : 0);
    }
    this._landmarkCardBounds = this._noticeRect ?? null;
    const r = this._noticeRect;
    if (r) (this as unknown as { hud: { noteCard?(rect: object): void } }).hud.noteCard?.({ x: r.x, y: r.y, width: r.w, height: r.h });
  }

  /** The names a card may not say. One the rider tapped keeps quiet only about a question that is up or about to be. */
  _namesOffCard(): string[] {
    return cardWithheldNames(this._landmarkNoticeSource === 'click' && !this.quizPromptName
      ? { quizCandidateName: this.quizCandidateName, _silentPass: (this as CardSpoilerSource)._silentPass } : this);
  }

  /** A card higher than its strip would lie over the turn buttons: they go up with it. */
  _liftTurnButtons(cardHeight: number): void {
    if ((this.viewport.cardHeight ?? 0) === cardHeight) return;
    this.viewport.cardHeight = cardHeight;
    this.input?.layoutPad?.();
  }

  _renderNeighborhoodNotice(): void {
    if (!rideHudOn()) { this._drawNeighborhoodNotice(); return; }
    const hood = this._neighborhoodNotice;
    if (!this._noticeModel && hood && this._neighborhoodNoticeTimer > 0 && canShowPostcard(this.viewport?.mode, this._teachingGate())) {
      const img = this._neighborhoodImages?.get(hood.name);
      this._noticeModel = {
        kind: 'neighbourhood',
        label: hood.stamped ? tr('postcard.stamp') : hood.kind ? tr('postcard.entering', { kind: kindLabel(hood.kind).toLowerCase() }) : tr('postcard.enteringNeighborhood'),
        name: hood.name, body: this._freeRideChecklistCaption?.(hood.name) || '', lines: 2,
        photoUrl: img?.complete && img.naturalWidth > 0 ? img.currentSrc || img.src : '',
        more: '', action: null, inline: false, stamped: !!hood.stamped,
        opacity: noticeOpacity(Math.min(1, this._neighborhoodNoticeTimer * 2.5, (NEIGHBORHOOD_NOTICE_SECONDS - this._neighborhoodNoticeTimer) * 2.5)),
        place: this._noticePlace(),
      };
    }
    this._syncNotice(this._noticeModel ?? null);
  }

  _drawNeighborhoodNotice(): void {
    const hood = this._neighborhoodNotice;
    if (!hood || this._neighborhoodNoticeTimer <= 0) return;
    if (!canShowPostcard(this.viewport?.mode, this._teachingGate())) return;
    const ctx = this.ctx;
    const duration = NEIGHBORHOOD_NOTICE_SECONDS;
    const alpha = Math.min(1, this._neighborhoodNoticeTimer * 2.5, (duration - this._neighborhoodNoticeTimer) * 2.5);
    if (alpha <= 0) return;

    const img = this._neighborhoodImages && this._neighborhoodImages.get(hood.name);
    const hasImage = !!(img && img.complete && img.naturalWidth > 0);
    const measure = (text: string, font: string): number => { ctx.font = font; return ctx.measureText(text).width; };
    const city = typeof this._activeCity === 'function' ? this._activeCity() : null;
    const card = window.CanalRecallCards.measurePostcard(
      {
        name: hood.name,
        kind: hood.kind,
        imageArea: hood.imageArea,
        hasImage,
        cityName: city?.name || this._cityDisplayName?.() || 'Amsterdam',
        provinceCaption: city?.provinceCaption || '',
        checklist: this._freeRideChecklistCaption?.(hood.name) || '',
        stamped: !!hood.stamped,
        compact: this.viewport?.mode === 'compact',
      },
      measure,
      window.CanalRecallUi.postcardWidth(this.viewport));

    const bottomLayout = window.CanalRecallUi.hudLayout({
      viewport: this.viewport, tripWidth: 180,
      postcardHeight: card.height,
      neighborhoodVisible: !!this.currentNeighborhood,
      minimapVisible: canShowMiniMap(this.showMiniMap, this._teachingGate()),
      touchHintVisible: !!this._touchHintShowing?.(),
    });
    const cardX = bottomLayout.postcard.x;
    const baseCardY = bottomLayout.postcard.y;
    // Slide up into place rather than appearing; the offset is animation, not
    // layout, so it is applied after the band has been arbitrated.
    const slideT = Math.min(1, (duration - this._neighborhoodNoticeTimer) / 0.3);
    const cardY = baseCardY + (1 - (1 - Math.pow(1 - slideT, 3))) * 50;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    this.renderer.drawPostcard(ctx, card, cardX, cardY, hasImage && img ? img : null);
    if (hood.stamped) {
      // The phone card carries its own seal box (below the name's column); desktop keeps the original.
      const seal = card.seal ?? { x: card.width - 46, y: card.height / 2, r: 34 };
      drawPassportStamp(ctx, cardX + seal.x, cardY + seal.y, seal.r, 'Stamped',
        Math.min(1, (duration - this._neighborhoodNoticeTimer) / 0.25), window.CanalRecallUi.hudSurface.fontPlaque);
    }
    ctx.restore();
  }
}

installLandmarkQuestion(GameLandmarkRuntime);
installShops(GameLandmarkRuntime);

window.CanalRecallGameModules = window.CanalRecallGameModules || [];
window.CanalRecallGameModules.push(GameLandmarkRuntime);
