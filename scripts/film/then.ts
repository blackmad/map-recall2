/**
 * Films an older version of the game, for "then and now". The version is a checkout of that commit's `public/`:
 *
 *   git worktree add --no-checkout /tmp/oct <commit> && cd /tmp/oct && git sparse-checkout set --cone public && git checkout
 *   mkdir /tmp/ml && cd /tmp/ml && npm pack maplibre-gl@5.24.0 && tar xzf maplibre-gl-*.tgz
 *
 * Until November the game drew through MapLibre, loaded from unpkg, over an OpenFreeMap basemap. The library comes from
 * the npm package (MAPLIBRE names its folder). The basemap is left empty: the game's own ground was already drawn over
 * it, so what is missing is the map's own text.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext } from 'playwright';

const MAPLIBRE = process.env.MAPLIBRE || '/tmp/ml/package/dist';

export async function serveThen(context: BrowserContext): Promise<void> {
  // Playwright asks the newest route first, so these win over the film's own "nothing from outside".
  await context.route(/unpkg\.com\/maplibre-gl/, r => { const css = r.request().url().endsWith('.css'); return r.fulfill({ contentType: css ? 'text/css' : 'text/javascript', body: fs.readFileSync(path.join(MAPLIBRE, css ? 'maplibre-gl.css' : 'maplibre-gl.js')) }); });
  const style = { version: 8, sources: { openmaptiles: { type: 'vector', tiles: ['https://tiles.openfreemap.org/none/{z}/{x}/{y}.pbf'], maxzoom: 14 } }, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ddd8cc' } }] };
  await context.route(/tiles\.openfreemap\.org/, r => (r.request().url().includes('/styles/') ? r.fulfill({ json: style }) : r.fulfill({ status: 204, body: '' })));
}

/** The view that version opened in. Its low view (cockpit) also looked down from over the roofs. */
export function thenPreferences(boat: boolean): void {
  try { localStorage.setItem('canalRecall.preferences.v1', JSON.stringify({ viewMode: 'chase', travelMode: boat ? 'boat' : 'car', zoomDefaultVersion: 4 })); } catch { /* storage off */ }
}

/** What an older version still loads, as far as it says so; the film also waits for downloads to stop. */
export function settledThen(): string[] {
  const map = (window as any).canalRecallGame.vectorMap.map;
  map?.triggerRepaint();
  return map && !map.areTilesLoaded() ? ['tiles'] : [];
}
