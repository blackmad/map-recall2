/**
 * Byte-identical proof for kit lanes: compile every lane-authored face (or --faces=a,b) and print the chunk GLB's sha256.
 *   node --import tsx scripts/block-face/lean/kit-identical.ts --out=<dir> [--faces=a,b]
 * Run once on the base kit and once on the changed kit; diff the two hash lists. Nothing installed.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {compileFace} from '../compile.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const FACES = 'scripts/block-face/faces';
/** Faces with an intent, lane-authored ones first; `--all` takes auto-placed ones too. */
const all = fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'intent.json'))).sort();
const lane = all.filter(f => !/^(auto-place|review)/.test(String(JSON.parse(fs.readFileSync(path.join(FACES, f, 'intent.json'), 'utf8')).authoring?.author ?? '')));
const out = arg('out')!, faces = arg('faces')?.split(',') ?? (process.argv.includes('--all') ? all : lane);
fs.mkdirSync(out, {recursive: true});
const lines: string[] = [];
const log = console.log;
for (const face of faces) {
  const dir = path.join(out, face);
  try {
    console.log = () => {};
    await compileFace(face, {outDir: path.resolve(dir)});
    console.log = log;
    lines.push(`${face} ${crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'chunk.glb'))).digest('hex')}`);
  } catch (e) { console.log = log; lines.push(`${face} ERROR ${(e as Error).message.split('\n')[0].slice(0, 100)}`); }
  fs.rmSync(dir, {recursive: true, force: true});
  log(lines.at(-1));
}
fs.writeFileSync(path.join(out, 'hashes.txt'), lines.join('\n') + '\n');
