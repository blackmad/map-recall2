#!/usr/bin/env node
// Cut the teaser from the filmed shots (npm run film, scripts/film/).
//
//   npm run film -- start question shops boat rijksmuseum mill munt centraal phone again --size 1536x864
//   npm run teaser:edit -- h --no-music
//   (upright: film the same shots with --size 1080x1920 --out artifacts/film-upright, then teaser:edit -- v)
//
//   npm run teaser:edit -- [h|v ...] [--no-music|--music-only] [--no-boot|--boot-only] [--no-crt|--crt-only]
//
// h = 1920x1080 (teaser-1080p*.mp4), v = 1080x1920 (teaser-vertical*.mp4).
// By default every cut is exported eight ways: with and without the opening
// CD-ROM boot screen (-noboot opens on the logo) x with the synthesised
// soundtrack and with a silent track (-nomusic) x with and without the CRT
// treatment (-nocrt: no scanlines, chroma split or vignette). The flags pick
// a subset. The picture is encoded once per boot/CRT pair and the two audio
// tracks are muxed onto it. Title cards come from cards.html rendered by
// Playwright. Output: artifacts/teaser/out/ (TEASER_OUT); the videos are
// published as release assets, not committed.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from '../frame/ride.ts';
import { renderMusic } from './music.mjs';

const FILM = { h: process.env.TEASER_FILM || 'artifacts/film', v: process.env.TEASER_FILM_UPRIGHT || 'artifacts/film-upright' };
const WORK = process.env.TEASER_WORK || 'artifacts/teaser/work';
const OUT = process.env.TEASER_OUT || 'artifacts/teaser/out';
const FPS = 30;
const args = process.argv.slice(2);
const layouts = args.filter(a => a === 'h' || a === 'v');
const withMusic = !args.includes('--no-music');
const withoutMusic = !args.includes('--music-only');
const withBoot = !args.includes('--no-boot');
const withoutBoot = !args.includes('--boot-only');
const withCrt = !args.includes('--no-crt');
const withoutCrt = !args.includes('--crt-only');
mkdirSync(WORK, { recursive: true });
mkdirSync(OUT, { recursive: true });

const LAYOUT = {
  h: { W: 1920, H: 1080, win: { x: 188, y: 14, w: 1544, h: 926 }, footage: { x: 192, y: 72, w: 1536, h: 864 }, cap: { x: 188, y: 948, w: 1544, h: 124 }, phone: { x: 761, y: 44, w: 398, h: 862 } },
  v: { W: 1080, H: 1920, win: { x: 92, y: 262, w: 896, h: 1640 }, footage: { x: 96, y: 320, w: 888, h: 1578 }, cap: { x: 24, y: 30, w: 1032, h: 210 } },
};

// The shot list. `film` names one filmed shot, or several cut hard one after the other in equal parts.
const SHOTS = [
  { card: 'boot', dur: 3.4, tr: ['fadewhite', 0.3] },
  { card: 'logo', dur: 4.0, tr: ['star', 0.7] },
  { film: ['start'], dur: 5.0, title: 'RIDE AMSTERDAM — Reguliersgracht', word: 'EXPLORE!', sub: 'A whole city to ride, <b>built from open data</b>', tr: ['circleopen', 0.5] },
  { film: ['question'], dur: 6.6, title: 'RIDE AMSTERDAM — By bike', word: 'LEARN!', sub: 'Turn into a street and <b>its sign goes up</b>', tr: ['pixelize', 0.5] },
  { film: ['shops'], dur: 4.6, title: 'RIDE AMSTERDAM — Haarlemmerdijk', word: 'BROWSE!', sub: 'Real shopping streets, <b>shop by shop</b>', tr: ['wipeleft', 0.5] },
  { film: ['boat'], dur: 4.8, title: 'RIDE AMSTERDAM — Prinsengracht by boat', word: 'SAIL!', sub: 'Swap the bike for a boat and <b>cruise the canals</b>', tr: ['circleclose', 0.5] },
  { film: ['rijksmuseum', 'mill', 'munt', 'centraal'], dur: 5.2, title: 'RIDE AMSTERDAM — Sights', word: 'DISCOVER!', sub: 'More than a thousand buildings <b>modelled one by one</b>', tr: ['star', 0.7] },
  { film: ['phone'], device: 'phone', only: 'h', dur: 4.0, word: 'POCKET IT!', sub: 'Plays on <b>your phone</b>, too', tr: ['circleopen', 0.5] },
  { film: ['again'], dur: 6.6, title: 'RIDE AMSTERDAM — A week later', word: 'REMEMBER!', sub: 'Same corner, a week later: <b>find the turn yourself</b>', tr: ['fadewhite', 0.5] },
  { card: 'end', dur: 4.4 },
];
const PLAN = { h: SHOTS.filter(s => s.only !== 'v'), v: SHOTS.filter(s => s.only !== 'h') };

// A five-point star wipe, as an xfade expression (P runs 1 -> 0).
const STAR = "if(lt(hypot(X-W/2,Y-H/2),(1-P)*1.25*max(W,H)*(0.42+0.58*abs(2*mod((atan2(Y-H/2,X-W/2)+PI/2+(1-P)*1.2)*5/(2*PI)+100,1)-1))),B,A)";

const run = (cmd, a) => execFileSync(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'] });
const ff = (a) => run('ffmpeg', ['-y', '-loglevel', 'error', ...a]);

const logOf = (lay, name) => JSON.parse(readFileSync(`${FILM[lay]}/${name}.json`, 'utf8'));

async function renderCards(lay) {
  const L = LAYOUT[lay], plan = PLAN[lay];
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: L.W, height: L.H }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve('scripts/teaser/cards.html')).href);
  const shoot = async (cfg, file, transparent = false) => {
    await page.evaluate(c => window.setup(c), { W: L.W, H: L.H, layout: lay, ...L, ...cfg });
    await page.evaluate(() => window.renderAt(0));
    await page.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: L.W, height: L.H } });
  };
  for (const [i, s] of plan.entries()) {
    const dir = `${WORK}/${lay}-${i}`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    if (s.card) {
      await page.evaluate(c => window.setup(c), { W: L.W, H: L.H, layout: lay, ...L, card: s.card, dur: s.dur });
      const n = Math.round(s.dur * FPS);
      for (let f = 0; f < n; f++) {
        await page.evaluate(t => window.renderAt(t), f / FPS);
        await page.screenshot({ path: `${dir}/c${String(f).padStart(4, '0')}.png` });
      }
    } else {
      const footage = s.device === 'phone' ? L.phone : L.footage;
      await shoot({ card: 'frame', title: s.title, device: s.device, footage }, `${dir}/bg.png`);
      await shoot({ card: 'caption', word: s.word, sub: s.sub }, `${dir}/cap.png`, true);
    }
  }
  await browser.close();
}

function buildSegments(lay) {
  const L = LAYOUT[lay], plan = PLAN[lay];
  const segs = [];
  for (const [i, s] of plan.entries()) {
    const dir = `${WORK}/${lay}-${i}`, out = `${dir}/seg.mp4`;
    const enc = ['-r', String(FPS), '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', '-an'];
    if (s.card) {
      ff(['-framerate', String(FPS), '-i', `${dir}/c%04d.png`, '-t', String(s.dur), ...enc, out]);
      segs.push({ ...s, file: out });
      continue;
    }
    const f = s.device === 'phone' ? L.phone : L.footage;
    const foot = `${dir}/foot.mp4`, part = s.dur / s.film.length, dings = [];
    for (const [k, name] of s.film.entries()) {
      const log = logOf(lay, name), long = log.frames / log.fps;
      if (long < part) throw new Error(`${name} was filmed for ${long} s, the cut needs ${part} s`);
      for (const m of log.marks) if (/^(answered|no idea)/.test(m.what) && m.t < part) dings.push(k * part + m.t);
    }
    const fit = `fps=${FPS},scale=${f.w}:${f.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${f.w}:${f.h},setsar=1`;
    ff([...s.film.flatMap(name => ['-t', part.toFixed(3), '-i', `${FILM[lay]}/${name}.mp4`]), '-filter_complex',
      `${s.film.map((_, k) => `[${k}:v]${fit}[p${k}]`).join(';')};${s.film.map((_, k) => `[p${k}]`).join('')}concat=n=${s.film.length}[o]`, '-map', '[o]', ...enc, foot]);
    // The caption PNG is full-frame; it slides in from the nearest edge.
    const slide = `${lay === 'v' ? -280 : 220}*pow(1-min(1\\,max(0\\,(t-0.3)/0.35))\\,2)`;
    const fc2 = `[1:v]setsar=1[f];[0:v][f]overlay=${f.x}:${f.y}[a];[a][2:v]overlay=x=0:y='${slide}':eval=frame[o]`;
    ff(['-loop', '1', '-framerate', String(FPS), '-i', `${dir}/bg.png`, '-i', foot, '-loop', '1', '-framerate', String(FPS), '-i', `${dir}/cap.png`,
      '-filter_complex', fc2, '-map', '[o]', '-t', String(s.dur), ...enc, out]);
    segs.push({ ...s, file: out, dings });
  }
  return segs;
}

function assemble(lay, segs, tag, crt) {
  const L = LAYOUT[lay];
  // xfade chain
  const inputs = segs.flatMap(s => ['-i', s.file]);
  let chain = '', acc = segs[0].dur, prev = '0:v';
  const starts = [0], whooshes = [];
  for (let i = 1; i < segs.length; i++) {
    const [kind, d] = segs[i - 1].tr;
    const offset = acc - d;
    starts.push(offset);
    whooshes.push(offset);
    const tr = kind === 'star' ? `transition=custom:expr='${STAR}'` : `transition=${kind}`;
    const label = i === segs.length - 1 ? 'x' : `x${i}`;
    chain += `[${prev}][${i}:v]xfade=${tr}:duration=${d}:offset=${offset.toFixed(3)}[${label}];`;
    prev = label;
    acc = offset + segs[i].dur;
  }
  const total = acc;
  // CRT/VGA finish: faint scanlines, a pixel of chroma split, soft vignette.
  const scan = `${WORK}/scan-${lay}.png`;
  ff(['-f', 'lavfi', '-i', `color=c=black:s=${L.W}x${L.H},format=rgba,geq=r=0:g=0:b=0:a='if(eq(mod(Y\\,3)\\,0)\\,34\\,0)'`, '-frames:v', '1', scan]);
  chain += crt ? `[x]rgbashift=rh=-1:bh=1,vignette=angle=PI/6[c];[c][${segs.length}:v]overlay=0:0,format=yuv420p[v]` : `[x]format=yuv420p[v]`;
  const video = `${WORK}/${lay}${tag}-video.mp4`;
  ff([...inputs, ...(crt ? ['-loop', '1', '-i', scan] : []), '-filter_complex', chain, '-map', '[v]', '-t', total.toFixed(3), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', video]);
  const dings = segs.flatMap((s, i) => (s.dings || []).map(d => starts[i] + d + 0.05));
  const boot = segs[0].card === 'boot';
  const musicStart = (boot ? starts[1] : 0) + 0.05;
  const endStart = starts[starts.length - 1];
  return { video, total, dings, whooshes, musicStart, endStart, starts, boot };
}

/** Two-pass picture encode, once per boot/CRT pair (no audio). */
function encodePicture(video, out, kbps) {
  const pass = `${WORK}/x264pass`;
  const common = ['-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-passlogfile', pass, '-pix_fmt', 'yuv420p'];
  ff(['-i', video, ...common, '-pass', '1', '-an', '-f', 'mp4', '/dev/null']);
  ff(['-i', video, ...common, '-pass', '2', '-profile:v', 'high', '-an', out]);
}
/** Mux a soundtrack (or a silent track) onto the encoded picture. */
function mux(picture, audio, out, total) {
  const a = audio ? ['-i', audio] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'];
  ff(['-i', picture, ...a, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', '-t', total.toFixed(3), out]);
  console.log(`${out}: ${(statSync(out).size / 1e6).toFixed(1)} MB`);
}

for (const lay of layouts.length ? layouts : ['h', 'v']) {
  console.log(`== ${lay}: cards`);
  await renderCards(lay);
  console.log(`== ${lay}: segments`);
  const segs = buildSegments(lay);
  for (const boot of [...(withBoot ? [true] : []), ...(withoutBoot ? [false] : [])]) {
    const use = boot ? segs : segs.filter(x => x.card !== 'boot');
    for (const crt of [...(withCrt ? [true] : []), ...(withoutCrt ? [false] : [])]) {
      const tag = (boot ? '' : '-noboot');
      const ctag = crt ? '' : '-nocrt';
      console.log(`== ${lay}${tag}${ctag}: assemble`);
      const a = assemble(lay, use, tag + ctag, crt);
      writeFileSync(`${WORK}/${lay}${tag}-timeline.json`, JSON.stringify({ total: a.total, starts: a.starts, shots: use.map((x, i) => ({ at: +a.starts[i].toFixed(2), card: x.card, film: x.film, word: x.word })) }, null, 2));
      const name = (lay === 'h' ? 'teaser-1080p' : 'teaser-vertical') + tag;
      const picture = `${WORK}/${lay}${tag}${ctag}-picture.mp4`;
      encodePicture(a.video, picture, 3400); // keeps every file under 24 MB
      if (withMusic) {
        const wav = `${WORK}/${lay}${tag}-music.wav`;
        // Re-time the track so the final chord lands on the end card.
        const bars = Math.max(1, Math.round((a.endStart - a.musicStart) / 1.875));
        const bpm = 240 * bars / (a.endStart - a.musicStart);
        renderMusic({ out: wav, duration: a.total, musicStart: a.musicStart, bpm, endAt: a.endStart + 0.02, dings: a.dings, whooshes: a.whooshes,
          ...(a.boot ? {} : { bootBeep: null, discAt: null }) });
        mux(picture, wav, `${OUT}/${name}${ctag}.mp4`, a.total);
      }
      if (withoutMusic) mux(picture, null, `${OUT}/${name}-nomusic${ctag}.mp4`, a.total);
      if (crt) {
        // Poster: the logo card at rest.
        const logo = use.findIndex(x => x.card === 'logo');
        ff(['-ss', (a.starts[logo + 1] - 0.9).toFixed(2), '-i', a.video, '-frames:v', '1', '-q:v', '3', `${OUT}/${lay === 'h' ? 'teaser' : 'teaser-vertical'}-poster.jpg`]);
      }
    }
  }
}
