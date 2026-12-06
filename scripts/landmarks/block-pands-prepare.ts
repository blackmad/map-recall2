/**
 * One 3DBAG shell for a whole housing block of many BAG panden (lane blocks-west-20261206).
 *
 *   node --import tsx scripts/landmarks/block-pands-prepare.ts <id> <pands.txt | pand pand ...> [--anchor=<pand>]
 *
 * Runs bag-shell-prepare.ts for each pand (BAG PDOK WFS CC0, 3DBAG LoD2.2 CC BY 4.0; cached in .cache/pand-reference, the
 * per-pand results in .cache/block-pands/<pand>.json) and merges them with block-pands-merge.ts into
 * scripts/landmarks/<id>-footprints.json: x east, z south, metres from the anchor (the mean of the pand anchors, or the
 * named pand's), y over the median 3DBAG ground of the members. `bagId` is the first pand (or --anchor), `extraBagIds` the
 * rest, `nativeRings` one BAG ring per pand in that order (catalogue-entry-from-shell.ts suppresses every pand and writes a
 * MultiPolygon footprint from them). Party walls between members are dropped, or clipped to the part above the neighbour.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {rdToLngLat} from '../../src/canalRecall/rdCoordinates.ts';
import {mergePandShells, type PandShell} from './block-pands-merge.ts';

const [id, ...rest] = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!id || !rest.length) { console.error('usage: block-pands-prepare.ts <id> <pands.txt | pand ...> [--anchor=<pand>]'); process.exit(2); }
const listed = rest.length === 1 && fs.existsSync(rest[0]) ? fs.readFileSync(rest[0], 'utf8').split(/\s+/).filter(Boolean) : rest;
const anchorPand = process.argv.find(a => a.startsWith('--anchor='))?.slice(9);
const pands = anchorPand ? [anchorPand, ...listed.filter(p => p !== anchorPand)] : listed;
fs.mkdirSync('.cache/block-pands', {recursive: true});
type Part = PandShell & {anchor: number[]; attributes: Record<string, number | null>; sources: Record<string, string>; facadeRing: number[][]};
const parts: Part[] = pands.map(p => {
  const tmp = `.cache/block-pands/${p}.json`;
  if (!fs.existsSync(tmp)) execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/bag-shell-prepare.ts', id, p, tmp], {stdio: 'ignore'});
  return JSON.parse(fs.readFileSync(tmp, 'utf8')) as Part;
});
const m = mergePandShells(parts, anchorPand ? {anchorRD: parts[0].anchorRD} : {});
const out = {
  id, bagId: pands[0], extraBagIds: pands.slice(1),
  anchorRD: m.anchorRD, anchor: rdToLngLat(m.anchorRD[0], m.anchorRD[1]).map(v => +v.toFixed(8)), groundNAP: m.groundNAP,
  groundsNAP: parts.map(s => s.groundNAP),
  coordinateConvention: 'native east/south metres from anchor; y above the median 3DBAG ground of the member panden (wall feet on it)',
  sources: {
    bag: `https://service.pdok.nl/lv/bag/wfs/v2_0 identificatie=<pand> for the ${pands.length} panden in bagId/extraBagIds (BAG, CC0)`,
    shell: 'https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.<pand> for each (3DBAG, CC BY 4.0)',
  },
  attributes: Object.fromEntries(parts.map(s => [s.bagId, s.attributes])),
  nativeRing: m.nativeRings[0], nativeRings: m.nativeRings,
  surfaces: m.surfaces, surfacePand: m.surfacePand,
};
const OUT = `scripts/landmarks/${id}-footprints.json`;
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(OUT, 'panden', pands.length, 'surfaces', m.surfaces.length, 'party walls dropped', m.stats.partyDropped, 'clipped', m.stats.partyClipped, 'trimmed', m.stats.partyTrimmed,
  'grounds', Math.min(...out.groundsNAP).toFixed(2), '..', Math.max(...out.groundsNAP).toFixed(2), 'datum', m.groundNAP);
