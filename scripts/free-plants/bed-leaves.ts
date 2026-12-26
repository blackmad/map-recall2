/**
 * The leaves of the city's beds (src/canalRecall/planting/species.ts), drawn here: one cell of the plants' picture with a
 * sprig of each leaf shape, a flower spike and two heads of small flowers. Pale grey, so a plant's own colour tints them;
 * each leaf has its midrib, a light and a dark half, and lies on the darker ones under it.
 */
import sharp from 'sharp';

/** x, y, width, height in the cell, 0..1. */
export const SPRIGS = {
  small: [0, 0, 0.4, 0.4], broad: [0.4, 0, 0.4, 0.4], lobed: [0, 0.4, 0.4, 0.4], blades: [0.4, 0.4, 0.4, 0.4],
  spike: [0.82, 0, 0.16, 0.8], blossom: [0, 0.8, 0.2, 0.2], single: [0.2, 0.8, 0.2, 0.2],
} as const;
export type Sprig = keyof typeof SPRIGS;

const grey = (v: number) => { const g = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${g},${g},${g})`; };
type Leaf = (tone: number) => string;
/** A leaf from (0,0) to (0,-1), `w` wide at its broadest, `at` along its length. */
const oval = (w: number, at: number): Leaf => t => `<path d="M0 0C${w * 0.7} -${at * 0.35} ${w * 0.75} -${at + 0.25} 0 -1C-${w * 0.75} -${at + 0.25} -${w * 0.7} -${at * 0.35} 0 0" fill="${grey(t)}"/><path d="M0 0C${w * 0.7} -${at * 0.35} ${w * 0.75} -${at + 0.25} 0 -1Z" fill="${grey(t * 0.84)}"/><path d="M0 0L0 -.93" stroke="${grey(t * 1.18)}" stroke-width=".035"/>`;
/** A round leaf cut into five lobes, as a cranesbill's or a lady's mantle's. */
const lobed: Leaf = t => {
  const at = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(3)} ${(-0.42 - Math.cos(a) * r).toFixed(3)}`; let d = `M${at(-2.5, 0.4)}`, ribs = '';
  for (let k = -2; k <= 2; k++) { const a = k * 1.02; d += `L${at(a - 0.36, 0.52)}L${at(a - 0.14, 0.58)}L${at(a, 0.54)}L${at(a + 0.15, 0.58)}L${at(a + 0.36, 0.52)}L${at(a + 0.51, 0.3)}`; ribs += `M0 -.38L${at(a, 0.5)}`; }
  return `<path d="${d}L0 -.3Z" fill="${grey(t)}"/><path d="${ribs}" stroke="${grey(t * 0.8)}" stroke-width=".035" fill="none"/>`;
};
/** A sprig of large leaves, drawn one by one; the fine ones are FOLIAGE. */
const LEAVES: Partial<Record<Sprig, { leaf: Leaf; n: number; size: number; reach: number }>> = { broad: { leaf: oval(0.42, 0.5), n: 34, size: 0.34, reach: 0.31 } };
/**
 * A closed piece of foliage, some 40 cm across, as the street photos show beds: hundreds of leaves of 3 to 5 cm, the deep ones
 * nearly black, the top ones light, a few yellow or brown, and a ragged edge.
 */
const FOLIAGE: Partial<Record<Sprig, { leaves: Leaf[]; n: number; size: number }>> = { small: { leaves: [oval(0.62, 0.45), oval(0.5, 0.5)], n: 430, size: 0.105 }, lobed: { leaves: [oval(0.8, 0.4), oval(0.7, 0.5), oval(0.75, 0.35), lobed, oval(0.62, 0.45)], n: 360, size: 0.12 } };
const S = 512;

export async function bedLeaves(side: number): Promise<Buffer> {
  let seed = 3; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  const parts: string[] = [];
  for (const [id, { leaf, n, size, reach }] of Object.entries(LEAVES)) {
    const [x, y, w] = SPRIGS[id as Sprig].map(v => v * S), mid = w / 2, L = size * w; let out = '';
    // The outermost first, so the middle lies on top; the lower ones are darker.
    for (let k = 0; k < n; k++) {
      const t = 1 - (k + 0.5) / n, r = w * reach * Math.sqrt(t) * (0.8 + 0.25 * rnd()), a = k * 2.39996, cx = mid + Math.cos(a) * r, cy = mid + Math.sin(a) * r, turn = (a * 180) / Math.PI + 90 + (rnd() - 0.5) * 110, tone = (138 + 80 * (k + 1) / n) * (0.82 + 0.34 * rnd());
      const c = Math.cos(((turn - 90) * Math.PI) / 180), q = Math.sin(((turn - 90) * Math.PI) / 180), far = Math.hypot(cx + c * L * 0.5 - mid, cy + q * L * 0.5 - mid) + L * 0.5, k1 = Math.min(1, (w * 0.49) / far);
      out += `<g transform="translate(${(mid + (cx - mid) * k1 - c * L * 0.5).toFixed(1)} ${(mid + (cy - mid) * k1 - q * L * 0.5).toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${(L * (0.8 + 0.35 * rnd())).toFixed(1)})">${leaf(tone)}</g>`;
    }
    parts.push(`<svg x="${x}" y="${y}" width="${w}" height="${w}">${out}</svg>`);
  }
  for (const [id, { leaves, n, size }] of Object.entries(FOLIAGE)) {
    const [x, y, w] = SPRIGS[id as Sprig].map(v => v * S); let out = '';
    for (let k = 0; k < n; k++) {
      const up = k / n, a = rnd() * 6.283, edge = 0.38 + 0.045 * Math.sin(5 * a + 1) + 0.035 * Math.sin(9 * a), r = w * edge * Math.sqrt(rnd()), L = w * size * (0.75 + 0.5 * rnd()), old = rnd();
      // Deep leaves dark, top ones light; one in thirty is yellow or brown.
      const tone = (34 + 160 * up ** 1.5) * (0.6 + 0.8 * rnd()), hue = old < 0.01 ? [1.1, 0.8, 0.6] : old < 0.03 ? [1.15, 1.05, 0.6] : [0.92 + 0.16 * rnd(), 1, 0.86 + 0.26 * rnd()];
      out += `<g transform="translate(${(w / 2 + Math.cos(a) * r).toFixed(1)} ${(w / 2 + Math.sin(a) * r).toFixed(1)}) rotate(${(rnd() * 360).toFixed(0)}) scale(${(L * (0.55 + 0.45 * rnd())).toFixed(1)} ${L.toFixed(1)}) translate(0 .5)">${leaves[k % leaves.length](tone).replace(/rgb\((\d+),\d+,\d+\)/g, (_, g) => `rgb(${hue.map(v => Math.min(255, Math.round(Number(g) * v))).join()})`)}</g>`;
    }
    parts.push(`<svg x="${x}" y="${y}" width="${w}" height="${w}">${out}</svg>`);
  }
  {
    // A tuft of grass from the side: thin blades from one foot, the outer ones arching over.
    const [x, y, w] = SPRIGS.blades.map(v => v * S); let out = '';
    for (let k = 0; k < 95; k++) {
      const a = (((k * 0.618) % 1) - 0.5) * 2, high = w * (0.96 - 0.42 * Math.abs(a) ** 1.5) * (0.6 + 0.4 * rnd()), tipX = w / 2 + a * w * 0.47, tipY = w - high * (1 - 0.25 * Math.abs(a)), foot = w / 2 + a * w * 0.09, tone = (90 + 130 * rnd()) * (0.6 + 0.4 * k / 95), hue = rnd() < 0.09 ? [1.15, 1.02, 0.62] : [1, 1, 0.92];
      const c = `rgb(${hue.map(v => Math.min(255, Math.round(tone * v))).join()})`, mx = foot + (tipX - foot) * 0.45, my = w - high * 1.02;
      out += `<path d="M${(foot - 1.3).toFixed(1)} ${w}Q${(mx - 0.8).toFixed(1)} ${my.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}Q${(mx + 1.2).toFixed(1)} ${(my + 3).toFixed(1)} ${(foot + 1.3).toFixed(1)} ${w}Z" fill="${c}" stroke="${c}" stroke-width=".9"/>`;
    }
    parts.push(`<svg x="${x}" y="${y}" width="${w}" height="${w}">${out}</svg>`);
  }
  {
    // Whorls of small flowers up a stem, the lowest the fullest.
    const [x, y, w, h] = SPRIGS.spike.map(v => v * S); let out = `<path d="M${w / 2} ${h}L${w / 2} 6" stroke="${grey(150)}" stroke-width="7"/>`;
    for (let k = 0; k < 13; k++) { const t = k / 12, cy = h * 0.9 - t * h * 0.84, r = w * (0.42 - 0.26 * t); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()); out += `<ellipse cx="${(w / 2 + Math.cos(a) * d * r * 0.85).toFixed(1)}" cy="${(cy + Math.sin(a) * d * 11).toFixed(1)}" rx="${(5 + 5 * (1 - t)).toFixed(1)}" ry="6" fill="${grey(165 + 85 * rnd())}"/>`; } }
    parts.push(`<svg x="${x}" y="${y}" width="${w}" height="${h}">${out}</svg>`);
  }
  const petals = (cx: number, cy: number, r: number, n: number, tone: number, heart: string) => { let o = ''; const a0 = rnd() * 360; for (let k = 0; k < n; k++) o += `<ellipse cx="0" cy="${(-r * 0.58).toFixed(1)}" rx="${(r * (n > 6 ? 0.2 : 0.36)).toFixed(1)}" ry="${(r * 0.44).toFixed(1)}" fill="${grey(tone * (k % 2 ? 0.93 : 1))}" transform="rotate(${(a0 + (k * 360) / n).toFixed(0)})"/>`; return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">${o}<circle r="${(r * 0.2).toFixed(1)}" fill="${heart}"/></g>`; };
  {
    const [x, y, w] = SPRIGS.blossom.map(v => v * S); let out = '';
    for (let k = 0; k < 9; k++) { const r = w * 0.33 * Math.sqrt(1 - (k + 0.5) / 9), a = k * 2.39996; out += petals(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, w * 0.16, 5, 200 + 6 * k, 'rgb(225,205,130)'); }
    parts.push(`<svg x="${x}" y="${y}" width="${w}" height="${w}">${out}</svg>`);
    const [x2, y2] = SPRIGS.single.map(v => v * S); parts.push(`<svg x="${x2}" y="${y2}" width="${w}" height="${w}">${petals(w / 2, w / 2, w * 0.47, 5, 250, 'rgb(230,200,110)')}</svg>`);
  }
  const raw = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${parts.join('')}</svg>`)).resize(side, side).ensureAlpha().raw().toBuffer();
  // Between the leaves lies their own shade, so that small copies of the picture keep no dark rim.
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] < 8) { raw[i] = raw[i + 1] = raw[i + 2] = 120; raw[i + 3] = 0; }
  return raw;
}
