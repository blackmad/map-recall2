/**
 * Stone ornament of historic (17th/18th-c.) canal-house gables as flat facade ornaments (the library's
 * `CanalhouseOrnament`: a profile extruded a few centimetres in front of the wall). Shapes are derived from the fitted
 * crown profile, so they follow the measured gable: wing pieces (vleugelstukken) along the shoulders with a volute at
 * the foot, ears where the neck meets the cap, a cartouche on the cap, a finial (crab, vase, ball) on the top, and a
 * crest/gablet standing on a cornice front. All shapes are simple polygons in viewer-left facade metres.
 */
import type {CanalhouseOrnament, CanalhousePoint} from '../canalhouseRecipes.ts';
import type {GableOrnamentIntent} from './intent.ts';

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const pt = (x: number, y: number): CanalhousePoint => [r4(x), r4(y)];

/** Neck/bell crown landmarks read off a fitted profile (viewer-left metres): the left shoulder curve, neck sides, cap base and top. */
export interface CrownLandmarks { shoulder: CanalhousePoint[]; neckLeft: number; neckRight: number; shoulderY: number; capBaseY: number; topY: number; mid: number }

/** First vertical rise of the profile = the left side of the neck; null when the profile has no neck (point, step, cornice crowns). */
export function crownLandmarks(profile: CanalhousePoint[]): CrownLandmarks | null {
  const i = profile.findIndex((p, k) => k > 0 && Math.abs(p[0] - profile[k - 1][0]) < 1e-6 && p[1] > profile[k - 1][1] + 0.05);
  if (i < 1) return null;
  const neckLeft = profile[i][0], width = profile.at(-1)![0] - profile[0][0], neckRight = profile[0][0] + width - (neckLeft - profile[0][0]);
  const topY = Math.max(...profile.map(p => p[1]));
  return {shoulder: profile.slice(0, i), neckLeft, neckRight, shoulderY: profile[i - 1][1], capBaseY: profile[i][1], topY, mid: (neckLeft + neckRight) / 2};
}

/** An Archimedean spiral band (a volute) centred at (cx, cy): outer radius r, 1.25 turns, as one simple polygon. */
export function volute(cx: number, cy: number, r: number, turn: 1 | -1 = 1): CanalhousePoint[] {
  const n = 14, a0 = -Math.PI / 2, sweep = 2.5 * Math.PI, band = r * 0.32;
  const outer: CanalhousePoint[] = [], inner: CanalhousePoint[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, a = a0 + turn * sweep * t, ro = r * (1 - 0.62 * t), ri = Math.max(r * 0.08, ro - band * (1 - 0.5 * t));
    outer.push(pt(cx + ro * Math.cos(a), cy + ro * Math.sin(a)));
    inner.push(pt(cx + ri * Math.cos(a), cy + ri * Math.sin(a)));
  }
  return [...outer, ...inner.reverse()];
}

const oval = (cx: number, cy: number, w: number, h: number, n = 12): CanalhousePoint[] => Array.from({length: n}, (_, k) => { const a = 2 * Math.PI * k / n; return pt(cx + w / 2 * Math.cos(a), cy + h / 2 * Math.sin(a)); });

/** Crowning piece standing on (cx, baseY): a leafy crab, a vase/urn or a ball on a stem; about `size` tall. */
export function finial(kind: NonNullable<GableOrnamentIntent['finial']>, cx: number, baseY: number, size: number): CanalhousePoint[] {
  const w = size * 0.7, h = size;
  if (kind === 'ball') {
    // A stem (a quarter of the width) carrying a ball; the ball's arc starts and ends on the stem sides.
    const r = w * 0.38, cy = baseY + h - r, s = w * 0.12, start = -Math.acos(s / r), end = Math.PI + Math.acos(s / r);
    const arc = Array.from({length: 11}, (_, k) => { const a = start + (end - start) * k / 10; return pt(cx + r * Math.cos(a), cy + r * Math.sin(a)); });
    return [pt(cx - s, baseY), pt(cx + s, baseY), ...arc];
  }
  if (kind === 'vase') return [[0, 0], [.32, 0], [.22, .1], [.46, .32], [.5, .5], [.36, .7], [.24, .76], [.3, .88], [.12, 1], [-.12, 1], [-.3, .88], [-.24, .76], [-.36, .7], [-.5, .5], [-.46, .32], [-.22, .1], [-.32, 0]]
    .map(([x, y]) => pt(cx + x * w, baseY + y * h));
  // Crab ("krab"): a flame of curled leaves, wider at the base, a curl on each side and a pointed top.
  return [[-.5, 0], [.5, 0], [.42, .18], [.56, .34], [.36, .38], [.3, .55], [.44, .66], [.18, .7], [.12, .86], [0, 1], [-.12, .86], [-.18, .7], [-.44, .66], [-.3, .55], [-.36, .38], [-.56, .34], [-.42, .18]]
    .map(([x, y]) => pt(cx + x * w, baseY + y * h));
}

/** A small plain apex piece standing on (cx, baseY), about `size` tall: a pointed tip, a knob on a stem, a ball on a stem. */
export function apexPiece(kind: NonNullable<GableOrnamentIntent['apexPiece']>, cx: number, baseY: number, size: number): CanalhousePoint[] {
  const h = size, w = size * 0.5;
  // A thin rod twice the piece's height, a short point on top.
  if (kind === 'spike') { const r = Math.max(0.025, size * 0.08); return [pt(cx - r, baseY), pt(cx + r, baseY), pt(cx + r, baseY + 1.85 * h), pt(cx, baseY + 2 * h), pt(cx - r, baseY + 1.85 * h)]; }
  if (kind === 'tip') return [[-.5, 0], [.5, 0], [.5, .22], [.3, .3], [0, 1], [-.3, .3], [-.5, .22]].map(([x, y]) => pt(cx + x * w, baseY + y * h));
  // A stem a fifth of the width, then a knob (a flattened oval) or a ball whose arc starts and ends on the stem sides.
  const s = w * 0.2, r = kind === 'ball' ? w * 0.5 : w * 0.55, ry = kind === 'ball' ? r : r * 0.6, cy = baseY + h - ry;
  const start = -Math.acos(s / r), end = Math.PI + Math.acos(s / r);
  const arc = Array.from({length: 11}, (_, k) => { const a = start + (end - start) * k / 10; return pt(cx + r * Math.cos(a), cy + ry * Math.sin(a)); });
  return [pt(cx - s, baseY), pt(cx + s, baseY), ...arc];
}

/**
 * The rise of a stepped crest's treads (m): the shortest riser of the outline, its two plumb sides (the tallest risers at
 * each end) left out; null when the outline has no treads. A tread is a riser followed by a level run inward.
 */
export function stepRise(profile: CanalhousePoint[]): number | null {
  const risers: number[] = [];
  for (let i = 1; i < profile.length; i++) { const [a, b] = [profile[i - 1], profile[i]]; if (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[1] - a[1]) > 0.05) risers.push(Math.abs(b[1] - a[1])); }
  if (risers.length < 4) return null;
  const inner = risers.slice(1, -1);
  return Math.min(...inner);
}

/**
 * How far a piece `width` wide sinks into a pointed apex so its foot meets both rakes (mieris-24-30: a crab finial on a
 * point stood on the tip alone and read as floating over the gable); 0 on a flat or capped top.
 */
export function apexSeat(profile: CanalhousePoint[], width: number): number {
  const topY = Math.max(...profile.map(p => p[1])), i = profile.findIndex(p => p[1] >= topY - 1e-6);
  if (i <= 0 || i + 1 >= profile.length || profile[i + 1][1] >= topY - 1e-6) return 0;
  const [l, t, r] = [profile[i - 1], profile[i], profile[i + 1]];
  const sl = (t[1] - l[1]) / Math.max(1e-6, t[0] - l[0]), sr = (t[1] - r[1]) / Math.max(1e-6, r[0] - t[0]);
  return Math.min(width / 2 * Math.max(sl, sr), width);
}

export interface GableOrnamentInput { ornament: GableOrnamentIntent; profile: CanalhousePoint[]; eavesM: number; widthM: number; idPrefix: string; corniceDepthM?: number }

/**
 * Ornaments for one crown (module/crown-local viewer-left metres; the caller offsets and mirrors). Wing pieces need a
 * neck in the profile; a gablet needs a flat (cornice) crown. Returns [] when the profile cannot carry the piece.
 */
export function gableOrnaments({ornament: o, profile, eavesM, widthM, idPrefix}: GableOrnamentInput): {ornaments: CanalhouseOrnament[]; warnings: string[]} {
  const out: CanalhouseOrnament[] = [], warnings: string[] = [];
  const lm = crownLandmarks(profile), x0 = profile[0][0], x1 = profile.at(-1)![0];
  const mirror = (poly: CanalhousePoint[]) => poly.map(([x, y]) => pt(x0 + x1 - x, y)).reverse();
  const add = (id: string, poly: CanalhousePoint[], depthM: number, fill: CanalhouseOrnament['fill'] = 'stone') => {
    const clean = poly.filter((p, k) => k === 0 || Math.hypot(p[0] - poly[k - 1][0], p[1] - poly[k - 1][1]) > 1e-4).map(([x, y]) => pt(Math.min(widthM, Math.max(0, x)), Math.max(0, y)));
    out.push({id: `${idPrefix}${id}`, profile: clean, depthM, fill});
  };
  if ((o.wings || o.ears || o.cartouche) && !lm) warnings.push(`${idPrefix}gableOrnament: the crown has no neck; wings/ears/cartouche skipped`);
  if (lm) {
    const rise = lm.shoulderY - eavesM, neckW = lm.neckLeft - x0;
    if (o.wings && neckW > 0.3 && rise > 0.3) {
      // Band under the shoulder silhouette, a little proud of it, ending at the neck; a volute curls at the outer foot.
      // `wingDepth` (Keizersgracht 608): a measured wing depth; else the 0.18-0.42 m rule.
      const thick = o.wingDepth !== undefined ? Math.min(o.wingDepth, rise) : Math.min(0.42, Math.max(0.18, rise * 0.3)), lift = 0.04;
      const top = lm.shoulder.map(([x, y]) => pt(x, y + lift));
      const bottom = lm.shoulder.map(([x, y], k) => pt(Math.min(lm.neckLeft, x + (k === 0 ? 0.0 : 0)), Math.max(eavesM, y - thick))).reverse();
      const left = [...top, pt(lm.neckLeft, lm.shoulderY + lift), pt(lm.neckLeft, Math.max(eavesM, lm.shoulderY - thick)), ...bottom.slice(1)];
      add('wing-l', left, 0.06);
      add('wing-r', mirror(left), 0.06);
      const r = o.wingDepth !== undefined ? Math.min(neckW * 0.4, Math.max(0.16, o.wingDepth * 0.3)) : Math.min(0.32, Math.max(0.16, neckW * 0.18, rise * 0.2));
      if (o.wings === 'volutes') {
        add('volute-l', volute(x0 + r + 0.02, eavesM + r + 0.02, r, -1), 0.1);
        add('volute-r', volute(x1 - r - 0.02, eavesM + r + 0.02, r, 1), 0.1);
      } else {
        // Scrolls: a flat upturned tip at the foot.
        const tip: CanalhousePoint[] = [pt(x0, eavesM), pt(x0 + 2.2 * r, eavesM), pt(x0 + 2.2 * r, eavesM + 0.5 * r), pt(x0 + 0.6 * r, eavesM + 0.7 * r), pt(x0 + 0.15 * r, eavesM + 1.4 * r), pt(x0, eavesM + 1.1 * r)];
        add('scroll-l', tip, 0.1); add('scroll-r', mirror(tip), 0.1);
      }
    }
    if (o.ears) {
      const r = Math.min(0.2, Math.max(0.1, (lm.capBaseY - lm.shoulderY) * 0.08));
      add('ear-l', volute(lm.neckLeft - r * 0.7, lm.capBaseY - r * 1.1, r, -1), 0.08);
      add('ear-r', volute(lm.neckRight + r * 0.7, lm.capBaseY - r * 1.1, r, 1), 0.08);
    }
    const capRise = lm.topY - lm.capBaseY;
    if (o.cartouche) {
      // On the cap when it is tall enough, else just under it on the neck.
      const h = Math.min(0.62, Math.max(0.3, capRise * 0.7)), w = Math.min(h * 1.5, (lm.neckRight - lm.neckLeft) * 0.42);
      const cy = capRise >= 0.4 ? lm.capBaseY + Math.min(capRise * 0.42, h / 2) : lm.capBaseY - h / 2 - 0.05;
      add('cartouche', oval(lm.mid, cy, w, h), 0.07);
    }
  }
  // Round E 3 (Fable, mieris-24-30: claws 0.5 m tall where the photo shows teeth under 0.2 m): on a stepped crest no
  // piece stands taller than a tread's rise. Null on a crest without treads (sizes unchanged).
  const treadRise = stepRise(profile);
  if (o.finial) {
    // Stands on the crown's highest point (the cap of a neck/bell, the apex of a point or step gable).
    const topY = Math.max(...profile.map(p => p[1])), tops = profile.filter(p => p[1] >= topY - 1e-6), cx = (tops[0][0] + tops.at(-1)![0]) / 2;
    const size = Math.min(treadRise ?? Infinity, Math.min(0.75, Math.max(0.4, (lm ? lm.neckRight - lm.neckLeft : widthM) * 0.22)));
    add('finial', finial(o.finial, cx, topY - apexSeat(profile, size * 0.7) - 0.03, size), 0.12, o.crestFill);
  }
  if (o.apexPiece) {
    // A small plain piece on the apex (Van der Heijdenstraat 40-56): sized to the crown, about 6 % of its width.
    const topY = Math.max(...profile.map(p => p[1])), tops = profile.filter(p => p[1] >= topY - 1e-6), cx = (tops[0][0] + tops.at(-1)![0]) / 2;
    add('apex', apexPiece(o.apexPiece, cx, topY - 0.03, Math.min(0.4, Math.max(0.18, (x1 - x0) * 0.06))), 0.1, o.crestFill);
  }
  if (o.stepPinnacles) {
    // A pointed pinnacle on the outer corner of each tread and shoulder: on the left rake a corner is a rise followed by a
    // tread (or the last rake) going in, on the right the mirror. It stands on the tread, its outer face flush with the step.
    const k = profile.length;
    const plumb = (a: CanalhousePoint, b: CanalhousePoint) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) > 0.05;
    const corners: {x: number; y: number; side: 1 | -1; tread: number}[] = [];
    for (let i = 1; i + 1 < k; i++) {
      const [a, v, b] = [profile[i - 1], profile[i], profile[i + 1]];
      if (plumb(a, v) && v[1] > a[1] && b[0] > v[0] + 0.05 && b[1] >= v[1] - 1e-6) corners.push({x: v[0], y: v[1], side: 1, tread: b[0] - v[0]});
      else if (a[0] < v[0] - 0.05 && a[1] >= v[1] - 1e-6 && plumb(v, b) && b[1] < v[1]) corners.push({x: v[0], y: v[1], side: -1, tread: v[0] - a[0]});
    }
    const tread = Math.min(1, ...corners.map(c => c.tread));
    if (o.stepPinnacles === 'shoulders') {
      // A curled claw on each shoulder (the outermost corner of each side), curling outward over the party edge side.
      const ends = corners.length ? [corners.reduce((a, c) => c.x < a.x ? c : a), corners.reduce((a, c) => c.x > a.x ? c : a)].filter((c, i, all) => i === 0 || c !== all[0]) : [];
      const w0 = Math.min(0.32, Math.max(0.16, tread * 0.8)), h = Math.min(w0 * 1.6, treadRise ?? Infinity), w = h / 1.6;
      // Left claw, x outward = 0 at the shoulder's outer edge: a broad foot, a leaf rising inward and curling back out.
      const claw: [number, number][] = [[0, 0], [1, 0], [0.92, 0.35], [0.7, 0.7], [0.42, 1], [0.18, 0.92], [0.34, 0.74], [0.46, 0.5], [0.3, 0.36], [0, 0.42]];
      ends.forEach((c, i) => { const poly = claw.map(([u, v]) => pt(c.side === 1 ? c.x + u * w : c.x - u * w, c.y + v * h)); add(`claw-${i}`, c.side === 1 ? poly : poly.reverse(), 0.1, o.crestFill); });
    } else {
      const w = Math.min(0.22, Math.max(0.1, tread * 0.6)), h = Math.min(0.42, w * 2, treadRise ?? Infinity);
      corners.forEach((c, i) => {
        const a = c.side === 1 ? c.x : c.x - w, b = a + w;
        add(`pinnacle-${i}`, [pt(a, c.y), pt(b, c.y), pt(b, c.y + h * 0.4), pt((a + b) / 2, c.y + h), pt(a, c.y + h * 0.4)], 0.1, o.crestFill);
      });
    }
  }
  if (o.gablet) {
    // A crowning piece on the cornice line, centred: a carved crest (cartouche on a plinth), a small pointed gablet, or a
    // Louis XIV crest. `gabletSize` gives the measured span and rise; absent, the small default piece (byte-identical).
    const cx = (x0 + x1) / 2, size = o.gabletSize, w = size ? Math.min(size.span, widthM) : Math.min(1.6, widthM * 0.28), base = eavesM - 0.02;
    if (o.gablet === 'pediment') {
      const peak = size ? Math.max(0.3, size.rise - 0.22) : w * 0.42;
      add('gablet', [pt(cx - w / 2, base), pt(cx + w / 2, base), pt(cx + w / 2, base + 0.22), pt(cx, base + 0.22 + peak), pt(cx - w / 2, base + 0.22)], 0.14);
    } else if (o.gablet === 'louis') {
      // Half outline from the left foot to the top, as fractions of (w/2 inward, h up): a plinth end, the outer C-scroll,
      // a hollow sweep in and up, then the raised central arch; mirrored. A crab finial stands on the top.
      const h = size ? size.rise : w * 0.5, r = Math.min(0.4, w * 0.075);
      const half: [number, number][] = [[1, 0], [1, 0.14], [0.94, 0.3], [0.82, 0.42], [0.68, 0.46], [0.56, 0.54], [0.47, 0.66], [0.42, 0.78]];
      // The central arch from its left spring (the last `half` point) to the top, then mirrored down the right.
      const arch = Array.from({length: 7}, (_, k) => { const a = Math.PI - (Math.PI / 2) * (k + 1) / 7; return pt(cx + 0.42 * (w / 2) * Math.cos(a), base + h * (0.78 + 0.22 * Math.sin(a))); });
      const left = half.map(([u, v]) => pt(cx - u * (w / 2), base + v * h));
      const right = [...half].reverse().map(([u, v]) => pt(cx + u * (w / 2), base + v * h));
      const archR = arch.slice(0, -1).map(([x, y]) => pt(2 * cx - x, y)).reverse();
      add('gablet', [...left, ...arch, ...archR, ...right], 0.14);
      add('gablet-volute-l', volute(cx - w / 2 + r + 0.03, base + 0.24 * h, r, -1), 0.18);
      add('gablet-volute-r', volute(cx + w / 2 - r - 0.03, base + 0.24 * h, r, 1), 0.18);
      add('gablet-finial', finial('crab', cx, base + h - 0.03, Math.min(0.8, Math.max(0.4, h * 0.3))), 0.18);
    } else {
      const h = size ? size.rise : w * 0.62, arch = Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return pt(cx + w * 0.36 * Math.cos(a), base + h * 0.55 + h * 0.45 * Math.sin(a)); });
      add('gablet', [pt(cx - w / 2, base), pt(cx + w / 2, base), pt(cx + w / 2, base + h * 0.22), pt(cx + w * 0.36, base + h * 0.36), ...arch, pt(cx - w * 0.36, base + h * 0.36), pt(cx - w / 2, base + h * 0.22)], 0.14);
      add('gablet-volute-l', volute(cx - w * 0.5 + w * 0.08, base + h * 0.36, w * 0.09, -1), 0.16);
      add('gablet-volute-r', volute(cx + w * 0.5 - w * 0.08, base + h * 0.36, w * 0.09, 1), 0.16);
    }
    if (o.gabletLight && o.gablet !== 'pediment') {
      // A dark light standing 4 cm proud of the gablet face (no coplanar faces), in the palette's shop/door colour.
      const h = size ? size.rise : o.gablet === 'louis' ? w * 0.5 : w * 0.62, lw = Math.min(w * 0.2, 1.1);
      if (o.gabletLight === 'oculus') add('gablet-light', oval(cx, base + h * 0.52, lw, lw, 16), 0.18, 'shop');
      else {
        const foot = base + h * 0.2, lh = Math.min(h * 0.5, lw * 1.6), spring = foot + lh - lw / 2;
        const head = Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return pt(cx + (lw / 2) * Math.cos(a), spring + (lw / 2) * Math.sin(a)); });
        add('gablet-light', [pt(cx - lw / 2, foot), pt(cx + lw / 2, foot), ...head], 0.18, 'shop');
      }
    }
  }
  return {ornaments: out, warnings};
}
