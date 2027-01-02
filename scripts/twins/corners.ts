/**
 * Houses whose wall on a side street nobody drew: `node --import tsx scripts/twins/corners.ts <area prefix>`.
 * A front photo never shows that wall, so it stays plain brick until the design gets an `outline`.
 */
import fs from 'node:fs';
import {findPands, neighbourhood, normId} from '../pand-reference/core.ts';
import {pickWall} from '../pand-reference/select.ts';
import type {RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {designs, lines} from './designs/index.ts';

const drawn = new Set([...designs.filter(d => d.outline), ...lines.filter(d => d.side)].map(d => d.id));
const placed = (JSON.parse(fs.readFileSync('public/canal-drive/building-types/instances.json', 'utf8')) as RuntimeInstance[]).filter(i => i.area?.startsWith(process.argv[2] ?? 'twins-'));
const pands = await findPands(placed.map(i => normId(i.pand)));
let blank = 0;
for (const i of placed) {
  const design = i.unit.split('__')[1], fp = pands.get(normId(i.pand));
  if (drawn.has(design) || !fp) continue;
  const mean = (k: 'x' | 'y') => fp.ring.reduce((t, p) => t + p[k], 0) / fp.ring.length;
  const {wall, others} = await pickWall(fp, await neighbourhood({x: mean('x'), y: mean('y')}));
  if (!wall) continue;
  // a wall that faces a road within 14 m and stands at a clear angle to the front
  const sides = others.filter(w => { const turn = w.nx * wall.nx + w.ny * wall.ny; return w !== wall && w.len > 2.2 && w.facing > 0.6 && w.roadDistM < 14 && turn < 0.87 && turn > -0.5; });
  if (!sides.length) continue;
  blank++;
  console.log(i.pand.slice(-6), design, i.area, sides.map(w => `${w.len.toFixed(1)} m, road at ${w.roadDistM.toFixed(0)} m`).join('; '));
}
console.log(`${blank} of ${placed.length} houses have a plain wall on a side street`);
