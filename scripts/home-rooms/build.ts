/**
 * The page where rooms are shuffled and judged: `node --import tsx scripts/home-rooms/build.ts [out dir]`.
 * Homes are the shader text of look/homeRooms.ts as it stands, shops the room kit through scripts/room-kit/preview.ts, so
 * the page always shows what the game would draw. `version` names the shader text a verdict was given on.
 * `npm run build:room-shuffler` (`--site`) writes the same page as a tool of the site, public/canal-drive/room-shuffler.html:
 * there the look is linked instead of written in, and the notes go through the site's own "Report a problem", because the
 * page's rating and its list are kept by the page's own storage, which only the published copy has.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { GRAND_ROOM, HOME_ROOM, HOME_ROOM_GLSL, HOME_SILL, HOME_TASTE } from '../../src/canalRecall/look/homeRooms.js';
import { GRAND_TASTE } from '../../src/canalRecall/look/homeGrand.js';
import { HOME_PIECES } from '../../src/canalRecall/look/homeFurniture.js';
import { HOME_ART } from '../../src/canalRecall/look/homeArt.js';
import { PLANS } from '../../src/canalRecall/roomKit/plans.js';

const here = path.dirname(new URL(import.meta.url).pathname), site = process.argv.includes('--site'), drive = 'public/canal-drive';
const out = site ? path.join(drive, 'js/room-shuffler') : process.argv[2] ?? 'artifacts/home-rooms/page';
fs.mkdirSync(out, { recursive: true });
const sentence = (k: string): string => { const s = k.replace(/([A-Z])/g, ' $1').toLowerCase(); return s[0].toUpperCase() + s.slice(1); };
const shops = Object.keys(PLANS).filter(k => !['vacant', 'redLight'].includes(k)).map(k => [k, sentence(k), k]);
const rooms = { version: crypto.createHash('sha1').update(HOME_ROOM_GLSL + HOME_PIECES.join()).digest('hex').slice(0, 8), taste: HOME_TASTE, grandTaste: GRAND_TASTE, sill: HOME_SILL, grandRoom: GRAND_ROOM, reflMin: HOME_ROOM.reflMin.toFixed(4), reflGain: HOME_ROOM.reflGain.toFixed(4), glsl: HOME_ROOM_GLSL, pieces: [...HOME_PIECES].map(v => +v.toFixed(4)), art: site ? HOME_ART.file : 'pictures.webp', shops };
fs.writeFileSync(path.join(out, 'rooms.js'), `window.ROOMS = ${JSON.stringify(rooms, null, 1)};\n`);
fs.copyFileSync(path.join(here, 'page.js'), path.join(out, 'page.js'));
await build({ entryPoints: [path.join(here, '../room-kit/preview.ts')], bundle: true, minify: true, format: 'esm', outfile: path.join(out, 'shops.js'), define: { __KIT_BASE__: site ? '"./room-kit"' : '"./kit"' } });

const SEARCH = '<meta name="claude:search" content="A preview tool for generated interiors seen through a street window. Shuffle to get a new home or shop room, drag the picture to walk past it, lock the parts you like, and save a verdict with a note. A brick wall with a big window fills the top; controls sit below. Also: interior generator, room randomiser.">';
const FONT = '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&display=swap" rel="stylesheet">';
const sheets = ['css/enamel.css', 'css/tool-page.css'];
const fill = (parts: Record<string, string>): string => Object.entries(parts).reduce((html, [name, text]) => {
  if (!html.includes(`<!-- ${name} -->`)) throw new Error(`index.html has no <!-- ${name} -->`);
  return html.replace(`<!-- ${name} -->`, () => text);
}, fs.readFileSync(path.join(here, 'index.html'), 'utf8'));

if (site) {
  const page = fill({
    look: `<meta name="robots" content="noindex">\n${FONT}\n${sheets.map(f => `<link href="${f}" rel="stylesheet">`).join('\n')}\n<style>.feedback{display:none!important}</style>`,
    bar: '<script src="js/tool-page.bundle.js"></script>',
    after: `<script>
// What "Report a problem" sends along: the room in the picture and each of its parts.
window.CanalFeedbackPage = () => {
  const shop = document.getElementById('cv').hidden, name = document.getElementById('name').textContent;
  const parts = Object.fromEntries([...document.querySelectorAll('.part')].map(p => [p.querySelector('label').textContent, p.querySelector('select').selectedOptions[0].text]));
  return { id: 'room-shuffler', label: name, ...(shop ? { image: document.getElementById('im') } : { canvas: document.getElementById('cv') }), context: () => ({ parts, version: window.ROOMS.version }) };
};
</script>
<script src="js/feedback/browser.js"></script>`,
  })
    // The button stands in the page: floating, it covered Closer on a phone.
    .replace('<p id="status" role="status"></p>', '<p id="status" role="status"></p>\n<div id="utility-buttons"></div>')
    .replace('src="rooms.js"', 'src="js/room-shuffler/rooms.js"').replace('src="page.js"', 'src="js/room-shuffler/page.js"');
  fs.writeFileSync(path.join(drive, 'room-shuffler.html'), page);
} else {
  const css = sheets.map(f => fs.readFileSync(path.join(drive, f), 'utf8')).join('\n');
  fs.writeFileSync(path.join(out, 'index.html'), fill({ look: `${SEARCH}\n${FONT}\n<style>\n${css}</style>\n<script>document.documentElement.classList.add('tool')</script>`, bar: '', after: '' }));
  fs.copyFileSync(path.join(drive, HOME_ART.file), path.join(out, rooms.art));
  fs.mkdirSync(path.join(out, 'kit'), { recursive: true });
  const kit = path.join(drive, 'room-kit');
  for (const f of fs.readdirSync(kit)) fs.copyFileSync(path.join(kit, f), path.join(out, 'kit', f));
}
console.log(`${out}: version ${rooms.version}, ${shops.length} shops`);
