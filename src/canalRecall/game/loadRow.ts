// The loading screen (2027-01-02, David picked "Build the row" of four): a canal row is built while the game loads. Piles
// go into the mud, a house rises on each set, and a cyclist rides along as the progress bar. Drawn here with plain shapes,
// so it stands on the first frame and adds nothing to the download. The fact is on the yellow card of the riding screen.
//
// loadRowLayout and the policies are pure; drawLoadRow paints. presentationRuntime.ts keeps one LoadRowState per load.
import { drawEnamelSign, enamelSignLayout } from '../enamelSign';
import { enamelTheme, plateTheme } from '../hudTheme';

export interface LoadRowState {
  /** What the row shows, 0 to 1: eases after the real progress and never goes back. */
  shown: number;
  /** Time on screen, ms, in steps of at most MAX_STEP_MS, so a blocked frame does not make the row jump. */
  clock: number;
  at: number;
  /** The progress still stood at the last ride's end when this load began: wait until it drops. */
  stale: boolean;
  fact: string;
  /** The neighbourhood the ride starts in, once known, and the clock when its sign came up. */
  place: string;
  placeAt: number;
}

const EASE_MS = 220;
const MAX_STEP_MS = 90;
/** The bar stands at 5 % while the city's streets download, half of a slow load: the first houses are built by the clock,
 *  never past CREEP_TO, which the real progress passes when the start hold begins (loadProgress.ts HOLD_FROM). */
const CREEP_TO = 0.45;
const CREEP_MS = 4500;

export function startLoadRow(fact: string, progress: number, now: number): LoadRowState {
  return { shown: 0, clock: 0, at: now, stale: progress > 0.5, fact, place: '', placeAt: 0 };
}

export function stepLoadRow(state: LoadRowState, progress: number, now: number, place = ''): void {
  const dt = Math.min(MAX_STEP_MS, Math.max(0, now - state.at));
  state.at = now;
  state.clock += dt;
  if (state.stale && progress < 0.5) state.stale = false;
  const real = state.stale || !Number.isFinite(progress) ? 0 : Math.min(1, Math.max(0, progress));
  const target = Math.max(real, CREEP_TO * (1 - Math.exp(-state.clock / CREEP_MS)));
  if (target > state.shown) state.shown += (target - state.shown) * (1 - Math.exp(-dt / EASE_MS));
  if (place && !state.place) { state.place = place; state.placeAt = state.clock; }
}

// ---- The row ----

type Gable = 'step' | 'bell' | 'neck' | 'cornice' | 'spout';
const GABLES: readonly Gable[] = ['step', 'bell', 'neck', 'cornice', 'spout'];
const WIDTHS = [96, 112, 88, 118, 100, 92, 124, 90, 108, 98];
const HEIGHTS = [235, 228, 200, 250, 300, 225, 290, 210, 295, 245];
const WALLS: ReadonlyArray<readonly [string, string]> = [
  ['#a8432f', '#8d3425'], ['#3c4a52', '#2c373e'], ['#d8b27a', '#bd9560'], ['#7b3a2c', '#652d21'],
  ['#e9e0cc', '#cfc4ab'], ['#4d6b57', '#3c5645'], ['#c26a3c', '#a5562d'],
];
const DOORS = ['#1f5b3a', '#1d2877', '#b23a3a'];
const TRIM = '#fffdf4';
const GLASS = '#31506a';
/** The tallest house with its gable, in the units above. */
const TALLEST = 300 + 100 * 0.62 * 1.1;

export interface RowHouse { index: number; x: number; width: number; height: number }
export interface LoadRowLayout {
  width: number; height: number;
  /** Units to pixels for the row. */
  scale: number;
  houses: RowHouse[];
  /** Top of the quay, top of the mud, and where the sand under the mud begins. */
  quayY: number; mudY: number; sandY: number;
  card: { x: number; y: number; width: number; height: number; title: number; text: number; line: number; pad: number };
  lines: string[];
  sign: { x: number; y: number; height: number; maxWidth: number };
  sayY: number; saySize: number; creditY: number;
}

export type Measure = (text: string, font: string) => number;
export const factFont = (size: number): string => `600 ${size}px ${enamelTheme.fontSign}`;
const titleFont = (size: number): string => `700 condensed ${size}px ${enamelTheme.fontSign}`;

/** Break at spaces into as few lines as fit, then as even as that number of lines allows. */
export function balancedLines(text: string, maxWidth: number, width: (text: string) => number): string[] {
  const breakAt = (limit: number): string[] => {
    const out: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && width(next) > limit) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
    return out;
  };
  const best = breakAt(maxWidth);
  let low = maxWidth / 2, high = maxWidth;
  for (let i = 0; i < 7; i++) {
    const mid = (low + high) / 2;
    const lines = breakAt(mid);
    if (lines.length <= best.length && lines.every(line => width(line) <= mid)) high = mid; else low = mid;
  }
  return breakAt(high);
}

export function loadRowLayout(
  size: { width: number; height: number; safeTop?: number; safeBottom?: number },
  fact: string, title: string, measure: Measure,
): LoadRowLayout {
  const W = size.width, H = size.height, top = size.safeTop ?? 0, bottom = size.safeBottom ?? 0;
  const narrow = W < 700, low = H < 480;
  const text = narrow ? 20 : low ? 18 : Math.round(Math.min(36, Math.max(25, W / 64))), titleSize = Math.round(text * 0.8), line = Math.round(text * 1.26);
  const pad = narrow || low ? 14 : 20;
  const maxCard = Math.min(W - (narrow ? 24 : 80), text * 36);
  const width = (t: string) => measure(t, factFont(text));
  const lines = balancedLines(fact, maxCard - pad * 2, width);
  const cardW = narrow ? maxCard : Math.ceil(Math.max(measure(title, titleFont(titleSize)), ...lines.map(width)) + pad * 2);
  const cardH = fact ? Math.round(pad * 1.7 + titleSize * 1.3 + lines.length * line) : 0;

  const creditY = H - bottom - (low ? 7 : 12), saySize = narrow || low ? 15 : 18;
  const sayY = creditY - (low ? 17 : 24);
  const cardY = sayY - saySize - (low ? 8 : 14) - cardH;
  const signH = low ? 34 : narrow ? 46 : 62;
  const signY = top + (low ? 10 : narrow ? 16 : 28);

  // The ground between the quay and the card shows the piles; the houses take what is left under the sky.
  const pile = Math.min(130, Math.max(28, (cardY - signY) * 0.17));
  const quay = low ? 16 : 30;
  const quayY = Math.round(cardY - (narrow && !low ? 34 : 12) - pile - quay);
  const skyTop = low ? top + 12 : signY + signH + 14;
  const scale = Math.max(0.3, Math.min(1.9, (quayY - skyTop) / TALLEST));
  const count = Math.max(3, Math.round(W / (103 * scale)));
  const widths = Array.from({ length: count }, (_, i) => WIDTHS[i % WIDTHS.length]);
  const fit = W / widths.reduce((a, b) => a + b, 0);
  let x = 0;
  const houses = widths.map((w, index) => {
    const house = { index, x, width: w * fit, height: HEIGHTS[index % HEIGHTS.length] * scale };
    x += house.width;
    return house;
  });
  return {
    width: W, height: H, scale, houses, quayY, mudY: quayY + quay, sandY: quayY + quay + pile,
    card: { x: Math.round((W - cardW) / 2), y: cardY, width: cardW, height: cardH, title: titleSize, text, line, pad },
    lines, sign: { x: narrow ? 14 : 36, y: signY, height: signH, maxWidth: W - (narrow ? 28 : 72) },
    sayY, saySize, creditY,
  };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Ease out with a small bounce past the end. */
const settle = (v: number): number => { const t = clamp01(v) - 1; return 1 + 2.7 * t ** 3 + 1.7 * t ** 2; };

/** How far pile `pile` of house `house` is in (0 to 1, in four blows) and how far the house is up. */
export function buildStage(shown: number, house: number, count: number, pile = 0): { pile: number; house: number } {
  const at = shown * (count + 0.5) - house;
  const k = clamp01(at * 1.7 - pile * 0.25) * 4;
  return { pile: k >= 4 ? 1 : (Math.floor(k) + 1 - (1 - (k % 1)) ** 3) / 4, house: clamp01(at * 1.3 - 0.75) };
}

function gablePath(ctx: CanvasRenderingContext2D, kind: Gable, w: number, h: number): void {
  const at = (points: ReadonlyArray<readonly [number, number]>) => points.forEach(([x, y]) => ctx.lineTo(x * w, -y * h));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (kind === 'step') at([[0, 0.28], [0.14, 0.28], [0.14, 0.52], [0.28, 0.52], [0.28, 0.78], [0.4, 0.78], [0.4, 1], [0.6, 1], [0.6, 0.78], [0.72, 0.78], [0.72, 0.52], [0.86, 0.52], [0.86, 0.28], [1, 0.28]]);
  else if (kind === 'bell') {
    ctx.bezierCurveTo(w * 0.02, -h * 0.35, w * 0.27, -h * 0.3, w * 0.27, -h * 0.8);
    ctx.quadraticCurveTo(w * 0.5, -h * 1.15, w * 0.73, -h * 0.8);
    ctx.bezierCurveTo(w * 0.73, -h * 0.3, w * 0.98, -h * 0.35, w, 0);
  } else if (kind === 'neck') at([[0.24, 0], [0.24, 0.82], [0.2, 0.82], [0.5, 1.08], [0.8, 0.82], [0.76, 0.82], [0.76, 0]]);
  else if (kind === 'spout') at([[0.38, 0.86], [0.38, 1], [0.62, 1], [0.62, 0.86]]);
  ctx.lineTo(w, 0);
  ctx.closePath();
}

function drawHouse(ctx: CanvasRenderingContext2D, house: RowHouse, s: number): void {
  const { index: i, width: w, height: h } = house;
  const [wall, foot] = WALLS[i % WALLS.length], gable = GABLES[i % GABLES.length], gh = w * 0.62;
  const box = (x: number, y: number, bw: number, bh: number, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(x, y, bw, bh); };
  if (gable === 'cornice') box(-2 * s, -gh * 0.16, w + 4 * s, gh * 0.16 + 1, TRIM);
  else {
    gablePath(ctx, gable, w, gh);
    ctx.fillStyle = wall; ctx.strokeStyle = TRIM; ctx.lineWidth = 5 * s; ctx.lineJoin = 'round';
    ctx.stroke(); ctx.fill();
  }
  box(0, 0, w - s, h, wall);
  box(0, h - 52 * s, w - s, 52 * s, foot);
  if (gable !== 'cornice') {
    box(w * 0.41 - 2 * s, -gh * 0.62 - 2 * s, w * 0.18 + 4 * s, gh * 0.34 + 4 * s, TRIM);
    box(w * 0.41, -gh * 0.62, w * 0.18, gh * 0.34, '#2b2622');
    box(w * 0.5 - 2 * s, -gh * 0.78, 4 * s, gh * 0.12, '#2b2622');
  }
  const across = w > 100 * s ? 3 : 2, floors = Math.max(2, Math.round((h / s - 60) / 66));
  const cell = w / (across + 0.9), storey = (h - 72 * s) / floors, ww = cell * 0.66, wh = storey * 0.7;
  for (let r = 0; r < floors; r++) for (let k = 0; k < across; k++) {
    const x = (w - across * cell) / 2 + k * cell + cell * 0.17, y = 16 * s + r * storey;
    box(x - 3 * s, y - 3 * s, ww + 6 * s, wh + 6 * s, TRIM);
    box(x, y, ww, wh, (i * 7 + r * 3 + k) % 5 === 0 ? '#ffd772' : GLASS);
    box(x + ww / 2 - 1.2 * s, y, 2.4 * s, wh, TRIM);
    box(x, y + wh * 0.4 - 1.2 * s, ww, 2.4 * s, TRIM);
  }
  const door = i % 2 ? w * 0.14 : w * 0.62, shop = i % 2 ? w * 0.5 : w * 0.12;
  box(door - 3 * s, h - 49 * s, w * 0.24 + 6 * s, 49 * s, TRIM);
  box(door, h - 46 * s, w * 0.24, 46 * s, DOORS[i % DOORS.length]);
  box(shop - 2 * s, h - 45 * s, w * 0.34 + 4 * s, 30 * s, TRIM);
  box(shop, h - 43 * s, w * 0.34, 26 * s, GLASS);
}

/** The cyclist, wheels on y = 0, riding right. `turn` is the wheels' and pedals' angle. */
function drawCyclist(ctx: CanvasRenderingContext2D, turn: number): void {
  const line = (colour: string, width: number, ...points: number[]) => {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  };
  const disc = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
  const leg = (angle: number, colour: string) => {
    const fx = 2 + Math.cos(angle) * 8, fy = -15 + Math.sin(angle) * 8;
    line(colour, 6.5, -8, -42, (fx - 8) / 2 + 9, (fy - 42) / 2 - 4, fx, fy, fx + 5, fy);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  leg(turn + Math.PI, '#141c55');
  for (const x of [-21, 23]) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3.4; disc(x, -15, 14); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const a = turn + k * Math.PI / 3, dx = Math.cos(a) * 13, dy = Math.sin(a) * 13;
      line('rgba(17,17,17,0.45)', 1.2, x - dx, -15 - dy, x + dx, -15 + dy);
    }
  }
  line('#111', 3.4, -21, -15, -10, -38, 14, -38, 2, -15, -21, -15);
  line('#111', 3.4, 2, -15, -10, -38);
  line('#111', 3.4, 23, -15, 12, -47, 20, -47);
  leg(turn, '#1d2877');
  line('#b23a3a', 10, -8, -43, -3, -64);
  line('#b23a3a', 5.5, -2, -62, 8, -53, 18, -48);
  ctx.fillStyle = '#f0b48a'; disc(2, -77, 8.5); ctx.fill();
  ctx.fillStyle = '#5a3320'; ctx.beginPath(); ctx.arc(1, -79, 9, Math.PI * 0.95, Math.PI * 1.95); ctx.closePath(); ctx.fill();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.fillStyle = '#fff'; ctx.beginPath();
  for (const [cx, cy, r] of [[22, -18, 20], [52, -30, 30], [88, -20, 24], [112, -14, 14]]) { ctx.moveTo((x + (cx + r) * s), y + cy * s); ctx.arc(x + cx * s, y + cy * s, r * s, 0, Math.PI * 2); }
  ctx.rect(x + 20 * s, y - 20 * s, 92 * s, 20 * s);
  ctx.fill();
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCard(ctx: CanvasRenderingContext2D, L: LoadRowLayout, title: string, failure: boolean): void {
  const c = L.card;
  ctx.save();
  ctx.shadowColor = 'rgba(31,20,8,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundedRect(ctx, c.x, c.y, c.width, c.height, 5); ctx.fillStyle = failure ? '#fff' : plateTheme.yellow; ctx.fill();
  ctx.restore();
  ctx.fillStyle = plateTheme.black; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let y = c.y + c.pad * 0.8 + c.title;
  if (title) { ctx.font = titleFont(c.title); ctx.fillText(title, c.x + c.pad, y); }
  y += c.title * 0.3;
  ctx.font = factFont(c.text);
  for (const line of L.lines) { y += c.line; ctx.fillText(line, c.x + c.pad, title ? y : y - c.title * 0.65); }
}

export interface LoadRowWords {
  title: string; credit: string;
  /** The joke line under the card, with its fade; or what went wrong, which takes the fact's place as well. */
  say: { text: string; alpha: number } | null;
  failure?: string | null;
}

export function drawLoadRow(
  ctx: CanvasRenderingContext2D,
  size: { width: number; height: number; safeTop?: number; safeBottom?: number },
  state: LoadRowState, words: LoadRowWords, still = false,
): LoadRowLayout {
  const measure: Measure = (text, font) => { ctx.font = font; return ctx.measureText(text).width; };
  ctx.save();
  const title = words.failure || !state.fact ? '' : words.title;
  const L = loadRowLayout(size, words.failure || state.fact, title, measure);
  const { width: W, height: H, scale: s, quayY, mudY, sandY } = L, n = L.houses.length;
  const fill = (x: number, y: number, w: number, h: number, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };

  // Sky
  fill(0, 0, W, quayY, '#6fc0ee');
  const sunR = Math.max(16, 46 * Math.min(1, s)), skyY = L.sign.y + L.sign.height / 2;
  ctx.fillStyle = plateTheme.yellow; ctx.beginPath(); ctx.arc(W - sunR * 2.1, skyY + sunR * 0.35, sunR, 0, Math.PI * 2); ctx.fill();
  const drift = still ? 0 : state.clock / 90, cs = Math.max(0.5, Math.min(1.1, s));
  drawCloud(ctx, W * (W < 700 ? 0.38 : 0.5) + drift, skyY + 22 * cs, cs);
  drawCloud(ctx, W * 0.26 + drift * 0.7, skyY + 74 * cs, cs * 0.8);

  // Ground: mud on sand
  fill(0, mudY, W, sandY - mudY, '#5b4433');
  fill(0, sandY, W, H - sandY, '#d9b36c');
  for (let x = 0; x < W; x += 64) {
    fill(x + 7, mudY + 9, 34, 5, '#6d5340');
    fill(x + 30, sandY + 10, 15, 4, '#c69d55');
  }

  // Piles, then houses out of the quay
  const pileW = Math.max(5, 12 * Math.min(1, s)), deep = sandY - mudY + 8;
  const built = L.houses.map(house => buildStage(state.shown, house.index, n));
  for (const house of L.houses) for (let k = 0; k < 3; k++) {
    const { pile } = buildStage(state.shown, house.index, n, k);
    if (pile <= 0) continue;
    const y = mudY - (1 - pile) * (deep + (mudY - quayY));
    const x = house.x + house.width * (0.2 + k * 0.3) - pileW / 2;
    fill(x, y, pileW, deep, '#8a5a32');
    fill(x, y, pileW * 0.3, deep, '#a06c40');
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, quayY); ctx.clip();
  for (const house of L.houses) {
    const up = built[house.index].house;
    if (up <= 0) continue;
    const rise = still ? (up >= 0.5 ? 1 : 0) : settle(up);
    ctx.save();
    ctx.translate(house.x, quayY - house.height + (1 - rise) * (house.height + house.width * 0.8));
    drawHouse(ctx, house, s);
    ctx.restore();
  }
  ctx.restore();

  // Quay
  const quay = mudY - quayY;
  fill(0, quayY, W, quay, '#a8654a');
  for (let row = 0; row < 3; row++) {
    const y = quayY + (quay * row) / 3;
    fill(0, y, W, 1.5, '#8d4f38');
    for (let x = row % 2 ? 0 : 14; x < W; x += 28) fill(x, y, 1.5, quay / 3, '#8d4f38');
  }
  fill(0, quayY - 3, W, 6, '#e8e0d0');

  const rs = Math.max(0.55, Math.min(1.15, s * 1.05)), rideX = state.shown * (W - 76 * rs) + 32 * rs;
  ctx.save(); ctx.translate(rideX, quayY - 2); ctx.scale(rs, rs); drawCyclist(ctx, rideX / rs / 15); ctx.restore();

  if (state.place) {
    const drop = still ? 1 : settle((state.clock - state.placeAt) / 380);
    const sign = enamelSignLayout(measure, { x: L.sign.x, top: L.sign.y, height: L.sign.height, maxWidth: L.sign.maxWidth, text: state.place });
    ctx.save(); ctx.translate(0, (drop - 1) * (L.sign.y + L.sign.height + 12)); drawEnamelSign(ctx, sign); ctx.restore();
  }

  // The fact
  const c = L.card;
  if (c.height) drawCard(ctx, L, title, !!words.failure);

  ctx.textAlign = 'center'; ctx.fillStyle = '#33210f';
  if (words.say && !words.failure) {
    ctx.globalAlpha = clamp01(words.say.alpha);
    ctx.font = factFont(L.saySize); ctx.fillText(words.say.text, W / 2, L.sayY); ctx.globalAlpha = 1;
  }
  ctx.font = `500 12px ${enamelTheme.fontSign}`; ctx.fillText(words.credit, W / 2, L.creditY);
  ctx.restore();
  return L;
}
