// The houseboat kit's shared geometry: the parts the bespoke boat builder
// (scripts/landmarks/houseboat-kit.ts, ~25 hand-made GLBs) and the city's generator
// (houseboats.ts, ~2,900 boats) both draw from. Pure maths in a boat frame, no three.js:
// s along the length (bow at -s), t across the beam, y up, metres.
//
// Moved out of houseboat-kit.ts verbatim (houseboat plan G3, 2026-12-18), so the bespoke
// GLBs rebuild byte-identical: the outline smoothing, the synthetic ship outline, the
// lofted hull's sections (sheer, camber, bilge flare, raked stem), the cambered-roof
// curve, the railing's post spacing and the solar array's panel layout. Each emitter keeps
// its own output (three.js BufferGeometry in the kit, flat KitTris in the generator).

export type Pt2 = [number, number];
/** A point in the boat frame: [s, y, t]. */
export type BoatPt = [number, number, number];

/**
 * Resample & gently smooth a closed 2D hull outline to `targetCount` stations so coarse
 * 10-30 vertex OSM ship polygons become smooth curved hulls without faceted kinks, while
 * faithfully preserving length, beam, and sharp transom corners (> 75 deg turn).
 */
export function smoothHullOutline(ring: readonly Pt2[], targetCount = 80): Pt2[] {
  // Remove near-duplicate vertices first
  const clean: Pt2[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.08) clean.push([p[0], p[1]]);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.08) {
    clean.pop();
  }
  if (clean.length < 3) return [...ring];

  // Chaikin corner-cutting (2 passes) with sharp-corner preservation (> 82 deg turn stays crisp, e.g. flat stern transom)
  let pts = clean;
  for (let pass = 0; pass < 2; pass++) {
    const next: Pt2[] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const after = pts[(i + 1) % n];
      const v1x = curr[0] - prev[0], v1y = curr[1] - prev[1];
      const v2x = after[0] - curr[0], v2y = after[1] - curr[1];
      const l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
      const cosTurn = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (cosTurn < 0.12) {
        // Crisp corner: keep close to vertex
        next.push([curr[0] - (v1x / l1) * Math.min(0.18, l1 * 0.15), curr[1] - (v1y / l1) * Math.min(0.18, l1 * 0.15)]);
        next.push([curr[0], curr[1]]);
        next.push([curr[0] + (v2x / l2) * Math.min(0.18, l2 * 0.15), curr[1] + (v2y / l2) * Math.min(0.18, l2 * 0.15)]);
      } else {
        next.push([0.75 * curr[0] + 0.25 * after[0], 0.75 * curr[1] + 0.25 * after[1]]);
        next.push([0.25 * curr[0] + 0.75 * after[0], 0.25 * curr[1] + 0.75 * after[1]]);
      }
    }
    pts = next;
  }

  // Arc-length uniform resampling to targetCount stations
  const n = pts.length;
  const cum: number[] = [0];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[n] || 1;
  const out: Pt2[] = [];
  let seg = 0;
  for (let k = 0; k < targetCount; k++) {
    const d = (k * total) / targetCount;
    while (seg < n - 1 && cum[seg + 1] < d) seg++;
    const segLen = cum[seg + 1] - cum[seg] || 1;
    const t = (d - cum[seg]) / segLen;
    const a = pts[seg], b = pts[(seg + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Synthesize a realistic ship outline in (s, t) when an OSM ship polygon has only 4-5 coarse points (e.g. Botel). */
export function syntheticShipRing(L: number, W: number, bowShare = 0.24, sternShare = 0.14): Pt2[] {
  const halfL = L / 2;
  const halfW = W / 2;
  const bowStart = -halfL + L * bowShare;
  const sternStart = halfL - L * sternShare;
  const pts: Pt2[] = [];
  const N_BOW = 11;
  const N_SIDE = 8;
  const N_STERN = 8;
  // Port side from bow tip (-halfL, 0) to stern (+halfL) along -t, then back along +t
  for (let i = 0; i <= N_BOW; i++) {
    const u = i / N_BOW; // 0 at bow tip, 1 at parallel midbody
    const s = -halfL + u * (bowStart + halfL);
    const t = -halfW * Math.pow(Math.sin((u * Math.PI) / 2), 0.72);
    pts.push([s, t]);
  }
  for (let i = 1; i < N_SIDE; i++) {
    const u = i / N_SIDE;
    pts.push([bowStart + u * (sternStart - bowStart), -halfW]);
  }
  for (let i = 0; i <= N_STERN; i++) {
    const u = i / N_STERN; // 0 at stern shoulder (-t), 1 at stern transom corner
    const s = sternStart + u * (halfL - sternStart);
    const t = -halfW * (1 - 0.36 * u * u);
    pts.push([s, t]);
  }
  // Cruiser stern arc across transom
  for (let i = 1; i < 8; i++) {
    const v = -1 + (2 * i) / 8;
    const bulge = 0.22 * (1 - v * v);
    pts.push([halfL + bulge, v * halfW * 0.64]);
  }
  for (let i = N_STERN; i >= 0; i--) {
    const u = i / N_STERN;
    const s = sternStart + u * (halfL - sternStart);
    const t = halfW * (1 - 0.36 * u * u);
    pts.push([s, t]);
  }
  for (let i = N_SIDE - 1; i >= 1; i--) {
    const u = i / N_SIDE;
    pts.push([bowStart + u * (sternStart - bowStart), halfW]);
  }
  for (let i = N_BOW; i >= 1; i--) {
    const u = i / N_BOW;
    const s = -halfL + u * (bowStart + halfL);
    const t = halfW * Math.pow(Math.sin((u * Math.PI) / 2), 0.72);
    pts.push([s, t]);
  }
  return pts;
}

export type HullLoftOptions = {
  hullHeight: number;
  bowSheer?: number;
  sternSheer?: number;
  bowRake?: number;
  bilgeInset?: number;
};

export type HullLoft = {
  /** Height of the sheer (deck edge) at station s. */
  sheerAt(s: number): number;
  /** Cambered deck height at (s, t). */
  deckAt(s: number, t: number): number;
  /** A ring vertex (s0, t0) lofted to vertical fraction `vFrac` (0 waterline, 1 sheer), `outM` proud of the skin: [s, y, t]. */
  section(s0: number, t0: number, vFrac: number, outM?: number): BoatPt;
  /** Every vertex of `ring` lofted to `vFrac`. */
  ringAt(ring: readonly Pt2[], vFrac: number, outM?: number): BoatPt[];
  /** A plan point moved in from the hull skin by about `d` (negative: out). */
  insetScale(p: readonly [number, number], d: number): Pt2;
  readonly H: number; readonly bowSheer: number; readonly sternSheer: number; readonly bowRake: number; readonly bilgeInset: number;
};

/**
 * A lofted ship hull's sections: from the waterline (y = 0) the bilge curves out to the
 * full beam at the sheer, the stem rakes aft at the waterline and the counter forward,
 * and the sheer rises towards both ends (more at the bow). The bow is at -s.
 */
export function hullLoft(L: number, W: number, opts: HullLoftOptions): HullLoft {
  const halfL = L / 2;
  const H = opts.hullHeight;
  const bowSheer = opts.bowSheer ?? Math.min(0.85, Math.max(0.28, L * 0.014));
  const sternSheer = opts.sternSheer ?? Math.min(0.5, Math.max(0.16, L * 0.008));
  const bowRake = opts.bowRake ?? Math.min(1.1, Math.max(0.28, H * 0.36));
  const bilgeInset = opts.bilgeInset ?? Math.min(0.35, W * 0.055);

  const sheerAt = (s: number): number => {
    const u = s / Math.max(1, halfL);
    if (u < 0) return H + bowSheer * Math.pow(Math.min(1, -u), 2.15);
    return H + sternSheer * Math.pow(Math.min(1, u), 2.35);
  };
  const deckAt = (s: number, t: number): number => {
    const hw = Math.max(0.8, W * 0.45);
    const camber = 0.09 * Math.max(0, 1 - Math.pow(t / hw, 2));
    return sheerAt(s) + camber;
  };
  const section = (s0: number, t0: number, vFrac: number, outM = 0): BoatPt => {
    // Smooth hull flare profile: narrower at waterline, curving out through bilge to full beam at deck
    const flare = 1 - Math.pow(1 - Math.min(1, Math.max(0, vFrac)), 1.85);
    const u = s0 / Math.max(1, halfL); // -1 at bow, +1 at stern
    const bowFactor = u < -0.35 ? Math.pow((-u - 0.35) / 0.65, 1.5) : 0;
    const sternFactor = u > 0.5 ? Math.pow((u - 0.5) / 0.5, 1.6) : 0;
    // Raked stem shifts waterline slightly aft at bow, and counter shifts slightly forward at stern
    const sShift = (1 - flare) * (bowFactor * bowRake - sternFactor * bowRake * 0.42);
    const tInset = (1 - flare) * (bilgeInset + bowFactor * bilgeInset * 0.9 + sternFactor * bilgeInset * 0.6);
    const rad = Math.hypot(s0, t0) || 1;
    const tScale = Math.max(0.35, (Math.abs(t0) - tInset) / Math.max(0.25, Math.abs(t0)));
    let s = s0 + sShift;
    let t = Math.abs(t0) > 0.2 ? t0 * tScale : t0 * (0.65 + 0.35 * flare);
    if (outM !== 0) {
      // Offset outward by full >= 6 cm along both bow/stern and beam so sleeves never fall into 2-3 cm tight band
      const sDir = Math.abs(s0) > halfL * 0.25 ? Math.sign(s0) * Math.min(1, Math.abs(s0) / (halfL * 0.65)) : s0 / rad;
      s += sDir * outM * 1.15;
      t += (Math.abs(t0) > 0.08 ? Math.sign(t0) : t0 / rad) * outM * 1.1;
    }
    const yTop = sheerAt(s0);
    const y = Math.max(0, yTop * vFrac);
    return [s, y, t];
  };
  const insetScale = (p: readonly [number, number], d: number): Pt2 => {
    const r = Math.hypot(p[0], p[1]) || 1;
    const ns = p[0] - (p[0] / r) * d * 0.45;
    const nt = Math.abs(p[1]) > d * 1.4 ? p[1] - Math.sign(p[1]) * d : p[1] * 0.78;
    return [ns, nt];
  };
  return {
    sheerAt, deckAt, section, insetScale,
    ringAt: (ring, vFrac, outM = 0) => ring.map(([s0, t0]) => section(s0, t0, vFrac, outM)),
    H, bowSheer, sternSheer, bowRake, bilgeInset,
  };
}

/** Height of a cambered (barrel) cabin roof's underside at t across a wall of half-width `hwWall`. */
export function camberY(t: number, yEaves: number, archRise: number, hwWall: number): number {
  const u = t / Math.max(0.5, hwWall);
  return yEaves + archRise * (1 - u * u * 0.82);
}

/** Bays of a railing run `dist` metres long: one stanchion every ~1.35 m. */
export function railingBays(dist: number, spacing = 1.35): number {
  return Math.max(1, Math.round(dist / spacing));
}

export type SolarPanel = { s: number; t: number };
/** Panel centres of a `rows` x `cols` solar array centred on (sMid, tMid), panels `panelL` along s and `panelW` across. */
export function solarLayout(sMid: number, tMid: number, rows: number, cols: number, panelW = 1.02, panelL = 1.65, gapS = 0.18, gapT = 0.10): SolarPanel[] {
  const totalS = rows * panelL + (rows - 1) * gapS;
  const totalT = cols * panelW + (cols - 1) * gapT;
  const out: SolarPanel[] = [];
  for (let r = 0; r < rows; r++) {
    const s = sMid - totalS / 2 + panelL / 2 + r * (panelL + gapS);
    for (let c = 0; c < cols; c++) out.push({ s, t: tMid - totalT / 2 + panelW / 2 + c * (panelW + gapT) });
  }
  return out;
}
/** How many panels of a size fit along a span with the array's gap. */
export function solarFit(span: number, panel: number, gap: number): number {
  return Math.max(0, Math.floor((span + gap) / (panel + gap)));
}
