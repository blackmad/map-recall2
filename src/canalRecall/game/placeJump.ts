// Jump to a place (2026-12-12): Cmd-K / Ctrl-K opens a search box over the
// city's neighbourhoods, landmarks and named businesses; picking one starts a
// Free Ride there (game-route.js `_jumpToPlace`). The ranking is
// placeSearch.ts; this file is the palette and its keyboard.
//
// Free Ride only shows names it may show: the palette searches places, not
// streets or canals, so it cannot answer a quiz ride's question.

import { buildPlaceIndex, placesFromSources, searchPlaces, type BoundaryRecord, type ClickPoiRowLike, type PlaceIndex, type SearchPlace, type ShopTemplatesLike } from './placeSearch';

interface JumpGame {
  routePois?: Array<{ id: string; name?: string; lat: number; lng: number }>;
  _clickPoiInfo?: { rows?: ClickPoiRowLike[] } | null;
  _activeCity?: () => { extractPath?: string };
  _jumpToPlace?: (place: SearchPlace) => Promise<void> | void;
  _placeJumpOpen?: boolean;
  input?: { keys: Record<string, boolean>; justPressed: Record<string, boolean> };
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

const KIND_LABEL: Record<SearchPlace['kind'], string> = { area: 'Area', landmark: 'Landmark', business: 'Place' };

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
let shopTemplates: ShopTemplatesLike | null = null;
let shopTemplatesLoading: Promise<void> | null = null;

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

function loadShopTemplates(g: JumpGame): Promise<void> {
  if (shopTemplates || shopTemplatesLoading) return shopTemplatesLoading ?? Promise.resolve();
  const path = g._activeCity?.().extractPath;
  if (!path) return Promise.resolve();
  shopTemplatesLoading = fetch(new URL(`${path}/shop-templates.json`, location.href))
    .then(r => (r.ok ? r.json() : {}))
    .then((data: ShopTemplatesLike) => { shopTemplates = data && typeof data === 'object' ? data : {}; })
    .catch(() => { shopTemplates = {}; })
    .finally(() => { shopTemplatesLoading = null; });
  return shopTemplatesLoading;
}

function currentIndex(g: JumpGame): PlaceIndex {
  const landmarks = g.routePois ?? [];
  const businesses = g._clickPoiInfo?.rows ?? [];
  const shopCount = shopTemplates ? Object.keys(shopTemplates.buildings ?? {}).length : -1;
  const key = `${landmarks.length}:${businesses.length}:${boundaries?.length ?? -1}:${shopCount}`;
  if (!index || key !== indexKey) {
    index = buildPlaceIndex(placesFromSources({ landmarks, businesses, boundaries: boundaries ?? [], shopTemplates: shopTemplates ?? undefined }));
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
  results = searchPlaces(currentIndex(g), input.value, 8);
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
  input.placeholder = 'Jump to a place, shop or neighbourhood…';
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
  results = []; selected = 0; render();
  dialog!.showModal();
  input.focus();
  void loadBoundaries(g).then(() => { if (dialog?.open && input.value) update(); });
  void loadShopTemplates(g).then(() => { if (dialog?.open && input.value) update(); });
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
