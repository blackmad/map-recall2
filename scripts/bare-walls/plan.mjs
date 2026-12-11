import fs from 'node:fs'; import zlib from 'node:zlib'; import sharp from 'sharp';
const [clng, clat, R, out, ...marks] = process.argv.slice(2);
const c = [Number(clng), Number(clat)], r = Number(R), KX = 111320 * Math.cos(c[1] * Math.PI / 180), KY = 110540, W = 900, s = W / (2 * r);
const P = ([lng, lat]) => [W / 2 + (lng - c[0]) * KX * s, W / 2 - (lat - c[1]) * KY * s];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="100%" height="100%" fill="#fff"/>`;
const dir = `public/data/extracts/amsterdam/building-tiles/14/${process.env.TX ?? 8413}`;
for (const f of fs.readdirSync(dir)) for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(`${dir}/${f}`))).features) {
  const g = ft.geometry; if (!g) continue;
  const ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
  const pts = ring.map(P); if (!pts.some(([x, y]) => x > 0 && x < W && y > 0 && y < W)) continue;
  const id = String(ft.properties.id).replace('NL.IMBAG.Pand.0363100012', '');
  svg += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="#ddd" stroke="#333" stroke-width="1"/>`;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  svg += `<text x="${cx}" y="${cy}" font-size="11" text-anchor="middle">${id} ${Math.round(ft.properties.height ?? 0)}m</text>`;
}
for (const m of marks) { const [name, lng, lat] = m.split(','); const [x, y] = P([Number(lng), Number(lat)]); svg += `<circle cx="${x}" cy="${y}" r="5" fill="red"/><text x="${x + 6}" y="${y}" font-size="13" fill="red">${name}</text>`; }
svg += `<text x="10" y="20" font-size="14">N up, ${2 * r} m across</text></svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
