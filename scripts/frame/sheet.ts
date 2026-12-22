/** One picture of everything a run shot: a row a view, photo then before then after, each captioned with what it is. */
import sharp from 'sharp';

export interface Tile { image: Buffer | null; caption: string; warn?: boolean }
const LINE_H = 18, GAP = 6;
const escape = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A caption cut into lines of at most `chars`, at spaces. */
function wrap(text: string, chars: number): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines[lines.length - 1];
    if (line && line.length + 1 + word.length > chars) lines.push(word); else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

export async function sheet(rows: Tile[][], tileHeight = 480): Promise<Buffer> {
  const laid: { input: Buffer; left: number; top: number }[] = [];
  let top = 0, width = 0;
  for (const row of rows) {
    let left = 0;
    const tiles = await Promise.all(row.map(async t => {
      const image = t.image ? sharp(t.image).resize({ height: tileHeight }) : sharp({ create: { width: 320, height: tileHeight, channels: 3, background: '#333' } });
      const { data, info } = await image.png().toBuffer({ resolveWithObject: true });
      return { ...t, data, width: info.width, lines: wrap(t.caption, Math.floor(info.width / 7.4)) };
    }));
    const captionH = Math.max(...tiles.map(t => t.lines.length)) * LINE_H + 8;
    for (const t of tiles) {
      const text = t.lines.map((line, k) => `<text x="6" y="${(k + 1) * LINE_H}" font-family="sans-serif" font-size="13" fill="#fff">${escape(line)}</text>`).join('');
      const caption = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${t.width}" height="${captionH}"><rect width="100%" height="100%" fill="${t.warn ? '#b3261e' : '#222'}"/>${text}</svg>`);
      laid.push({ input: caption, left, top }, { input: t.data, left, top: top + captionH });
      left += t.width + GAP;
    }
    width = Math.max(width, left - GAP);
    top += tileHeight + captionH + GAP;
  }
  return sharp({ create: { width, height: top - GAP, channels: 3, background: '#000' } }).composite(laid).jpeg({ quality: 85 }).toBuffer();
}
