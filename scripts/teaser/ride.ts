/**
 * `npm run teaser:ride`: the "same corner, twice" teaser, cut from the filmed shots with its words and signs.
 *
 *   npm run film -- start question shops boat rijksmuseum mill munt centraal phone again westerkerk
 *   npm run teaser:ride -- [--in artifacts/film] [--out artifacts/teaser/out/ride.mp4] [--size 1920x1080] [--fps 30]
 *
 * Upright: film with --size 1080x1920 --out artifacts/film-upright, then --in artifacts/film-upright --size 1080x1920.
 * `--film whats-new`: the What's New trailer, October against today. Its October shots are filmed with
 * `npm run film -- start shops boat --then <checkout> --out artifacts/film-then` (--then artifacts/film-then here).
 *
 * Silent: no music (David, October 2026) and no sounds (David, 2026-12-26).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../frame/ride.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const option = (name: string, fallback: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1]; };
const source = path.resolve(ROOT, option('in', 'artifacts/film')), before = path.resolve(ROOT, option('then', 'artifacts/film-then')), out = path.resolve(ROOT, option('out', 'artifacts/teaser/out/ride.mp4'));
const [W, H] = option('size', '1920x1080').split('x').map(Number), fps = Number(option('fps', '30')), work = path.resolve(ROOT, 'artifacts/teaser/work/ride');

interface Scene {
  shot: string;
  seconds: number;
  /** Words on a paper card, a street sign, or the closing sign with the address. */
  caption?: string; sign?: string; end?: boolean; title?: string;
  /** Seconds into the scene that the words come up. */
  at?: number;
  /** ...and that they go again. */
  until?: number;
  /** Seconds of the shot to leave out at its start. */
  skip?: number;
  /** The same ride filmed several times, one wiped over the other while it goes on; `shot` is the first. */
  layers?: Layer[];
}
/** `film`: the second of its own film a layer starts at, when that is not simply where the ride has got to. */
interface Layer { shot: string; label: string; from: number; film?: number; then?: boolean }
/** Seconds a wipe takes. */
const WIPE = 0.7;
const sinceOctober = (shot: string, from: number, film = from): Layer[] => [{ shot, label: 'October', from: 0, then: true }, { shot, label: 'Today', from, film }];

const SCENES: Scene[] = [
  { shot: 'start', seconds: 5 },
  { shot: 'question', seconds: 7, sign: 'Reestraat', at: 3.8 },
  { shot: 'shops', seconds: 4, caption: 'Every street is here', at: 0.4 },
  { shot: 'boat', seconds: 4, caption: 'So is every canal', at: 0.4 },
  { shot: 'rijksmuseum', seconds: 1.5, sign: 'Rijksmuseum', at: 0.6 },
  { shot: 'mill', seconds: 1.5, sign: 'De Gooyer', at: 0.6 },
  { shot: 'munt', seconds: 1.5, sign: 'Munttoren', at: 0.6 },
  { shot: 'centraal', seconds: 1.5, sign: 'Centraal Station', at: 0.6 },
  { shot: 'phone', seconds: 4, caption: 'On your phone too' },
  { shot: 'again', seconds: 7, caption: 'A week later', at: 0.1 },
  { shot: 'westerkerk', seconds: 5, end: true, at: 1.2 },
];

const WHATS_NEW: Scene[] = [
  { shot: 'start', seconds: 5, title: 'New since October', at: 0.2, until: 1.7, layers: sinceOctober('start', 1.9) },
  { shot: 'boat', seconds: 4.6, caption: 'Real water, brick quays, houseboats', at: 2.1, layers: sinceOctober('boat', 1.3) },
  { shot: 'shops', seconds: 4.8, caption: 'Shops you can look into', at: 2.1, layers: sinceOctober('shops', 1.3, 0.2) },
  { shot: 'market', seconds: 4, caption: 'Street markets, stall by stall', at: 0.4 },
  { shot: 'scheltema', seconds: 1.8, caption: '1,400 more buildings modelled' },
  { shot: 'poort', seconds: 1.3, skip: 0.7, caption: '1,400 more buildings modelled' },
  { shot: 'stopera', seconds: 1.6, caption: '1,400 more buildings modelled' },
  { shot: 'again', seconds: 5.6, caption: 'Find the turn yourself', at: 0.4 },
  { shot: 'start', seconds: 5, layers: [{ shot: 'start', label: 'Day', from: 0 }, { shot: 'golden', label: 'Golden hour', from: 1.1 }, { shot: 'night', label: 'Night', from: 3 }] },
  { shot: 'westerkerk', seconds: 4.5, end: true, at: 0.6 },
];

/** Upright, the whole film is a phone's shape: the phone scene says nothing there. */
const whatsNew = option('film', 'corner') === 'whats-new', CUT = whatsNew ? WHATS_NEW : H > W ? SCENES.filter(s => s.shot !== 'phone') : SCENES;

const esc = (s: string): string => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const css = fs.readFileSync(path.join(ROOT, 'public/canal-drive/css/enamel.css'), 'utf8');
/** The phone stands right of its caption; its screen is a hole in the blue. */
const tall = Math.round(H * 0.88 / 2) * 2, wide = Math.round(tall * 390 / 844 / 2) * 2, phone = { w: wide, h: tall, x: Math.round(W * 0.56), y: Math.round((H - tall) / 2) };

function words(s: Scene): string {
  const u = Math.min(H / 100, W / 150);
  const card = s.caption ? `<p class="card" style="${s.shot === 'phone' ? `left:${W * 0.3}px;top:50%;transform:translate(-50%,-50%)` : `left:50%;${H > W ? 'top:12%' : 'bottom:9%'};transform:translateX(-50%)`}">${esc(s.caption)}</p>` : '';
  const title = s.title ? `<div class="mid" style="top:38%"><b class="enamel-plaque enamel-framed" style="font-size:${12 * u}px">${esc(s.title)}</b></div>` : '';
  const sign = s.sign ? `<div class="mid" style="bottom:9%"><b class="enamel-plaque enamel-framed" style="font-size:${7 * u}px">${esc(s.sign)}</b></div>` : '';
  const end = s.end ? `<div class="mid" style="top:30%"><b class="enamel-plaque enamel-framed" style="font-size:${13 * u}px">Ride Amsterdam</b><p class="card" style="position:static;margin-top:${4 * u}px">${whatsNew ? 'Everything new: rideamsterdam.nl/whats-new' : 'Learn the city by name, free at rideamsterdam.nl'}</p></div>` : '';
  const screen = s.shot === 'phone' ? `<i style="position:absolute;left:${phone.x}px;top:${phone.y}px;width:${phone.w}px;height:${phone.h}px;border-radius:${4 * u}px;box-shadow:0 0 0 ${1.1 * u}px #1f1c17,0 0 0 ${W}px #0b3a8c"></i>` : '';
  return sheet(u, `${screen}${card}${title}${sign}${end}`);
}
/** Which time a picture shows, in a corner; it is wiped along with its picture. */
const tag = (label: string): string => { const u = Math.min(H / 100, W / 150); return sheet(u, `<p class="card" style="left:${5 * u}px;top:${5 * u}px;font-size:${4.6 * u}px">${esc(label)}</p>`); };

function sheet(u: number, body: string): string {
  return `<!DOCTYPE html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&display=block"><style>${css}
    html,body{background:transparent!important}body{margin:0;overflow:hidden;font-family:"Barlow Condensed",sans-serif}.mid{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center}
    .card{position:absolute;margin:0;white-space:nowrap;padding:${1.4 * u}px ${3 * u}px ${1.7 * u}px;border-radius:${u}px;background:#fbf8f2;color:#1f1c17;font-weight:800;font-size:${6 * u}px;line-height:1.1}
    .mid b{padding:.28em .6em .32em;font-weight:800;line-height:1;white-space:nowrap}</style>${body}`;
}

const ff = (a: string[]): void => { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]); };
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(path.dirname(out), { recursive: true });

const browser = await launchBrowser(), page = await browser.newPage({ viewport: { width: W, height: H } });
const print = async (html: string, png: string): Promise<void> => { await page.setContent(html, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: png, omitBackground: true }); };

/** A shot's film, checked to be long enough. */
function filmed(shot: string, seconds: number, from = source): string {
  const log = JSON.parse(fs.readFileSync(path.join(from, `${shot}.json`), 'utf8')) as { fps: number; frames: number };
  if (log.frames / log.fps < seconds) throw new Error(`${shot} was filmed for ${log.frames / log.fps} s, the scene needs ${seconds} s`);
  return path.join(from, `${shot}.mp4`);
}

/** The layers as one film: each goes on from the second it is wiped in, so the ride never jumps. */
async function wiped(layers: Layer[], seconds: number, scene: number): Promise<string> {
  const to = path.join(work, `${scene}-layers.mp4`), inputs: string[] = [], chain: string[] = [];
  for (const [k, l] of layers.entries()) {
    const png = path.join(work, `${scene}-${k}.png`), end = layers[k + 1] ? layers[k + 1].from + WIPE : seconds, long = end - l.from, start = l.film ?? l.from;
    await print(tag(l.label), png);
    inputs.push('-ss', String(start), '-t', String(long), '-i', filmed(l.shot, start + long, l.then ? before : source), '-loop', '1', '-framerate', String(fps), '-t', String(long), '-i', png);
    chain.push(`[${2 * k}:v]fps=${fps},scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1[p${k}];[p${k}][${2 * k + 1}:v]overlay=shortest=1,format=yuv420p,settb=1/${fps}[l${k}]`);
  }
  for (let k = 1; k < layers.length; k++) chain.push(`[${k === 1 ? 'l0' : `x${k - 1}`}][l${k}]xfade=transition=wipeleft:duration=${WIPE}:offset=${layers[k].from}[x${k}]`);
  ff([...inputs, '-filter_complex', chain.join(';'), '-map', `[x${layers.length - 1}]`, '-t', String(seconds), '-r', String(fps), '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', to]);
  return to;
}

let t = 0;
for (const [i, s] of CUT.entries()) {
  const film = s.layers ? await wiped(s.layers, s.seconds, i) : filmed(s.shot, s.seconds + (s.skip ?? 0));
  const png = path.join(work, `${i}.png`), hasWords = !!(s.caption || s.sign || s.end || s.title);
  if (hasWords) await print(words(s), png);
  const fit = s.shot === 'phone'
    ? `scale=${phone.w}:${phone.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${phone.w}:${phone.h},pad=${W}:${H}:${phone.x}:${phone.y}`
    : `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`;
  // The phone's frame is there from the first picture; other words fade in.
  const fade = s.at === undefined ? '' : `,fade=in:st=${s.at}:d=0.2:alpha=1${s.until === undefined ? '' : `,fade=out:st=${s.until}:d=0.2:alpha=1`}`;
  const filter = hasWords ? `[0:v]fps=${fps},${fit}[v];[1:v]format=rgba${fade}[w];[v][w]overlay=shortest=1,format=yuv420p,setsar=1` : `[0:v]fps=${fps},${fit},format=yuv420p,setsar=1`;
  ff(['-ss', String(s.skip ?? 0), '-i', film, ...(hasWords ? ['-loop', '1', '-framerate', String(fps), '-t', String(s.seconds), '-i', png] : []),
    '-filter_complex', filter, '-t', String(s.seconds), '-r', String(fps), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', path.join(work, `${i}.mp4`)]);
  t += s.seconds;
}
await browser.close();

fs.writeFileSync(path.join(work, 'list.txt'), CUT.map((_, i) => `file '${i}.mp4'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]);
console.log(`${path.relative(ROOT, out)}: ${t} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
