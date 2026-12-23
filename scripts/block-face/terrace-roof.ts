/**
 * Replace one pand's 3DBAG roof by flat terraces: the row, a low corner and the wing behind it (blockFace/terraceRoof.ts).
 *
 *   node --import tsx scripts/block-face/terrace-roof.ts --face=evertsen-52-66 --pand=0363100012147483 \
 *     --row-end=5.95 --heights=17.06,3.6,15.25 --write
 *
 * Needs the wing front in the pand's facts (add-front.ts --near --as). Heights are metres above the pand's ground: row,
 * corner, wing. The survey's own roof stays in pands/<pand>/3dbag.json. The house's intent says `roof.source: "3dbag"`.
 */
import fs from 'node:fs';
import path from 'node:path';
import {withTerraceRoof} from '../../src/canalRecall/blockFace/terraceRoof.ts';
import {FACES} from './intake.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face'), pand = arg('pand'), end = Number(arg('row-end')), h = arg('heights')?.split(',').map(Number);
if (!face || !pand || !Number.isFinite(end) || h?.length !== 3 || !h.every(Number.isFinite)) throw Error('--face, --pand, --row-end=<m> and --heights=<row,corner,wing>');
const file = path.join(FACES, face, 'pands', pand, 'facts.json'), facts = withTerraceRoof(JSON.parse(fs.readFileSync(file, 'utf8')), end, {rowM: h[0], cornerM: h[1], wingM: h[2]});
console.log(`${pand}: ${facts.roofsRD.length} flat roof pieces, ${facts.roofsRD.reduce((s, r) => s + r.areaM2, 0).toFixed(1)} m2`);
if (process.argv.includes('--write')) { fs.writeFileSync(file, JSON.stringify(facts, null, 1) + '\n'); console.log('wrote', file); }
