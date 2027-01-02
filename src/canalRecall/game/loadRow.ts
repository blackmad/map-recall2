// The loading screen (2027-01-02, David picked "Build the row" of four, then asked for texture and fewer boxes): a canal row
// is built while the game loads. Piles are driven in, a brick house goes up behind its scaffold, and a cyclist rides along
// as the progress bar. The fact is lettered on the quay wall, and a boat brings the name of the neighbourhood.
//
// loadRowLayout and the policies are pure; loadRowPaint.ts paints the pieces once; drawLoadRow lays them each frame.
// presentationRuntime.ts keeps one LoadRowState per load and calls releaseLoadRow when the ride starts.
import { enamelTheme } from '../hudTheme';
import {
  GABLE, GABLE_TOP, lay, paintBoat, paintCloud, paintGlints, paintGrain, paintHouse, paintQuality, paintQuay, paintSky, paintTree, paintWater, type Piece,
} from './loadRowPaint';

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
  /** The painted pieces by name, and the screen and words they were painted for. */
  art: Map<string, Piece>;
  artKey: string;
}

const EASE_MS = 220;
const MAX_STEP_MS = 90;
/** The bar stands at 5 % while the city's streets download, half of a slow load: the first houses are built by the clock,
 *  never past CREEP_TO, which the real progress passes when the start hold begins (loadProgress.ts HOLD_FROM). */
const CREEP_TO = 0.45;
const CREEP_MS = 4500;

export function startLoadRow(fact: string, progress: number, now: number): LoadRowState {
  return { shown: 0, clock: 0, at: now, stale: progress > 0.5, fact, place: '', placeAt: 0, art: new Map(), artKey: '' };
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

const WIDTHS = [96, 112, 88, 118, 100, 92, 124, 90, 108, 98];
const HEIGHTS = [235, 228, 200, 250, 300, 225, 290, 210, 295, 245];
/** The tallest house with its gable, in the units above. */
const TALLEST = 300 + 100 * GABLE * GABLE_TOP;

export interface RowHouse { index: number; x: number; width: number; height: number }
export interface LoadRowLayout {
  width: number; height: number;
  /** Units to pixels for the row. */
  scale: number;
  houses: RowHouse[];
  /** Foot of the houses, top of the quay wall, and the waterline. */
  streetY: number; quayY: number; waterY: number;
  /** The lettering on the wall: its top and foot, widest line and sizes. */
  fact: { y: number; bottom: number; width: number; title: number; text: number; line: number };
  lines: string[];
  sayY: number; saySize: number; creditY: number;
  /** The boat's size, 1 is a hull of 31 px. */
  boat: number; boatY: number;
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
  const text = low ? 18 : narrow ? 21 : Math.round(Math.min(38, Math.max(26, W / 56))), titleSize = Math.round(text * (narrow ? 1.1 : 1.15)), line = Math.round(text * 1.24);
  const width = (t: string) => measure(t, factFont(text));
  const lines = balancedLines(fact, Math.min(W - (narrow ? 32 : 100), text * 30), width);
  const widest = Math.max(title ? measure(title, titleFont(titleSize)) : 0, ...lines.map(width), 0);

  // From the foot up: water with the boat and the credit, the wall with the words, the street, the houses.
  const boat = low ? 0.85 : narrow ? 1.15 : Math.min(1.8, Math.max(1.35, H / 560));
  const creditY = H - bottom - (low ? 6 : 12), saySize = low ? 14 : narrow ? 16 : Math.round(text * 0.68);
  const boatY = creditY - 12 - (low ? 7 : 14);
  const waterY = Math.round(boatY - (low ? 14 : 42) * boat);
  // On a narrow screen the boat lies under the words, so they stand clear of its wheelhouse
  const sayY = waterY - (low ? 11 : W < 1000 ? 34 * boat : 20);
  const factEnd = sayY - saySize - (low ? 7 : 14);
  const factY = factEnd - (lines.length ? lines.length * line + (title ? titleSize * 1.2 : 0) : 0);
  const quayY = Math.round(factY - 9 - (low ? 7 : 16));
  const streetY = quayY - (low ? 8 : narrow ? 13 : 18);
  const skyTop = top + (low ? 8 : narrow ? 26 : 34);
  const scale = Math.max(0.3, Math.min(1.9, W / 390, (streetY - skyTop) / TALLEST));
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
    width: W, height: H, scale, houses, streetY, quayY, waterY,
    fact: { y: factY, bottom: factEnd, width: widest, title: titleSize, text, line },
    lines, sayY, saySize, creditY, boat, boatY,
  };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** How far pile `pile` of house `house` is in (0 to 1, in four blows) and how far the house is up. */
export function buildStage(shown: number, house: number, count: number, pile = 0): { pile: number; house: number } {
  const at = shown * (count + 0.5) - house;
  const k = clamp01(at * 1.7 - pile * 0.25) * 4;
  return { pile: k >= 4 ? 1 : (Math.floor(k) + 1 - (1 - (k % 1)) ** 3) / 4, house: clamp01(at * 1.3 - 0.75) };
}

/** The cyclist, wheels on y = 0, riding right. `turn` is the wheels' and pedals' angle. */
function drawCyclist(ctx: CanvasRenderingContext2D, turn: number): void {
  const line = (colour: string, width: number, ...points: number[]) => {
    // Two strokes: the colour, and the light along its upper side
    for (const [c, w, up] of [[colour, width, 0], ['rgba(255,226,170,0.28)', width > 8 ? width * 0.3 : 0, -width * 0.22]] as const) {
      if (!w) continue;
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(points[0], points[1] + up);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1] + up);
      ctx.stroke();
    }
  };
  const disc = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
  const leg = (angle: number, colour: string) => {
    const fx = 2 + Math.cos(angle) * 8, fy = -15 + Math.sin(angle) * 8;
    line(colour, 6.5, -8, -42, (fx - 8) / 2 + 9, (fy - 42) / 2 - 4, fx, fy, fx + 5, fy);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(14,10,14,0.4)'; ctx.beginPath(); ctx.ellipse(-3, 0, 42, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  leg(turn + Math.PI, '#232a3c');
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
  leg(turn, '#37425c');
  line('#a8402f', 11, -8, -43, -3, -64);
  line('#8f3527', 5.5, -2, -62, 8, -53, 18, -48);
  ctx.fillStyle = '#2b2018'; ctx.fillRect(13, -46, 17, 12); ctx.fillStyle = '#9b6b3c'; for (const y of [-45, -41, -37]) ctx.fillRect(13, y, 17, 2.6);
  line('#e0b64c', 5, -4, -67, 3, -68); line('#e0b64c', 3, -4, -66, -14, -62 + Math.sin(turn) * 2);
  ctx.fillStyle = '#d99a72'; disc(2, -77, 8.5); ctx.fill(); ctx.fillStyle = '#f0bd94'; disc(4, -76, 6.6); ctx.fill();
  ctx.beginPath(); ctx.arc(10.3, -75.5, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2b1a14'; ctx.fillRect(6.2, -78, 1.5, 2.2);
  ctx.fillStyle = '#5a3320'; ctx.beginPath(); ctx.arc(1, -79, 9, Math.PI * 0.95, Math.PI * 1.95); ctx.closePath(); ctx.fill();
}

/** Wooden poles and planks in front of a house that is going up, to just over the last course. */
function drawScaffold(ctx: CanvasRenderingContext2D, x: number, foot: number, width: number, height: number, s: number): void {
  const bar = (bx: number, by: number, bw: number, bh: number) => {
    ctx.fillStyle = '#4b3220'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#a97b4a'; if (bw > bh) ctx.fillRect(bx, by, bw, bh * 0.45); else ctx.fillRect(bx, by, bw * 0.5, bh);
  };
  for (let y = 46 * s; y < height + 8 * s; y += 52 * s) bar(x - 3 * s, foot - y, width + 6 * s, 4 * s);
  for (const k of [0.03, 0.5, 0.97]) bar(x + width * k - 1.7 * s, foot - height - 24 * s, 3.4 * s, height + 24 * s);
}

export interface LoadRowWords {
  title: string; credit: string;
  /** The joke line under the fact, with its fade; or what went wrong, which takes the fact's place as well. */
  say: { text: string; alpha: number } | null;
  failure?: string | null;
}

/** Give the painted canvases back at once; Safari keeps a dropped canvas's memory for a while. */
export function releaseLoadRow(state: LoadRowState | null | undefined): void {
  for (const piece of state?.art.values() ?? []) piece.canvas.width = piece.canvas.height = 0;
  state?.art.clear();
}

export function drawLoadRow(
  ctx: CanvasRenderingContext2D,
  size: { width: number; height: number; safeTop?: number; safeBottom?: number },
  state: LoadRowState, words: LoadRowWords, still = false,
): LoadRowLayout {
  const measure: Measure = (text, font) => { ctx.font = font; return ctx.measureText(text).width; };
  ctx.save();
  const title = words.failure || !state.fact ? '' : words.title, fact = words.failure || state.fact;
  const L = loadRowLayout(size, fact, title, measure);
  const { width: W, height: H, scale: s, streetY, quayY, waterY } = L, n = L.houses.length;
  const quality = paintQuality(W, H, ctx.getTransform().a || 1);
  // Repaint when the window turns, the words change or the lettering's font arrives (the widths change with it)
  const key = [W, H, quality, fact, Math.round(L.fact.width), streetY].join('|');
  if (key !== state.artKey) { releaseLoadRow(state); state.artKey = key; }
  const art = (name: string, make: () => Piece): Piece => {
    let piece = state.art.get(name);
    if (!piece) state.art.set(name, piece = make());
    return piece;
  };

  const grain = art('grain', paintGrain).canvas;
  lay(ctx, art('sky', () => paintSky(W, streetY, s, grain)));
  const cloud = art('cloud', paintCloud), drift = still ? 0 : state.clock / 130, cs = Math.max(0.55, Math.min(1.5, s * 1.1));
  for (const [x, y, k] of [[0.02, 0.05, 1], [0.5, 0.02, 0.7], [0.78, 0.14, 0.95]]) ctx.drawImage(cloud.canvas, W * x + drift * k, (size.safeTop ?? 0) + streetY * y, 300 * cs * k, 130 * cs * k);

  // Piles, driven into the lot by an iron block
  const pileW = Math.max(5, 11 * s), long = 78 * s;
  for (const house of L.houses) for (let k = 0; k < 3; k++) {
    const { pile } = buildStage(state.shown, house.index, n, k);
    if (pile <= 0 || pile >= 1) continue;
    const x = house.x + house.width * (0.2 + k * 0.3) - pileW / 2, up = (1 - pile) * long;
    ctx.fillStyle = '#5d3d25'; ctx.fillRect(x, streetY - up, pileW, up);
    ctx.fillStyle = '#9a6d43'; ctx.fillRect(x, streetY - up, pileW * 0.4, up);
    const blow = (pile * 4) % 1, lift = still ? 0 : Math.max(0, blow - 0.9) * 200 * s;
    ctx.fillStyle = '#2d2c30'; ctx.fillRect(x - pileW * 0.35, streetY - up - 13 * s - lift, pileW * 1.7, 13 * s);
    ctx.fillStyle = '#6a6a70'; ctx.fillRect(x - pileW * 0.35, streetY - up - 13 * s - lift, pileW * 1.7, 2.5 * s);
  }

  // Houses go up course by course: the painted house, cut off along the bricks that are laid so far
  const risen: number[] = [];
  for (const house of L.houses) {
    const raw = buildStage(state.shown, house.index, n).house, up = still ? (raw >= 0.5 ? 1 : 0) : raw;
    risen.push(up);
    if (up <= 0) continue;
    const piece = art(`house${house.index}`, () => paintHouse(house.index, house.width, house.height, s, quality, grain));
    if (up >= 1) { lay(ctx, piece, house.x, streetY); continue; }
    const tall = up * piece.height, course = 4 * s, tooth = 19 * s;
    ctx.save(); ctx.beginPath(); ctx.moveTo(house.x - 6 * s, streetY);
    for (let x = -6 * s, i = 0; x < house.width + 6 * s; x += tooth, i++) {
      const y = streetY - Math.max(0, Math.floor(tall / course) - (i * 7 + house.index * 3) % 4) * course;
      ctx.lineTo(house.x + x, y); ctx.lineTo(house.x + Math.min(x + tooth, house.width + 6 * s), y);
    }
    ctx.lineTo(house.x + house.width + 6 * s, streetY); ctx.clip();
    lay(ctx, piece, house.x, streetY); ctx.restore();
    drawScaffold(ctx, house.x, streetY, house.width, Math.min(tall, house.height), s);
  }

  const words0 = `${title}|${L.lines.join('|')}`;
  lay(ctx, art(`quay${words0}`, () => paintQuay(W, streetY, quayY, waterY, {
    title, lines: L.lines, titleFont: titleFont(L.fact.title), font: factFont(L.fact.text), titleSize: L.fact.title, size: L.fact.text, line: L.fact.line, top: L.fact.y,
  }, quality, grain)));

  // Water, with the row upside down in it
  lay(ctx, art('water', () => paintWater(W, waterY, H, quality, grain)));
  ctx.save(); ctx.beginPath(); ctx.rect(0, waterY, W, H - waterY); ctx.clip();
  ctx.globalAlpha *= 0.3;
  for (const house of L.houses) {
    const piece = state.art.get(`house${house.index}`), up = risen[house.index];
    if (!piece || up <= 0) continue;
    const squash = 0.62, sway = still ? 0 : Math.sin(state.clock / 900 + house.index) * 1.5;
    ctx.save(); ctx.translate(house.x + sway, waterY); ctx.scale(1, -squash);
    ctx.beginPath(); ctx.rect(-6, -up * piece.height, house.width + 12, up * piece.height + 2); ctx.clip();
    lay(ctx, piece); ctx.restore();
  }
  ctx.restore();
  const glints = art('glints', () => paintGlints(H - waterY)), slide = still ? 0 : state.clock / 70;
  for (const [speed, offset] of [[1, 0], [-0.6, 190]]) {
    for (let x = -(((offset + slide * speed) % 420) + 420) % 420 - 420; x < W; x += 420) if (x > -420) ctx.drawImage(glints.canvas, x, waterY, 420, H - waterY);
  }

  const rs = Math.max(0.55, Math.min(1.3, s * 1.05)), rideX = state.shown * (W - 76 * rs) + 32 * rs;
  const tree = art('tree', () => paintTree(s, quality, grain)), trees = Math.max(1, Math.round(W / (430 * Math.max(0.7, s))));
  for (let i = 0; i < trees; i++) lay(ctx, tree, W * (i + 0.74) / trees, streetY + (quayY - streetY) * 0.35);
  ctx.save(); ctx.translate(rideX, quayY - 2); ctx.scale(rs, rs); drawCyclist(ctx, rideX / rs / 15); ctx.restore();

  if (state.place) {
    const u = L.boat, longest = W - 140 * u;
    let boatFont = titleFont(Math.round(22 * u)), wide = measure(state.place.toUpperCase(), boatFont);
    if (wide > longest) { boatFont = titleFont(Math.max(11, Math.floor(22 * u * longest / wide))); wide = measure(state.place.toUpperCase(), boatFont); }
    const boat = art(`boat${Math.round(wide)}`, () => paintBoat(state.place.toUpperCase(), boatFont, wide, u, quality, grain));
    const come = still ? 1 : 1 - (1 - clamp01((state.clock - state.placeAt) / 1700)) ** 3;
    const rest = W < 1000 && L.height >= 480 ? (W - boat.width) / 2 : W * 0.07, bob = still ? 0 : Math.sin(state.clock / 620) * 1.3;
    const x = -boat.width + (rest + boat.width) * come;
    ctx.fillStyle = 'rgba(10,20,18,0.45)'; ctx.beginPath(); ctx.ellipse(x + boat.width / 2, L.boatY + 3, boat.width * 0.5, 7 * u, 0, 0, Math.PI * 2); ctx.fill();
    lay(ctx, boat, x, L.boatY + bob);
  }

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#ecd9b4';
  const alpha = ctx.globalAlpha;
  if (words.say && !words.failure) {
    ctx.globalAlpha = alpha * clamp01(words.say.alpha) * 0.9;
    ctx.font = factFont(L.saySize); ctx.fillText(words.say.text, W / 2, L.sayY); ctx.globalAlpha = alpha;
  }

  ctx.fillStyle = '#f0e6cc'; ctx.font = `500 12px ${enamelTheme.fontSign}`; ctx.fillText(words.credit, W / 2, L.creditY);
  ctx.restore();
  return L;
}
