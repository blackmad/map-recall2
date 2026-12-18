import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import data from './bunkerstation-slurink-footprints.json';
import { frameFromAxis } from './tall-ship-kit';

/**
 * Bunkerstation Slurink, the fuel pontoon for inland shipping at Zeeburg (OSM houseboat way w280034281, 74 x 10.7 m).
 *
 * Plan from the PDOK 2026 aerial photo: a grey steel pontoon carrying one long single-storey white deckhouse whose light
 * roof holds the pumps, tanks and orange life rafts; a taller white block with a railed roof and two flagpoles toward the
 * south end; an open timber terrace at the south tip; and the pump island and a small cabin at the north end, where
 * tankers come alongside. The footbridge to the east bank is the game's own OSM bridge. Heights from Gemeente Amsterdam panorama
 * recording_2025-09-25_10-23-14_00734 (from the dyke, 64 m east): the long deckhouse about 3.3 m above the water (OSM 3.2 m),
 * the block about 1.4 m higher with a second, smaller white level on its roof, small square windows in one row.
 */
type Pt2 = [number, number];

const DECK = 1.0;

export function buildBunkerstationSlurink(_w: number, _d: number, b: BuildingTools): void {
  const f = frameFromAxis(data.bow as Pt2, data.stern as Pt2, data.ring as Pt2[]);
  const sN = -f.L / 2;
  const sS = f.L / 2;
  const W = f.W;
  const boxAt = (s0: number, s1: number, t: number, y: number, w: number, h: number, c: Parameters<BuildingTools['box']>[6]) => {
    const [x, z] = f.at((s0 + s1) / 2, t);
    b.box(x, y, z, w, h, s1 - s0, c, f.ang);
  };

  // Pontoon: dark grey steel hull, light deck plate, a black rubbing strake.
  boxAt(sN, sS, 0, 0, W, DECK - 0.06, 'slate');
  boxAt(sN + 0.1, sS - 0.1, 0, DECK - 0.06, W - 0.2, 0.06, 'concrete');
  for (const side of [-1, 1]) boxAt(sN + 0.4, sS - 0.4, side * (W / 2 + 0.06), 0.55, 0.14, 0.22, 'greyBrick');

  // Long single-storey deckhouse.
  const h0 = sN + 12;
  const h1 = sN + 46;
  const hw = W - 1.3;
  const hTop = 3.35;
  boxAt(h0, h1, 0, DECK, hw, hTop - DECK - 0.25, 'stone');
  boxAt(h0 - 0.1, h1 + 0.1, 0, hTop - 0.25, hw + 0.2, 0.4, 'slate'); // dark roof edge, a low upstand round the roof
  const roofY = hTop + 0.25;
  boxAt(h0 + 0.2, h1 - 0.2, 0, hTop + 0.15, hw - 0.2, 0.1, 'concrete'); // light roof membrane over the dark edge
  windows(b, f, h0, h1, hw, DECK + 1.0, 0.75, 3.1);
  // Roof gear: pump housings and tanks along the centre, orange life-raft canisters on the east side.
  for (const s of [h0 + 3, h0 + 7.5, h0 + 12]) boxAt(s - 1, s + 1, -1.2, roofY, 1.6, 0.9, 'concrete');
  for (const s of [h0 + 17, h0 + 20]) {
    const [x, z] = f.at(s, -1.5);
    const g = new T.CylinderGeometry(0.6, 0.6, 2.4, 12);
    g.rotateX(Math.PI / 2);
    b.add(g, 'concrete', x, roofY + 0.6, z, f.ang);
  }
  for (let k = 0; k < 6; k++) {
    const [x, z] = f.at(h0 + 23 + (k % 3) * 0.9, 2.2 + Math.floor(k / 3) * 0.9);
    const g = new T.CylinderGeometry(0.32, 0.32, 0.75, 10);
    g.rotateZ(Math.PI / 2);
    b.add(g, 'red', x, roofY + 0.32, z, f.ang);
  }

  // Taller white block toward the south end: railed roof, two flagpoles.
  const k0 = sS - 29;
  const k1 = sS - 10;
  const kw = W - 0.8;
  const kTop = 4.8;
  boxAt(k0, k1, 0, DECK, kw, kTop - DECK, 'stone');
  boxAt(k0 - 0.1, k1 + 0.1, 0, kTop, kw + 0.2, 0.12, 'stone');
  windows(b, f, k0, k1, kw, DECK + 1.6, 1.0, 2.6);
  for (const side of [-1, 1]) boxAt(k0, k1, side * (kw / 2 - 0.05), kTop + 0.12, 0.05, 0.9, 'stone');
  for (const end of [k0, k1]) {
    const [x, z] = f.at(end, 0);
    b.box(x, kTop + 0.12, z, kw, 0.9, 0.05, 'stone', f.ang);
  }
  // Rooftop cabin on the block (the second white level on the panorama), the two flagpoles beside it.
  const r0 = k0 + 1.5;
  const r1 = k0 + 13;
  const rw = kw - 2.4;
  boxAt(r0, r1, 0, kTop + 0.12, rw, 2.3, 'stone');
  boxAt(r0 - 0.1, r1 + 0.1, 0, kTop + 2.42, rw + 0.2, 0.12, 'stone');
  windows(b, f, r0, r1, rw, kTop + 1.0, 0.9, 2.4);
  for (const s of [r1 + 1, r1 + 4]) {
    const [x, z] = f.at(s, -kw / 2 + 0.6);
    b.add(new T.CylinderGeometry(0.05, 0.07, 6, 6), 'stone', x, kTop + 3.1, z);
  }

  // Open timber terrace at the south tip with a rail.
  boxAt(k1 + 0.3, sS - 0.4, 0, DECK, W - 0.8, 0.12, 'ochre');
  for (const side of [-1, 1]) boxAt(k1 + 0.3, sS - 0.4, side * (W / 2 - 0.45), DECK + 0.12, 0.06, 1.0, 'greyBrick');
  {
    const [x, z] = f.at(sS - 0.45, 0);
    b.box(x, DECK + 0.12, z, W - 0.9, 1.0, 0.06, 'greyBrick', f.ang);
  }

  // North end: pump island under a small canopy and the attendant's cabin.
  boxAt(sN + 1.5, sN + 5.5, -2.0, DECK, 3.2, 2.5, 'stone');
  windows(b, f, sN + 1.5, sN + 5.5, 3.2, DECK + 1.0, 0.8, 1.8, -2.0);
  for (const s of [sN + 7.5, sN + 9.5]) boxAt(s - 0.35, s + 0.35, 2.5, DECK, 0.6, 1.4, 'red');
  boxAt(sN + 6.6, sN + 10.4, 2.5, DECK + 2.6, 2.4, 0.15, 'concrete');
  for (const s of [sN + 6.8, sN + 10.2]) boxAt(s - 0.06, s + 0.06, 2.5, DECK, 0.12, 2.6, 'greyBrick');
  // The footbridge to the east bank is not modelled: the game already draws it from OSM.
}

/** One row of small windows along both long sides of a deckhouse spanning s0..s1, width w, centred at t = tc. */
function windows(
  b: BuildingTools,
  f: ReturnType<typeof frameFromAxis>,
  s0: number,
  s1: number,
  w: number,
  y: number,
  size: number,
  step: number,
  tc = 0,
): void {
  const n = Math.max(1, Math.floor((s1 - s0 - 1) / step));
  for (let k = 0; k < n; k++) {
    const s = s0 + (s1 - s0) * ((k + 0.5) / n);
    for (const side of [-1, 1]) {
      const [x, z] = f.at(s, tc + side * (w / 2 + 0.02));
      b.box(x, y, z, 0.06, size * 0.8, size, 'glass', f.ang);
      b.box(x, y - 0.06, z, 0.08, 0.06, size + 0.1, 'frame', f.ang);
    }
  }
}
