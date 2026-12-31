/**
 * The vehicles drawn flat on the canvas: on the map views, and on a ride until the 3D model has loaded.
 *
 * Each is a plan of the model it stands in for (the riderless green omafiets, the cream sloop, the IJ ferry, the metro
 * set), so nothing changes shape or colour when the model takes over. They are drawn in a hundred-long space facing +X
 * and laid on the ground through the camera's own projection, so in a tilted view they lie on the street instead of
 * standing on it. (Before: one cartoon rider on the map, a second one, half side view, while a ride loaded, and a
 * bicycle for the metro; David, 2026-12-25, "that top-down bicycle sprite is not great".)
 */
export type VehicleGlyphKind = 'bike' | 'boat' | 'ferry' | 'transit';
export type Point = { x: number; y: number };
/** Canvas `transform` arguments. */
export type Affine = [number, number, number, number, number, number];

export const GLYPH_LENGTH = 100;
const HALO = '#FFFCF4', SHADOW = 'rgba(19,30,32,.28)', RUBBER = '#22282A', STEEL = '#4A5355';

/**
 * The transform that lays the glyph on the ground: `ahead` and `beside` are the screen points `sample` world units in
 * front of the vehicle and to its right. The longer axis keeps `lengthPx`'s scale, the other is foreshortened.
 */
export function glyphTransform(at: Point, ahead: Point, beside: Point, lengthPx: number): Affine {
  const ax = ahead.x - at.x, ay = ahead.y - at.y, bx = beside.x - at.x, by = beside.y - at.y;
  const longest = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
  // Behind the eye or a collapsed projection: upright and unrotated rather than NaN.
  if (!(longest > 1e-6) || !Number.isFinite(longest)) return [lengthPx / GLYPH_LENGTH, 0, 0, lengthPx / GLYPH_LENGTH, at.x, at.y];
  const k = lengthPx / GLYPH_LENGTH / longest;
  return [ax * k, ay * k, bx * k, by * k, at.x, at.y];
}

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** How long the glyph is on screen (canvas px) at a camera zoom. `size` is the vehicle's own world length. */
export function glyphLengthPx(kind: VehicleGlyphKind, zoom: number, pitched: boolean, size = 30): number {
  const z = zoom > 0 ? zoom : 1;
  if (kind === 'ferry') return 96 * z;
  if (kind === 'boat') return size * 1.35 * z;
  if (kind === 'transit') return clamp(150 * z, 80, 150);
  // On a ride the tilt halves its length, which leaves it about as long as the 3D bike it stands in for.
  return pitched ? clamp(88 * z, 56, 80) : clamp(78 * z, 50, 78);
}

type Part = { path(ctx: CanvasRenderingContext2D): void; fill?: string; stroke?: string; width?: number };

const line = (stroke: string, width: number, ...points: [number, number][]): Part => ({
  stroke, width, path: ctx => points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)),
});
const box = (fill: string, x: number, y: number, w: number, h: number): Part => ({ fill, path: ctx => ctx.rect(x, y, w, h) });

const BIKE: Part[] = [
  // Tyres seen edge-on, the frame between them, forks round each wheel.
  line(RUBBER, 8.5, [-45, 0], [-20, 0]),
  line(RUBBER, 8.5, [26, 0], [45, 0]),
  line('#2F9468', 8, [-16, 0], [24, 0]),
  line('#2F9468', 3.5, [-32, -6], [-14, -4], [-14, 4], [-32, 6]),
  line('#2F9468', 3.5, [36, -6], [24, -5], [24, 5], [36, 6]),
  // Rear carrier.
  line(STEEL, 2.6, [-22, -6.5], [-42, -6.5], [-42, 6.5], [-22, 6.5]),
  // Pedals, one forward and one back.
  line(STEEL, 3, [-3, -4], [-3, -12], [-9, -12]),
  line(STEEL, 3, [2, 4], [2, 12], [8, 12]),
  // The wide swept-back bars say which end is the front.
  { stroke: RUBBER, width: 5.5, path: ctx => { ctx.moveTo(6, -19); ctx.quadraticCurveTo(24, -19, 24, 0); ctx.quadraticCurveTo(24, 19, 6, 19); } },
  line('#A8643A', 6.5, [4, -19], [10, -18.8]),
  line('#A8643A', 6.5, [4, 19], [10, 18.8]),
  // Brown saddle, nose forward; the lamp.
  { fill: '#8A4F2C', path: ctx => { ctx.moveTo(-3, 0); ctx.bezierCurveTo(-8, -3, -12, -8.5, -19, -8.5); ctx.bezierCurveTo(-27, -8.5, -27, 8.5, -19, 8.5); ctx.bezierCurveTo(-12, 8.5, -8, 3, -3, 0); } },
  { fill: '#FFE08A', path: ctx => ctx.arc(31, 0, 4, 0, Math.PI * 2) },
];

const hull = (ctx: CanvasRenderingContext2D, inset: number) => {
  const stern = -48 + inset, bow = 50 - inset * 1.7, half = 19 - inset;
  ctx.moveTo(bow, 0);
  ctx.bezierCurveTo(34, -half * .75, 14, -half, -8, -half);
  ctx.lineTo(stern + 5, -half * .8); ctx.quadraticCurveTo(stern, -half * .75, stern, -half * .4);
  ctx.lineTo(stern, half * .4); ctx.quadraticCurveTo(stern, half * .75, stern + 5, half * .8);
  ctx.lineTo(-8, half); ctx.bezierCurveTo(14, half, 34, half * .75, bow, 0);
};
const BOAT: Part[] = [
  { fill: '#E9DDC3', path: ctx => hull(ctx, 0) },
  { fill: '#1F4A3E', path: ctx => hull(ctx, 5) },
  // Foredeck, two thwarts, the stern bench and the motor box.
  { fill: '#E9DDC3', path: ctx => { ctx.moveTo(44, 0); ctx.quadraticCurveTo(34, -10, 22, -14); ctx.lineTo(22, 14); ctx.quadraticCurveTo(34, 10, 44, 0); } },
  box('#B98B57', 3, -13.5, 6, 27),
  box('#B98B57', -42, -10.5, 9, 21),
  box('#D9CBAE', -24, -5.5, 13, 11),
];

const FERRY: Part[] = [
  { fill: '#16356B', path: ctx => { ctx.moveTo(-50, -10); ctx.lineTo(-44, -14.5); ctx.lineTo(44, -14.5); ctx.lineTo(50, -10); ctx.lineTo(50, 10); ctx.lineTo(44, 14.5); ctx.lineTo(-44, 14.5); ctx.lineTo(-50, 10); } },
  box('#8A9296', -42, -12, 84, 24),
  box('#FFFFFF', -25, -12.5, 50, 25),
  box('#239DE6', -14, -12.5, 28, 25),
  line('#F4C83F', 2, [-47.5, -8], [-47.5, 8]),
  line('#F4C83F', 2, [47.5, -8], [47.5, 8]),
];

// The set is ten times as long as wide; drawn a little stouter, or it is a thread on a phone.
const car = (x: number): Part[] => [
  box('#FFFFFF', x, -7, 48.5, 14),
  box('#1D4C8F', x + 6, -7, 36, 14),
  box('#59646A', x + 1.5, -4.8, 45.5, 9.6),
  line('#39424A', 1.6, [x + 19, -3], [x + 27, 0], [x + 19, 3]),
];
const TRANSIT: Part[] = [box('#39424A', -3, -4, 6, 8), ...car(-50), ...car(1.5), box('#FFE08A', 47.5, -5, 2.5, 3), box('#FFE08A', 47.5, 2, 2.5, 3)];

const PARTS: Record<VehicleGlyphKind, Part[]> = { bike: BIKE, boat: BOAT, ferry: FERRY, transit: TRANSIT };

/** One path per vehicle: a see-through shadow made of overlapping parts would be blotchy. */
const SHADOWS: Record<VehicleGlyphKind, Part> = {
  bike: { stroke: SHADOW, width: 9, path: ctx => { ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.moveTo(6, -19); ctx.quadraticCurveTo(24, -19, 24, 0); ctx.quadraticCurveTo(24, 19, 6, 19); } },
  boat: { fill: SHADOW, path: ctx => hull(ctx, -1.5) },
  ferry: { ...FERRY[0], fill: SHADOW },
  transit: box(SHADOW, -51, -8, 102, 16),
};

function paint(ctx: CanvasRenderingContext2D, part: Part): void {
  ctx.beginPath();
  part.path(ctx);
  if (part.fill) { ctx.closePath(); ctx.fillStyle = part.fill; ctx.fill(); }
  if (part.stroke) { ctx.strokeStyle = part.stroke; ctx.lineWidth = part.width ?? 1; ctx.stroke(); }
}

/** The pale outline's width on screen, canvas px, whatever the glyph's size. */
const RIM_PX = 1.6;

/** Shadow, one pale outline round the whole silhouette, then the parts. */
export function drawVehicleGlyph(ctx: CanvasRenderingContext2D, kind: VehicleGlyphKind, transform: Affine): void {
  const scale = Math.max(Math.hypot(transform[0], transform[1]), Math.hypot(transform[2], transform[3])) || 1;
  ctx.save();
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(1.5, 2.5);
  ctx.transform(...transform);
  paint(ctx, SHADOWS[kind]);
  ctx.restore();
  ctx.transform(...transform);
  for (const part of PARTS[kind]) paint(ctx, { path: part.path, fill: part.fill && HALO, stroke: HALO, width: (part.width ?? 0) + 2 * RIM_PX / scale });
  for (const part of PARTS[kind]) paint(ctx, part);
  ctx.restore();
}
