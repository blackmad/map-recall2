import type {BuildingTools} from './cultural-builders';
import source from './moermanskkade-241b-footprints.json';

/**
 * Mediahaven (Moermanskkade 107 — TV Studio Soundstages & Dramatic 4-Storey Carved Atrium Portal, Houthavens).
 * Native east/south metres from BAG pand 0363100012240348 (moermanskkade-241b-footprints.json).
 */
export function buildMoermanskkade241b(_w: number, _d: number, b: BuildingTools) {
  const {box} = b;
  const ring = source.facadeRing as [number, number][];

  // Local frame anchored at e1 (east waterfront front: a=(28.17,3.59) -> c=(17.58,-27.79), len=33.12m, brg=71.3 deg)
  // u = 0..W along east front (0 = south/left in photo, W = north/right in photo)
  // v = outward normal (+v = east toward street, -v = west into building, 0..-D)
  const a = ring[1];
  const c = ring[2];
  const dx = c[0] - a[0], dz = c[1] - a[1];
  const W = Math.hypot(dx, dz); // 33.12 m
  const ux = dx / W, uz = dz / W;
  const nx = -uz, nz = ux; // outward east (71.3 deg)
  const ang = Math.atan2(nx, nz);

  // Depth D from e2 (79.65 m)
  const d2 = ring[3];
  const D = Math.hypot(d2[0] - c[0], d2[1] - c[1]); // 79.65 m

  // Convert local (u along east front, v outward normal) -> world (x, z)
  const pt = (u: number, v: number): [number, number] => [a[0] + ux * u + nx * v, a[1] + uz * u + nz * v];

  // Helper: place an axis-aligned box in local (u0..u1, y0..y1, v0..v1) where v0 < v1
  function lbox(u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, mat: Parameters<typeof box>[6]) {
    const [x, z] = pt((u0 + u1) / 2, (v0 + v1) / 2);
    box(x, y0, z, u1 - u0, y1 - y0, v1 - v0, mat, ang);
  }

  // Helper: place ribbon glazing + fine mullions on an east-facing wall at plane v = vFace (embedded -0.10..+0.10)
  function addEastGlazing(u0: number, u1: number, y0: number, y1: number, vFace: number, nBays: number) {
    const span = u1 - u0;
    const bayW = span / nBays;
    for (let k = 0; k < nBays; k++) {
      const bu0 = u0 + k * bayW + 0.24;
      const bu1 = u0 + (k + 1) * bayW - 0.24;
      lbox(bu0, bu1, y0, y1, vFace - 0.10, vFace + 0.10, 'glass');
    }
    for (let m = 0; m <= nBays; m++) {
      const um = u0 + m * bayW;
      lbox(um - 0.06, um + 0.06, y0, y1, vFace + 0.18, vFace + 0.28, 'frame');
    }
  }

  const canyonDepth = 8.4; // Deep 4-storey carved atrium canyon (-8.4..0)

  // ---- 1. Main Studio & Back-of-Atrium Volume (v = -D .. -canyonDepth, full W, y = 0..22.20 m) ----
  lbox(0, W, 0, 22.20, -D, -canyonDepth, 'slate');

  // ---- 2. Deep Recessed Full-Height Glass Atrium Wall Inside the Canyon (v = -canyonDepth) ----
  // Monumental wide grey entry stair rising from street (v = -1.2) into the recessed atrium lobby (v = -8.4)
  for (let st = 0; st < 6; st++) {
    const y0 = st * 0.36;
    const vFront = -1.4 - st * 0.72;
    lbox(12.2, 20.8, y0, y0 + 0.36, -canyonDepth, vFront, 'concrete');
  }
  // Full-height atrium glass wall (y = 2.16..17.60 m) at the back of the canyon
  addEastGlazing(11.4, 21.0, 2.20, 17.50, -canyonDepth, 4);

  // ---- 3. Left (South) Stepped Cantilevered Office Wing (u = 0..13.2, v = -canyonDepth..0) ----
  // Recessed ground-floor undercroft lobby (v = -canyonDepth..-2.2, y = 0..5.80 m) + corner pilotis
  lbox(0, 11.6, 0, 5.80, -canyonDepth, -2.2, 'slate');
  lbox(0, 0.55, 0, 5.80, -0.6, 0, 'slate');
  addEastGlazing(0.8, 10.8, 0.30, 5.45, -2.2, 3);
  // 2nd storey (y = 5.80..9.70 m): steps back from the canyon edge (u = 0..10.4)
  lbox(0, 10.4, 5.80, 9.70, -canyonDepth, 0, 'slate');
  addEastGlazing(0.4, 10.0, 6.10, 9.40, 0, 3);
  // 3rd & 4th storeys (y = 9.70..17.80 m): dramatic cantilever projecting +2.8 m into the canyon (u = 0..13.2)!
  lbox(0, 13.2, 9.70, 17.80, -canyonDepth, 0, 'slate');
  addEastGlazing(0.4, 12.8, 10.05, 13.45, 0, 4);
  addEastGlazing(0.4, 12.8, 13.95, 17.40, 0, 4);

  // ---- 4. Right (North) Cantilevered Wing & Monolithic Dark-Grey "MEDIA HAVEN" Cheek Wall ----
  // Recessed ground-floor lobby (u = 22.6..W, v = -canyonDepth..-2.2, y = 0..6.80 m) + corner pilotis
  lbox(22.6, W, 0, 6.80, -canyonDepth, -2.2, 'slate');
  lbox(W - 0.55, W, 0, 6.80, -0.6, 0, 'slate');
  addEastGlazing(23.2, W - 0.6, 0.30, 6.40, -2.2, 3);
  // Monolithic dark-grey cheek wall on the canyon's north side (u = 21.0..22.8, v = -canyonDepth..-0.6, y = 0..6.80 m)
  lbox(21.0, 22.8, 0, 6.80, -canyonDepth, -0.6, 'concrete');
  // Cantilevered 2nd-4th-storey right wing (u = 21.0..W, v = -canyonDepth..0, y = 6.80..17.80 m)
  lbox(21.0, W, 6.80, 17.80, -canyonDepth, 0, 'slate');
  // Smooth monolithic dark-grey cheek cladding facing the canyon (u = 20.88..21.00)
  lbox(20.88, 21.00, 6.80, 17.80, -canyonDepth + 0.1, -0.1, 'concrete');
  // Three bright blue-tinted curtain-wall storeys on the right wing east face
  addEastGlazing(21.4, W - 0.4, 7.15, 10.25, 0, 3);
  addEastGlazing(21.4, W - 0.4, 10.75, 13.85, 0, 3);
  addEastGlazing(21.4, W - 0.4, 14.35, 17.45, 0, 3);

  // ---- 5. Continuous Full-Width Top 5th-Storey Bridge Over the Canyon (u = 0..W, y = 17.80..22.20 m) ----
  lbox(0, W, 17.80, 22.20, -canyonDepth, 0, 'slate');
  // Thin crisp cantilevered roof rim sitting cleanly on top (y = 22.20..22.65 -> 45 cm clear!)
  lbox(-0.2, W + 0.2, 22.20, 22.65, -D - 0.2, 0.35, 'slate');
  // Continuous 8-bay blue-tinted curtain wall across the full 33.1 m top bridge (matches elevations.json!)
  addEastGlazing(0.8, W - 0.8, 18.25, 21.65, 0, 8);

  // ---- 6. Side Return Curtain-Wall Glazing on N & S Elevations (East 36 m Office Half) ----
  for (const side of ['south', 'north'] as const) {
    const uFace = side === 'south' ? 0 : W;
    const outSign = side === 'south' ? -1 : 1;
    const ys: [number, number][] = side === 'south'
      ? [[6.10, 9.35], [10.05, 13.45], [13.95, 17.40], [18.25, 21.65]]
      : [[7.15, 10.25], [10.75, 13.85], [14.35, 17.45], [18.25, 21.65]];
    const vSpans: [number, number][] = [
      [-36.0, -32.2], [-31.6, -27.8], [-27.2, -23.4], [-22.8, -19.0],
      [-18.4, -14.6], [-14.0, -9.2], [-7.8, -4.4], [-3.8, -0.6],
    ];
    for (const [y0, y1] of ys) {
      for (const [v0, v1] of vSpans) {
        const vm = (v0 + v1) / 2, vw = v1 - v0;
        const [gx, gz] = pt(uFace, vm);
        const sideAng = ang + outSign * (Math.PI / 2);
        box(gx, y0, gz, vw, y1 - y0, 0.20, 'glass', sideAng);
        const [fx, fz] = pt(uFace + outSign * 0.15, vm);
        box(fx, (y0 + y1) / 2 - 0.04, fz, vw, 0.08, 0.06, 'frame', sideAng);
        for (const s of [-1, 1]) {
          const [mx, mz] = pt(uFace + outSign * 0.15, vm + s * (vw * 0.22));
          box(mx, y0, mz, 0.08, y1 - y0, 0.06, 'frame', sideAng);
        }
      }
    }
  }

  // ---- 7. West Corrugated-Metal TV Studio Soundstage Rear (v = -D, w03-251) ----
  // Horizontal mid-height drip rail + standing-seam ribs + twin steel service doors
  lbox(0.2, W - 0.2, 11.40, 11.65, -D - 0.28, -D, 'concrete');
  for (let r = 1; r < 16; r++) {
    const ur = (r / 16) * W;
    lbox(ur - 0.07, ur + 0.07, 0.40, 11.20, -D - 0.16, -D - 0.04, 'frame');
    lbox(ur - 0.07, ur + 0.07, 11.80, 21.80, -D - 0.16, -D - 0.04, 'frame');
  }
  for (const uDoor of [W * 0.14, W * 0.80]) {
    lbox(uDoor - 1.4, uDoor + 1.4, 0.05, 2.85, -D - 0.22, -D - 0.04, 'concrete');
  }

  // ---- 8. Rooftop Studio HVAC Housing (22.65..23.50 m) ----
  lbox(10.5, 22.5, 22.65, 23.50, -56.0, -28.0, 'concrete');
}
