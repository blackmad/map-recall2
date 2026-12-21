// Quick review tool for the viaduct work (lane viaduct-layers, worktree vibe/viaduct-investigation).
// For each problem spot, renders the top-down raster AND a riding-surface height profile along the road in
// question, in three build variants, and composes an HTML gallery to judge them side by side (the judgment
// TODO #178 asks for, beside the orthophoto). The profile is what shows a viaduct fix: a top-down raster
// cannot show the road diving into the DTM sag.
//
//   node --import tsx scripts/own-ground/review-viaducts.ts [--spots=hsw,busstation] [--variants=a,b,c]
//        [--res=0.5] [--out=artifacts/viaduct-review]
//
// Variants run as separate processes in parallel (one --variants=X each); each writes a partial JSON and
// the last to finish composes index.html once every requested variant has its partial.
//
// Variants: a = current build (dryWayDecks off), b = ?dryWayDecks=1 with the old roadBelow gate
// (dryDeckUnder: false), c = ?dryWayDecks=1 with the under-pass relaxation (groundStore dryDeckUnder,
// default on). All build with roads: true (the game's roads-v1 default; the dry-deck gate needs it).
// Open <out>/index.html in a browser when done.
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { renderView, png } from './render-topdown.ts';

const ROOT = 'public/data/extracts/amsterdam';
const readExtract = async (path: string) => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

interface Profile { key: string; label: string; from: [number, number]; to: [number, number] }
interface Spot { key: string; name: string; lng: number; lat: number; half: number; note: string; profiles: Profile[] }
const SPOTS: Spot[] = [
  { key: 'hsw', name: 'A10 × Henk Sneevlietweg', lng: 4.8409, lat: 52.3456, half: 150,
    note: 'The screenshot crossing. On origin/main (f375e1153e) the HSW ways already draw by default through the reviewed crossing register (decksOverFloors: the record henk-sneevlietweg-a10-junction has side-street spans over a lowered floor, so all sibling decks draw) — variants A/B/C should all show the deck and the lifted profile. This lane must not regress it.',
    profiles: [
      { key: 'hsw', label: 'Henk Sneevlietweg E–W over the A10', from: [4.84058, 52.34558], to: [4.84142, 52.34557] },
      { key: 'a10', label: 'A10 N–S through the crossing', from: [4.84090, 52.3442], to: [4.84090, 52.3470] },
    ] },
  { key: 'weesp', name: 'Mariahoeveweg over the motorway (Weesp)', lng: 5.04696, lat: 52.32865, half: 120,
    note: 'Clean under-pass case outside the register: way 1161226565 is bridge=yes layer=1 over the at-grade motorway (no bridge tag). Old gate (B) refuses it — the motorway ground carriage lies under the way; the relaxation (C) decks it. Pinned in viaductUnderPass.test.ts.',
    profiles: [{ key: 'maria', label: 'Mariahoeveweg along way 1161226565 over the motorway', from: [5.046235, 52.328279], to: [5.04763, 52.32902] }] },
  { key: 'busstation', name: 'Vertrekpassage bus station (Centraal IJzijde)', lng: 4.9005, lat: 52.3785, half: 110,
    note: 'TODO #178 review spot. Bus decks bridge=yes L1/L2 over the station; the original slivers/hairlines case. Watch for thin deck pieces and decks over ground roads that run along beneath.',
    profiles: [{ key: 'station', label: 'N–S through the bus station', from: [4.9005, 52.3772], to: [4.9005, 52.3798] }] },
  { key: 'ijtunnel', name: 'IJtunnel north — Nieuwe Leeuwarderweg 1221605945', lng: 4.9319, lat: 52.4014, half: 150,
    note: 'Named failure mode: an early dry deck dove to the trench floor at 22% (DRY_DECK_MAX_GRADE 0.12 was added for it). The fix gains a 101.8 m deck at 8% grade here — judge whether it matches the orthophoto.',
    profiles: [{ key: 'nlw', label: 'Nieuwe Leeuwarderweg along way 1221605945', from: [4.93141, 52.40099], to: [4.93242, 52.40179] }] },
  { key: 'jvh', name: 'Johan van Hasseltweg (Noord)', lng: 4.9195, lat: 52.3892, half: 120,
    note: 'Claim interaction: the fix gains way 604753323 a deck; siblings 604753328/332/334 lose theirs to the claim system (second-bridge guard near the measured canal bridge). Net one deck instead of three — judge coverage.',
    profiles: [{ key: 'jvh', label: 'E–W across the viaduct complex', from: [4.91898, 52.38944], to: [4.92057, 52.38879] }] },
  { key: 'ijdoornlaan', name: 'IJdoornlaan (Noord)', lng: 4.9125, lat: 52.4117, half: 120,
    note: 'Two secondary bridge=yes L1 ways (7376365, 322903998) gain short dry decks (6.5-6.9 m).',
    profiles: [{ key: 'ijd', label: 'E–W through both gained ways', from: [4.9110, 52.4124], to: [4.9139, 52.4107] }] },
  { key: 'westrandweg', name: 'Westrandweg', lng: 4.7585, lat: 52.3690, half: 150,
    note: 'TODO #178 review spot: curved viaduct chains (need AHN DSM deck heights per TODO). Mostly water decks here; compare variants for regressions.',
    profiles: [{ key: 'west', label: 'N–S through the Westrandweg crossing', from: [4.7585, 52.3675], to: [4.7585, 52.3705] }] },
];

const VARIANTS = [
  { key: 'a', label: 'A — current build (dryWayDecks off)', options: { roads: true } as const },
  { key: 'b', label: 'B — ?dryWayDecks=1, old roadBelow gate', options: { roads: true, dryWayDecks: true, dryDeckUnder: false } as const },
  { key: 'c', label: 'C — ?dryWayDecks=1 + under-pass fix (dryDeckUnder)', options: { roads: true, dryWayDecks: true } as const },
];

const argOf = (k: string, d: string) => { const a = process.argv.find(v => v.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const onlySpots = argOf('spots', '').split(',').filter(Boolean);
const onlyVariants = argOf('variants', '').split(',').filter(Boolean);
const res = Number(argOf('res', '0.5')) || 0.5;
const outDir = argOf('out', 'artifacts/viaduct-review');

const spots = SPOTS.filter(s => !onlySpots.length || onlySpots.includes(s.key));
const variants = VARIANTS.filter(v => !onlyVariants.length || onlyVariants.includes(v.key));
mkdirSync(outDir, { recursive: true });

/** Sample ground and riding-surface height every `step` metres along a lng/lat line. */
function sampleProfile(store: GroundStore, from: [number, number], to: [number, number], step = 2) {
  const [x0, y0] = toLocal(from[0], from[1]), [x1, y1] = toLocal(to[0], to[1]);
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step));
  const pts: { d: number; g: number; h: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    pts.push({ d: t * len, g: store.surface.ground(x, y), h: store.surface.height(x, y) });
  }
  return { len, pts };
}

/** An SVG chart of one profile: ground (grey) and riding surface (blue), metres. */
function chartSvg(label: string, len: number, pts: { d: number; g: number; h: number }[]): string {
  const W = 560, H = 150, L = 44, R = 10, T = 18, B = 22;
  const all = pts.flatMap(p => [p.g, p.h]);
  let lo = Math.min(...all), hi = Math.max(...all);
  if (hi - lo < 1) { hi += 0.5; lo -= 0.5; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const X = (d: number) => L + (W - L - R) * (d / (len || 1));
  const Y = (z: number) => T + (H - T - B) * (1 - (z - lo) / (hi - lo));
  const line = (k: 'g' | 'h', colour: string) => `<polyline fill="none" stroke="${colour}" stroke-width="1.6" points="${pts.map(p => `${X(p.d).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(' ')}"/>`;
  const ticks = [lo, (lo + hi) / 2, hi].map(z => `<text x="4" y="${(Y(z) + 3).toFixed(1)}" font-size="9" fill="#888">${z.toFixed(1)}</text><line x1="${L}" y1="${Y(z).toFixed(1)}" x2="${W - R}" y2="${Y(z).toFixed(1)}" stroke="#333" stroke-width="0.5"/>`).join('');
  return `<svg width="${W}" height="${H}" style="background:#141416;border:1px solid #444;border-radius:6px">
<text x="${L}" y="12" font-size="10" fill="#aaa">${label} — grey: ground (DTM), blue: riding surface; metres</text>
${ticks}${line('g', '#9a9aa2')}${line('h', '#5aa9e6')}
<text x="${W - R - 60}" y="${H - 6}" font-size="9" fill="#888">0–${len.toFixed(0)} m</text></svg>`;
}

async function main(): Promise<void> {
  // A fresh store per spot-variant: prepared cells accumulate in a store (the game streams and releases
  // them; this tool does not), and the dense spots (Centraal) would otherwise grind under GC pressure.
  // Workers for different variants run as separate processes (--variants=a etc.); each writes a partial
  // and the last one to finish composes the gallery once every requested variant has one.
  for (const v of variants) { try { rmSync(join(outDir, `partial-${v.key}.json`)); } catch {} }
  for (const v of variants) {
    const results: { spot: Spot; variant: (typeof VARIANTS)[number]; img: string; charts: string[] }[] = [];
    for (const s of spots) {
      const t0 = Date.now();
      const store = new GroundStore(readExtract, { ...v.options });
      await store.init();
      const { rgb, w, h } = await renderView(store, s.lng, s.lat, s.half, res);
      const img = `${s.key}-${v.key}.png`;
      writeFileSync(join(outDir, img), png(w, h, rgb));
      const charts = s.profiles.map(p => {
        const { len, pts } = sampleProfile(store, p.from, p.to);
        return chartSvg(p.label, len, pts);
      });
      results.push({ spot: s, variant: v, img, charts });
      console.log(`${s.key}-${v.key} rendered + ${charts.length} profile(s) (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    }
    writeFileSync(join(outDir, `partial-${v.key}.json`), JSON.stringify(results.map(r => ({ spot: r.spot.key, variant: r.variant.key, img: r.img, charts: r.charts }))));
  }

  // Compose the gallery once every requested variant has its partial (parallel workers: the last one wins).
  if (!variants.every(v => existsSync(join(outDir, `partial-${v.key}.json`)))) {
    console.log('partial written; gallery composes when all requested variants have one');
    return;
  }
  const all: { spot: Spot; variant: (typeof VARIANTS)[number]; img: string; charts: string[] }[] = [];
  for (const v of variants) {
    const partial = JSON.parse(readFileSync(join(outDir, `partial-${v.key}.json`), 'utf8')) as { spot: string; variant: string; img: string; charts: string[] }[];
    for (const r of partial) {
      const spot = SPOTS.find(s => s.key === r.spot)!, variant = VARIANTS.find(q => q.key === r.variant)!;
      all.push({ spot, variant, img: r.img, charts: r.charts });
    }
  }

  const rows = spots.map(s => {
    const cells = variants.map(v => {
      const r = all.find(q => q.spot.key === s.key && q.variant.key === v.key);
      if (!r) return '';
      return `<figure><img src="${r.img}" alt="${s.name} ${v.key}"><figcaption>${v.label}</figcaption>${r.charts.join('')}</figure>`;
    }).join('\n');
    return `<section><h2>${s.name} <span class="coord">${s.lng}, ${s.lat}</span></h2><p class="note">${s.note}</p><div class="row">${cells}</div></section>`;
  }).join('\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Viaduct review — lane viaduct-layers</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;margin:24px;background:#1c1c1e;color:#e8e8ea}
h1{font-size:20px} h2{font-size:16px;margin:28px 0 4px} .coord{color:#888;font-weight:400;font-size:12px}
.note{color:#b9b9c0;max-width:1100px;margin:4px 0 10px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}
figure{margin:0;flex:1 1 340px;min-width:300px;max-width:560px}
img{width:100%;image-rendering:pixelated;border:1px solid #444;border-radius:6px;background:#111;display:block}
svg{display:block;margin-top:6px;max-width:100%}
figcaption{color:#9a9aa2;font-size:12px;margin:4px 0}
code{background:#2a2a2e;padding:1px 5px;border-radius:4px}
</style></head><body>
<h1>Viaduct review — dry way decks over land (lane viaduct-layers)</h1>
<p>Top-down rasters plus riding-surface height profiles (<code>render-topdown.ts --roads</code>, the game's roads-v1 default).
Variant A is the current build; B turns on <code>?dryWayDecks=1</code> with the old <code>roadBelow</code> gate;
C is B plus the under-pass relaxation (<code>groundStore dryDeckUnder</code>: a layer-0 ground way crossing under the
bridge way no longer blocks its dry deck). City-wide bridge-way census: A 1358/5666 decked, B 1930, C 1936
(the fix gains 9 ways; 3 siblings lose decks to the claim system). Of the 144 <code>bridge=viaduct</code> ways:
A 31, B 108, C 108. <b>The profile charts are the point:</b> grey is the DTM ground, blue is the riding surface —
a viaduct that exists shows blue held level above grey; a missing one shows blue diving into the sag.</p>
${rows}
<p style="color:#888;margin-top:32px">Re-run: <code>node --import tsx scripts/own-ground/review-viaducts.ts</code>
(flags: <code>--spots=</code>, <code>--variants=</code>, <code>--res=</code>, <code>--out=</code>).
Generated ${new Date().toISOString()}.</p>
</body></html>`;
  writeFileSync(join(outDir, 'index.html'), html);
  console.log(`\nGallery: ${join(outDir, 'index.html')}`);
}
main().catch(e => { console.error(e); process.exit(1); });
