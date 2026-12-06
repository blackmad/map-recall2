/**
 * The former Burgerziekenhuis, Linnaeusstraat 89 (Dolf van Gendt, 1889-91; Hotel The Manor since 2012): one model over the two
 * BAG panden of the hotel's one verblijfsobject (0363010001001875): the Linnaeusstraat front block 0363100012233501 and the
 * north wing 0363100012061730 on the side street.
 *
 *   node --import tsx scripts/landmarks/burgerziekenhuis-prepare.ts
 *
 * Runs bag-shell-prepare.ts for each pand (BAG PDOK WFS CC0, 3DBAG LoD2.2 CC BY 4.0; cached in .cache/pand-reference) and merges
 * them into scripts/landmarks/burgerziekenhuis-footprints.json in the frame of the front block (x east, z south, y above each
 * pand's own 3DBAG ground). `facadeRing` is the front block's; `facadeRings` holds both. Walls of one pand lying on the
 * other's outline (the party wall where the wing meets the front block) are dropped: they are inside the building.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const PANDS = ['0363100012233501', '0363100012061730'] as const;
const OUT = 'scripts/landmarks/burgerziekenhuis-footprints.json';
type Surf = {type: string; rings: number[][][]};
type Src = {bagId: string; anchorRD: number[]; anchor: number[]; groundNAP: number; attributes: Record<string, number | null>; sources: Record<string, string>; nativeRing: number[][]; facadeRing: number[][]; surfaces: Surf[]};
const parts: Src[] = PANDS.map(p => {
  const tmp = `.cache/burgerziekenhuis-${p}.json`;
  fs.mkdirSync('.cache', {recursive: true});
  execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/bag-shell-prepare.ts', 'burgerziekenhuis', p, tmp], {stdio: 'ignore'});
  return JSON.parse(fs.readFileSync(tmp, 'utf8')) as Src;
});
const [A] = parts;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const moved = parts.map(s => {
  const dx = s.anchorRD[0] - A.anchorRD[0], dz = -(s.anchorRD[1] - A.anchorRD[1]);
  const mv = (p: number[]) => [r3(p[0] + dx), r3(p[1] + dz)];
  return {...s, nativeRing: s.nativeRing.map(mv), facadeRing: s.facadeRing.map(mv),
    surfaces: s.surfaces.map(f => ({type: f.type, rings: f.rings.map(r => r.map(p => [r3(p[0] + dx), p[1], r3(p[2] + dz)]))}))};
});
/** Distance from (x, z) to a closed ring's outline. */
const toRing = (ring: number[][], x: number, z: number) => Math.min(...ring.map((a, i) => {
  const c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz);
}));
let dropped = 0;
const surfaces = moved.flatMap((s, k) => s.surfaces.filter(f => {
  if (f.type !== 'WallSurface') return true;
  const other = moved[1 - k].nativeRing;
  const party = f.rings[0].every(p => toRing(other, p[0], p[2]) < 0.3);
  if (party) dropped++;
  return !party;
}));
const out = {
  id: 'burgerziekenhuis', bagId: PANDS[0], extraBagIds: [PANDS[1]],
  anchorRD: A.anchorRD, anchor: A.anchor, groundNAP: A.groundNAP, groundsNAP: parts.map(s => s.groundNAP),
  coordinateConvention: 'native east/south metres from the anchor of pand 0363100012233501; y above the 3DBAG ground of the pand each surface belongs to',
  sources: Object.fromEntries(parts.flatMap(s => Object.entries(s.sources).map(([k, v]) => [`${k}-${s.bagId}`, v]))),
  attributes: Object.fromEntries(parts.map(s => [s.bagId, s.attributes])),
  nativeRing: moved[0].nativeRing, nativeRings: moved.map(s => s.nativeRing),
  facadeRing: moved[0].facadeRing, facadeRings: moved.map(s => s.facadeRing),
  surfaces,
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(OUT, 'surfaces', surfaces.length, 'party walls dropped', dropped, 'grounds', out.groundsNAP);
