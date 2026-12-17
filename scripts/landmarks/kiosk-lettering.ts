/**
 * Font outlines for kiosk lettering drawn with `KioskLettering.outline` (src/canalRecall/kiosks/kioskKit.ts), so the
 * builders need no font file at build time.
 *
 *   node --import tsx scripts/landmarks/kiosk-lettering.ts [<DejaVuSerif-Bold.ttf>]
 *
 * Writes scripts/landmarks/kiosk-lettering.json: the path commands of each line at 100 units. Without the font file (default
 * /usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf) the lines already in the JSON are kept.
 *  - DejaVu Serif Bold (Bitstream Vera / DejaVu licence: free to use, copy and embed; https://dejavu-fonts.github.io/License.html):
 *    the bold slab-like serif of the white "Dr. / Falafel" window lettering on the Dr. Falafel kiosk, Nassaukade 900
 *    (lane falafel 2026-12-17; recording_2025-06-30_05-16-46_00533, recording_2025-07-31_10-53-44_00797 / _00800).
 *    An approximation: the real face is not known.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import opentype from 'opentype.js';

const OUT = 'scripts/landmarks/kiosk-lettering.json';
const fontPath = process.argv[2] ?? '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf';
const prior = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
const LINES = ['Dr.', 'Falafel'];
const r1 = (v: number) => Math.round(v * 10) / 10;
let font: opentype.Font | null = null, sha256 = prior?.fonts?.dejavuSerifBold?.sha256;
if (fs.existsSync(fontPath)) {
  const b = fs.readFileSync(fontPath);
  font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  sha256 = crypto.createHash('sha256').update(b).digest('hex');
} else if (!prior) throw new Error(`usage: kiosk-lettering.ts <DejaVuSerif-Bold.ttf> (${fontPath} missing and no prior JSON)`);
/** Glyph by glyph with pair kerning (opentype.js's shaper throws on DejaVu's ccmp lookup type 6 format 2). */
function pathOf(f: opentype.Font, text: string): opentype.PathCommand[] {
  const scale = 100 / f.unitsPerEm, out: opentype.PathCommand[] = [];
  let x = 0, prev: opentype.Glyph | null = null;
  for (const ch of text) {
    const g = f.charToGlyph(ch);
    if (prev) x += f.getKerningValue(prev, g) * scale;
    out.push(...g.getPath(x, 0, 100).commands);
    x += (g.advanceWidth ?? 0) * scale;
    prev = g;
  }
  return out;
}
const lines = Object.fromEntries(LINES.map(t => [t, font ? {font: 'dejavuSerifBold', commands: pathOf(font, t).map(c => {
  const o: Record<string, unknown> = {type: c.type};
  for (const k of ['x1', 'y1', 'x2', 'y2', 'x', 'y'] as const) if (k in c) o[k] = r1((c as unknown as Record<string, number>)[k]);
  return o;
})} : prior.lines[t]]));
const out = {
  fonts: {dejavuSerifBold: {name: 'DejaVu Serif Bold', license: 'Bitstream Vera / DejaVu font licence (free)', source: 'fonts-dejavu-core: DejaVuSerif-Bold.ttf', sha256}},
  approximation: 'Typeface approximations of the observed window lettering (Gemeente Amsterdam panoramas 2025, CC BY 4.0). Exact typefaces unknown.',
  lines,
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(Object.entries(lines).map(([k, v]) => `${k}: ${(v as {commands: unknown[]}).commands.length}`).join(', '));
