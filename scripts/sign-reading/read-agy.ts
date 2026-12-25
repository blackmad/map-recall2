/**
 * Reads a folder of cut photos (cut.ts) with Antigravity's `agy`, a few photos a call, and keeps every answer. Runs on David's Mac, where
 * `agy` is signed in. For a long unattended run see overnight.ts.
 *
 *   node --import tsx scripts/sign-reading/read-agy.ts --img=<dir> --out=<answers.json> --model=<name> [--per=5] [--at-once=2] [--limit=<photos>] [--brief=… --schema=…]
 *
 * `--brief=panes-brief.md --schema=panes-schema.json` (paths) reads the window panes of old houses instead of signs. Stop it at any time: a
 * photo already in the answers is not read again. It stops by itself after three failed calls in a row.
 */
import fs from 'node:fs';
import path from 'node:path';
import {ask} from './agy.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), here = import.meta.dirname;
const img = arg('img')!, out = arg('out')!, per = Number(arg('per') ?? 5), atOnce = Number(arg('at-once') ?? 2), limit = Number(arg('limit') ?? Infinity), log = out.replace(/\.json$/, '') + '.log';
const asked = {brief: fs.readFileSync(arg('brief') ?? path.join(here, 'brief.md'), 'utf8'), schema: path.resolve(arg('schema') ?? path.join(here, 'schema.json')), model: arg('model')!};
const answers: Record<string, unknown> = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
const todo = fs.readdirSync(img).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4)).filter(k => !(k in answers)).sort().slice(0, limit), batches: string[][] = [];
for (let i = 0; i < todo.length; i += per) batches.push(todo.slice(i, i + per));
const say = (s: string) => { console.log(s); fs.appendFileSync(log, `${s}\n`); };
let failed = 0, next = 0;
async function worker() {
  while (next < batches.length && failed < 3) {
    const keys = batches[next++];
    try {
      const got = await ask(asked, Object.fromEntries(keys.map(k => [k, fs.readFileSync(path.join(img, `${k}.jpg`))])));
      for (const p of got.answers) answers[p.photo] = p;
      fs.writeFileSync(`${out}.part`, JSON.stringify(answers, null, 1)); fs.renameSync(`${out}.part`, out);
      say(`${keys.join(' ')}: ${got.answers.length} of ${keys.length} in ${got.seconds.toFixed(0)} s ${got.tokens}`);
      failed = got.answers.length ? 0 : failed + 1;
    } catch (e) { failed++; say(`${keys.join(' ')}: failed, ${String(e).slice(0, 300)}`); }
  }
}
await Promise.all(Array.from({length: atOnce}, worker));
say(`${Object.keys(answers).length} photos answered${failed >= 3 ? '; stopped after three failures in a row' : ''}`);
