/**
 * The page where rooms are shuffled and judged: `node --import tsx scripts/home-rooms/build.ts [out dir]`.
 * Homes are the shader text of look/homeRooms.ts as it stands, shops the room kit through scripts/room-kit/preview.ts, so
 * the page always shows what the game would draw. `version` names the shader text a verdict was given on.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { GRAND_ROOM, HOME_ROOM, HOME_ROOM_GLSL, HOME_TASTE } from '../../src/canalRecall/look/homeRooms.js';
import { GRAND_TASTE } from '../../src/canalRecall/look/homeGrand.js';
import { HOME_ART } from '../../src/canalRecall/look/homeArt.js';
import { PLANS } from '../../src/canalRecall/roomKit/plans.js';

const out = process.argv[2] ?? 'artifacts/home-rooms/page', here = path.dirname(new URL(import.meta.url).pathname);
fs.mkdirSync(path.join(out, 'kit'), { recursive: true });
const sentence = (k: string): string => { const s = k.replace(/([A-Z])/g, ' $1').toLowerCase(); return s[0].toUpperCase() + s.slice(1); };
const shops = Object.keys(PLANS).filter(k => !['vacant', 'redLight'].includes(k)).map(k => [k, sentence(k), k]);
const rooms = { version: crypto.createHash('sha1').update(HOME_ROOM_GLSL).digest('hex').slice(0, 8), taste: HOME_TASTE, grandTaste: GRAND_TASTE, grandRoom: GRAND_ROOM, reflMin: HOME_ROOM.reflMin.toFixed(4), reflGain: HOME_ROOM.reflGain.toFixed(4), glsl: HOME_ROOM_GLSL, art: 'pictures.webp', shops };
fs.writeFileSync(path.join(out, 'rooms.js'), `window.ROOMS = ${JSON.stringify(rooms, null, 1)};\n`);
fs.copyFileSync(path.join('public/canal-drive', HOME_ART.file), path.join(out, rooms.art));
for (const f of ['index.html', 'page.js']) fs.copyFileSync(path.join(here, f), path.join(out, f));
await build({ entryPoints: [path.join(here, '../room-kit/preview.ts')], bundle: true, minify: true, format: 'esm', outfile: path.join(out, 'shops.js'), define: { __KIT_BASE__: '"./kit"' } });
const kit = 'public/canal-drive/room-kit';
for (const f of fs.readdirSync(kit)) fs.copyFileSync(path.join(kit, f), path.join(out, 'kit', f));
console.log(`${out}: version ${rooms.version}, ${shops.length} shops`);
