/**
 * Add a corner pand's second street front to its block-face facts (the face intake reads one street only).
 *
 *   node --import tsx scripts/block-face/add-front.ts --face=schuyt-7-15 --pand=0363100012159412 --street="Van Breestraat" [--write]
 *     --near=<lng,lat> --as="<label>"   a wing wall facing the same street but standing back from the row: the edge nearest
 *                                       the point, stored under its own label (Jan Evertsenstraat 52-56)
 *     --straight                        keep only the vertices on the line of the front's longest edge (6 cm): small jogs
 *                                       and piers at its ends are left to the survey footprint
 *
 * Rebuilds the pand's facts from its cached 3dbag.json with both streets (buildingRecipe/facts.ts buildFacts, the same
 * terrain as the intake), checks that the face street's front is unchanged, and appends the new street's front to
 * pands/<pand>/facts.json. Without --write it prints the new front only. Precedent: Kinkerstraat 86-88 (233580), whose
 * Kinkerstraat front was copied in by hand on 2026-11-14 (commit a399a7d158); a corner face front left out draws as a
 * blank slab.
 */
import fs from 'node:fs';
import path from 'node:path';
import {buildFacts, findFrontage, type StreetPath} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {lngLatToRd} from '../../src/canalRecall/facade/rdNew.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {FACES} from './intake.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face'), pand = arg('pand'), street = arg('street'), near = arg('near')?.split(',').map(Number), label = arg('as') ?? street;
if (!face || !pand || !street) throw Error('--face, --pand and --street are required');
if (!!near !== (label !== street)) throw Error('--near and --as go together');
const dir = path.join(FACES, face, 'pands', pand);
const facts = JSON.parse(fs.readFileSync(path.join(dir, 'facts.json'), 'utf8'));
if (facts.fronts.some((f: {street: string}) => f.street === label)) { console.log(`${pand} already has a ${label} front`); process.exit(0); }
const item = JSON.parse(fs.readFileSync(path.join(dir, '3dbag.json'), 'utf8'));
const streets: StreetPath[] = (JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as {name: string; path: [number, number][]; paths?: [number, number][][]}[]).map(s => ({name: s.name, paths: s.paths ?? [s.path]}));
const toRD = (p: [number, number]): [number, number] => { const r = lngLatToRd(p); return [r.x, r.y]; };
const own = facts.fronts.filter((f: {wingOf?: string}) => !f.wingOf);
const rebuilt = buildFacts(pand, item, streets, [...own.map((f: {street: string}) => f.street), ...(near ? [] : [street])], toRD, facts.source, {terrainAt: sharedTerrain()});
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
for (const [k, f] of own.entries()) if (!f.straightened && !same(f, rebuilt.fronts[k])) throw Error(`front ${k} (${f.street}) differs from the intake's: the 3dbag.json or terrain changed; re-run the intake first`);
const added = near ? {...findFrontage(rebuilt.surveyFootprintPolygonsRD, rebuilt.roofsRD, rebuilt.heights.groundNAP, streets, street, toRD, toRD(near as [number, number])), street: label!, wingOf: street} : rebuilt.fronts.at(-1)!;
if (process.argv.includes('--straight')) {
  const chain = added.chainRD, edges = chain.slice(1).map((q, i) => ({p: chain[i], q, len: Math.hypot(q[0] - chain[i][0], q[1] - chain[i][1])}));
  const {p, q, len} = edges.reduce((a, b) => b.len > a.len ? b : a), u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  const along = (v: number[]) => (v[0] - p[0]) * u[0] + (v[1] - p[1]) * u[1], off = (v: number[]) => (v[0] - p[0]) * u[1] - (v[1] - p[1]) * u[0];
  const kept = chain.filter(v => Math.abs(off(v)) <= 0.06).sort((a, b) => along(a) - along(b)), [from, to] = [along(kept[0]), along(kept.at(-1)!)];
  // The profile was sampled along the old chord; the ends differ by centimetres, so it only moves and is cut to the wall.
  const start = along(added.endpointsRD[0]), side = u[1] * added.outwardNormalRD[0] - u[0] * added.outwardNormalRD[1] < 0 ? -1 : 1;
  Object.assign(added, {straightened: true, endpointsRD: [kept[0], kept.at(-1)!], chainRD: kept, widthM: to - from, outwardNormalRD: [u[1] * side, -u[0] * side],
    topProfile: added.topProfile.map(x => ({...x, alongM: x.alongM + start - from})).filter(x => x.alongM >= 0 && x.alongM <= to - from)});
}
console.log(added.topProfile.filter((_: unknown, i: number) => i % 8 === 0).map((p: {alongM: number; heightM: number}) => `${p.alongM.toFixed(1)}:${p.heightM.toFixed(1)}`).join(" "));
console.log(`${pand} ${label}: width ${added.widthM.toFixed(2)} m, street distance ${added.streetDistanceM.toFixed(1)} m, eaves ${added.eavesM?.toFixed?.(2)}`);
if (process.argv.includes('--write')) { facts.fronts.push(added); fs.writeFileSync(path.join(dir, 'facts.json'), JSON.stringify(facts, null, 1) + '\n'); console.log('wrote', path.join(dir, 'facts.json')); }
