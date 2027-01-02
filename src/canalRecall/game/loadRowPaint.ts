// Paint for the loading screen (loadRow.ts): every brick, leaf and stroke is put down here by code, once, on small canvases
// that the frame then lays over each other. Nothing is downloaded, and releaseArt gives the memory back when the ride starts.

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly [number, number, number];
/** A painted piece: its canvas and the box it covers, in CSS pixels from its own origin. */
export interface Piece { canvas: HTMLCanvasElement; x: number; y: number; width: number; height: number }

/** A repeatable stream of numbers from 0 to 1, so a house looks the same each time it is painted. */
export function seeded(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Canvas pixels per CSS pixel: as sharp as the screen up to 2, less on a very large window, to bound the memory. */
export const paintQuality = (width: number, height: number, screen: number): number =>
  Math.max(0.75, Math.min(screen, 2, Math.sqrt(4.5e6 / Math.max(1, width * height))));

export function paint(x: number, y: number, width: number, height: number, quality: number, draw: (ctx: Ctx) => void, grain?: HTMLCanvasElement): Piece {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width * quality));
  canvas.height = Math.max(1, Math.ceil(height * quality));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save(); ctx.scale(quality, quality); ctx.translate(-x, -y); draw(ctx); ctx.restore();
    if (grain) { // Paper grain on whatever was painted, in the canvas's own pixels
      const pattern = ctx.createPattern(grain, 'repeat');
      if (pattern) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = pattern; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    }
  }
  return { canvas, x, y, width, height };
}
export const lay = (ctx: Ctx, p: Piece, x = 0, y = 0): void => ctx.drawImage(p.canvas, p.x + x, p.y + y, p.width, p.height);

const shade = (c: Rgb, by: number): string => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * by)))).join(',')})`;
/** Nine strengths of one colour, picked at random per brick, leaf or plank. */
const shades = (c: Rgb, spread: number): string[] => Array.from({ length: 9 }, (_, i) => shade(c, 1 + spread * (i / 4 - 1)));
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length];

function gradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: Array<readonly [number, string]>): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function blob(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Evening light from the right, over a piece as wide as the screen. */
function evening(ctx: Ctx, W: number, y: number, h: number): void {
  ctx.fillStyle = gradient(ctx, 0, 0, W, 0, [0, 'rgba(28,30,62,0.16)'], [0.5, 'rgba(28,30,62,0)'], [1, 'rgba(255,196,110,0.15)']);
  ctx.fillRect(0, y, W, h);
}

/** Courses of bricks, each its own shade, on a bed of mortar. */
function bricks(ctx: Ctx, x: number, y: number, w: number, h: number, bw: number, bh: number, colour: Rgb, mortar: string, rnd: () => number, spread = 0.2): void {
  ctx.fillStyle = mortar; ctx.fillRect(x, y, w, h);
  const tones = shades(colour, spread), joint = Math.max(0.5, bh * 0.16);
  for (let row = 0, by = y; by < y + h; row++, by += bh) {
    for (let bx = x - (row % 2 ? bw / 2 : 0); bx < x + w; bx += bw) {
      ctx.fillStyle = pick(tones, rnd());
      ctx.fillRect(bx, by, bw - joint, bh - joint);
    }
  }
}

/** Fine paper grain, baked into every piece so that nothing is one flat colour. */
export function paintGrain(): Piece {
  const size = 192;
  return paint(0, 0, size, size, 1, ctx => {
    const image = ctx.createImageData(size, size), rnd = seeded(5);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = rnd() + rnd() - 1;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v > 0 ? 255 : 20;
      image.data[i + 3] = Math.abs(v) * 40;
    }
    ctx.putImageData(image, 0, 0);
  });
}

/** Sky with far roofs and a church tower in the haze. Soft, so it is painted small. */
export function paintSky(W: number, ground: number, scale: number, grain?: HTMLCanvasElement): Piece {
  return paint(0, 0, W, ground, Math.min(1, Math.sqrt(6e5 / (W * ground))), ctx => {
    const rnd = seeded(11);
    ctx.fillStyle = gradient(ctx, 0, 0, 0, ground, [0, '#5f9dc0'], [0.45, '#a3c8d2'], [0.78, '#ecdcb9'], [1, '#f3cf9a']);
    ctx.fillRect(0, 0, W, ground);
    // Broad brush strokes, so that the wash is not even
    for (let i = 0; i < 130; i++) {
      const y = rnd() * ground, len = W * (0.1 + rnd() * 0.3);
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,246,222,0.07)' : 'rgba(52,104,138,0.06)';
      ctx.lineWidth = 5 + rnd() * 16; ctx.lineCap = 'round';
      const x = rnd() * W; ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.quadraticCurveTo(x, y - 7 + rnd() * 14, x + len / 2, y + rnd() * 6 - 3); ctx.stroke();
    }
    blob(ctx, W * 0.86, ground * 0.66, Math.max(W, ground) * 0.5, '255,229,170', 0.6);
    // Far roofs, two ranks, the nearer one darker
    for (const [height, colour] of [[120, 'rgba(137,160,166,0.55)'], [78, 'rgba(122,128,130,0.6)']] as const) {
      ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, ground);
      for (let x = 0; x < W;) {
        const w = (34 + rnd() * 42) * scale, h = height * scale * (0.7 + rnd() * 0.5);
        ctx.lineTo(x, ground - h); ctx.lineTo(x + w * 0.5, ground - h - w * 0.45); ctx.lineTo(x + w, ground - h); x += w;
      }
      ctx.lineTo(W, ground); ctx.fill();
    }
    // A church tower of the Westertoren's make: a brick shaft, three open stages, a crown and a cross
    const tx = W * 0.5, u = scale * 0.92;
    const stage = (w: number, from: number, to: number, top = w) => {
      ctx.fillStyle = 'rgba(126,148,156,0.85)'; ctx.beginPath();
      ctx.moveTo(tx - w * u / 2, ground - from * u); ctx.lineTo(tx - top * u / 2, ground - to * u); ctx.lineTo(tx + top * u / 2, ground - to * u); ctx.lineTo(tx + w * u / 2, ground - from * u); ctx.fill();
      ctx.fillStyle = 'rgba(255,226,172,0.28)'; ctx.fillRect(tx + top * u * 0.18, ground - to * u, top * u * 0.32, (to - from) * u);
    };
    stage(34, 0, 168); stage(40, 168, 173); stage(25, 173, 200); stage(30, 200, 204); stage(18, 204, 226); stage(23, 226, 229); stage(13, 229, 244); stage(17, 244, 247); stage(11, 247, 262, 3); stage(1.6, 262, 282);
    ctx.fillStyle = 'rgba(84,106,118,0.8)'; ctx.beginPath(); ctx.arc(tx, ground - 152 * u, 9 * u, 0, 7); ctx.fill();
    for (const [w, y0, h] of [[8, 178, 18], [6, 208, 14], [4, 231, 10]]) ctx.fillRect(tx - w * u / 2, ground - (y0 + h) * u, w * u, h * u);
    ctx.fillStyle = gradient(ctx, 0, ground * 0.55, 0, ground, [0, 'rgba(246,220,172,0)'], [1, 'rgba(246,220,172,0.5)']); ctx.fillRect(0, ground * 0.55, W, ground * 0.45);
    evening(ctx, W, 0, ground);
  }, grain);
}

/** One heaped cloud, lit from the right. */
export function paintCloud(): Piece {
  return paint(0, 0, 300, 130, 1, ctx => {
    const rnd = seeded(23);
    for (let i = 0; i < 44; i++) { const t = rnd(); blob(ctx, 45 + t * 210, 92 - Math.sin(t * Math.PI) * 14 * rnd(), 20 + rnd() * 20, '150,166,176', 0.22); }
    for (let i = 0; i < 80; i++) {
      const t = rnd(), lift = Math.sin(t * Math.PI) * (26 + 34 * rnd());
      blob(ctx, 45 + t * 210, 86 - lift, 12 + rnd() * 20, rnd() > 0.4 ? '255,250,236' : '255,234,204', 0.5);
    }
  });
}

// ---- Houses ----

type Gable = 'step' | 'bell' | 'neck' | 'cornice' | 'spout';
const GABLES: readonly Gable[] = ['step', 'bell', 'neck', 'cornice', 'spout'];
/** Wall, mortar. Soot-dark, red, plum and ochre brick, and two painted fronts. */
const WALLS: ReadonlyArray<{ brick: Rgb; mortar: string; painted?: boolean }> = [
  { brick: [150, 66, 46], mortar: '#a88a70' }, { brick: [74, 62, 58], mortar: '#8b8176' }, { brick: [196, 150, 96], mortar: '#d5bd96' },
  { brick: [118, 52, 44], mortar: '#967866' }, { brick: [222, 211, 184], mortar: '#cfc2a2', painted: true }, { brick: [92, 108, 88], mortar: '#84967c', painted: true },
  { brick: [176, 88, 52], mortar: '#b99a7a' },
];
const DOORS: readonly Rgb[] = [[30, 74, 52], [34, 44, 98], [132, 44, 40]];
const STONE = '#d9cdb2', WOOD = '#f3ecd9';
/** Gable height over house width, and the tallest gable's own top. */
export const GABLE = 0.62, GABLE_TOP = 1.12;

function gablePath(ctx: Ctx, kind: Gable, w: number, h: number): void {
  const at = (points: ReadonlyArray<readonly [number, number]>) => points.forEach(([x, y]) => ctx.lineTo(x * w, -y * h));
  ctx.beginPath(); ctx.moveTo(0, 1);
  if (kind === 'step') at([[0, 0.28], [0.14, 0.28], [0.14, 0.52], [0.28, 0.52], [0.28, 0.78], [0.4, 0.78], [0.4, 1], [0.6, 1], [0.6, 0.78], [0.72, 0.78], [0.72, 0.52], [0.86, 0.52], [0.86, 0.28], [1, 0.28]]);
  else if (kind === 'bell') {
    ctx.bezierCurveTo(w * 0.02, -h * 0.35, w * 0.27, -h * 0.3, w * 0.27, -h * 0.8);
    ctx.quadraticCurveTo(w * 0.5, -h * 1.15, w * 0.73, -h * 0.8);
    ctx.bezierCurveTo(w * 0.73, -h * 0.3, w * 0.98, -h * 0.35, w, 0);
  } else if (kind === 'neck') {
    at([[0.03, 0.04]]); ctx.quadraticCurveTo(w * 0.24, -h * 0.1, w * 0.24, -h * 0.5);
    at([[0.24, 0.84], [0.2, 0.86], [0.5, 1.08], [0.8, 0.86], [0.76, 0.84], [0.76, 0.5]]); ctx.quadraticCurveTo(w * 0.76, -h * 0.1, w * 0.97, -h * 0.04);
  } else if (kind === 'spout') at([[0.38, 0.86], [0.38, 1], [0.62, 1], [0.62, 0.86]]);
  ctx.lineTo(w, 1); ctx.closePath();
}

/** A canal house, its foot on y = 0 and its left wall on x = 0. */
export function paintHouse(index: number, w: number, h: number, s: number, quality: number, grain?: HTMLCanvasElement): Piece {
  const gh = w * GABLE, side = 5 * s, top = h + gh * GABLE_TOP + 5 * s;
  return paint(-side, -top, w + side * 2, top + 1, quality, ctx => {
    const rnd = seeded(index + 31), wall = WALLS[index % WALLS.length], kind = GABLES[index % GABLES.length];
    const box = (x: number, y: number, bw: number, bh: number, colour: string | CanvasGradient) => { ctx.fillStyle = colour; ctx.fillRect(x, y, bw, bh); };
    ctx.translate(0, -h);

    // Pantiles behind the gable, and a chimney
    const tiles = shades([126, 62, 44], 0.28);
    box(w * 0.74, -gh * 0.62, w * 0.12, gh * 0.6, shade([112, 60, 46], 1)); box(w * 0.725, -gh * 0.68, w * 0.15, gh * 0.08, shade([84, 48, 40], 1));
    if (kind !== 'cornice') {
      ctx.save(); ctx.beginPath(); ctx.moveTo(w * 0.02, 0); ctx.lineTo(w * 0.5, -gh * 0.9); ctx.lineTo(w * 0.98, 0); ctx.closePath(); ctx.clip();
      for (let y = -gh; y < 0; y += 3.6 * s) for (let x = 0; x < w; x += 5 * s) box(x, y, 4.6 * s, 3.2 * s, pick(tiles, rnd()));
      ctx.restore();
    }

    // The wall, gable and all, in one bond
    ctx.save();
    if (kind === 'cornice') { ctx.beginPath(); ctx.rect(0, 0, w, h); } else { gablePath(ctx, kind, w, gh); ctx.rect(0, 0, w, h); }
    ctx.clip();
    bricks(ctx, 0, -gh * 1.1, w, h + gh * 1.1, 9.5 * s, 4 * s, wall.brick, wall.mortar, rnd, wall.painted ? 0.05 : 0.24);
    // Weather: big soft patches, soot under the top, damp at the foot
    for (let i = 0; i < 12; i++) blob(ctx, rnd() * w, rnd() * (h + gh) - gh, (16 + rnd() * 34) * s, rnd() > 0.5 ? '255,226,178' : '38,22,18', 0.13);
    box(0, -gh, w, h + gh, gradient(ctx, 0, 0, w, 0, [0, 'rgba(24,18,30,0.3)'], [0.14, 'rgba(24,18,30,0.05)'], [0.7, 'rgba(255,214,150,0.07)'], [1, 'rgba(255,214,150,0.18)']));
    box(0, h * 0.72, w, h * 0.28, gradient(ctx, 0, h * 0.72, 0, h, [0, 'rgba(28,24,26,0)'], [1, 'rgba(28,24,26,0.34)']));
    ctx.restore();

    // Stone edge of the gable: a shadow line, then the stone
    if (kind === 'cornice') {
      box(0, 0, w, 9 * s, gradient(ctx, 0, 0, 0, 9 * s, [0, 'rgba(18,12,12,0.6)'], [1, 'rgba(18,12,12,0)']));
      box(-3 * s, -gh * 0.2, w + 6 * s, gh * 0.2, gradient(ctx, 0, -gh * 0.2, 0, 0, [0, '#fbf4e2'], [0.35, '#e4d8bd'], [0.4, '#a99d86'], [0.5, '#efe5cd'], [1, '#c3b799']));
      for (let x = 3 * s; x < w; x += 9 * s) box(x, -gh * 0.06, 4 * s, gh * 0.06, '#877c69');
    } else {
      ctx.lineJoin = 'round';
      for (const [width, colour, dx] of [[6.5, 'rgba(30,20,18,0.55)', 1.2], [4.6, '#b9ab8d', 0], [2.6, '#ebe0c6', -0.5]] as const) {
        ctx.save(); ctx.beginPath(); ctx.rect(-side, -top, w + side * 2, top); ctx.clip();
        ctx.translate(dx * s, dx * s); gablePath(ctx, kind, w, gh); ctx.strokeStyle = colour; ctx.lineWidth = width * s; ctx.stroke(); ctx.restore();
      }
      // Loft hatch under the hoisting beam
      const lx = w * 0.4, ly = -gh * 0.6, lw = w * 0.2, lh = gh * 0.38;
      box(lx - 2 * s, ly - 2 * s, lw + 4 * s, lh + 4 * s, STONE);
      for (let k = 0; k < 4; k++) box(lx + k * lw / 4, ly, lw / 4 - 0.6 * s, lh, pick(shades([66, 74, 58], 0.3), rnd()));
      box(w * 0.5 - 2 * s, -gh * 0.8, 4.4 * s, gh * 0.11, '#33241b'); box(w * 0.5 + 2.4 * s, -gh * 0.78, 2 * s, gh * 0.16, 'rgba(20,12,10,0.4)');
      ctx.strokeStyle = '#33241b'; ctx.lineWidth = s; ctx.beginPath(); ctx.moveTo(w * 0.5, -gh * 0.7); ctx.lineTo(w * 0.5, -gh * 0.62); ctx.stroke();
    }

    const pane = (x: number, y: number, ww: number, wh: number, lit: boolean) => {
      box(x, y, ww, wh, lit ? gradient(ctx, 0, y, 0, y + wh, [0, '#ffd985'], [1, '#d98f3d']) : gradient(ctx, 0, y, ww * 0.3, y + wh, [0, '#1e2a30'], [0.45, '#3d5560'], [1, '#8fa7a6']));
      if (!lit) { // A slant of sky, and a curtain in some
        ctx.fillStyle = 'rgba(225,236,228,0.25)'; ctx.beginPath(); ctx.moveTo(x + ww * 0.55, y); ctx.lineTo(x + ww * 0.95, y); ctx.lineTo(x + ww * 0.45, y + wh); ctx.lineTo(x + ww * 0.05, y + wh); ctx.fill();
        if (rnd() > 0.5) box(x, y, ww * 0.2, wh, 'rgba(238,228,204,0.55)');
      }
      box(x, y, ww, Math.max(1, wh * 0.08), 'rgba(10,8,10,0.55)'); box(x, y, Math.max(0.8, ww * 0.07), wh, 'rgba(10,8,10,0.4)');
    };
    const across = w > 100 * s ? 3 : 2, floors = Math.max(2, Math.round((h / s - 60) / 66));
    const cell = w / (across + 0.9), storey = (h - 74 * s) / floors, ww = cell * 0.64;
    for (let r = 0; r < floors; r++) for (let k = 0; k < across; k++) {
      const wh = storey * (0.72 - (floors - 1 - r) * 0.035);
      const x = (w - across * cell) / 2 + k * cell + cell * 0.18, y = 18 * s + r * storey + storey * 0.72 - wh;
      // Brick or stone head, frame, glass, bars, sill, and what the rain washed off the sill
      box(x - 4 * s, y - 7 * s, ww + 8 * s, 4.5 * s, index % 3 === 0 ? STONE : shade(wall.brick, 0.68));
      box(x - 3.2 * s, y - 3 * s, ww + 6.4 * s, wh + 5.5 * s, 'rgba(18,12,12,0.5)'); box(x - 2.4 * s, y - 2.4 * s, ww + 4.8 * s, wh + 4.8 * s, WOOD);
      pane(x, y, ww, wh, (index * 7 + r * 3 + k) % 5 === 0);
      box(x + ww / 2 - s, y, 2 * s, wh, WOOD); box(x, y + wh * 0.38, ww, 2 * s, WOOD); box(x + ww / 2 + s, y, 0.7 * s, wh, 'rgba(10,8,10,0.3)');
      box(x - 4.5 * s, y + wh + 2.4 * s, ww + 9 * s, 3 * s, STONE); box(x - 4.5 * s, y + wh + 5.4 * s, ww + 9 * s, 2 * s, 'rgba(18,12,12,0.45)');
      for (let d = 0; d < 3; d++) { const dx = x + rnd() * ww, len = (8 + rnd() * 16) * s; box(dx, y + wh + 6 * s, 1.5 * s, len, gradient(ctx, 0, y + wh + 6 * s, 0, y + wh + 6 * s + len, [0, 'rgba(22,16,16,0.3)'], [1, 'rgba(22,16,16,0)'])); }
      if ((index + k + r) % 4 === 1 && r === floors - 1) for (let d = 0; d < 26; d++) { // A window box
        ctx.fillStyle = d % 4 ? pick(['#4b6a34', '#5f8040', '#365027'], rnd()) : pick(['#d6503c', '#e8b94a', '#f0e4d4'], rnd());
        ctx.beginPath(); ctx.arc(x + rnd() * ww, y + wh + (2 - rnd() * 6) * s, (1.2 + rnd() * 1.4) * s, 0, 7); ctx.fill();
      }
    }

    // Ground floor: wooden front with a stone plinth, a panelled door with a fanlight, two steps
    const gy = h - 54 * s, flip = index % 2 === 1, door = flip ? w * 0.13 : w * 0.63, dw = w * 0.24, shop = flip ? w * 0.47 : w * 0.1, sw = w * 0.42;
    box(0, gy - 4 * s, w, 4.5 * s, gradient(ctx, 0, gy - 4 * s, 0, gy, [0, '#f1e7cf'], [1, '#a59a80'])); box(0, gy + 0.5 * s, w, 4 * s, 'rgba(14,10,10,0.5)');
    box(0, h - 9 * s, w, 9 * s, '#5c6064'); box(0, h - 9 * s, w, 1.4 * s, '#8b9092');
    box(shop - 3 * s, gy + 7 * s, sw + 6 * s, 31 * s, WOOD); pane(shop, gy + 10 * s, sw, 25 * s, index % 3 === 1);
    box(shop + sw / 2 - s, gy + 10 * s, 2 * s, 25 * s, WOOD); box(shop - 4 * s, gy + 38 * s, sw + 8 * s, 3 * s, STONE);
    const paintwork = DOORS[index % DOORS.length];
    box(door - 3 * s, gy + 5 * s, dw + 6 * s, 49 * s, WOOD); pane(door, gy + 8 * s, dw, 8 * s, true);
    box(door, gy + 18 * s, dw, 36 * s, gradient(ctx, door, 0, door + dw, 0, [0, shade(paintwork, 0.7)], [1, shade(paintwork, 1.2)]));
    for (const [px, py, ph] of [[0.14, 21, 13], [0.56, 21, 13], [0.14, 37, 11], [0.56, 37, 11]]) { box(door + dw * px, gy + py * s, dw * 0.3, ph * s, 'rgba(8,6,10,0.34)'); box(door + dw * px + s, gy + (py + 1) * s, dw * 0.3 - s, (ph - 1) * s, shade(paintwork, 1.08)); }
    box(door + dw * 0.84, gy + 35 * s, 2 * s, 2 * s, '#e0b64c');
    box(door - 5 * s, h - 4 * s, dw + 10 * s, 4 * s, '#a7a599'); box(door - 5 * s, h - 4 * s, dw + 10 * s, s, '#d5d2c4');
    box(w - 1.6 * s, 0, 1.6 * s, h, 'rgba(16,10,12,0.55)');

    if (index % 5 === 3) for (let i = 0; i < 420; i++) { // Ivy up one corner
      const t = rnd(), y = h - t * h * 0.66, spread = (1 - t) * 26 * s + 5 * s;
      ctx.fillStyle = pick(['#2f4a26', '#456533', '#5d7c3c', '#23391f'], rnd());
      ctx.beginPath(); ctx.ellipse(w - rnd() * rnd() * spread, y, 2.3 * s, 1.6 * s, rnd() * 3, 0, 7); ctx.fill();
    }
  }, grain);
}

/** A street elm, trunk on (0, 0). Leaves are single dabs, dark ones first. */
export function paintTree(s: number, quality: number, grain?: HTMLCanvasElement): Piece {
  return paint(-85 * s, -268 * s, 170 * s, 270 * s, quality, ctx => {
    const rnd = seeded(77); ctx.scale(s, s); ctx.lineCap = 'round';
    const limb = (x0: number, y0: number, x1: number, y1: number, width: number) => {
      for (const [by, colour, dx] of [[1, '#3a2c22', 0], [0.5, '#6b543f', width * 0.18]] as const) {
        ctx.strokeStyle = colour; ctx.lineWidth = width * by; ctx.beginPath(); ctx.moveTo(x0 + dx, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 3, (y0 + y1) / 2 + 6, x1 + dx, y1); ctx.stroke();
      }
    };
    limb(0, 0, 2, -128, 10); limb(1, -96, -40, -176, 5.5); limb(2, -108, 38, -184, 5.5); limb(2, -124, -6, -222, 6); limb(-20, -140, -58, -150, 3); limb(20, -146, 58, -156, 3);
    const crowns = [[-42, -172, 34], [40, -178, 35], [-4, -214, 40], [0, -180, 40], [-24, -196, 34], [24, -200, 34], [-58, -152, 20], [58, -154, 20]];
    for (const [tone, count, dx, dy] of [[['#26391f', '#31492a'], 560, 3, 5], [['#47662f', '#56773a', '#3c5829'], 760, 0, 0], [['#8aa04a', '#a9b45a', '#c9c26c'], 330, 6, -7]] as const) {
      for (let i = 0; i < count; i++) {
        const [cx, cy, r] = pick(crowns, rnd()), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
        ctx.fillStyle = pick(tone, rnd()); ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d + dx, cy + Math.sin(a) * d * 0.85 + dy, 2 + rnd() * 2.4, 1.3 + rnd() * 1.3, rnd() * 3, 0, 7); ctx.fill();
      }
    }
  }, grain);
}

// ---- Street, quay wall and its lettering ----

export interface WallText { title: string; lines: string[]; titleFont: string; font: string; titleSize: number; size: number; line: number; top: number }

/** Cobbles, a bluestone edge and the brick quay, with the fact painted on the brick and worn by the weather. */
export function paintQuay(W: number, streetY: number, quayY: number, waterY: number, text: WallText, quality: number, grain?: HTMLCanvasElement): Piece {
  const wallTop = quayY + 9, wallH = waterY - wallTop, bw = Math.max(15, Math.min(26, text.size)), bh = bw * 0.36;
  return paint(0, streetY, W, waterY - streetY, quality, ctx => {
    const rnd = seeded(3);
    ctx.fillStyle = '#4f4640'; ctx.fillRect(0, streetY, W, quayY - streetY);
    const stones = shades([136, 112, 96], 0.25);
    for (let y = streetY, h = 2.4; y < quayY; y += h, h *= 1.25) for (let x = -rnd() * 9; x < W; x += h * 2.4 + 1) { ctx.fillStyle = pick(stones, rnd()); ctx.fillRect(x, y + 0.4, h * 2.4, h - 0.7); }
    ctx.fillStyle = gradient(ctx, 0, streetY, 0, streetY + 7, [0, 'rgba(20,14,16,0.5)'], [1, 'rgba(20,14,16,0)']); ctx.fillRect(0, streetY, W, 7);

    bricks(ctx, 0, wallTop, W, wallH, bw, bh, [112, 58, 46], '#7b6455', rnd, 0.26);
    for (let i = 0; i < W * wallH / 2600; i++) blob(ctx, rnd() * W, wallTop + rnd() * wallH, 18 + rnd() * 52, rnd() > 0.45 ? '28,18,18' : '196,124,86', 0.16);

    // Lettering: on its own sheet, so that the joints and the flaking take paint off it and not brick off the wall
    if (text.lines.length) {
      const letters = paint(0, wallTop, W, wallH, quality, t => {
        t.textAlign = 'center'; t.textBaseline = 'alphabetic';
        let y = text.top;
        if (text.title) { y += text.titleSize; t.font = text.titleFont; t.fillStyle = '#f2bf4e'; t.fillText(text.title, W / 2, y); y += text.titleSize * 0.2; }
        t.font = text.font; t.fillStyle = '#fbf3e0';
        for (const line of text.lines) { y += text.line; t.fillText(line, W / 2, y); }
        t.globalCompositeOperation = 'destination-out';
        t.fillStyle = 'rgba(0,0,0,0.3)';
        for (let by = wallTop + bh - bh * 0.16; by < waterY; by += bh) t.fillRect(0, by, W, bh * 0.16);
        for (let i = 0; i < W * wallH / 34; i++) { t.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.4})`; t.fillRect(rnd() * W, wallTop + rnd() * wallH, 0.6 + rnd() * 1.5, 0.5 + rnd()); }
      });
      ctx.save(); ctx.globalAlpha = 0.45; 
      // The dark ground the sign painter put under the words, brushed out at its ends
      const mid = (text.top + waterY) / 2;
      ctx.translate(W / 2, mid); ctx.scale(Math.max(1, Math.min(W * 0.62, 620) / (wallH * 0.62)), 1);
      blob(ctx, 0, 0, wallH * 0.62, '26,14,14', 0.9); ctx.restore();
      lay(ctx, letters); letters.canvas.width = 0;
    }

    // Weed and damp at the waterline, and the stone edge with its shadow
    ctx.fillStyle = gradient(ctx, 0, waterY - 26, 0, waterY, [0, 'rgba(32,44,30,0)'], [1, 'rgba(24,36,26,0.85)']); ctx.fillRect(0, waterY - 26, W, 26);
    for (let i = 0; i < W / 3; i++) { ctx.fillStyle = pick(['rgba(74,98,48,0.55)', 'rgba(48,70,38,0.6)'], rnd()); ctx.fillRect(rnd() * W, waterY - 2 - rnd() * 8, 2 + rnd() * 5, 2 + rnd() * 6); }
    ctx.fillStyle = gradient(ctx, 0, wallTop, 0, wallTop + 11, [0, 'rgba(12,8,12,0.65)'], [1, 'rgba(12,8,12,0)']); ctx.fillRect(0, wallTop, W, 11);
    const slabs = shades([150, 152, 148], 0.12);
    for (let x = -20; x < W;) { const w = 46 + rnd() * 34; ctx.fillStyle = pick(slabs, rnd()); ctx.fillRect(x, quayY, w - 1.2, 9); ctx.fillStyle = 'rgba(255,250,232,0.5)'; ctx.fillRect(x, quayY, w - 1.2, 1.6); x += w; }
    evening(ctx, W, streetY, waterY - streetY);
  }, grain);
}

/** Still water: dark by the wall, sky towards us. */
export function paintWater(W: number, waterY: number, H: number, quality: number, grain?: HTMLCanvasElement): Piece {
  return paint(0, waterY, W, H - waterY, Math.min(quality, 1.25), ctx => {
    const rnd = seeded(9), h = H - waterY;
    ctx.fillStyle = gradient(ctx, 0, waterY, 0, H, [0, '#1f2b27'], [0.3, '#33483f'], [1, '#2c4546']); ctx.fillRect(0, waterY, W, h);
    for (let i = 0; i < W * h / 190; i++) {
      const t = rnd(), y = waterY + t * h, len = (6 + rnd() * 26) * (0.4 + t);
      ctx.fillStyle = pick(['rgba(150,178,168,0.14)', 'rgba(16,28,28,0.25)', 'rgba(232,206,150,0.1)'], rnd()); ctx.fillRect(rnd() * W, y, len, 0.8 + t * 1.6);
    }
    evening(ctx, W, waterY, h);
  }, grain);
}

/** Glints that slide over the water, a strip that repeats sideways. */
export function paintGlints(h: number): Piece {
  return paint(0, 0, 420, h, 1, ctx => {
    const rnd = seeded(41); ctx.lineCap = 'round';
    for (let i = 0; i < h * 0.8; i++) {
      const t = rnd(), len = (8 + rnd() * 22) * (0.4 + t), x = len + rnd() * (420 - len * 2), y = 3 + t * (h - 5);
      ctx.strokeStyle = rnd() > 0.4 ? 'rgba(206,222,206,0.3)' : 'rgba(250,222,160,0.34)'; ctx.lineWidth = 0.7 + t * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y + 2 * t, x + len, y); ctx.stroke();
    }
  });
}

/** An old canal boat with the neighbourhood painted on its side; waterline on y = 0, bow to the right. */
export function paintBoat(name: string, font: string, textWidth: number, u: number, quality: number, grain?: HTMLCanvasElement): Piece {
  const hull = Math.max(190 * u, textWidth + 104 * u), deck = -31 * u;
  return paint(-4 * u, -74 * u, hull + 22 * u, 78 * u, quality, ctx => {
    const rnd = seeded(61);
    const box = (x: number, y: number, w: number, h: number, c: string | CanvasGradient) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    // Wheelhouse, hatch under a tarpaulin
    const cw = 44 * u, cx = 20 * u;
    box(cx, deck - 30 * u, cw, 31 * u, gradient(ctx, cx, 0, cx + cw, 0, [0, '#7c4a28'], [1, '#b87840']));
    for (let k = 1; k < 7; k++) box(cx + k * cw / 7, deck - 30 * u, 0.8 * u, 31 * u, 'rgba(40,20,8,0.45)');
    box(cx - 4 * u, deck - 34 * u, cw + 8 * u, 5 * u, '#e9dfc6'); box(cx - 4 * u, deck - 30 * u, cw + 8 * u, 2 * u, 'rgba(20,10,6,0.5)');
    for (const k of [0, 1]) { box(cx + (6 + k * 18) * u, deck - 24 * u, 14 * u, 12 * u, '#efe4ca'); box(cx + (7.5 + k * 18) * u, deck - 22.5 * u, 11 * u, 9 * u, k ? '#ffd27a' : '#4d646b'); }
    ctx.fillStyle = gradient(ctx, 0, deck - 15 * u, 0, deck, [0, '#8c8a62'], [1, '#4e4f3a']);
    ctx.beginPath(); ctx.moveTo(74 * u, deck + 2 * u); ctx.lineTo(80 * u, deck - 11 * u); ctx.quadraticCurveTo(hull * 0.58, deck - 17 * u, hull - 38 * u, deck - 11 * u); ctx.lineTo(hull - 32 * u, deck + 2 * u); ctx.fill();
    for (let x = 92 * u; x < hull - 44 * u; x += 17 * u) { ctx.strokeStyle = 'rgba(28,26,14,0.45)'; ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(x, deck - 13 * u); ctx.quadraticCurveTo(x + 3 * u, deck - 6 * u, x, deck + u); ctx.stroke(); }
    // Hull
    const path = () => { ctx.beginPath(); ctx.moveTo(0, deck - 2 * u); ctx.quadraticCurveTo(hull * 0.5, deck + 5 * u, hull + 14 * u, deck - 10 * u); ctx.quadraticCurveTo(hull + 6 * u, -10 * u, hull - 10 * u, 3 * u); ctx.lineTo(9 * u, 3 * u); ctx.quadraticCurveTo(0, -12 * u, 0, deck - 2 * u); ctx.closePath(); };
    ctx.save(); path(); ctx.clip();
    box(-4 * u, deck - 12 * u, hull + 22 * u, 50 * u, gradient(ctx, 0, deck, 0, 2 * u, [0, '#2f5a45'], [0.55, '#21463a'], [1, '#162b26']));
    for (let y = deck + 9 * u; y < 0; y += 8 * u) box(0, y, hull + 20 * u, 0.9 * u, 'rgba(6,16,12,0.4)');
    box(0, -5 * u, hull + 20 * u, 9 * u, '#7c3126');
    for (let i = 0; i < 70; i++) { const x = rnd() * hull; box(x, deck + rnd() * 24 * u, (1 + rnd() * 2) * u, (3 + rnd() * 11) * u, pick(['rgba(160,86,42,0.28)', 'rgba(220,226,200,0.1)', 'rgba(6,14,12,0.25)'], rnd())); }
    ctx.restore();
    ctx.strokeStyle = '#e6d6ae'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(0, deck - 1 * u); ctx.quadraticCurveTo(hull * 0.5, deck + 6 * u, hull + 13 * u, deck - 9 * u); ctx.stroke();
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(6,14,12,0.6)'; ctx.fillText(name, hull / 2 + 1.2 * u, -14.6 * u); ctx.fillStyle = '#f6ecd0'; ctx.fillText(name, hull / 2, -16 * u);
    for (const x of [26 * u, hull - 27 * u]) { ctx.strokeStyle = '#15120f'; ctx.lineWidth = 4.2 * u; ctx.beginPath(); ctx.arc(x, -13 * u, 6 * u, 0, 7); ctx.stroke(); }
  }, grain);
}
