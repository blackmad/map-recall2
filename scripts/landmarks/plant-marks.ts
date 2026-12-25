import fs from 'node:fs';
import path from 'node:path';
import type {ModelPlant} from '../../src/canalRecall/freePlants/modelPlants';
import type {Frame} from './nearbar-kit';

/**
 * Where a builder's flowers stand. A model's own mesh holds only the trough or the pot (and a plain green core for a pot): the game puts the
 * free models' leaves and flowers there (src/canalRecall/freePlants/modelPlants.ts), so no flower is ever built from blocks again.
 * The builder marks a plant while it draws; build-manual-landmarks.ts writes the marks of the models it built into modelPlants.json.
 */
export const MODEL_PLANTS = 'src/canalRecall/landmarks/modelPlants.json';
/** Flower colours, as painted on the petals. */
export const PETALS = {red: '#c8362e', gold: '#f0b92d', white: '#f3efe6'} as const;
let marks: ModelPlant[] = [];
const cm = (v: number) => Math.round(v * 1000) / 1000;

export function markPlant(p: ModelPlant): void {
  marks.push({...p, at: p.at.map(cm) as ModelPlant['at'], size: p.size.map(cm) as ModelPlant['size'], ...(p.out ? {out: p.out.map(cm) as [number, number]} : {})});
}
/** Flowers in a window trough on a wall frame: centred at `t`, `y` the trough's top edge, `out` its front edge, `w` its length. */
export function markWindowBox(f: Frame, t: number, y: number, w: number, out: number, colour: string, high = 1): void {
  markPlant({kind: 'box', at: [f.origin[0] + f.tangent[0] * t + f.n[0] * out, y, f.origin[1] + f.tangent[1] * t + f.n[1] * out], size: [w, 1, high], out: [f.n[0], f.n[1]], colour});
}
export function takePlants(): ModelPlant[] { const all = marks; marks = []; return all; }

/** The marks of one built model into the shared list; a model without plants has no entry. */
export function writeModelPlants(root: string, id: string, plants: readonly ModelPlant[]): void {
  const file = path.join(root, MODEL_PLANTS), all: Record<string, readonly ModelPlant[]> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  if (!plants.length && !all[id]) return;
  if (plants.length) all[id] = plants; else delete all[id];
  const lines = Object.keys(all).sort().map(k => `  ${JSON.stringify(k)}: [\n${all[k].map(p => `    ${JSON.stringify(p)}`).join(',\n')}\n  ]`);
  fs.writeFileSync(file, `{\n${lines.join(',\n')}\n}\n`);
}
