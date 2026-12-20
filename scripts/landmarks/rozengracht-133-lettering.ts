/**
 * Vector glyph outlines for the PESCA channel-letter sign on the Rozengracht 133 front.
 * Uses Arial Black (0.92x horizontally) as an approximate geometric grotesque match to the photographed
 * bulb-channel lettering (Gemeente Amsterdam panorama recording_2025-07-03_08-35-58_01399 and its night alt view
 * b_20241216_0911_Track02_Sphere_00064, CC BY 4.0). Run: node --import tsx scripts/landmarks/rozengracht-133-lettering.ts
 */
import fs from 'node:fs';
import opentype from 'opentype.js';

type Cmd = {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number};

const fontPath = '/System/Library/Fonts/Supplemental/Arial Black.ttf';
const bytes = fs.readFileSync(fontPath);
const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteLength));

const SX = 0.92;
const SIZE = 100;
const r2 = (n: number) => Math.round(n * 100) / 100;

function glyphCmds(text: string, xOffset: number, tracking = -1.5): {cmds: Cmd[]; nextX: number} {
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

const pesca = glyphCmds('PESCA', 0, 6.0); // wide tracking: the photographed sign spells the letters far apart

const data = {
  approximateFont: 'Arial Black (0.92x horizontal condensation, +6 tracking); geometric grotesque approximation to the photographed PESCA bulb-channel lettering',
  source: 'Gemeente Amsterdam panoramas recording_2025-07-03_08-35-58_01399 (2025-07-03) and b_20241216_0911_Track02_Sphere_00064 (2024-12-16, night), CC BY 4.0',
  lines: {PESCA: {font: 'Arial Black', commands: pesca.cmds}},
};
fs.writeFileSync(new URL('./rozengracht-133-lettering.json', import.meta.url), JSON.stringify(data, null, 1) + '\n');
console.log(`wrote rozengracht-133-lettering.json: PESCA ${pesca.cmds.length} commands, width ${(pesca.nextX * SX).toFixed(1)} units`);
