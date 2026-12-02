// Summarise measure.ts output (spans.tsv) per district and build era: raw (RAW=1, what look/cityGlass.ts uses) or with the
// 2025 rig cast correction (R x1.14, G x0.92, B x0.81, palette.ts STREET_FURNITURE_TONES). Also the glass-on-wall fit.
//   RAW=1 node --import tsx scripts/city-glass/summarize.ts spans.tsv
import fs from 'node:fs';
const CAST = process.env.RAW ? [1, 1, 1] : [1.14, 0.92, 0.81];
const rows = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map(l => l.split('\t')).map(c => ({
  district: c[0], face: c[1], pand: c[2], year: Number(c[3]),
  glass: c[8].split(',').map(Number).map((v, k) => Math.min(255, v * CAST[k])), wall: c[9].split(',').map(Number).map((v, k) => Math.min(255, v * CAST[k])),
}));
const L = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const med = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const medC = (v: number[][]) => [0, 1, 2].map(k => med(v.map(x => x[k])));
const hex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const era = (y: number) => !Number.isFinite(y) ? 'unknown' : y < 1900 ? 'pre-1900' : y < 1945 ? '1900-1944' : 'post-1945';
// A span is read when the wall is lit enough to read (L >= 35) and the strip is not blown (L <= 230).
const ok = rows.filter(r => L(r.wall) >= 35 && L(r.wall) <= 230);
function line(name: string, rs: typeof rows) {
  if (!rs.length) return;
  const g = medC(rs.map(r => r.glass)), w = medC(rs.map(r => r.wall));
  const ratio = med(rs.map(r => L(r.glass) / L(r.wall)));
  const lighter = rs.filter(r => L(r.glass) > L(r.wall)).length / rs.length;
  console.log([name.padEnd(28), String(rs.length).padStart(4), hex(g), `L${L(g).toFixed(0)}`, hex(w), `L${L(w).toFixed(0)}`, `ratio ${ratio.toFixed(2)}`, `lighter ${(lighter * 100).toFixed(0)}%`, `faces ${new Set(rs.map(r => r.face)).size}`].join('  '));
}
console.log('group                        n     glass    L     wall     L     median(Lg/Lw)  share lighter');
for (const d of [...new Set(ok.map(r => r.district))]) line(d, ok.filter(r => r.district === d));
for (const e of ['pre-1900', '1900-1944', 'post-1945']) line('era ' + e, ok.filter(r => era(r.year) === e));
for (const d of [...new Set(ok.map(r => r.district))]) for (const e of ['pre-1900', '1900-1944', 'post-1945']) line(`${d} ${e}`, ok.filter(r => r.district === d && era(r.year) === e));
line('all', ok);
// Glass L against wall L: least squares, and the binned medians.
const xs = ok.map(r => L(r.wall)), ys = ok.map(r => L(r.glass)), n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
const b = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0), a = my - b * mx;
const r = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / Math.sqrt(xs.reduce((s, x) => s + (x - mx) ** 2, 0) * ys.reduce((s, y) => s + (y - my) ** 2, 0));
console.log(`\nglass L = ${a.toFixed(1)} + ${b.toFixed(2)} x wall L   (r ${r.toFixed(2)}, n ${n}); dropped ${rows.length - ok.length} spans with wall L < 35 or > 230`);
for (const [lo, hi] of [[35, 70], [70, 100], [100, 130], [130, 170], [170, 230]]) {
  const s = ok.filter(r => L(r.wall) >= lo && L(r.wall) < hi);
  if (s.length) console.log(`wall L ${lo}-${hi}: n ${s.length}, glass L median ${med(s.map(r => L(r.glass))).toFixed(0)}, glass ${hex(medC(s.map(r => r.glass)))}, ratio ${med(s.map(r => L(r.glass) / L(r.wall))).toFixed(2)}`);
}
