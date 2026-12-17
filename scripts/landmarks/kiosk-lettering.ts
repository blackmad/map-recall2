/**
 * Font outlines for kiosk lettering drawn with `KioskLettering.outline` (src/canalRecall/kiosks/kioskKit.ts), so the
 * builders need no font file at build time.
 *
 *   node --import tsx scripts/landmarks/kiosk-lettering.ts [<font dir, default /usr/share/fonts/truetype/dejavu>]
 *
 * Writes scripts/landmarks/kiosk-lettering.json: the path commands of each line at 100 units. Without a font file the
 * lines already in the JSON for that font are kept.
 *  - DejaVu Serif Bold (Bitstream Vera / DejaVu licence: free to use, copy and embed; https://dejavu-fonts.github.io/License.html):
 *    the bold slab-like serif of the white "Dr. / Falafel" window lettering on the Dr. Falafel kiosk, Nassaukade 900
 *    (lane falafel 2026-12-17; recording_2025-06-30_05-16-46_00533, recording_2025-07-31_10-53-44_00797 / _00800).
 *    An approximation: the real face is not known.
 *  - DejaVu Sans Bold / DejaVu Sans (same licence): the Mr Blou I Love You kiosk, Elandsgracht 150 (lane landmarks5
 *    2026-12-17, feedback 69c6abf6; recording_2025-07-03_10-31-52_00262): the black name "MR BLOU I LOVE YOU" word by
 *    word (laid on its arch by the builder) and the green "VEGAN" in the bold, the red side-board lines in the book face.
 *    Plain stand-ins for the hand-painted rounded capitals; the real faces are not known.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import opentype from 'opentype.js';

const OUT = 'scripts/landmarks/kiosk-lettering.json';
const fontDir = process.argv[2] ?? '/usr/share/fonts/truetype/dejavu';
const prior = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
const FONTS = {
  dejavuSerifBold: {name: 'DejaVu Serif Bold', file: 'DejaVuSerif-Bold.ttf', lines: ['Dr.', 'Falafel']},
  dejavuSansBold: {name: 'DejaVu Sans Bold', file: 'DejaVuSans-Bold.ttf', lines: ['MR', 'BLOU', 'I', 'LOVE', 'YOU', 'VEGAN']},
  dejavuSans: {name: 'DejaVu Sans', file: 'DejaVuSans.ttf', lines: ['BREAKFAST', 'LUNCH', 'DINNER', 'COFFEE', 'SALAD BAR', 'TAKE AWAY', 'CATERING', 'SANDWICH']},
} as const;
type FontKey = keyof typeof FONTS;
const r1 = (v: number) => Math.round(v * 10) / 10;
const loaded = {} as Record<FontKey, {font: opentype.Font | null; sha256: string | undefined}>;
for (const k of Object.keys(FONTS) as FontKey[]) {
  const path = `${fontDir}/${FONTS[k].file}`;
  if (fs.existsSync(path)) {
    const b = fs.readFileSync(path);
    loaded[k] = {font: opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), sha256: crypto.createHash('sha256').update(b).digest('hex')};
  } else if (FONTS[k].lines.every(t => prior?.lines?.[t])) loaded[k] = {font: null, sha256: prior?.fonts?.[k]?.sha256};
  else throw new Error(`usage: kiosk-lettering.ts <font dir> (${path} missing and no prior JSON for its lines)`);
}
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
const lines = Object.fromEntries((Object.keys(FONTS) as FontKey[]).flatMap(k => FONTS[k].lines.map(t => {
  const font = loaded[k].font;
  return [t, font ? {font: k, commands: pathOf(font, t).map(c => {
    const o: Record<string, unknown> = {type: c.type};
    for (const q of ['x1', 'y1', 'x2', 'y2', 'x', 'y'] as const) if (q in c) o[q] = r1((c as unknown as Record<string, number>)[q]);
    return o;
  })} : prior.lines[t]];
})));
const out = {
  fonts: Object.fromEntries((Object.keys(FONTS) as FontKey[]).map(k => [k, {name: FONTS[k].name, license: 'Bitstream Vera / DejaVu font licence (free)', source: `fonts-dejavu-core: ${FONTS[k].file}`, sha256: loaded[k].sha256}])),
  approximation: 'Typeface approximations of the observed window lettering (Gemeente Amsterdam panoramas 2025, CC BY 4.0). Exact typefaces unknown.',
  lines,
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(Object.entries(lines).map(([k, v]) => `${k}: ${(v as {commands: unknown[]}).commands.length}`).join(', '));
