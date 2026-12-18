// Jump to a place (2026-12-12): Cmd-K / Ctrl-K opens a search box over the
// city's neighbourhoods, landmarks, artworks, named businesses and, outside a
// quiz ride, every named street and canal; picking one starts a Free Ride there
// (game-route.js `_jumpToPlace`). The ranking is placeSearch.ts; this file is
// the palette and its keyboard.
//
// During a quiz ride (racing or paused, not Free Ride) streets and canals are
// left out (`namesAllowed`), so the palette cannot answer the ride's question.

import {
  buildPlaceIndex, chainShopPlaces, namedLinePlaces, namesAllowed, placesFromSources, searchPlaces,
  type ShopTemplateLike, type ArtPointLike, type BoundaryRecord, type ClickPoiRowLike, type NamedLine, type PlaceIndex, type SearchPlace,
} from './placeSearch';
import { withFileAliases, type SearchAliasFile } from './searchAliases';
import { RETAIL_CHAINS } from '../retailChains';

interface JumpGame {
  routePois?: Array<{ id: string; name?: string; lat: number; lng: number; landmarkId?: string; aliases?: string[] }>;
  _clickPoiInfo?: { rows?: ClickPoiRowLike[] } | null;
  _streetArt?: { all?: () => ArtPointLike[] } | null;
  freeRide?: unknown;
  state?: unknown;
  /** The ride's road graph (osm-loader.js): world-px segments and the projection that made them. */
  osmLoader?: {
    _roadSnapSegments?: Array<{ name?: string; points?: Array<{ x: number; y: number }> }> | null;
    _lastCenterLat?: number; _lastCenterLng?: number; _lastOffsetX?: number; _lastOffsetY?: number;
  } | null;
  _activeCity?: () => { extractPath?: string };
  _jumpToPlace?: (place: SearchPlace) => Promise<void> | void;
  _placeJumpOpen?: boolean;
  input?: { keys: Record<string, boolean>; justPressed: Record<string, boolean> };
  /** The rider in world px (game-route.js PlayerCar): the nearest of a chain's shops is listed first. */
  player?: { x: number; y: number } | null;
}

const STYLE = `
.pj-dialog{margin:12vh auto auto;box-sizing:border-box;width:min(560px,calc(100vw - 24px));padding:0;border:1px solid #8b887f;border-radius:12px;background:#f7f4ec;color:#303b43;font:15px/1.4 system-ui;overflow:hidden}
.pj-dialog::backdrop{background:#0006}
.pj-input{box-sizing:border-box;width:100%;padding:14px 16px;border:0;border-bottom:1px solid #d4cfc3;background:transparent;font:inherit;font-size:17px;color:inherit;outline:none}
.pj-list{list-style:none;margin:0;padding:4px 0;max-height:min(60vh,420px);overflow:auto}
.pj-list:empty{display:none}
.pj-item{display:flex;gap:10px;align-items:baseline;padding:8px 16px;cursor:pointer}
.pj-item[aria-selected=true]{background:#e6e0d2}
.pj-kind{flex:none;width:86px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b6a63}
.pj-name{font-weight:600}
.pj-detail{font-size:13px;color:#6b6a63;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-hint{margin:0;padding:8px 16px;font-size:12px;color:#6b6a63;border-top:1px solid #d4cfc3}`;

const KIND_LABEL: Record<SearchPlace['kind'], string> = { area: 'Area', landmark: 'Landmark', street: 'Street', water: 'Water', art: 'Artwork', business: 'Place' };

const game = () => (window as unknown as { canalRecallGame?: JumpGame }).canalRecallGame;

let dialog: HTMLDialogElement | null = null;
let input: HTMLInputElement;
let list: HTMLUListElement;
let hint: HTMLParagraphElement;
let results: SearchPlace[] = [];
let selected = 0;
let index: PlaceIndex | null = null;
/** Sizes the index was built from; a later deferred load (businesses) rebuilds it. */
let indexKey = '';
let boundaries: BoundaryRecord[] | null = null;
let boundariesLoading: Promise<void> | null = null;
/** search-aliases.json (OSM name tags + Wikidata labels/aliases, scripts/search/build-search-aliases.ts); null until loaded. */
let aliasFile: SearchAliasFile | null = null;
let aliasLoading: Promise<void> | null = null;
let water: SearchPlace[] | null = null;
let waterLoading: Promise<void> | null = null;
let streets: { from: unknown; places: SearchPlace[] } | null = null;
/** Chain shops from shop-templates.json (the game fetches it for the fronts, so this is a cache hit); null until loaded. */
let shops: SearchPlace[] | null = null;
let shopsLoading: Promise<void> | null = null;

/** World px per metre (constants.js PIXELS_PER_METER, roadProjection.ts). */
const PPM = 3;

/** Every named street of the ride's road graph, back in lat/lng (osm-loader.js projection inverted). */
function streetPlaces(g: JumpGame): SearchPlace[] {
  const l = g.osmLoader;
  const segments = l?._roadSnapSegments;
  if (!l || !segments?.length || !Number.isFinite(l._lastCenterLat) || !Number.isFinite(l._lastCenterLng)) return [];
  if (streets?.from === segments) return streets.places;
  const lat0 = l._lastCenterLat!, lng0 = l._lastCenterLng!, ox = l._lastOffsetX ?? 0, oy = l._lastOffsetY ?? 0;
  const kLat = 111_320 * PPM, kLng = 111_320 * Math.cos(lat0 * Math.PI / 180) * PPM;
  const lines: NamedLine[] = [];
  for (const segment of segments) {
    if (!segment.name || !segment.points?.length) continue;
    lines.push({ name: segment.name, path: segment.points.map(p => [lat0 - (p.y - oy) / kLat, lng0 + (p.x - ox) / kLng] as [number, number]) });
  }
  streets = { from: segments, places: namedLinePlaces(lines, 'street') };
  return streets.places;
}

function loadWater(g: JumpGame): Promise<void> {
  if (water || waterLoading) return waterLoading ?? Promise.resolve();
  const path = g._activeCity?.().extractPath;
  if (!path) return Promise.resolve();
  waterLoading = fetch(new URL(`${path}/water.json`, location.href))
    .then(r => (r.ok ? r.json() : []))
    .then((rows: NamedLine[]) => { water = Array.isArray(rows) ? namedLinePlaces(rows, 'water') : []; })
    .catch(() => { water = []; })
    .finally(() => { waterLoading = null; });
  return waterLoading;
}

function loadShops(g: JumpGame): Promise<void> {
  if (shops || shopsLoading) return shopsLoading ?? Promise.resolve();
  const path = g._activeCity?.().extractPath;
  if (!path) return Promise.resolve();
  shopsLoading = fetch(new URL(`${path}/shop-templates.json`, location.href))
    .then(r => (r.ok ? r.json() : null))
    .then((x: ShopTemplateLike | null) => { shops = x?.buildings ? chainShopPlaces(x, key => RETAIL_CHAINS[key]?.name) : []; })
    .catch(() => { shops = []; })
    .finally(() => { shopsLoading = null; });
  return shopsLoading;
}

/** The rider in lat/lng (osm-loader.js projection inverted, as `streetPlaces`). */
function riderLatLng(g: JumpGame): { lat: number; lng: number } | null {
  const l = g.osmLoader, p = g.player;
  if (!l || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(l._lastCenterLat) || !Number.isFinite(l._lastCenterLng)) return null;
  const lat0 = l._lastCenterLat!, lng0 = l._lastCenterLng!;
  return { lat: lat0 - (p.y - (l._lastOffsetY ?? 0)) / (111_320 * PPM), lng: lng0 + (p.x - (l._lastOffsetX ?? 0)) / (111_320 * Math.cos(lat0 * Math.PI / 180) * PPM) };
}

function loadAliases(g: JumpGame): Promise<void> {
  if (aliasFile || aliasLoading) return aliasLoading ?? Promise.resolve();
  const path = g._activeCity?.().extractPath;
  if (!path) return Promise.resolve();
  aliasLoading = fetch(new URL(`${path}/search-aliases.json`, location.href))
    .then(r => (r.ok ? r.json() : {}))
    .then((file: SearchAliasFile) => { aliasFile = file && typeof file === 'object' ? file : {}; index = null; })
    .catch(() => { aliasFile = {}; })
    .finally(() => { aliasLoading = null; });
  return aliasLoading;
}

function loadBoundaries(g: JumpGame): Promise<void> {
  if (boundaries || boundariesLoading) return boundariesLoading ?? Promise.resolve();
  const path = g._activeCity?.().extractPath;
  if (!path) return Promise.resolve();
  boundariesLoading = fetch(new URL(`${path}/boundaries.json`, location.href))
    .then(r => (r.ok ? r.json() : []))
    .then((rows: BoundaryRecord[]) => { boundaries = Array.isArray(rows) ? rows : []; })
    .catch(() => { boundaries = []; })
    .finally(() => { boundariesLoading = null; });
  return boundariesLoading;
}

function currentIndex(g: JumpGame): PlaceIndex {
  const landmarks = withFileAliases(g.routePois ?? [], aliasFile);
  const businesses = g._clickPoiInfo?.rows ?? [];
  const art = g._streetArt?.all?.() ?? [];
  const names = namesAllowed(g);
  const streetList = names ? streetPlaces(g) : [];
  const waterList = names ? water ?? [] : [];
  const key = `${landmarks.length}:${businesses.length}:${boundaries?.length ?? -1}:${art.length}:${streetList.length}:${waterList.length}:${shops?.length ?? -1}`;
  if (!index || key !== indexKey) {
    index = buildPlaceIndex(placesFromSources({ landmarks, businesses, boundaries: boundaries ?? [], art, streets: streetList, water: waterList, shops: shops ?? [] }));
    indexKey = key;
  }
  return index;
}

function render() {
  list.replaceChildren();
  results.forEach((place, i) => {
    const li = document.createElement('li');
    li.className = 'pj-item';
    li.id = `pj-opt-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === selected));
    const kind = document.createElement('span'); kind.className = 'pj-kind'; kind.textContent = KIND_LABEL[place.kind];
    const text = document.createElement('span');
    const name = document.createElement('div'); name.className = 'pj-name'; name.textContent = place.name;
    text.append(name);
    if (place.detail && place.kind !== 'landmark') {
      const detail = document.createElement('div'); detail.className = 'pj-detail'; detail.textContent = place.detail;
      text.append(detail);
    }
    li.append(kind, text);
    li.addEventListener('mousedown', e => { e.preventDefault(); choose(i); });
    li.addEventListener('mousemove', () => { if (selected !== i) { selected = i; mark(); } });
    list.append(li);
  });
  input.setAttribute('aria-expanded', String(results.length > 0));
  mark();
  hint.textContent = input.value.trim() && !results.length ? 'No place by that name.' : '↑↓ to choose, Enter to ride there, Esc to close';
}

function mark() {
  list.querySelectorAll<HTMLElement>('.pj-item').forEach((el, i) => el.setAttribute('aria-selected', String(i === selected)));
  const active = list.children[selected] as HTMLElement | undefined;
  if (active) { input.setAttribute('aria-activedescendant', active.id); active.scrollIntoView({ block: 'nearest' }); }
  else input.removeAttribute('aria-activedescendant');
}

function update() {
  const g = game();
  if (!g) return;
  results = searchPlaces(currentIndex(g), input.value, 8, riderLatLng(g));
  selected = 0;
  render();
}

function choose(i: number) {
  const place = results[i];
  const g = game();
  if (!place || !g?._jumpToPlace) return;
  close();
  void g._jumpToPlace(place);
}

function close() {
  dialog?.close();
}

function build() {
  const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
  dialog = document.createElement('dialog');
  dialog.className = 'pj-dialog';
  dialog.setAttribute('aria-label', 'Jump to a place');
  input = document.createElement('input');
  input.className = 'pj-input';
  input.type = 'text';
  input.placeholder = 'Jump to a place, street, shop or neighbourhood…';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'pj-list');
  input.setAttribute('aria-autocomplete', 'list');
  list = document.createElement('ul');
  list.className = 'pj-list'; list.id = 'pj-list'; list.setAttribute('role', 'listbox');
  hint = document.createElement('p'); hint.className = 'pj-hint';
  dialog.append(input, list, hint);
  document.body.append(dialog);
  input.addEventListener('input', update);
  // Keep the palette's keys out of the game's window listeners (steering, single-key toggles).
  for (const type of ['keydown', 'keyup', 'keypress']) dialog.addEventListener(type, e => e.stopPropagation());
  input.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) { selected = (selected + 1) % results.length; mark(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) { selected = (selected - 1 + results.length) % results.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); choose(selected); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); close(); }
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    const g = game();
    if (g) { g._placeJumpOpen = false; if (g.input) { g.input.keys = {}; g.input.justPressed = {}; } }
  });
}

/** Open the palette (also callable from a button: `window.CanalPlaceJump.open()`). */
export function openPlaceJump() {
  const g = game();
  if (!g?._jumpToPlace) return;
  if (!dialog) build();
  if (dialog!.open) return;
  g._placeJumpOpen = true;
  if (g.input) { g.input.keys = {}; g.input.justPressed = {}; }
  input.value = '';
  input.placeholder = namesAllowed(g) ? 'Jump to a place, street, shop or neighbourhood…' : 'Jump to a place, shop or neighbourhood…';
  results = []; selected = 0; render();
  dialog!.showModal();
  input.focus();
  void loadBoundaries(g).then(() => { if (dialog?.open && input.value) update(); });
  void loadAliases(g).then(() => { if (dialog?.open && input.value) update(); });
  void loadShops(g).then(() => { if (dialog?.open && input.value) update(); });
  if (namesAllowed(g)) void loadWater(g).then(() => { if (dialog?.open && input.value) update(); });
}

function otherDialogOpen() {
  return [...document.querySelectorAll('dialog[open]')].some(d => d !== dialog);
}

let installed = false;
export function installPlaceJump() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k' || e.isComposing) return;
    if (dialog?.open) return;
    if (otherDialogOpen() || !game()?._jumpToPlace) return;
    e.preventDefault();
    e.stopPropagation();
    openPlaceJump();
  }, true);
  (window as unknown as { CanalPlaceJump?: unknown }).CanalPlaceJump = { open: openPlaceJump, close };
}
