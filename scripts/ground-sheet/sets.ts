// Place sets for the blind ground sheets (Lane L). Each place has a stable id, an `at` and the geometry its poses come from.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal, waterTest } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { CrossingRuntime, CrossingRuntimeFile } from '../../src/canalRecall/ownGround/crossings.ts';
import { ROAD_CARRIES } from '../../src/canalRecall/ownGround/registeredDecks.ts';
import { insideA10, type LngLat, type PlaceGeometry, type RiderPose } from './poses.ts';

/** check:viaducts NAMED_PLACES (scripts/own-ground/check-viaducts.ts, which runs on import): always on the deck sheet. */
const NAMED_RECORDS = ['overschiestraat-underpass', 'a10-changiweg-over-rail', 'jan-van-galenstraat-ring-rail'];

export interface Place { id: string; at: LngLat; geometry: PlaceGeometry; source: string; /** An exact rider pose (a feedback note's): the only rider frame, beside the aerial. */ rider?: RiderPose; /** Stand this far from `at` along the approach (default STAND_M). */ closeM?: number }

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/** A runtime record as a place: its deck rings and street level. */
export function recordPlace(r: CrossingRuntime, source: string): Place {
  const su = r.heights.streetsUnder?.map(s => s.nap) ?? [];
  const streetNAP = r.heights.streetUnder ?? (su.length ? Math.min(...su) : undefined);
  return { id: r.id, at: r.at, source, geometry: { at: r.at, decks: r.plan.decks.map(d => ({ ring: d.ring, road: ROAD_CARRIES.has(d.carries) })), ...(streetNAP !== undefined ? { streetNAP } : {}) } };
}

/**
 * The registered records `?dryWayDecks=registered` draws, as check:viaducts picks them (scripts/own-ground/check-viaducts.ts):
 * reviewed, not level or none, with decks, at least one deck ring's centre off the water. Inside the A10 (and on it)
 * (and the named places of check:viaducts) unless `everywhere`. `since`: only records missing from, or changed since, that runtime file.
 */
export async function deckPlaces(opts: { runtime?: string; only?: string[]; since?: string; everywhere?: boolean } = {}): Promise<{ places: Place[]; skipped: { id: string; why: string }[] }> {
  const file = JSON.parse(readFileSync(opts.runtime ?? 'data/crossings/runtime.json', 'utf8')) as CrossingRuntimeFile;
  const old = opts.since ? new Map((JSON.parse(readFileSync(opts.since, 'utf8')) as CrossingRuntimeFile).records.map(r => [r.id, JSON.stringify(r)])) : null;
  const probe = new GroundStore(read, { parks: false, roads: false, rails: false });
  await probe.init();
  const places: Place[] = [], skipped: { id: string; why: string }[] = [];
  for (const r of file.records) {
    if (!r.reviewed || r.kind === 'level' || r.kind === 'none' || !r.plan.decks.length) continue;
    if (opts.only && !opts.only.includes(r.id)) continue;
    if (old && old.get(r.id) === JSON.stringify(r)) continue;
    if (!opts.everywhere && !insideA10(r.at) && !NAMED_RECORDS.includes(r.id)) { skipped.push({ id: r.id, why: 'outside the A10 ring' }); continue; }
    const centres = r.plan.decks.map(d => { const p = d.ring.map(q => toLocal(q[0], q[1])); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] as [number, number]; });
    const polys = (await Promise.all([...new Set(centres.map(c => probe.cellAt(c[0], c[1])))].map(k => probe.waterCell(k)))).flatMap(w => w?.polygons ?? []);
    const wet = waterTest(polys as [number, number][][][]);
    if (!centres.some(c => !wet(c[0], c[1]))) { skipped.push({ id: r.id, why: 'every deck over water (not a dry deck)' }); continue; }
    places.push(recordPlace(r, 'runtime'));
  }
  return { places, skipped };
}
