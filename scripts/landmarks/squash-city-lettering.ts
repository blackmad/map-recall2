/**
 * Vector glyph and emblem outlines for the SquashCity rooftop channel-letter sign and south wall lightbox sign.
 * Uses Arial Black (condensed 0.83x horizontally) as an approximate geometric grotesque match to the photographed
 * SquashCity wordmark (Gemeente Amsterdam panorama recording_2025-06-17_10-48-55_01016, CC BY 4.0), paired with
 * original vector contours for the stylized lunging squash-player silhouette and tapered racket-swing arc in the 'i' slot.
 */
import fs from 'node:fs';
import opentype from 'opentype.js';
import sharp from 'sharp';

type Cmd = {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number};

const fontPath = '/System/Library/Fonts/Supplemental/Arial Black.ttf';
const bytes = fs.readFileSync(fontPath);
const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteLength));

const SX = 0.83;
const SIZE = 100;
const r2 = (n: number) => Math.round(n * 100) / 100;

function glyphCmds(text: string, xOffset: number, tracking = -2.4): {cmds: Cmd[]; nextX: number} {
  const out: Cmd[] = [];
  let cursor = xOffset;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const glyph = font.charToGlyph(ch);
    const p = glyph.getPath(0, 0, SIZE);
    for (const c of p.commands) {
      if (c.type === 'M' || c.type === 'L') {
        out.push({type: c.type, x: r2(cursor + c.x * SX), y: r2(-c.y)});
      } else if (c.type === 'Q') {
        out.push({type: 'Q', x1: r2(cursor + c.x1 * SX), y1: r2(-c.y1), x: r2(cursor + c.x * SX), y: r2(-c.y)});
      } else if (c.type === 'C') {
        out.push({
          type: 'C',
          x1: r2(cursor + c.x1 * SX), y1: r2(-c.y1),
          x2: r2(cursor + c.x2 * SX), y2: r2(-c.y2),
          x: r2(cursor + c.x * SX), y: r2(-c.y),
        });
      } else if (c.type === 'Z') {
        out.push({type: 'Z'});
      }
    }
    const adv = (glyph.advanceWidth ?? 600) * (SIZE / font.unitsPerEm) * SX;
    const kern = i + 1 < text.length
      ? font.getKerningValue(glyph, font.charToGlyph(text[i + 1])) * (SIZE / font.unitsPerEm) * SX
      : 0;
    cursor += adv + kern + tracking;
  }
  return {cmds: out, nextX: cursor};
}

function circleCmds(cx: number, cy: number, r: number): Cmd[] {
  const k = 0.55228475 * r;
  return [
    {type: 'M', x: r2(cx + r), y: r2(cy)},
    {type: 'C', x1: r2(cx + r), y1: r2(cy + k), x2: r2(cx + k), y2: r2(cy + r), x: r2(cx), y: r2(cy + r)},
    {type: 'C', x1: r2(cx - k), y1: r2(cy + r), x2: r2(cx - r), y2: r2(cy + k), x: r2(cx - r), y: r2(cy)},
    {type: 'C', x1: r2(cx - r), y1: r2(cy - k), x2: r2(cx - k), y2: r2(cy - r), x: r2(cx), y: r2(cy - r)},
    {type: 'C', x1: r2(cx + k), y1: r2(cy - r), x2: r2(cx + r), y2: r2(cy - k), x: r2(cx + r), y: r2(cy)},
    {type: 'Z'},
  ];
}

// 1. "Squash"
const squashPart = glyphCmds('Squash', 0, -2.4);
// 2. "C" immediately following "Squash"
const cStart = squashPart.nextX + 3.0;
const cPart = glyphCmds('C', cStart, 0);

// 3. Stylized lunging squash player in the 'i' slot, keeping C's upper/lower jaws distinct (4-5 units clear)
const px = cStart + 74;
const playerHead = circleCmds(px - 1, 74.5, 8.2);

// Dynamic curved torso + two distinct athletic legs forming the 'i' stem
const playerBody: Cmd[] = [
  {type: 'M', x: r2(px - 5), y: 0},
  {type: 'L', x: r2(px - 12.5), y: 0},
  // Front leg curving up to waist
  {type: 'Q', x1: r2(px - 13), y1: 19, x: r2(px - 8), y: 36},
  // Extended racket arm reaching into C's open mouth
  {type: 'L', x: r2(px - 22), y: 40},
  {type: 'Q', x1: r2(px - 26), y1: 43, x: r2(px - 22), y: 48.5},
  {type: 'L', x: r2(px - 6), y: 57},
  // Arched shoulders and curved back
  {type: 'Q', x1: r2(px + 7), y1: 62, x: r2(px + 13.5), y: 50},
  {type: 'Q', x1: r2(px + 18), y1: 40, x: r2(px + 13), y: 28},
  // Trailing bent leg down to baseline
  {type: 'Q', x1: r2(px + 16.5), y1: 15, x: r2(px + 14), y: 0},
  {type: 'L', x: r2(px + 6), y: 0},
  {type: 'Q', x1: r2(px + 8), y1: 14, x: r2(px + 3.5), y: 25},
  // Arch between the two legs
  {type: 'Q', x1: r2(px - 1), y1: 29, x: r2(px - 3.5), y: 23},
  {type: 'Q', x1: r2(px - 5.5), y1: 12, x: r2(px - 5), y: 0},
  {type: 'Z'},
];

// Tapered curved racket-swing swoop sweeping from lower-left across C's lower jaw into the racket hand
const racketSwoop: Cmd[] = [
  {type: 'M', x: r2(cStart - 10), y: -7},
  {type: 'Q', x1: r2(cStart + 22), y1: 16, x: r2(px - 19), y: 45},
  {type: 'L', x: r2(px - 15), y: 40},
  {type: 'Q', x1: r2(cStart + 25), y1: 10, x: r2(cStart - 6), y: -10},
  {type: 'Z'},
];

// 4. "ty" snugly to the right of the player
const tyStart = px + 18.5;
const tyPart = glyphCmds('ty', tyStart, -2.2);

const data = {
  approximateFont: 'Arial Black (0.83x horizontal condensation); geometric grotesque approximation to photographed SquashCity channel lettering, paired with custom vector lunging squash-player and racket-arc emblem',
  source: 'Gemeente Amsterdam panorama recording_2025-06-17_10-48-55_01016 (2025-06-17, CC BY 4.0) and TMX7316010203-002938_pano_0011_000151 (2023-01-16, CC BY 4.0)',
  groups: {
    squash: squashPart.cmds,
    cAndTy: [...cPart.cmds, ...tyPart.cmds],
    player: [...playerHead, ...playerBody],
    swoop: racketSwoop,
  },
};

fs.writeFileSync('scripts/landmarks/squash-city-lettering.json', JSON.stringify(data, null, 2) + '\n');

if (process.env.PREVIEW_OUT) {
  const toSvgPath = (cmds: Cmd[]) => cmds.map(c => {
    if (c.type === 'M' || c.type === 'L') return `${c.type}${c.x},${-c.y}`;
    if (c.type === 'Q') return `Q${c.x1},${-c.y1} ${c.x},${-c.y}`;
    if (c.type === 'C') return `C${c.x1},${-c.y1} ${c.x2},${-c.y2} ${c.x},${-c.y}`;
    return 'Z';
  }).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="320" viewBox="-30 -120 640 180">
    <rect x="-30" y="-120" width="640" height="180" fill="#41474e"/>
    <path d="${toSvgPath(data.groups.squash)}" fill="#f2f3ef"/>
    <path d="${toSvgPath(data.groups.cAndTy)}" fill="#f2f3ef"/>
    <path d="${toSvgPath(data.groups.player)}" fill="#f2f3ef"/>
    <path d="${toSvgPath(data.groups.swoop)}" fill="#f2f3ef"/>
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(process.env.PREVIEW_OUT);
}
