// Blind ground sheets (Lane L, the looks gate): before = the default drawing, after = a flag set (or a branch's dev
// server), the same camera and wait on both, shuffled per place, the key kept off the sheet. A fresh reviewer reads the
// sheets with scripts/crossings/deck-blind-review-prompt.md; scripts/crossings/parse-deck-review.ts applies the key.
//
//   node --import tsx scripts/ground-sheet/sheet.ts --set=decks --after='dryWayDecks=registered' [--out=artifacts/viaducts/blind]
//   … --set=places   (the pinned places, scripts/ground-sheet/places.ts)        … --set=levels (the level model's places)        … --set=v2 (the baked ground v2 cells' places)
//   --after-url=http://127.0.0.1:4400     the after from another checkout's dev server (with --after flags or none)
//   --before=<flags>                      the before's flags (default none: the default drawing)
//   --before-bundles=<dir>                the before page loads /canal-drive/js/*.bundle.js from dir where it has one (e.g. main's
//                                         committed bundles, `git show main:<bundle>`): before = main, after = this checkout
//   --before-files=<dir>                  the before page loads any /canal-drive/ file named in dir from there (main's model GLB and manifest)
//   --set=ij                              David's IJ viaduct notes of 2026-12-18 at their own poses (places.ts IJ_NOTE_PLACES)
//   --base=http://127.0.0.1:5298          this checkout's dev server (the before; the after too unless --after-url)
//   --only=id,id  --since=<old runtime.json>  (decks: only records new or changed since that file)  --everywhere (not only the A10 ring)
//   --serve=/data/extracts/amsterdam/ground-v2/=<dir>   serve staged files to both pages (never copied into public/)
//   --stage=shoot|sheets (default both)  --resume (keep frames already shot)  --seed=<s> (default: the out folder)
//   --one-rider (one rider pose per place, under the deck else on it, and the aerial)
//   --rider-only (desktop: the rider pose only, no aerial row)    --set=tears (the seam-tears places; before=seamSkirts=0)
//   --raw=<dir> (default <out>-raw: the named frames the reviewer must not see)  --devices=desktop,phone  --jobs=2 (desktop pages per side)
//
// Writes <out>/<nn>.jpg, <out>/key.json (n → which panel is the after, and the frame hashes) and <out>/manifest.json
// (n → place id, at, poses). A rerun keeps each place's number; new places take the next numbers.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OrthoTiles } from '../own-ground/ortho.ts';
import { posesFor, type Poses } from './poses.ts';
import { deckPlaces, type Place } from './sets.ts';
import { composeSheet, readJson, type Key, type Manifest } from './compose.ts';
import { DEVICE_POSES, shootAll, type Device, type Side } from './shoot.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const has = (n: string) => process.argv.includes(`--${n}`);

export async function placesFor(set: string): Promise<{ places: Place[]; skipped: { id: string; why: string }[] }> {
  const only = arg('only')?.split(',');
  if (set === 'decks') return deckPlaces({ runtime: arg('runtime'), only, since: arg('since'), everywhere: has('everywhere') });
  const mod = await import('./places.ts') as { pinnedPlaces(set: string): Promise<Place[]> };
  const all = await mod.pinnedPlaces(set);
  return { places: all.filter(p => !only || only.includes(p.id)), skipped: [] };
}

export async function main(): Promise<void> {
  const t0 = Date.now();
  const set = arg('set') ?? 'decks', out = arg('out') ?? (set === 'decks' ? 'artifacts/viaducts/blind' : `artifacts/ground-sheet/${set}/blind`);
  const raw = arg('raw') ?? `${out}-raw`, seed = arg('seed') ?? out, base = arg('base') ?? 'http://127.0.0.1:5298';
  const beforeQuery = arg('before') ?? '', afterQuery = arg('after') ?? '', afterBase = arg('after-url') ?? base;
  if (afterQuery === beforeQuery && afterBase === base && !arg('before-bundles') && !arg('before-files')) throw new Error('--after=<flags> or --after-url=<dev server>: the after must differ from the before');
  const stage = arg('stage');
  const { places, skipped } = await placesFor(set);
  for (const s of skipped) console.log(`skip ${s.id}: ${s.why}`);
  // `--one-rider`: one rider pose per place (under the deck, else on it) and the aerial.
  const oneRider = (q: ReturnType<typeof posesFor>) => (has('one-rider') && q.under ? { under: q.under, air: q.air } : q);
  if (has('rider-only')) DEVICE_POSES.desktop = ['under'];
  // `closeM`: stand that far from the place along the approach heading instead of STAND_M.
  const close = (p: Place, q: Poses): Poses => {
    if (!p.closeM || !q.under) return q;
    const t = (q.under.heading * Math.PI) / 180, m = p.closeM;
    return { ...q, under: { ...q.under, at: [+(p.at[0] - (m * Math.sin(t)) / (111320 * Math.cos((p.at[1] * Math.PI) / 180))).toFixed(7), +(p.at[1] - (m * Math.cos(t)) / 110540).toFixed(7)], via: `${q.under.via}, ${m} m from the place` } };
  };
  const posed = places.map(p => ({ ...p, poses: p.rider ? { under: p.rider, air: posesFor(p.geometry).air } : oneRider(close(p, posesFor(p.geometry))) }));
  console.log(`${posed.length} places (${set}); after = ${afterBase === base ? '' : `${afterBase} `}${afterQuery || '(no flags)'}`);
  const manifest = readJson<Manifest>(join(out, 'manifest.json'), {}), key = readJson<Key>(join(out, 'key.json'), {});
  const numberOf = new Map(Object.entries(manifest).map(([n, m]) => [m.id, Number(n)]));
  let next = Math.max(0, ...numberOf.values()) + 1;
  for (const p of posed) if (!numberOf.has(p.id)) numberOf.set(p.id, next++);
  if (stage !== 'sheets') {
    const beforeBundles = arg('before-bundles'), beforeFiles = arg('before-files');
    const sides: Side[] = [{ name: 'before', base, query: beforeQuery, ...(beforeBundles ? { bundles: beforeBundles } : {}), ...(beforeFiles ? { files: beforeFiles } : {}) }, { name: 'after', base: afterBase, query: afterQuery }];
    const serve = process.argv.filter(a => a.startsWith('--serve=')).map(a => { const [prefix, dir] = a.slice(8).split('='); return { prefix, dir }; });
    const devices = (arg('devices')?.split(',') ?? ['desktop', 'phone']) as Device[];
    const frames = await shootAll(sides, posed, { raw, serve, resume: has('resume'), log: s => console.log(`  ${s}`) }, devices, Number(arg('jobs') ?? 2));
    const bad = Object.entries(frames).filter(([, v]) => 'error' in (v as object) || !(v as { settled: boolean }).settled);
    console.log(`shot ${Object.keys(frames).length} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min; ${bad.length} not settled or failed${bad.length ? `: ${bad.map(([k]) => k).join(', ')}` : ''}`);
  }
  if (stage !== 'shoot') {
    const ortho = new OrthoTiles();
    for (const p of posed) {
      const n = numberOf.get(p.id)!;
      const r = await composeSheet(n, p, raw, out, seed, ortho);
      if (!r.rows.length) { console.log(`  ${p.id}: no frames, no sheet`); continue; }
      manifest[n] = { id: p.id, at: p.at, source: p.source, poses: p.poses, rows: r.rows, ortho: r.ref.ortho, ...(r.ref.panorama ? { panorama: r.ref.panorama } : {}), frames: Object.fromEntries(r.rows.map(row => [row, `${raw}/${p.id}/{before,after}-${row}.png`])) };
      key[n] = r.key;
      console.log(`  ${String(n).padStart(2, '0')} ${p.id}: ${r.rows.join(', ')}${r.missing.length ? `; missing ${r.missing.join(', ')}` : ''}`);
    }
    const sorted = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort((a, b) => Number(a[0]) - Number(b[0])));
    writeFileSync(join(out, 'manifest.json'), JSON.stringify({ ...sorted(manifest) }, null, 1));
    writeFileSync(join(out, 'key.json'), JSON.stringify({ ...sorted(key) }, null, 1));
    console.log(`sheets in ${out}; key ${join(out, 'key.json')}; manifest ${join(out, 'manifest.json')}`);
  }
  console.log(`done in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}

if (/ground-sheet\/sheet\.ts$/.test(process.argv[1] ?? '')) await main();
