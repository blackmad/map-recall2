/**
 * coverage.html: the buurt coverage map inside the app. Click a buurt to see what we have for it: block-face type
 * libraries, block faces, building-type designs, placed models, landmark kits and street surveys, with thumbnails and
 * links to the existing viewers; a buurt with nothing says so and names its top uncovered repeat cluster.
 * Data: ../data/extracts/amsterdam/coverage-v1/a10/buurten.json (the buurten inside the A10 ring: map + per-buurt id
 * lists) and the shared contents.json (catalogue,
 * loaded on first selection), both from scripts/coverage/build-coverage.ts.
 * Bundle: npm run build:coverage-page → js/coverage.bundle.js.
 * Own look: buurten the game draws from kit made for their district (house types, measured faces, Nieuw-West
 * designs) get their own colour scheme (`?colour=look`), an outline on every scheme, a list and a filter (`?own=1`),
 * and a panel section with kit renders next to photo crops, the 3D views and a ride past an example.
 * Described: generic-tier pands drawn from a published HouseSpec (storeys, bays, crown, wall colour, ground), a teal tier
 * beside own look's orange. `?colour=both` fills own look in orange where the kit draws and described in teal elsewhere;
 * a teal outline toggle (`?desc=0` off) and, when the extract carries a staged preview, `?staged=1` adds the not-live set.
 * Test contract: window.coveragePage = {ready, errors, selected, select(code), ownList()}.
 */
import { TILE_SETS, TileBundleReader } from '../tileBundles.js';
import { CONTENT_KINDS, TIERS, parseClusterKey, type BuurtContent, type BuurtCoverage, type TierId } from './coverage';
import type { ContentItems, Link, LookThumb, Thumb } from './contents';
import { LOOK_LEGEND, lookBin, noLook, rideHref, type OwnLook } from './ownLook';
import { DESCRIBED_FIELDS, DESCRIBED_LABEL, DESCRIBED_LEGEND, describedBin, describedShown, type BuurtDescribed } from './described';
import {
  EXPERIMENTAL_MODES, RENDER_MODES, RENDER_MODE_BY_CODE, RENDER_MODE_BY_ID,
  shortPandId, summarizeRenderModes, tilesInLngLatBox, unmerc,
  type PandTileModes, type RenderModeCounts, type RenderModeId,
} from './footprints';

type Props = BuurtCoverage & { content: BuurtContent; look: OwnLook; described?: BuurtDescribed };
type Feature = { properties: Props; geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] }; polys: [number, number][][][] };
type OverviewMeta = { bbox: [number, number, number, number]; width: number; height: number };
type Extract = {
  features: Feature[];
  generatedAt: string;
  method: string;
  totals?: {
    pands: number;
    majorPands?: number;
    renderModes?: RenderModeCounts;
    renderModesMajor?: RenderModeCounts;
  };
  footprintsOverview?: OverviewMeta;
};
type VectorPand = {
  id: string;
  shortId: string;
  mode: RenderModeId;
  source?: string;
  year?: number;
  height?: number;
  centroid: [number, number];
  ring: [number, number][];
  bbox: [number, number, number, number];
};

const DATA = '../data/extracts/amsterdam/coverage-v1/';
/** The page's view: the buurten inside the A10 ring (build-coverage.ts writes it beside the whole-city file). */
const VIEW = `${DATA}a10/`;
const BAG_TILES = '../data/extracts/amsterdam/bag-tiles/14/';
const state = {
  ready: false,
  errors: [] as string[],
  selected: null as string | null,
  select: (code: string) => { void code; },
  ownList: (): string[] => [],
  footprints: false,
  setFootprints: (on: boolean) => { void on; },
  selectedPand: null as string | null,
};
(window as unknown as { coveragePage: typeof state }).coveragePage = state;

type Kid = Node | string | null | undefined | false;
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) n.append(k);
  return n;
};
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => n.toLocaleString('en-GB');
const pct = (v: number) => `${(v * 100).toFixed(v > 0 && v < 0.01 ? 2 : 1)}%`;
const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
const TIER_LABEL = Object.fromEntries(TIERS.map(t => [t.id, t.label])) as Record<TierId, string>;

// ---- map ------------------------------------------------------------------------------------------------
const merc = ([lng, lat]: number[]): [number, number] => [lng, Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI];
const kitTypeBespoke = (p: Props) => p.pands ? (p.tiers.bespoke + p.tiers.chunk + p.tiers.buildingType) / p.pands : 0;
const kinds = (p: Props) => CONTENT_KINDS.filter(k => p.content[k].length).length;
const METRICS: Record<string, { label: string; value: (p: Props) => number; bins: number[]; unit?: boolean; legend?: string[]; palette?: string }> = {
  both: { label: 'Own style + houses with recorded details', value: p => lookBin(p.look), bins: [0, 1, 2, 3, 4, 5, 6], legend: LOOK_LEGEND, palette: 'l' },
  described: { label: 'Houses with recorded details (share of all buildings)', value: () => 0, bins: [0, 1, 2, 3, 4, 5, 6], legend: DESCRIBED_LEGEND, palette: 'd' },
  look: { label: 'Own style (share drawn by the district building set)', value: p => lookBin(p.look), bins: [0, 1, 2, 3, 4, 5, 6], legend: LOOK_LEGEND, palette: 'l' },
  content: { label: 'What we have (kinds of content)', value: kinds, bins: [0, 1, 2, 3, 4, 5], legend: ['nothing', '1 kind', '2 kinds', '3 kinds', '4 kinds', '5 kinds'] },
  share: { label: 'Drawn by a model or building set (all drawing types, toggles on)', value: p => p.share, bins: [0, 0.005, 0.02, 0.05, 0.15, 0.4] },
  shareDefault: { label: 'Drawn by a model or building set (the game by default)', value: p => p.shareDefault, bins: [0, 0.005, 0.02, 0.05, 0.15, 0.4] },
  kitTypeBespoke: { label: 'Building-set, type and hand-made share', value: kitTypeBespoke, bins: [0, 0.005, 0.02, 0.05, 0.15, 0.4] },
  repetition: { label: 'Repetition score', value: p => p.repetition, bins: [0, 0.2, 0.35, 0.5, 0.65, 0.8], unit: true },
  priority: { label: 'Build priority', value: p => p.priority, bins: [0, 0.2, 0.35, 0.5, 0.65, 0.8], unit: true },
};
function binOf(v: number, bins: number[], exact: boolean): number {
  if (exact) return Math.max(0, Math.min(6, Math.round(v)));
  if (!(v > 0)) return 0;
  let b = 1; for (let i = 1; i < bins.length; i++) if (v >= bins[i]) b = i + 1;
  return Math.min(b, 6);
}

async function main() {
  const res = await fetch(`${VIEW}buurten.json`);
  if (!res.ok) throw new Error(`buurten.json: ${res.status}`);
  const data = await res.json() as Extract;
  const feats = data.features;
  for (const f of feats) {
    f.properties.look ??= noLook();
    const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][];
    f.polys = polys.map(poly => poly.map(ring => ring.map(merc)));
  }
  let contents: Promise<ContentItems> | null = null;
  const loadContents = () => contents ??= fetch(`${DATA}contents.json`).then(r => { if (!r.ok) throw new Error(`contents.json: ${r.status}`); return r.json(); }).then(j => j.items as ContentItems);

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of feats) for (const poly of f.polys) for (const [x, y] of poly[0]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }

  // ---- totals ----
  const withContent = feats.filter(f => kinds(f.properties) > 0);
  $('summary').textContent = `${feats.length} neighbourhoods · ${withContent.length} with some content · ` +
    `${feats.filter(f => f.properties.content.faces.length || f.properties.content.types.length).length} with row-of-houses work · ` +
    `${feats.filter(f => f.properties.content.designs.length).length} with building-type designs · ` +
    `${feats.filter(f => f.properties.look.status === 'drawn').length} with their own style` + (feats.some(f => f.properties.described) ? ` · ${feats.filter(f => f.properties.described?.live.pands).length} with recorded details (${fmt(feats.reduce((a, f) => a + (f.properties.described?.live.pands ?? 0), 0))} buildings)` : '') + `. Generated ${data.generatedAt.slice(0, 10)}.`;

  // ---- controls ----
  const metric = $<HTMLSelectElement>('metric');
  for (const [k, m] of Object.entries(METRICS)) metric.append(new Option(m.label, k));
  const params = new URLSearchParams(location.search);
  if (!feats.some(f => f.properties.described)) { delete METRICS.both; delete METRICS.described; metric.replaceChildren(); for (const [k, m] of Object.entries(METRICS)) metric.append(new Option(m.label, k)); }
  metric.value = params.get('colour') && METRICS[params.get('colour')!] ? params.get('colour')! : 'share';
  const search = $<HTMLInputElement>('search'), names = $('names');
  const ownOnly = $<HTMLInputElement>('own-only'), ownMark = $<HTMLInputElement>('own-mark');
  const descMark = $<HTMLInputElement>('desc-mark'), descStaged = $<HTMLInputElement>('desc-staged');
  const hasDesc = feats.some(f => f.properties.described), hasStaged = feats.some(f => f.properties.described?.staged?.pands);
  if (hasDesc) $('desc-mark-l').style.display = '';
  if (hasStaged) $('desc-staged-l').style.display = '';
  descMark.checked = params.get('desc') !== '0';
  descStaged.checked = params.get('staged') === '1' && hasStaged;
  ownOnly.checked = params.get('own') === '1';
  ownMark.checked = params.get('mark') !== '0';
  for (const f of [...feats].sort((a, b) => a.properties.name.localeCompare(b.properties.name))) names.append(h('option', { value: `${f.properties.name} (${f.properties.code})` }));

  // ---- canvas ----
  const canvas = $<HTMLCanvasElement>('map'), ctx = canvas.getContext('2d')!;
  const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const isDark = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    return theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  };
  const modeColor = (id: RenderModeId) => (isDark() ? RENDER_MODE_BY_ID[id].colorDark : RENDER_MODE_BY_ID[id].colorLight);

  // ---- footprints state & tile streaming ----
  let fpOn = params.get('footprints') === '1';
  let fpFilter: RenderModeId | null = null;
  let scopeMajor = true;
  let hoveredPand: VectorPand | null = null;
  let selectedPand: VectorPand | null = null;
  const FP_VECTOR_ZOOM = 4.5;
  const fpStatus = $('fp-status');
  const fpToggle = $<HTMLButtonElement>('fp-toggle');
  const overviewImgs: Partial<Record<'light' | 'dark', HTMLImageElement>> = {};
  const loadOverview = (theme: 'light' | 'dark') => {
    if (overviewImgs[theme] || !data.footprintsOverview) return;
    const im = new Image();
    im.onload = () => { if (fpOn) draw(); };
    im.src = `${VIEW}${theme === 'dark' ? 'footprints-overview-dark.png' : 'footprints-overview.png'}`;
    overviewImgs[theme] = im;
  };

  async function readGzJson(url: string): Promise<unknown | null> {
    const r = await fetch(url);
    if (!r.ok) return null;
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return JSON.parse(await new Response(stream).text());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  const pandBundles = new TileBundleReader(DATA, TILE_SETS.coveragePands);
  const tileCache = new Map<string, VectorPand[] | 'loading' | null>();
  let visibleTileKeys: string[] = [];

  async function loadPandTile(x: number, y: number): Promise<void> {
    const key = `${x}/${y}`;
    if (tileCache.has(key)) return;
    tileCache.set(key, 'loading');
    try {
      const [bagRaw, modesRaw] = await Promise.all([
        readGzJson(`${BAG_TILES}${x}/${y}.geojson.gz`),
        pandBundles.tile(`14/${key}`).catch(() => null),
      ]);
      const features = (bagRaw as { features?: Array<{ properties?: Record<string, unknown>; geometry?: { type?: string; coordinates?: unknown } }> } | null)?.features;
      if (!features?.length) { tileCache.set(key, null); return; }
      const modes = modesRaw as PandTileModes | null;
      const out: VectorPand[] = [];
      for (const f of features) {
        const id = String(f.properties?.id ?? '');
        if (!id.startsWith('NL.IMBAG.Pand.')) continue;
        const g = f.geometry;
        const rawRing = g?.type === 'Polygon'
          ? (g.coordinates as [number, number][][])?.[0]
          : g?.type === 'MultiPolygon'
            ? (g.coordinates as [number, number][][][])?.[0]?.[0]
            : undefined;
        if (!rawRing || rawRing.length < 3) continue;
        const ring = rawRing.map(merc);
        let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
        let cx = 0, cy = 0;
        for (const [mx, my] of ring) {
          if (mx < bx0) bx0 = mx; if (mx > bx1) bx1 = mx;
          if (my < by0) by0 = my; if (my > by1) by1 = my;
          cx += mx; cy += my;
        }
        const shortId = shortPandId(id);
        const code = modes?.t?.[shortId];
        const mode: RenderModeId = code !== undefined && RENDER_MODE_BY_CODE[code] ? RENDER_MODE_BY_CODE[code].id : 'generic';
        const source = modes?.s?.[shortId];
        out.push({
          id,
          shortId,
          mode,
          source,
          year: Number(f.properties?.year) || undefined,
          height: Number(f.properties?.height) || undefined,
          centroid: [cx / ring.length, cy / ring.length],
          ring,
          bbox: [bx0, by0, bx1, by1],
        });
      }
      tileCache.set(key, out);
    } catch {
      tileCache.set(key, null);
    }
    if (fpOn) draw();
  }

  let base = { s: 1, ox: 0, oy: 0 }, zoom = 1, panX = 0, panY = 0, hovered: Feature | null = null, selected: Feature | null = null;
  const view = () => ({ s: base.s * zoom, ox: base.ox * zoom + panX - (zoom - 1) * canvas.clientWidth / 2, oy: base.oy * zoom + panY - (zoom - 1) * canvas.clientHeight / 2 });
  function fit() {
    const w = canvas.clientWidth, hgt = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 10, s = Math.min((w - 2 * pad) / (maxX - minX), (hgt - 2 * pad) / (maxY - minY));
    base = { s, ox: (w - s * (maxX - minX)) / 2, oy: (hgt - s * (maxY - minY)) / 2 };
  }
  const toPx = ([x, y]: [number, number], v = view()) => [v.ox + (x - minX) * v.s, v.oy + (maxY - y) * v.s];
  function trace(f: Feature, v = view()) { ctx.beginPath(); for (const poly of f.polys) for (const ring of poly) ring.forEach((pt, i) => { const [x, y] = toPx(pt, v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); }

  function updateFootprintStatus(loadedTiles: number, loadingTiles: number, pandCount: number) {
    if (!fpOn) { fpStatus.hidden = true; return; }
    fpStatus.hidden = false;
    const filterNote = fpFilter ? ` · filter: ${RENDER_MODE_BY_ID[fpFilter].shortLabel}` : '';
    if (zoom < FP_VECTOR_ZOOM) {
      fpStatus.textContent = `Outline overview · zoom in for single buildings (BAG register)${filterNote}`;
    } else if (loadingTiles > 0) {
      fpStatus.textContent = `Loading building outlines (${loadedTiles} of ${loadedTiles + loadingTiles} map pieces)…${filterNote}`;
    } else {
      fpStatus.textContent = `Building outlines (BAG register) · ${fmt(pandCount)} buildings in view${filterNote}`;
    }
  }

  function drawFootprints(v: { s: number; ox: number; oy: number }) {
    // Faint buurt boundaries for geographic orientation.
    ctx.save();
    ctx.strokeStyle = isDark() ? 'rgba(255,255,255,0.14)' : 'rgba(43,38,34,0.14)';
    ctx.lineWidth = 0.75;
    for (const f of feats) { trace(f, v); ctx.stroke(); }
    ctx.restore();

    if (zoom < FP_VECTOR_ZOOM) {
      visibleTileKeys = [];
      const theme = isDark() ? 'dark' : 'light';
      loadOverview(theme);
      const im = overviewImgs[theme];
      const meta = data.footprintsOverview;
      if (im && im.complete && im.naturalWidth > 0 && meta) {
        const [ox0, oy0, ox1, oy1] = meta.bbox;
        const [px0, py0] = toPx([ox0, oy1], v);
        const [px1, py1] = toPx([ox1, oy0], v);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(im, px0, py0, px1 - px0, py1 - py0);
        ctx.restore();
      }
      updateFootprintStatus(0, 0, 0);
    } else {
      // Stream visible z14 BAG tiles + pand render-mode lookups.
      const wx0 = minX + (0 - v.ox) / v.s;
      const wx1 = minX + (canvas.clientWidth - v.ox) / v.s;
      const wy1 = maxY - (0 - v.oy) / v.s;
      const wy0 = maxY - (canvas.clientHeight - v.oy) / v.s;
      const [west, south] = unmerc([wx0, wy0]);
      const [east, north] = unmerc([wx1, wy1]);
      const tiles = tilesInLngLatBox(west, south, east, north, 14, 36);
      visibleTileKeys = tiles.map(([x, y]) => `${x}/${y}`);
      let loaded = 0, loading = 0, pandCount = 0;
      const byMode = new Map<RenderModeId, VectorPand[]>();
      for (const [x, y] of tiles) {
        const key = `${x}/${y}`;
        const entry = tileCache.get(key);
        if (entry === undefined) { loading++; void loadPandTile(x, y); continue; }
        if (entry === 'loading') { loading++; continue; }
        loaded++;
        if (!entry) continue;
        for (const p of entry) {
          if (p.bbox[2] < wx0 || p.bbox[0] > wx1 || p.bbox[3] < wy0 || p.bbox[1] > wy1) continue;
          pandCount++;
          const list = byMode.get(p.mode);
          if (list) list.push(p); else byMode.set(p.mode, [p]);
        }
      }
      // Draw generic first, covered tiers on top.
      const order = [...RENDER_MODES].reverse();
      for (const m of order) {
        const list = byMode.get(m.id);
        if (!list?.length) continue;
        ctx.save();
        ctx.fillStyle = modeColor(m.id);
        if (fpFilter && fpFilter !== m.id) ctx.globalAlpha = 0.12;
        ctx.beginPath();
        for (const p of list) {
          for (let i = 0; i < p.ring.length; i++) {
            const [px, py] = toPx(p.ring[i], v);
            if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          }
          ctx.closePath();
        }
        ctx.fill();
        if (zoom >= 10 && (!fpFilter || fpFilter === m.id)) {
          ctx.strokeStyle = isDark() ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
        ctx.restore();
      }
      for (const [p, w] of [[hoveredPand, 2], [selectedPand, 2.75]] as const) {
        if (!p) continue;
        ctx.save();
        ctx.beginPath();
        p.ring.forEach((pt, i) => { const [px, py] = toPx(pt, v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        ctx.closePath();
        ctx.strokeStyle = css('--hi');
        ctx.lineWidth = w;
        ctx.stroke();
        ctx.restore();
      }
      updateFootprintStatus(loaded, loading, pandCount);
    }
    for (const [f, w] of [[hovered, 1.5], [selected, 2.25]] as const) {
      if (!f) continue;
      ctx.save();
      trace(f, v);
      ctx.strokeStyle = css('--hi');
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw() {
    const v = view();
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    if (fpOn) { drawFootprints(v); return; }
    fpStatus.hidden = true;
    const m = METRICS[metric.value], fills = [0, 1, 2, 3, 4, 5, 6].map(i => css(`--${m.palette ?? 's'}${i}`)), empty = css('--empty'), stroke = css('--stroke');
    for (const f of feats) {
      trace(f, v);
      const hidden = ownOnly.checked && f.properties.look.status === 'none';
      const dShare = describedShown(f.properties.described, descStaged.checked);
      if (metric.value === 'described') ctx.fillStyle = f.properties.pands && !hidden ? fills[describedBin(dShare)] : empty;
      else if (metric.value === 'both') {
        // Own look in orange where the district kit draws; elsewhere described in teal (a lighter step than the same share of own look).
        const own = f.properties.look.status === 'drawn';
        ctx.fillStyle = !f.properties.pands || hidden ? empty : own || !dShare ? fills[lookBin(f.properties.look)] : css(`--d${describedBin(dShare)}`);
      } else ctx.fillStyle = f.properties.pands && !hidden ? fills[binOf(m.value(f.properties), m.bins, !!m.legend)] : empty;
      ctx.fill('evenodd');
      ctx.strokeStyle = stroke; ctx.lineWidth = 0.75; ctx.stroke();
    }
    // Own-look outline on every colour scheme: solid where the district kit draws, dashed where it is only authored.
    if (ownMark.checked) {
      ctx.save(); ctx.strokeStyle = css('--own'); ctx.lineJoin = 'round';
      for (const f of feats) {
        const st = f.properties.look.status;
        if (st === 'none') continue;
        trace(f, v); ctx.setLineDash(st === 'drawn' ? [] : [4, 3]); ctx.lineWidth = st === 'drawn' ? 2.25 : 1.5; ctx.stroke();
      }
      ctx.restore();
    }
    // Described outline: teal, solid where live specs draw, dashed where only the staged preview would.
    if (descMark.checked && hasDesc) {
      ctx.save(); ctx.strokeStyle = css('--desc'); ctx.lineJoin = 'round';
      for (const f of feats) {
        const d = f.properties.described;
        if (!d) continue;
        const live = d.live.pands > 0, staged = descStaged.checked && !!d.staged?.pands;
        if (!live && !staged) continue;
        trace(f, v); ctx.setLineDash(live ? [] : [4, 3]); ctx.lineWidth = live ? 1.75 : 1.25; ctx.stroke();
      }
      ctx.restore();
    }
    for (const [f, w] of [[hovered, 2], [selected, 3]] as const) if (f) { trace(f, v); ctx.strokeStyle = css('--hi'); ctx.lineWidth = w; ctx.stroke(); }
  }
  function legend() {
    if (fpOn) {
      $('legend').replaceChildren(
        ...RENDER_MODES.map(m => h('span', {}, h('span', { class: 'sw', style: `background:${modeColor(m.id)}` }), m.shortLabel, m.defaultOn ? '' : ' (off by default)')),
      );
      return;
    }
    const m = METRICS[metric.value], b = m.bins;
    const lab = (i: number) => m.legend ? m.legend[i] : i === 0 ? (m.unit ? '0' : 'none') : i === 6 ? `≥ ${m.unit ? b[5] : pct(b[5])}` : `${m.unit ? b[i - 1] : pct(b[i - 1])}–${m.unit ? b[i] : pct(b[i])}`;
    const n = m.legend ? m.legend.length : 7;
    const swatches = (pal: string, labels: string[]) => labels.map((l, i) => h('span', {}, h('span', { class: 'sw', style: `background:var(--${pal}${i})` }), l));
    const grouped = metric.value === 'both';
    $('legend').replaceChildren(
      ...(grouped ? [h('span', { class: 'grp' }, 'Own style (orange): share of buildings drawn by the district building set')] : []),
      ...Array.from({ length: n }, (_, i) => h('span', {}, h('span', { class: 'sw', style: `background:var(--${m.palette ?? 's'}${i})` }), lab(i))),
      ...(grouped ? [h('span', { class: 'grp' }, 'Recorded details (teal): plain-shape houses drawn from a written house description, where no own style draws'), ...swatches('d', DESCRIBED_LEGEND).slice(1)] : []),
      h('span', {}, h('span', { class: 'sw', style: 'background:var(--empty);outline:1px dashed var(--mut)' }), 'no buildings'),
      ...(ownMark.checked ? [h('span', {}, h('span', { class: 'sw own' }), 'own style drawn'), h('span', {}, h('span', { class: 'sw own authored' }), 'own style prepared')] : []),
      ...(descMark.checked && hasDesc ? [h('span', {}, h('span', { class: 'sw desc' }), 'recorded details (in the game)'), ...(descStaged.checked ? [h('span', {}, h('span', { class: 'sw desc staged' }), 'ready but not in the game yet')] : [])] : []));
  }
  function inRing(x: number, y: number, ring: [number, number][]) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function hit(cx: number, cy: number): Feature | null {
    const v = view(), x = minX + (cx - v.ox) / v.s, y = maxY - (cy - v.oy) / v.s;
    for (const f of feats) for (const poly of f.polys) { let c = false; for (const ring of poly) if (inRing(x, y, ring)) c = !c; if (c) return f; }
    return null;
  }
  function hitPand(cx: number, cy: number): VectorPand | null {
    if (!fpOn || zoom < FP_VECTOR_ZOOM) return null;
    const v = view(), x = minX + (cx - v.ox) / v.s, y = maxY - (cy - v.oy) / v.s;
    for (const key of visibleTileKeys) {
      const entry = tileCache.get(key);
      if (!entry || entry === 'loading') continue;
      for (const p of entry) {
        if (x < p.bbox[0] || x > p.bbox[2] || y < p.bbox[1] || y > p.bbox[3]) continue;
        if (inRing(x, y, p.ring)) return p;
      }
    }
    return null;
  }
  const tip = $('tip');
  function showPandTip(p: VectorPand, cx: number, cy: number) {
    const m = RENDER_MODE_BY_ID[p.mode];
    const meta = [p.year ? String(p.year) : '', p.height ? `${p.height.toFixed(1)} m` : ''].filter(Boolean).join(' · ');
    tip.replaceChildren(
      h('b', {}, m.label),
      ...(p.source ? [h('span', {}, ` · ${p.source}`)] : []),
      h('span', { class: 'mut' }, ` · building …${p.shortId.slice(-6)}${meta ? ` (${meta})` : ''}`),
    );
    tip.hidden = false;
    tip.style.left = `${Math.min(canvas.clientWidth - tip.offsetWidth - 6, cx + 12)}px`;
    tip.style.top = `${Math.max(6, cy - tip.offsetHeight - 8)}px`;
  }
  function showTip(f: Feature | null, cx = 0, cy = 0) {
    if (!f) { tip.hidden = true; return; }
    const p = f.properties, k = kinds(p);
    const own = p.look.status === 'drawn' ? ` · own style ${pct(p.look.share)}` : p.look.status === 'authored' ? ' · own style prepared' : '';
    const dsc = p.described, dShare = describedShown(dsc, descStaged.checked);
    const desc = dsc && dShare ? ` · recorded details ${pct(dsc.live.share)}${descStaged.checked && dsc.staged?.pands ? ` (+${pct(dsc.staged.share)} ready but not in the game yet)` : ''}` : '';
    tip.replaceChildren(h('b', {}, p.name), h('span', {}, ` ${p.code} · ${k ? `${k} kind${k === 1 ? '' : 's'} of content` : 'nothing yet'}${own}${desc}`));
    tip.hidden = false;
    tip.style.left = `${Math.min(canvas.clientWidth - tip.offsetWidth - 6, cx + 12)}px`;
    tip.style.top = `${Math.max(6, cy - tip.offsetHeight - 8)}px`;
  }

  // pan / zoom / click
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; px: number; py: number; moved: boolean; pinch?: number; zoom0?: number } | null = null;
  const clampZoom = (z: number) => Math.max(1, Math.min(40, z));
  function zoomAt(z: number, cx: number, cy: number) {
    const v0 = view(), wx = (cx - v0.ox) / v0.s, wy = (cy - v0.oy) / v0.s;
    zoom = clampZoom(z);
    const v1 = view();
    panX += cx - (v1.ox + wx * v1.s); panY += cy - (v1.oy + wy * v1.s);
    if (zoom === 1) panX = panY = 0;
    draw();
  }
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(zoom * Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { x: 0, y: 0, px: panX, py: panY, moved: true, pinch: Math.hypot(a.x - b.x, a.y - b.y), zoom0: zoom }; }
    else drag = { x: e.offsetX, y: e.offsetY, px: panX, py: panY, moved: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (drag?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      zoomAt(drag.zoom0! * Math.hypot(a.x - b.x, a.y - b.y) / drag.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (drag && pointers.size === 1) {
      const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (drag.moved && zoom > 1) { panX = drag.px + dx; panY = drag.py + dy; draw(); }
      return;
    }
    if (e.pointerType === 'touch') return;
    const p = hitPand(e.offsetX, e.offsetY);
    if (p) {
      if (p !== hoveredPand || hovered !== null) { hoveredPand = p; hovered = null; draw(); }
      showPandTip(p, e.offsetX, e.offsetY);
      return;
    }
    if (hoveredPand) { hoveredPand = null; draw(); }
    const f = hit(e.offsetX, e.offsetY);
    if (f !== hovered) { hovered = f; draw(); }
    showTip(f, e.offsetX, e.offsetY);
  });
  const end = (e: PointerEvent) => {
    const wasClick = drag && !drag.moved && pointers.size === 1;
    pointers.delete(e.pointerId);
    if (wasClick && e.type === 'pointerup') {
      const p = hitPand(e.offsetX, e.offsetY);
      if (p) {
        selectedPand = p;
        state.selectedPand = p.id;
        const f = hit(e.offsetX, e.offsetY);
        if (f && f !== selected) void select(f.properties.code, true);
        else { draw(); mountPandCard(); }
      } else {
        const f = hit(e.offsetX, e.offsetY);
        if (f) void select(f.properties.code, true);
      }
    }
    if (!pointers.size) drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (hovered || hoveredPand) { hovered = null; hoveredPand = null; draw(); } showTip(null); });
  $('zin').addEventListener('click', () => zoomAt(zoom * 1.6, canvas.clientWidth / 2, canvas.clientHeight / 2));
  $('zout').addEventListener('click', () => zoomAt(zoom / 1.6, canvas.clientWidth / 2, canvas.clientHeight / 2));
  $('zreset').addEventListener('click', () => { zoom = 1; panX = panY = 0; draw(); });

  function zoomToFeature(f: Feature) {
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const poly of f.polys) for (const [x, y] of poly[0]) {
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
      if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
    if (!Number.isFinite(bx0)) return;
    const w = canvas.clientWidth, hgt = canvas.clientHeight;
    const pad = 28;
    const targetS = Math.min((w - 2 * pad) / Math.max(1e-6, bx1 - bx0), (hgt - 2 * pad) / Math.max(1e-6, by1 - by0));
    zoom = clampZoom(Math.max(FP_VECTOR_ZOOM + 1, targetS / base.s));
    const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
    panX = 0; panY = 0;
    const v = view();
    const [px, py] = toPx([cx, cy], v);
    panX = w / 2 - px;
    panY = hgt / 2 - py;
    draw();
  }

  function setFootprints(on: boolean, updateUrl = true) {
    fpOn = on;
    state.footprints = on;
    fpToggle.classList.toggle('on', on);
    fpToggle.setAttribute('aria-pressed', String(on));
    if (!on) { hoveredPand = null; fpFilter = null; }
    if (updateUrl) setParam('footprints', on ? '1' : null);
    renderScoreboard();
    legend();
    draw();
  }
  state.setFootprints = on => setFootprints(on);
  fpToggle.addEventListener('click', () => setFootprints(!fpOn));

  // ---- the count of today: inside the ring and the whole city (scripts/coverage/evidence.ts --update writes it) ----
  type Count = { city: number; covered: number; templates: number };
  void fetch('./data/building-count.json').then(r => { if (!r.ok) throw new Error(`building-count.json: ${r.status}`); return r.json(); }).then((c: Count & { ring: Count }) => {
    const area = (name: string, a: Count) => h('div', { class: 'now-area' },
      h('h2', {}, name),
      h('p', { class: 'now-main' }, h('b', {}, pct(a.covered / a.city)), ` covered: ${fmt(a.covered)} of ${fmt(a.city)}`),
      h('div', { class: 'sb-bar', 'aria-hidden': 'true' }, h('i', { class: 'cov', style: `width:${(100 * a.covered / a.city).toFixed(2)}%` }), h('i', { class: 'tpl', style: `width:${(100 * a.templates / a.city).toFixed(2)}%` })),
      h('p', { class: 'mut small' }, h('span', { class: 'sw tpl' }), `${pct(a.templates / a.city)} more on a row template: ${fmt(a.templates)} buildings`));
    $('now').replaceChildren(area('Inside the A10', c.ring), area('Whole city', c),
      h('p', { class: 'note' }, 'Covered: a model of its own, a repeated design surveyed on that estate, or a front read from its own photo. Row template: drawn as its district\u2019s measured rows look, not checked house by house. The rest is drawn from plan, height and year. Sheds are left out.'));
    $('now').hidden = false;
  }).catch(e => state.errors.push(String(e)));

  // ---- scoreboard & "how buildings are drawn" explainer ----
  function renderScoreboard() {
    const box = $('scoreboard');
    const counts = scopeMajor ? data.totals?.renderModesMajor : data.totals?.renderModes;
    if (!counts) { box.hidden = true; return; }
    box.hidden = false;
    const sb = summarizeRenderModes(counts);
    const scopeBtn = (label: string, major: boolean) => {
      const b = h('button', { type: 'button', class: scopeMajor === major ? 'on' : '' }, label);
      b.addEventListener('click', () => { scopeMajor = major; renderScoreboard(); });
      return b;
    };
    const pills = RENDER_MODES.map(m => {
      const n = sb.counts[m.id] ?? 0;
      const share = n / Math.max(1, sb.total);
      const b = h('button', {
        type: 'button',
        class: `mode-pill${fpFilter === m.id ? ' active' : ''}${m.defaultOn ? '' : ' off'}`,
        title: `${m.label}: ${fmt(n)} buildings (${pct(share)}). Click to highlight on the outline map.`,
      }, h('span', { class: 'sw', style: `background:${modeColor(m.id)}` }), m.shortLabel, h('span', { class: 'mut' }, ` ${fmt(n)} (${pct(share)})`));
      b.addEventListener('click', () => {
        if (!fpOn) { fpFilter = m.id; setFootprints(true); }
        else { fpFilter = fpFilter === m.id ? null : m.id; renderScoreboard(); draw(); }
      });
      return b;
    });
    const howOpen = box.querySelector('details.how-drawn')?.hasAttribute('open') ?? false;
    const how = h('details', { class: 'how-drawn', ...(howOpen ? { open: '' } : {}) },
      h('summary', {}, 'How buildings are drawn in the game (9 drawing types in order, plus 4 behind a toggle)'),
      h('p', { class: 'note', style: 'margin-top:6px' }, 'Every building from the BAG register is drawn by the first drawing type below that claims it. Placed 3D models replace the plain shape underneath; everything else is a plain shape (optionally upgraded by landmark building sets, written house descriptions, or the national monument register, Rijksmonumenten).'),
      h('div', { class: 'how-grid' }, ...RENDER_MODES.map((m, idx) => {
        const n = sb.counts[m.id] ?? 0;
        return h('div', { class: 'how-row' },
          h('span', { class: 'sw', style: `background:${modeColor(m.id)}` }),
          h('div', {}, h('b', {}, `${idx + 1}. ${m.label}`), m.defaultOn ? null : h('span', { class: 'mut small' }, ' (off by default)'), h('p', {}, m.summary)),
          h('div', { class: 'cnt' }, h('b', {}, fmt(n)), h('div', { class: 'mut small' }, pct(n / Math.max(1, sb.total)))));
      })),
      h('p', { class: 'how-exp' }, h('b', {}, 'Behind a toggle, off by default: '),
        ...EXPERIMENTAL_MODES.map((e, i) => [i ? ' · ' : '', h('code', {}, e.flag), ` ${e.label}: ${e.note}`]).flat()));
    box.replaceChildren(
      h('p', { class: 'note' }, `How each building inside the A10 is drawn, with register text counted as recorded details. Map and figures from here down: ${(data as { generatedAt?: string }).generatedAt?.slice(0, 10) ?? 'date unknown'}.`),
      h('div', { class: 'sb-top' },
        h('div', { class: 'sb-kpis' },
          h('div', { class: 'sb-kpi primary' }, h('b', {}, pct(sb.coveredShare)), h('span', {}, `A model or recorded details (${fmt(sb.covered)} / ${fmt(sb.total)})`)),
          h('div', { class: 'sb-kpi' }, h('b', {}, pct(sb.modelledShare)), h('span', {}, `Drawn by a model or building set (${fmt(sb.modelled)})`)),
          h('div', { class: 'sb-kpi' }, h('b', {}, pct(sb.describedShare)), h('span', {}, `Recorded details / register (${fmt(sb.described)})`)),
          h('div', { class: 'sb-kpi' }, h('b', {}, pct(sb.genericShare)), h('span', {}, `Plain shapes (${fmt(sb.generic)})`))),
        h('div', { class: 'sb-scope', role: 'group', 'aria-label': 'Which buildings are counted' },
          scopeBtn('Main buildings', true),
          scopeBtn('All buildings (BAG register)', false))),
      h('div', { class: 'sb-bar', 'aria-hidden': 'true' }, ...RENDER_MODES.map(m => {
        const w = (100 * (sb.counts[m.id] ?? 0)) / Math.max(1, sb.total);
        return w > 0 ? h('i', { style: `width:${w.toFixed(3)}%;background:${modeColor(m.id)}`, title: `${m.label}: ${fmt(sb.counts[m.id] ?? 0)}` }) : null;
      })),
      h('div', { class: 'sb-modes' }, ...pills),
      how);
  }

  // ---- selected pand inspector ----
  function pandCardEl(p: VectorPand): HTMLElement {
    const m = RENDER_MODE_BY_ID[p.mode];
    const [lng, lat] = unmerc(p.centroid);
    const ride = rideHref([lat - 0.00018, lng - 0.00035, lat + 0.00018, lng + 0.00035, lat, lng]);
    const close = h('button', { type: 'button', class: 'close-btn' }, '×');
    close.addEventListener('click', () => { selectedPand = null; state.selectedPand = null; panel.querySelector('#pand-card')?.remove(); draw(); });
    return h('section', { class: 'pand-card', id: 'pand-card', style: `border-left-color:${modeColor(p.mode)}` },
      h('header', {}, h('h3', {}, m.label), close),
      h('dl', {},
        h('dt', {}, 'Building (BAG register)'), h('dd', {}, p.shortId),
        p.source ? h('dt', {}, 'Source') : null, p.source ? h('dd', {}, p.source) : null,
        p.year ? h('dt', {}, 'Build year') : null, p.year ? h('dd', {}, String(p.year)) : null,
        p.height ? h('dt', {}, '3DBAG register height') : null, p.height ? h('dd', {}, `${p.height.toFixed(1)} m`) : null),
      h('p', { class: 'links' }, h('a', { href: ride }, 'Ride here in game')));
  }
  function mountPandCard() {
    panel.querySelector('#pand-card')?.remove();
    if (selectedPand) panel.prepend(pandCardEl(selectedPand));
  }

  // ---- selection ----
  const panel = $('panel');
  let token = 0;
  const onInspectBuurt = (code: string) => {
    const f = feats.find(x => x.properties.code === code);
    if (!f) return;
    if (!fpOn) setFootprints(true);
    zoomToFeature(f);
  };
  async function select(code: string, fromMap = false) {
    const f = feats.find(x => x.properties.code === code);
    if (!f) return;
    selected = f; state.selected = code; draw();
    search.value = `${f.properties.name} (${code})`;
    const url = new URL(location.href); url.searchParams.set('buurt', code); history.replaceState(null, '', url);
    const mine = ++token;
    panel.replaceChildren(head(f.properties, onInspectBuurt), h('p', { class: 'mut' }, 'Loading the contents…'));
    mountPandCard();
    let items: ContentItems;
    try { items = await loadContents(); } catch (err) { state.errors.push(String(err)); panel.append(h('p', { class: 'err' }, `Could not load the contents list: ${err}`)); return; }
    if (mine !== token) return;
    panel.replaceChildren(...render(f.properties, items, onInspectBuurt));
    mountPandCard();
    panel.scrollTop = 0;
    if (fromMap && matchMedia('(max-width: 899px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  state.select = code => { void select(code); };
  search.addEventListener('change', () => {
    const m = /\(([A-Z0-9]+)\)\s*$/.exec(search.value) ?? [null, feats.find(f => f.properties.name.toLowerCase() === search.value.trim().toLowerCase())?.properties.code];
    if (m[1]) void select(m[1]);
  });
  metric.addEventListener('input', () => { if (fpOn) setFootprints(false); else { legend(); draw(); } const u = new URL(location.href); u.searchParams.set('colour', metric.value); history.replaceState(null, '', u); });
  const setParam = (k: string, v: string | null) => { const u = new URL(location.href); if (v === null) u.searchParams.delete(k); else u.searchParams.set(k, v); history.replaceState(null, '', u); };
  ownOnly.addEventListener('change', () => { draw(); setParam('own', ownOnly.checked ? '1' : null); });
  ownMark.addEventListener('change', () => { legend(); draw(); setParam('mark', ownMark.checked ? null : '0'); });
  descMark.addEventListener('change', () => { legend(); draw(); setParam('desc', descMark.checked ? null : '0'); });
  descStaged.addEventListener('change', () => { legend(); draw(); setParam('staged', descStaged.checked ? '1' : null); });

  // ---- buurten with their own look ----
  const ownFeats = feats.filter(f => f.properties.look.status !== 'none')
    .sort((a, b) => b.properties.look.pands - a.properties.look.pands || a.properties.name.localeCompare(b.properties.name));
  state.ownList = () => ownFeats.filter(f => f.properties.look.status === 'drawn').map(f => f.properties.code);
  const ownItem = (f: Feature) => {
    const l = f.properties.look, p = f.properties;
    const b = h('button', { type: 'button', class: 'own-row', 'data-code': p.code },
      h('span', { class: 'own-name' }, h('b', {}, p.name), h('span', { class: 'mut small' }, ` ${p.code}${p.wijk ? ` · ${p.wijk}` : ''}`)),
      h('span', { class: 'own-what small' }, l.districts.join(', ') || (l.status === 'authored' ? 'type library or rows of houses prepared, nothing drawn yet' : '')),
      h('span', { class: 'own-n' }, l.status === 'drawn' ? `${fmt(l.pands)} / ${fmt(p.pands)}` : '–', h('i', { class: 'own-bar', style: `width:${Math.min(100, l.share * 100 / 0.5)}%` })));
    b.addEventListener('click', () => { void select(p.code, true); });
    return b;
  };
  const drawn = ownFeats.filter(f => f.properties.look.status === 'drawn'), authoredOnly = ownFeats.filter(f => f.properties.look.status === 'authored');
  $('own-list').replaceChildren(
    h('h2', {}, 'Neighbourhoods with their own style', h('span', { class: 'count' }, String(drawn.length))),
    h('p', { class: 'note' }, 'Drawn from a building set made for that district (measured house types and rows of houses, Nieuw-West building types) instead of the city-wide plain shape. Buildings drawn by that set / all buildings.'),
    h('div', { class: 'own-rows' }, ...drawn.map(ownItem)),
    ...(authoredOnly.length ? [h('details', {}, h('summary', {}, `${plural(authoredOnly.length, 'neighbourhood')} with type libraries or rows of houses prepared but nothing drawn yet`), h('div', { class: 'own-rows' }, ...authoredOnly.map(ownItem)))] : []));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { renderScoreboard(); legend(); draw(); });
  new ResizeObserver(() => { fit(); draw(); }).observe(canvas);
  fpToggle.classList.toggle('on', fpOn);
  fpToggle.setAttribute('aria-pressed', String(fpOn));
  state.footprints = fpOn;
  fit(); renderScoreboard(); legend(); draw();
  const initial = params.get('buurt');
  if (initial && feats.some(f => f.properties.code === initial)) await select(initial);
  else panel.replaceChildren(h('p', { class: 'hint' }, 'Click a neighbourhood on the map, or search for one by name, to see the type libraries, rows of houses, building-type designs, models and building sets we have for it.'));
  state.ready = true;
}

// ---- panel rendering ------------------------------------------------------------------------------------
/** Examples shown before the rest fold away (Da Costabuurt-Noord has twenty). */
const SHOWN_LOOK = 6;
const STATUS_LOOK: Record<string, string> = { drawn: 'Own style', authored: 'Own style prepared', none: 'No own style' };

/** Building-set render beside its photo crop; a missing image is said, not left as a gap. */
function pair(render: LookThumb | undefined, photo: LookThumb | undefined, renderMissing: string): HTMLElement {
  const fig = (t: LookThumb | undefined, caption: string, missing: string) => {
    if (!t) return h('figure', {}, h('div', { class: 'ph look' }, missing), h('figcaption', {}, caption));
    const el = h('img', { src: t.src, alt: `${caption}: ${t.label}`, title: t.label, loading: 'lazy', decoding: 'async', class: 'look' });
    el.addEventListener('error', () => el.replaceWith(h('div', { class: 'ph look' }, 'Image unavailable')));
    return h('figure', {}, el, h('figcaption', {}, caption, t.credit ? h('span', { class: 'credit' }, ` · ${t.credit}`) : null));
  };
  return h('div', { class: 'pair' }, fig(render, 'Building-set render', renderMissing), fig(photo, 'Photo', 'No photo kept for this'));
}
const rideLink = (r: OwnLook['rides'][string] | undefined) => r ? { label: 'Ride past it', href: rideHref(r) } : undefined;

/** Described houses: generic-tier pands drawn from a HouseSpec, live and (separately) the staged preview. */
function describedSection(p: Props): HTMLElement | null {
  const d = p.described;
  if (!d) return null;
  const chips = (t: BuurtDescribed['live']) => h('div', { class: 'fieldchips' }, ...DESCRIBED_FIELDS.filter(f => t.fields[f]).map(f => h('span', {}, `${DESCRIBED_LABEL[f]} ${fmt(t.fields[f])}`)));
  const live = d.live, staged = d.staged;
  if (!live.pands && !staged?.pands) return null;
  return h('section', { class: 'sec', id: 'sec-described' },
    h('h3', {}, 'Houses with recorded details', live.pands ? h('span', { class: 'badge desc' }, `${pct(live.share)} in the game`) : null, staged?.pands ? h('span', { class: 'badge desc staged' }, `+${pct(staged.share)} ready but not in the game yet`) : null),
    h('p', { class: 'note' }, 'Still the plain city shape, but each house carries a written description: the details below are drawn from it instead of the period default. Models, row-of-houses sets and building types are counted under their own drawing types, not here.'),
    live.pands ? h('p', { class: 'dl-desc' }, `${plural(live.pands, 'building')} of ${fmt(p.pands)} in the game; ${fmt(live.photo)} read from the front, the rest register text.`) : null,
    live.pands ? chips(live) : null,
    staged?.pands ? h('p', { class: 'dl-desc' }, h('b', {}, 'Ready but not in the game yet: '), `${plural(staged.pands, 'more building')} would get recorded details from the sets once published.`) : null,
    staged?.pands ? chips(staged) : null);
}

function ownLook(p: Props, items: ContentItems): HTMLElement {
  const l = p.look, look = items.look, c = p.content;
  const head3 = (extra: Kid) => h('h3', {}, 'Own style', h('span', { class: `badge own ${l.status}` }, STATUS_LOOK[l.status]), extra);
  if (l.status === 'none') {
    return h('section', { class: 'sec', id: 'sec-look' }, head3(null),
      h('p', { class: 'small' }, 'No building set made for this district draws here: the buildings are plain shapes with period facade details, plus any landmark models and building sets listed below. ',
        h('a', { href: '#own-list' }, 'Neighbourhoods that have their own style'), '.'));
  }
  const cards: HTMLElement[] = [];
  for (const [id, n] of l.types) {
    const t = items.types[id], lt = look?.types[id];
    cards.push(h('article', { class: 'card look-card' },
      h('header', {}, h('h4', {}, id), h('span', { class: 'mut small' }, `${t ? `${t.district} house type` : 'house type of one row of houses'} · ${plural(n, 'building')} drawn here`)),
      pair(lt?.render, lt?.photo, 'No building set draws it'),
      t?.description ? h('p', { class: 'desc' }, t.description) : null,
      linkEls([...(lt?.links ?? []), rideLink(l.rides[`type:${id}`])].filter((x): x is Link => !!x))));
  }
  for (const [family, n] of l.designs) {
    // The design unit of this family drawn most here names the variant shown.
    const units = c.designs.filter(([u]) => u.startsWith(`${family}__`)).sort((a, b) => b[1] - a[1]);
    const unit = units[0]?.[0], d = unit ? items.designs[unit] : undefined;
    const variant = unit?.split('__').slice(0, 2).join('__') ?? '';
    const render = look?.designs[variant]?.render, photo = look?.families[family]?.photo;
    cards.push(h('article', { class: 'card look-card' },
      h('header', {}, h('h4', {}, family), h('span', { class: 'mut small' }, `Nieuw-West building type${units.length > 1 ? ` · ${units.length} variants` : d ? ` · ${d.variant}` : ''} · ${plural(n, 'building')} drawn here`)),
      pair(render, photo, 'No picture of this design'),
      d?.label ? h('p', { class: 'desc' }, d.label) : null,
      linkEls([...(d?.links ?? []), rideLink(l.rides[`design:${family}`])].filter((x): x is Link => !!x))));
  }
  for (const [face, n] of l.faces) {
    const f = items.faces[face];
    const model = f?.thumbs.find(t => t.label === 'Model') ?? (f?.chunk ? items.models[f.chunk]?.thumb : undefined), photo = f?.thumbs.find(t => t.label !== 'Model');
    cards.push(h('article', { class: 'card look-card' },
      h('header', {}, h('h4', {}, f?.title ?? face), h('span', { class: 'mut small' }, `house measurements on one row of houses · ${plural(n, 'building')} drawn here`)),
      pair(model, photo, 'No model picture'),
      linkEls([...(f?.links ?? []), rideLink(l.rides[`face:${face}`])].filter((x): x is Link => !!x))));
  }
  const summary = l.status === 'drawn'
    ? h('p', { class: 'small' }, h('b', {}, `${fmt(l.pands)} of ${plural(p.pands, 'building')} (${pct(l.share)})`), ` are drawn from ${l.districts.join(', ')}.`)
    : h('p', { class: 'small' }, 'House types or rows of houses are prepared for this neighbourhood, but no building set or building-type design draws a building here yet. Their entries are listed below.');
  return h('section', { class: 'sec', id: 'sec-look' }, head3(h('span', { class: 'count' }, cards.length ? String(cards.length) : '')), summary,
    cards.length ? h('div', { class: 'look-cards' }, ...cards.slice(0, SHOWN_LOOK)) : null,
    cards.length > SHOWN_LOOK ? h('details', { class: 'more' }, h('summary', {}, `${plural(cards.length - SHOWN_LOOK, 'more example')}`), h('div', { class: 'look-cards' }, ...cards.slice(SHOWN_LOOK))) : null);
}

function head(p: Props, onInspect?: (code: string) => void): HTMLElement {
  const btn = onInspect && p.pands ? h('button', { type: 'button', class: 'inspect-fp' }, 'Inspect outlines') : null;
  if (btn && onInspect) btn.addEventListener('click', () => onInspect(p.code));
  return h('header', { class: 'phead' },
    h('div', { class: 'phead-row' }, h('h2', {}, p.name), btn),
    h('p', { class: 'mut' }, [p.code, p.wijk, p.gebied, p.stadsdeel].filter(Boolean).join(' · ')));
}

const linkEls = (links: Link[]) => links.length ? h('p', { class: 'links' }, ...links.map(l => h('a', { href: l.href, ...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }, l.label))) : null;
function img(t: Thumb, cls = 'thumb'): HTMLElement {
  if (t.cell) {
    const [column, row, columns, rows] = t.cell, at = (i: number, n: number) => n > 1 ? `${100 * i / (n - 1)}%` : '0';
    const el = h('div', { class: `${cls} cell`, role: 'img', 'aria-label': t.label, title: t.label });
    Object.assign(el.style, { backgroundImage: `url("${t.src}")`, backgroundSize: `${columns * 100}% ${rows * 100}%`, backgroundPosition: `${at(column, columns)} ${at(row, rows)}` });
    return el;
  }
  const el = h('img', { src: t.src, alt: t.label, title: t.label, loading: 'lazy', decoding: 'async', class: cls });
  el.addEventListener('error', () => el.remove());
  return el;
}
const section = (id: string, title: string, count: number | string, ...kids: Kid[]) => h('section', { class: 'sec', id: `sec-${id}` }, h('h3', {}, title, h('span', { class: 'count' }, String(count))), ...kids);
const chip = (text: string, cls = 'chip') => h('span', { class: cls }, text);
const STATUS_TEXT: Record<string, string> = { installed: 'In the game', held: 'Kept back', staged: 'Ready but not in the game yet', authored: 'Prepared', discovery: 'Discovery only' };

function render(p: Props, items: ContentItems, onInspect?: (code: string) => void): HTMLElement[] {
  const c = p.content;
  const out: HTMLElement[] = [head(p, onInspect)];
  // numbers
  const max = Math.max(1, ...TIERS.map(t => p.tiers[t.id]));
  out.push(h('div', { class: 'nums' },
    h('dl', {},
      h('dt', {}, 'Buildings'), h('dd', {}, `${fmt(p.pands)} `, h('span', { class: 'mut' }, `(${fmt(p.minor)} sheds/annexes)`)),
      h('dt', {}, 'Model or building set'), h('dd', {}, `${pct(p.share)} `, h('span', { class: 'mut' }, `· ${pct(p.shareDefault)} in the default game`)),
      h('dt', {}, 'Repetition'), h('dd', {}, p.repetition.toFixed(2), h('span', { class: 'mut' }, ` · priority ${p.priority.toFixed(2)}`)),
      h('dt', {}, 'Repeats still plain'), h('dd', {}, `${fmt(p.repetitiveGeneric)} plain-shape buildings in the top repeat groups`),
      h('dt', {}, 'Top repeat groups'), h('dd', {}, p.clusters.map(k => `${k.key} (${k.n})`).join(', ') || '–'),
      h('dt', {}, 'Decade'), h('dd', {}, p.decade ? `${p.decade}s ` : '–', p.decade ? h('span', { class: 'mut' }, pct(p.decadeShare)) : null)),
    h('table', { class: 'tiers' }, h('tbody', {}, ...TIERS.map(t => h('tr', { class: t.defaultOn ? '' : 'off' },
      h('td', {}, t.label, t.defaultOn ? '' : ' (off by default)'), h('td', { class: 'n' }, fmt(p.tiers[t.id])),
      h('td', { class: 'bar' }, h('i', { style: `width:${p.tiers[t.id] ? Math.max(2, 100 * p.tiers[t.id] / max) : 0}%` }))))))));

  out.push(ownLook(p, items));
  const dsec = describedSection(p);
  if (dsec) out.push(dsec);
  const facesHere = new Set(c.faces.map(([id]) => id));
  const models = c.models.filter(([id]) => { const m = items.models[id]; return !(m?.tier === 'chunk' && facesHere.has(id.replace(/^chunk-face-/, ''))); });
  const anything = CONTENT_KINDS.some(k => c[k].length) || p.survey.streets.length;
  const cand = p.clusters[0] && parseClusterKey(p.clusters[0].key);
  const candidate = cand ? h('p', { class: 'cand' }, h('b', {}, 'Next suggested repeat group: '),
    `${cand.widthM}–${cand.widthM + 1} m wide × ${cand.heightM}–${cand.heightM + 3} m high, built ${cand.year}–${cand.year + 4}: ${plural(p.clusters[0].n, 'building')} in this neighbourhood's largest repeat group`,
    p.repetitiveGeneric ? ` (${fmt(p.repetitiveGeneric)} plain-shape buildings across its top three groups).` : '.') : null;

  if (!anything) {
    out.push(h('div', { class: 'empty' },
      h('p', {}, h('b', {}, 'Nothing yet. '), p.pands ? `Every one of the ${fmt(p.pands)} buildings here is drawn as a plain shape: no type library, row of houses, building-type design, model or landmark building set reaches this neighbourhood.` : 'This neighbourhood has no buildings in the BAG register map pieces.'),
      candidate ?? (p.pands ? h('p', { class: 'mut' }, 'No repeat group: the buildings here lack heights or build years.') : null)));
    return out;
  }
  out.push(h('nav', { class: 'jump' }, ...[
    ['look', 'Own style', p.look.types.length + p.look.designs.length + p.look.faces.length],
    ['types', 'Type libraries', c.types.length], ['faces', 'Rows of houses', c.faces.length], ['designs', 'Building types', c.designs.length],
    ['models', 'Models', models.length], ['kits', 'Landmark building sets', c.kits.length], ['surveys', 'Street surveys', p.survey.streets.length],
  ].filter(([, , n]) => n).map(([id, label, n]) => h('a', { href: `#sec-${id}` }, `${label} ${n}`))));

  if (c.types.length) out.push(section('types', 'Type libraries for rows of houses', c.types.length,
    h('p', { class: 'note' }, 'House types measured from photo strips; a type is listed when one of its example buildings stands in this neighbourhood.'),
    ...c.types.map(([id, n]) => {
      const t = items.types[id];
      if (!t) return null;
      const here = t.exemplars.filter(e => e.buurt === p.code);
      const shown = (here.length ? here : t.exemplars).slice(0, 6);
      return h('article', { class: 'card' },
        h('header', {}, h('h4', {}, id), h('span', { class: 'mut' }, `${t.district}${t.era ? ` · ${t.era[0] === t.era[1] ? t.era[0] : `${t.era[0]}–${t.era[1]}`}` : ''} · ${plural(n, 'example building')} here`)),
        h('p', { class: 'desc' }, t.description),
        t.swatches.length ? h('div', { class: 'swatches' }, ...t.swatches.map(s => h('div', { class: 'pal', title: s.name }, h('span', { class: 'pname' }, s.name),
          ...s.colors.map(([role, col]) => h('span', { class: 'sw', style: `background:${col}`, title: `${role} ${col}` }))))) : null,
        t.kitKeys.length ? h('div', { class: 'chips' }, ...t.kitKeys.map(k => chip(k))) : null,
        h('div', { class: 'ex' }, h('span', { class: 'lbl' }, here.length ? 'Examples here' : 'Examples (elsewhere)'),
          ...shown.map(e => e.thumb ? h('figure', {}, img(e.thumb), h('figcaption', {}, `…${e.pand.slice(-6)}`)) : chip(`building …${e.pand.slice(-6)}`, 'chip pand')),
          shown.some(e => e.thumb) ? null : h('span', { class: 'mut small' }, 'No photo kept for these buildings yet.')),
        t.faces.length ? h('p', { class: 'small' }, 'From rows of houses: ', ...t.faces.map((fid, i) => [i ? ', ' : '', facesHere.has(fid) ? h('a', { href: `#face-${fid}` }, fid) : fid]).flat()) : null);
    })));

  if (c.faces.length) out.push(section('faces', 'Rows of houses', c.faces.length,
    ...c.faces.map(([id, n]) => {
      const f = items.faces[id];
      if (!f) return null;
      return h('article', { class: 'card', id: `face-${id}` },
        h('header', {}, h('h4', {}, f.title), h('span', { class: `badge ${f.status}` }, STATUS_TEXT[f.status] ?? f.status)),
        h('p', { class: 'mut small' }, `${id} · ${n} of ${plural(f.pands, 'building')} here`),
        h('p', { class: 'small' }, f.note),
        f.thumbs.length ? h('div', { class: 'strip' }, ...f.thumbs.map(t => h('figure', {}, img(t, 'wide'), h('figcaption', {}, t.label)))) : null,
        linkEls(f.links));
    })));

  if (c.designs.length) out.push(section('designs', 'Building-type designs', c.designs.length,
    h('p', { class: 'note' }, 'Pattern-based post-war building types placed on BAG building outlines (drawn by default since 2026-10-16).'),
    h('div', { class: 'rows' }, ...c.designs.map(([unit, n]) => {
      const d = items.designs[unit];
      if (!d) return null;
      const row = h('article', { class: 'row' },
        h('div', {}, h('b', {}, d.family), h('span', { class: 'mut small' }, ` · ${d.variant}${d.storeys ? ` · ${d.storeys} storeys` : ''}${d.roof ? ` · ${d.roof} roof` : ''}${unit.split('__').slice(4).map(x => ` · ${x}`).join('')}`),
          h('p', { class: 'small' }, d.label)),
        h('div', { class: 'cnt' }, h('b', {}, fmt(n)), h('span', { class: 'mut small' }, ` here / ${fmt(d.instances)}`)));
      if (d.preview) {
        const btn = h('button', { type: 'button', class: 'prev' }, 'Preview 3D');
        btn.addEventListener('click', () => {
          const open = row.querySelector('iframe');
          if (open) { open.remove(); btn.textContent = 'Preview 3D'; return; }
          row.append(h('iframe', { src: d.preview!, title: `3D preview of ${unit}`, loading: 'lazy' })); btn.textContent = 'Close preview';
        });
        row.append(h('p', { class: 'links' }, btn, ...d.links.map(l => h('a', { href: l.href }, l.label))));
      }
      return row;
    }))));

  if (models.length) {
    const byTier = new Map<string, [string, number][]>();
    for (const m of models) { const t = items.models[m[0]]?.tier ?? 'bespoke'; byTier.set(t, [...(byTier.get(t) ?? []), m]); }
    out.push(section('models', 'Placed models', models.length,
      ...TIERS.filter(t => byTier.has(t.id)).map(t => h('div', { class: 'grp' }, h('h5', {}, t.label, t.defaultOn ? '' : ' (off by default)'),
        h('div', { class: 'tiles' }, ...byTier.get(t.id)!.map(([id]) => {
          const m = items.models[id];
          return h('article', { class: 'tile' }, m.thumb ? img(m.thumb) : h('div', { class: 'ph' }, 'no photo'),
            h('div', {}, h('b', { title: m.name }, m.name), m.about ? h('p', { class: 'small about', title: m.about }, m.about) : null, h('p', { class: 'mut small id' }, id), linkEls(m.links)));
        }))))));
  }

  if (c.kits.length) out.push(section('kits', 'Landmark building sets', c.kits.length,
    h('ul', { class: 'plain' }, ...c.kits.map(([name, n]) => {
      const k = items.kits[name];
      return h('li', {}, h('b', {}, name), h('span', { class: 'mut small' }, ` · ${plural(n, 'building')} · ${k?.hand ? 'individually modelled building set' : 'standard building set (no gallery page)'}`), ' ', ...(k?.links ?? []).map(l => h('a', { href: l.href }, l.label)));
    }))));

  if (p.survey.streets.length) out.push(section('surveys', 'Street surveys', p.survey.streets.length,
    h('p', { class: 'small' }, `${plural(p.survey.pands, 'building')} here appear in a street survey; ${plural(p.types.pands, 'building')} are type examples; ${plural(p.faces, 'building')} in a row of houses.`),
    h('ul', { class: 'plain' }, ...p.survey.streets.map(s => {
      const links = items.surveys[s]?.links ?? [];
      return h('li', {}, links.length ? h('a', { href: links[0].href }, s) : s, links.length ? '' : h('span', { class: 'mut small' }, ' (survey data only; not on the House rows page yet)'));
    }))));

  if (candidate) out.push(section('next', 'Next suggested repeat group', '', candidate));
  return out;
}

main().catch(err => {
  state.errors.push(String(err));
  const el = document.getElementById('panel');
  if (el) el.replaceChildren(h('p', { class: 'err' }, `Could not load the map: ${err}`));
});
