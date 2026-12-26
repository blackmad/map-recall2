#!/usr/bin/env node
// Short silent loops for the homepage pictures, from the filmed shots (npm run film, scripts/film/): the end is
// crossfaded into the start so they loop without a jump. Writes H.264 MP4, VP9 WebM and a poster JPG per loop to
// artifacts/teaser/out/loops/ (not committed; they are served from the R2 bucket).
//
//   npm run film -- shops boat rijksmuseum question --seconds 6.7
//   npm run teaser:loops          the teaser's own shots will do: any size is cut to 1280x800 around the middle
import { mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FILM = process.env.TEASER_FILM || 'artifacts/film';
const OUT = process.env.TEASER_LOOPS_OUT || 'artifacts/teaser/out/loops';
mkdirSync(OUT, { recursive: true });

// Named after the page's data-loop slots.
const LOOPS = [
  { name: 'street-shops', shot: 'shops', dur: 6 },
  { name: 'street-boat', shot: 'boat', dur: 6 },
  { name: 'street-landmark', shot: 'rijksmuseum', dur: 6 },
  { name: 'street-question', shot: 'question', dur: 6 },
];
const X = 0.6; // crossfade length

for (const l of LOOPS) {
  const foot = `${FILM}/${l.shot}.mp4`;
  const graph = `[0:v]scale=1280:800:force_original_aspect_ratio=increase,crop=1280:800,setsar=1,split[a][b];`
    + `[a]trim=${X}:${l.dur + X},setpts=PTS-STARTPTS[main];[b]trim=0:${X},setpts=PTS-STARTPTS[head];`
    + `[main][head]xfade=transition=fade:duration=${X}:offset=${l.dur - X},format=yuv420p[v]`;
  const input = ['-i', foot];
  const base = `${OUT}/${l.name}`;
  // Budget: ~1.3 MB per loop (the landing page asks for under 1.5 MB).
  const kbps = Math.floor(1300 * 8 / l.dur);
  const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
  ff([...input, '-filter_complex', graph, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.15)}k`, '-bufsize', `${kbps * 2}k`, '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${base}.mp4`]);
  ff([...input, '-filter_complex', graph, '-map', '[v]', '-an', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', `${Math.round(kbps * 0.75)}k`, '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', `${base}.webm`]);
  ff(['-i', `${base}.mp4`, '-frames:v', '1', '-q:v', '3', `${base}.jpg`]);
  const kb = (f) => (statSync(f).size / 1024).toFixed(0);
  console.log(`${l.name}: ${l.dur}s  mp4 ${kb(`${base}.mp4`)} KB  webm ${kb(`${base}.webm`)} KB  jpg ${kb(`${base}.jpg`)} KB`);
}
