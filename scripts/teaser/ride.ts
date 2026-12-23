/**
 * `npm run teaser:ride`: the "same corner, twice" teaser, cut from the filmed shots with its words, signs and sounds.
 *
 *   npm run film -- start question shops boat rijksmuseum mill munt centraal phone again westerkerk
 *   npm run teaser:ride -- [--in artifacts/film] [--out artifacts/teaser/out/ride.mp4] [--size 1920x1080] [--fps 30]
 *
 * Upright: film with --size 1080x1920 --out artifacts/film-upright, then --in artifacts/film-upright --size 1080x1920.
 * No music (David, October 2026). The sounds are made in sounds.ts, so nothing needs a licence.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../frame/ride.ts';
import { soundtrack, type Sound } from './sounds.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const option = (name: string, fallback: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1]; };
const source = path.resolve(ROOT, option('in', 'artifacts/film')), out = path.resolve(ROOT, option('out', 'artifacts/teaser/out/ride.mp4'));
const [W, H] = option('size', '1920x1080').split('x').map(Number), fps = Number(option('fps', '30')), work = path.resolve(ROOT, 'artifacts/teaser/work/ride');

interface Scene {
  shot: string;
  seconds: number;
  /** Words on a paper card, a street sign, or the closing sign with the address. */
  caption?: string; sign?: string; end?: boolean;
  /** Seconds into the scene that the words come up. */
  at?: number;
  sound: 'street' | 'boat' | 'soft';
  bell?: number; clock?: number;
}

const SCENES: Scene[] = [
  { shot: 'start', seconds: 5, sound: 'street', bell: 0.6 },
  { shot: 'question', seconds: 7, sign: 'Utrechtsestraat', at: 2.2, sound: 'soft' },
  { shot: 'shops', seconds: 4, caption: 'Every street is here', at: 0.4, sound: 'street' },
  { shot: 'boat', seconds: 4, caption: 'So is every canal', at: 0.4, sound: 'boat' },
  { shot: 'rijksmuseum', seconds: 1.5, sign: 'Rijksmuseum', at: 0.6, sound: 'street', bell: 0 },
  { shot: 'mill', seconds: 1.5, sign: 'De Gooyer', at: 0.6, sound: 'street', bell: 0 },
  { shot: 'munt', seconds: 1.5, sign: 'Munttoren', at: 0.6, sound: 'street', bell: 0 },
  { shot: 'centraal', seconds: 1.5, sign: 'Centraal Station', at: 0.6, sound: 'street', bell: 0 },
  { shot: 'phone', seconds: 4, caption: 'On your phone too', sound: 'street' },
  { shot: 'again', seconds: 5, caption: 'A week later', at: 0.1, sound: 'soft', bell: 1.2 },
  { shot: 'westerkerk', seconds: 5, end: true, at: 1.2, sound: 'street', clock: 1.3 },
];

/** Upright, the whole film is a phone's shape: the phone scene says nothing there. */
const CUT = H > W ? SCENES.filter(s => s.shot !== 'phone') : SCENES;

const esc = (s: string): string => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const css = fs.readFileSync(path.join(ROOT, 'public/canal-drive/css/enamel.css'), 'utf8');
/** The phone stands right of its caption; its screen is a hole in the blue. */
const tall = Math.round(H * 0.88 / 2) * 2, wide = Math.round(tall * 390 / 844 / 2) * 2, phone = { w: wide, h: tall, x: Math.round(W * 0.56), y: Math.round((H - tall) / 2) };

function words(s: Scene): string {
  const u = Math.min(H / 100, W / 150);
  const card = s.caption ? `<p class="card" style="${s.shot === 'phone' ? `left:${W * 0.3}px;top:50%;transform:translate(-50%,-50%)` : `left:50%;${H > W ? 'top:12%' : 'bottom:9%'};transform:translateX(-50%)`}">${esc(s.caption)}</p>` : '';
  const sign = s.sign ? `<div class="mid" style="bottom:9%"><b class="enamel-plaque enamel-framed" style="font-size:${7 * u}px">${esc(s.sign)}</b></div>` : '';
  const end = s.end ? `<div class="mid" style="top:30%"><b class="enamel-plaque enamel-framed" style="font-size:${13 * u}px">Ride Amsterdam</b><p class="card" style="position:static;margin-top:${4 * u}px">Learn the city by name, free at rideamsterdam.nl</p></div>` : '';
  const screen = s.shot === 'phone' ? `<i style="position:absolute;left:${phone.x}px;top:${phone.y}px;width:${phone.w}px;height:${phone.h}px;border-radius:${4 * u}px;box-shadow:0 0 0 ${1.1 * u}px #1f1c17,0 0 0 ${W}px #0b3a8c"></i>` : '';
  return `<!DOCTYPE html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&display=block"><style>${css}
    html,body{background:transparent!important}body{margin:0;overflow:hidden;font-family:"Barlow Condensed",sans-serif}.mid{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center}
    .card{position:absolute;margin:0;white-space:nowrap;padding:${1.4 * u}px ${3 * u}px ${1.7 * u}px;border-radius:${u}px;background:#fbf8f2;color:#1f1c17;font-weight:800;font-size:${6 * u}px;line-height:1.1}
    .mid b{padding:.28em .6em .32em;font-weight:800;line-height:1;white-space:nowrap}</style>${screen}${card}${sign}${end}`;
}

const ff = (a: string[]): void => { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]); };
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(path.dirname(out), { recursive: true });

const browser = await launchBrowser(), page = await browser.newPage({ viewport: { width: W, height: H } });
const sounds: Sound[] = [];
let t = 0;
for (const [i, s] of CUT.entries()) {
  const log = JSON.parse(fs.readFileSync(path.join(source, `${s.shot}.json`), 'utf8')) as { fps: number; frames: number };
  if (log.frames / log.fps < s.seconds) throw new Error(`${s.shot} was filmed for ${log.frames / log.fps} s, the scene needs ${s.seconds} s`);
  const png = path.join(work, `${i}.png`), hasWords = !!(s.caption || s.sign || s.end);
  if (hasWords) { await page.setContent(words(s), { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: png, omitBackground: true }); }
  const fit = s.shot === 'phone'
    ? `scale=${phone.w}:${phone.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${phone.w}:${phone.h},pad=${W}:${H}:${phone.x}:${phone.y}`
    : `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`;
  // The phone's frame is there from the first picture; other words fade in.
  const fade = s.at === undefined ? '' : `,fade=in:st=${s.at}:d=0.2:alpha=1`;
  const filter = hasWords ? `[0:v]fps=${fps},${fit}[v];[1:v]format=rgba${fade}[w];[v][w]overlay=shortest=1,format=yuv420p,setsar=1` : `[0:v]fps=${fps},${fit},format=yuv420p,setsar=1`;
  ff(['-i', path.join(source, `${s.shot}.mp4`), ...(hasWords ? ['-loop', '1', '-framerate', String(fps), '-t', String(s.seconds), '-i', png] : []),
    '-filter_complex', filter, '-t', String(s.seconds), '-r', String(fps), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', path.join(work, `${i}.mp4`)]);
  sounds.push({ kind: s.sound, t, seconds: s.seconds });
  if (s.bell !== undefined) sounds.push({ kind: 'bell', t: t + s.bell, seconds: 1.4 });
  if (s.clock !== undefined) sounds.push({ kind: 'clock', t: t + s.clock, seconds: 4 });
  t += s.seconds;
}
await browser.close();

fs.writeFileSync(path.join(work, 'sound.wav'), soundtrack(sounds, t));
fs.writeFileSync(path.join(work, 'list.txt'), CUT.map((_, i) => `file '${i}.mp4'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-i', path.join(work, 'sound.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
console.log(`${path.relative(ROOT, out)}: ${t} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
