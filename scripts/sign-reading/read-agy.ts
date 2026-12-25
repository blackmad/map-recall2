/**
 * Reads cut photos (cut.ts) with Antigravity's `agy` command, a few photos a call, and keeps every answer. Runs on David's Mac,
 * where `agy` is signed in. It never passes a flag that skips `agy`'s permission checks.
 *
 *   node --import tsx scripts/sign-reading/read-agy.ts --img=<dir> --out=<answers.json> --model=<name> [--per=5] [--at-once=2] [--limit=<photos>] [--brief=… --schema=…]
 *
 * `--brief=panes-brief.md --schema=panes-schema.json` (paths) reads the window panes of old houses instead of signs.
 * Each call works in a folder of its own that holds only its photos. Stop it at any time: a photo already in the answers is not read
 * again. It stops by itself after three failed calls in a row (a spent limit looks like that).
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), here = import.meta.dirname;
const img = arg('img')!, out = arg('out')!, model = arg('model')!, per = Number(arg('per') ?? 5), atOnce = Number(arg('at-once') ?? 2), limit = Number(arg('limit') ?? Infinity);
const brief = fs.readFileSync(arg('brief') ?? path.join(here, 'brief.md'), 'utf8'), schema = path.resolve(arg('schema') ?? path.join(here, 'schema.json'));
const log = out.replace(/\.json$/, '') + '.log';
const answers: Record<string, unknown> = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
const todo = fs.readdirSync(img).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4)).filter(k => !(k in answers)).sort().slice(0, limit);
const batches: string[][] = [];
for (let i = 0; i < todo.length; i += per) batches.push(todo.slice(i, i + per));
const say = (s: string) => { console.log(s); fs.appendFileSync(log, `${s}\n`); };

/** The photos of an answer, whatever wrapping the command put round it. */
export function photosOf(stdout: string): {photo: string; signs?: unknown[]}[] {
  const whole = JSON.parse(stdout.slice(stdout.indexOf('{'), stdout.lastIndexOf('}') + 1)), got = whole.structured_output ?? whole;
  return (typeof got === 'string' ? JSON.parse(got) : got).photos;
}
function call(keys: string[]): Promise<{stdout: string; seconds: number}> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'signs-')), t0 = Date.now();
  for (const k of keys) fs.copyFileSync(path.join(img, `${k}.jpg`), path.join(dir, `${k}.jpg`));
  const prompt = `${brief}\nThe photos are these files in the current folder. Open each one yourself and answer for each, with its name without .jpg as "photo". Do not open or write anything else.\n${keys.map(k => `${k}.jpg`).join('\n')}\n`;
  return new Promise((done, fail) => {
    const p = spawn('agy', ['-p', prompt, '--model', model, '--output-format', 'json', '--json-schema', schema, '--print-timeout', '8m'], {cwd: dir, stdio: ['ignore', 'pipe', 'pipe']});
    let o = '', e = '';
    p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { e += d; });
    p.on('error', fail);
    p.on('close', code => { fs.rmSync(dir, {recursive: true, force: true}); if (code) fail(Error(`exit ${code}: ${e.slice(-300)}`)); else done({stdout: o, seconds: (Date.now() - t0) / 1000}); });
  });
}
let failed = 0, next = 0;
async function worker() {
  while (next < batches.length && failed < 3) {
    const keys = batches[next++];
    try {
      const {stdout, seconds} = await call(keys), got = photosOf(stdout).map(p => ({...p, photo: path.basename(p.photo, '.jpg')})).filter(p => keys.includes(p.photo));
      for (const p of got) answers[p.photo] = p.signs ?? p;
      fs.writeFileSync(`${out}.part`, JSON.stringify(answers, null, 1)); fs.renameSync(`${out}.part`, out);
      const usage = /"usage"\s*:\s*(\{[^}]*\})/.exec(stdout)?.[1]?.replace(/\s+/g, '') ?? '';
      say(`${keys.join(' ')}: ${got.length} of ${keys.length} in ${seconds.toFixed(0)} s ${usage}`);
      failed = got.length ? 0 : failed + 1;
    } catch (e) { failed++; say(`${keys.join(' ')}: failed, ${String(e).slice(0, 300)}`); }
  }
}
await Promise.all(Array.from({length: atOnce}, worker));
say(`${Object.keys(answers).length} photos answered${failed >= 3 ? '; stopped after three failures in a row' : ''}`);
