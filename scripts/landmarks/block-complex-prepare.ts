/**
 * One 3DBAG shell for a housing complex over many BAG panden (lane blocks-spaarndam-20261206; burgerziekenhuis-prepare.ts and
 * pentagon-prepare.ts for N panden).
 *
 *   node --import tsx scripts/landmarks/block-complex-prepare.ts <id> <pand>,<pand>,... [--complex=<pand>,<pand>,...]
 *
 * Runs bag-shell-prepare.ts for each pand (BAG PDOK WFS CC0, 3DBAG LoD2.2 CC BY 4.0; cached in .cache/pand-reference) and
 * merges them into scripts/landmarks/<id>-footprints.json. Frame: x east, z south, metres from the vertex average of the
 * members' anchors (RD); y above the complex's ground, the mean of the members' 3DBAG grounds (each member's surfaces are
 * lifted by its own ground minus that mean, so a court wall and a street wall meet at one height). A wall lying on another
 * member's outline (every vertex within 0.3 m of it: the party walls between the houses) is inside the complex and dropped.
 * `bagId` is the first pand, `extraBagIds` the rest, `nativeRings`/`facadeRings` one per pand (catalogue-entry-from-shell.ts
 * then suppresses every pand and writes a MultiPolygon footprint).
 *
 * --complex: the model is one part of a complex too large for one model's budget (split per front). The frame is then the
 * whole complex's (mean of all its panden's anchors and grounds), so every part shares one set of front lines; walls on the
 * part's own members' outlines are dropped; a wall against another part of the complex is kept (each part stands closed on
 * its own gallery card) and the builder draws it plain; `complexRings` holds every member's ring (a court test sees the
 * whole court, a seam test the other parts).
 *
 * --merge-coplanar (lane blocks-spaarndam2-20261206): two quad walls of neighbouring members that share a vertical edge and
 * stand in one plane (within 3 cm; tops and feet meeting and continuing within 25 cm, the members' own 3DBAG grounds and
 * roof feet differ by that much) are one wall. De Bazel's woonblok C puts the party
 * line through the staircases, so a staircase window straddled two walls and the hand-block kit cut a slit on each side.
 * Absent: unchanged.
 *
 * --foot-to-ground (same lane): a member standing higher than the complex's mean ground (woonblok C's dike corner, 02016,
 * 1.6 m up) has the feet of its walls brought down to y = 0, so it does not float over the flat game ground. Absent: unchanged.
 *
 * --surface-pand (lane blocks-epen-diamant-20261206): also write `surfacePand`, the member index of every surface, so a
 * builder can close the seams between members (multi-pand-shell-prepare's snapAcrossPands). The surfaces are already on the
 * complex's common ground: the builder must not level them again. Absent: unchanged.
 * (Lane blocks-gratama-olympia-20261206 uses the same `surfacePand`, prepared with --surface-pand.)
 *
 * --party-tol=<m> (lane blocks-gulden-pijp-20261207): the distance within which every vertex of a wall must lie on another
 * member's outline for the wall to count as a party wall and be dropped. At the default 0.3 m both walls of a 0.1-0.25 m wedge
 * between two BAG outlines were dropped, which opened a full-height slot (gulden-helst-noord, Lutmastraat x 4, 7 m long);
 * 0.15 m is multi-pand-shell-prepare's tolerance. Absent: 0.3 m, unchanged.
 *
 * --party=shell (same lane): drop the party walls between the part's own members with multi-pand-shell-prepare's
 * dropPartyWalls instead (0.15 m, pand behind, matching wall on the same line reaching this wall's top; unbacked stretches
 * kept). A taller corner house's wall above its lower neighbour's roof is then kept: the plain rule dropped it and left a
 * 9.6 x 6 m opening to the sky (gulden-helst-noord, Tweede Van der Helststraat corner). Overrides --party-tol. Absent: unchanged.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {rdToLngLat} from '../../src/canalRecall/rdCoordinates.ts';
import {mergeCoplanar} from '../pand-reference/union-footprint.ts';
import {dropPartyWalls} from './multi-pand-shell-prepare.ts';

const ID = process.argv[2], PANDS = (process.argv[3] ?? '').split(',').filter(Boolean);
const MERGE = process.argv.includes('--merge-coplanar'), FOOT = process.argv.includes('--foot-to-ground'), PAND_OF = process.argv.includes('--surface-pand');
const PARTY_TOL = Number(process.argv.find(a => a.startsWith('--party-tol='))?.slice(12) ?? 0.3);
const SHELL_PARTY = process.argv.includes('--party=shell');
const COMPLEX = (process.argv.find(a => a.startsWith('--complex='))?.slice(10) ?? '').split(',').filter(Boolean);
const ALL = [...PANDS, ...COMPLEX.filter(p => !PANDS.includes(p))];
if (!ID || !PANDS.length) { console.error('usage: block-complex-prepare.ts <id> <pand>,<pand>,...'); process.exit(2); }
const OUT = `scripts/landmarks/${ID}-footprints.json`;
type Surf = {type: string; rings: number[][][]};
type Src = {bagId: string; anchorRD: number[]; anchor: number[]; groundNAP: number; attributes: Record<string, number | null>; sources: Record<string, string>; nativeRing: number[][]; facadeRing: number[][]; surfaces: Surf[]};
fs.mkdirSync('.cache', {recursive: true});
const all: Src[] = ALL.map(p => {
  const tmp = `.cache/${ID}-${p}.json`;
  execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/bag-shell-prepare.ts', ID, p, tmp], {stdio: 'ignore'});
  return JSON.parse(fs.readFileSync(tmp, 'utf8')) as Src;
});
const parts = all.slice(0, PANDS.length);
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const ax = r3(all.reduce((s, p) => s + p.anchorRD[0], 0) / all.length), ay = r3(all.reduce((s, p) => s + p.anchorRD[1], 0) / all.length);
const ground = all.reduce((s, p) => s + p.groundNAP, 0) / all.length;
const movedAll = all.map(s => {
  const dx = s.anchorRD[0] - ax, dz = -(s.anchorRD[1] - ay), dy = s.groundNAP - ground;
  const mv = (p: number[]) => [r3(p[0] + dx), r3(p[1] + dz)];
  return {...s, nativeRing: s.nativeRing.map(mv), facadeRing: s.facadeRing.map(mv),
    surfaces: s.surfaces.map(f => ({type: f.type, rings: f.rings.map(r => r.map(p => [r3(p[0] + dx), FOOT && dy > 0 && f.type === 'WallSurface' && Math.abs(p[1]) < 0.05 ? 0 : r3(p[1] + dy), r3(p[2] + dz)]))}))};
});
/** Distance from (x, z) to a closed ring's outline. */
const toRing = (ring: number[][], x: number, z: number) => Math.min(...ring.map((a, i) => {
  const c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz);
}));
const moved = movedAll.slice(0, PANDS.length);
let dropped = 0;
const surfacePand: number[] = [];
const shellParty = SHELL_PARTY ? dropPartyWalls(moved.map(s => s.nativeRing), moved.map(s => s.surfaces)) : null;
if (shellParty) { dropped = shellParty.dropped; surfacePand.push(...shellParty.pandOf); }
const surfaces = shellParty ? shellParty.surfaces : moved.flatMap((s, k) => s.surfaces.filter(f => {
  if (f.type !== 'WallSurface') { surfacePand.push(k); return true; }
  const party = moved.some((o, j) => j !== k && f.rings[0].every(p => toRing(o.nativeRing, p[0], p[2]) < PARTY_TOL));
  if (party) dropped++;
  else surfacePand.push(k);
  return !party;
}));
// (the filter above records each kept surface's member once; the merge of two lanes' versions had pushed it a second time
// here, so surfacePand ran twice the surfaces' length and snapAcrossPands read the wrong members: fixed 2026-12-07)
const mergedWalls = MERGE ? mergeCoplanar(surfaces) : null;
const out = {
  id: ID, bagId: PANDS[0], extraBagIds: PANDS.slice(1),
  anchorRD: [ax, ay], anchor: rdToLngLat(ax, ay).map(v => +v.toFixed(8)), groundNAP: r3(ground), groundsNAP: parts.map(s => s.groundNAP),
  coordinateConvention: `native east/south metres from the mean of the ${ALL.length} panden's anchors${COMPLEX.length ? ' (the whole complex)' : ''}; y above the mean 3DBAG ground of those panden`,
  sources: Object.fromEntries(parts.flatMap(s => Object.entries(s.sources).map(([k, v]) => [`${k}-${s.bagId}`, v]))),
  attributes: Object.fromEntries(parts.map(s => [s.bagId, s.attributes])),
  nativeRing: moved[0].nativeRing, nativeRings: moved.map(s => s.nativeRing),
  facadeRing: moved[0].facadeRing, facadeRings: moved.map(s => s.facadeRing),
  ...(COMPLEX.length ? {complexBagIds: ALL, complexRings: movedAll.map(s => s.nativeRing)} : {}),
  surfaces: mergedWalls ? mergedWalls.surfaces : surfaces,
  // the member each surface came from (snapAcrossPands closes the seams between members); not after --merge-coplanar
  ...(PAND_OF && !mergedWalls ? {surfacePand} : {}),
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
const gs = parts.map(s => s.groundNAP);
console.log(OUT, 'panden', PANDS.length, 'surfaces', out.surfaces.length, ...(mergedWalls ? ['coplanar walls merged', mergedWalls.merged] : []), 'party walls dropped', dropped, 'ground', r3(ground), 'spread', r3(Math.max(...gs) - Math.min(...gs)));
