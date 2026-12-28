/** Google Antigravity's command `agy`, asked about a few pictures at a time. No flag that skips its permission checks is ever passed. */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface Asked {brief: string; schema: string; model: string}
/** The photos of an answer, whatever wrapping the command put round it. */
export function photosOf(stdout: string): {photo: string}[] {
  const whole = JSON.parse(stdout.slice(stdout.indexOf('{'), stdout.lastIndexOf('}') + 1)), got = whole.structured_output ?? whole;
  return (typeof got === 'string' ? JSON.parse(got) : got).photos;
}
function run(args: string[], cwd: string, ms: number): Promise<string> {
  return new Promise((done, fail) => {
    const p = spawn('agy', args, {cwd, stdio: ['ignore', 'pipe', 'pipe']}), timer = setTimeout(() => p.kill('SIGTERM'), ms);
    let o = '', e = '';
    p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { e += d; });
    p.on('error', fail);
    p.on('close', code => { clearTimeout(timer); if (code !== 0) fail(Error(`exit ${code}: ${e.slice(-300)}`)); else done(o); });
  });
}
/** One call over `photos` (name without .jpg -> its file), in a folder of its own that holds only them. */
export async function ask({brief, schema, model}: Asked, photos: Record<string, Buffer>): Promise<{answers: {photo: string}[]; tokens: string; seconds: number}> {
  const keys = Object.keys(photos), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'signs-')), t0 = Date.now();
  try {
    for (const k of keys) fs.writeFileSync(path.join(dir, `${k}.jpg`), photos[k]);
    const prompt = `${brief}\nThe photos are these files in the current folder. Open each one yourself and answer for each, with its name without .jpg as "photo". Do not open or write anything else.\n${keys.map(k => `${k}.jpg`).join('\n')}\n`;
    const stdout = await run(['-p', prompt, '--model', model, '--output-format', 'json', '--json-schema', schema, '--print-timeout', '8m'], dir, 10 * 60_000);
    return {answers: photosOf(stdout).map(p => ({...p, photo: path.basename(p.photo, '.jpg')})).filter(p => keys.includes(p.photo)), tokens: /"usage"\s*:\s*(\{[^}]*\})/.exec(stdout)?.[1]?.replace(/\s+/g, '') ?? '', seconds: (Date.now() - t0) / 1000};
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
}
/** What `agy usage` leaves of the Gemini limits, in percent: the week's and the five hours'. Null when the text can't be read: then don't go on. */
export function leftOf(text: string): {week: number; fiveHours: number} | null {
  const gemini = text.slice(Math.max(0, text.search(/gemini/i))).split(/claude|gpt/i)[0];
  const pct = (word: RegExp) => { const m = new RegExp(`(?:${word.source})[^%]*?(\\d+(?:\\.\\d+)?)\\s*%`, 'i').exec(gemini); return m ? Number(m[1]) : null; };
  const week = pct(/week(?:ly)?/), fiveHours = pct(/five[- ]?hours?|5[- ]?h(?:ours?|r)?/);
  return week === null || fiveHours === null ? null : {week, fiveHours};
}
export const left = async () => leftOf(await run(['usage'], os.tmpdir(), 60_000));
