import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import data from './voc-amsterdam-footprints.json';
import type { Colour, V3 } from './houseboat-kit';
import {
  addBowsprit,
  addFlag,
  addHullPort,
  addLateenYard,
  addLine,
  addQuadSlab,
  addRaisedDeck,
  addShrouds,
  addSpar,
  buildSquareMast,
  buildTallShipHull,
  frameFromAxis,
  piecewise,
  planHalfBreadth,
  type SquareMastSpec,
} from './tall-ship-kit';

/**
 * The Amsterdam (1990): the replica of the VOC East Indiaman Amsterdam (1748) at the Scheepvaartmuseum jetty,
 * Oosterdok. Plan, stem head, transom and mast stations from the PDOK 2026 ortho (0.1 m/px); heights, bands,
 * ports, stern and rig from Gemeente Amsterdam panoramas (CC BY 4.0):
 *   TMX7316010203-001475_pano_0005_001172 (2019-11, broadside from the museum forecourt; mast heights, yards, lateen),
 *   TMX7316010203-000354_pano_0001_001692 / _001685 (2017-07 boat mission; port side, gunports, stern),
 *   recording_2025-06-30_06-27-54_00011 (2025-06, from Oosterdok west; yards crossed).
 * Scale: 13.35 px/m on the 2019 broadside (stern taffrail to figurehead 46.8 m against the ortho).
 */

const RIG: Colour = 'slate';
const SPAR: Colour = 'ochre';
const CANVAS: Colour = 'stone';

export function buildVocAmsterdam(_w: number, _d: number, b: BuildingTools): void {
  const ring = data.ring as [number, number][];
  const f = frameFromAxis(data.bow as [number, number], data.stern as [number, number], ring);
  const L = f.L; // 45.6
  const sBow = -L / 2;
  const sStern = L / 2;
  const plan = (s: number) => Math.max(0.35, planHalfBreadth(f.localRing, Math.max(sBow + 0.05, Math.min(sStern - 0.05, s))));

  // Rail top (stepped: forecastle, waist, quarterdeck, poop) and main deck sheer, metres above the waterline.
  const railTop = piecewise([
    [sBow, 8.4], [-14, 8.0], [-11.4, 8.0], [-10.6, 6.8], [-3.3, 6.7], [-2.5, 8.4], [13.2, 8.6], [14.2, 10.2], [sStern, 10.6],
  ]);
  const deck = piecewise([[sBow, 6.1], [-12, 5.6], [0, 5.4], [12, 5.6], [sStern, 6.3]]);
  // Bands, from the panoramas: brown planking, the blue-grey gunport band, brown, a thin blue wale, brown, and the
  // blue-grey upper strake with yellow mouldings and (on the quarterdeck and poop) a red frieze.
  const rt = railTop;
  // Raised decks (forecastle, quarterdeck, poop) carry the blue-grey upper works and the red frieze; the waist is brown.
  const raised = (s: number) => rt(s) > 7.6;
  const hull = buildTallShipHull(f, b, {
    halfBreadthAt: plan,
    sBow,
    sStern,
    railTopAt: railTop,
    deckAt: deck,
    keelY: 0,
    maxBreadthY: 3.1,
    keelBreadth: 0.8,
    tumblehome: 0.13,
    stemRake: 1.8,
    counterCut: 2.6,
    counterTopY: 3.4,
    innerColour: 'brick',
    capColour: 'gold',
    deckColour: 'concrete',
    stations: 76,
    bands: [
      { top: () => 2.45, colour: 'copper' },
      { top: () => 3.55, colour: 'blue' },
      { top: () => 3.65, colour: 'gold' },
      { top: () => 4.85, colour: 'copper' },
      { top: () => 5.15, colour: 'blue' },
      { top: s => (raised(s) ? 5.3 : rt(s) - 1.0), colour: 'copper' },
      { top: s => (raised(s) ? 6.55 : rt(s) - 1.0), colour: 'blue' },
      { top: s => (raised(s) ? 6.67 : rt(s) - 0.88), colour: 'gold' },
      { top: s => rt(s) - 0.75, colour: 'blue' },
      { top: s => rt(s) - 0.65, colour: 'gold' },
      { top: s => (raised(s) ? rt(s) - 0.2 : rt(s) - 0.65), colour: 'red' },
      { top: s => rt(s), colour: 'blue' },
    ],
  });

  // Raised decks (forecastle, quarterdeck, poop) inside the bulwarks.
  addRaisedDeck(f, b, hull, sBow + 1.2, -11.2, 7.0, 'concrete', 'brick');
  addRaisedDeck(f, b, hull, -2.9, sStern - 0.5, 7.35, 'concrete', 'brick');
  addRaisedDeck(f, b, hull, 13.8, sStern - 0.5, 9.1, 'concrete', 'brick');

  // Gunports: nine a side in the blue-grey band, red lids hinged up; small light ports in the planking above.
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 9; i++) {
      const s = -14.2 + i * 3.45;
      addHullPort(f, b, hull, s, 2.95, side, 0.82, 'greyBrick', 'red', 52, 0.1); // gunport interior: a hull port under its own lid, not a window (the openings audit reads the open lid as a wall)
    }
    for (let i = 0; i < 7; i++) addHullPort(f, b, hull, -12 + i * 3.6, 4.3, side, 0.42, 'dark');
  }

  // Chainwales at the fore, main and mizzen shrouds.
  const chain = (s0: number, s1: number, y: number) => {
    for (const side of [-1, 1] as const) {
      const sm = (s0 + s1) / 2;
      const t = hull.halfBreadthAtY(sm, y) + 0.3;
      const [x, z] = f.at(hull.sAtY(sm, y), side * t);
      b.box(x, y - 0.12, z, 0.62, 0.16, s1 - s0, 'blue', f.ang);
    }
  };
  chain(-17.4, -12.6, 6.0);
  chain(0.6, 6.0, 6.1);
  chain(11.6, 14.6, 7.3);

  // Stern: transom panels, two rows of seven windows in yellow frames, the arms of Amsterdam, quarter galleries.
  buildVocStern(f, b, hull, sStern);
  // Bow: beakhead, head rails, lion figurehead, catheads and anchors.
  buildVocBow(f, b, hull, sBow);

  // Deck furniture: gratings, capstan, belfry at the forecastle break, binnacle.
  const onDeck = (s: number, y: number, w: number, h: number, d: number, c: Colour) => {
    const [x, z] = f.at(s, 0);
    b.box(x, y, z, w, h, d, c, f.ang);
  };
  onDeck(-8.6, deck(-8.6), 2.6, 0.45, 2.6, 'dark');
  onDeck(-5.4, deck(-5.4), 2.2, 0.45, 2.2, 'dark');
  {
    const [x, z] = f.at(8.2, 0);
    b.add(new T.CylinderGeometry(0.55, 0.7, 1.0, 12), 'copper', x, 7.35 + 0.5, z, 0);
    b.add(new T.CylinderGeometry(0.9, 0.9, 0.12, 12), 'dark', x, 7.35 + 0.9, z, 0);
  }
  onDeck(-11.0, 7.0, 1.4, 1.5, 0.5, 'gold');
  onDeck(-11.0, 8.5, 1.6, 0.18, 0.8, 'blue');
  onDeck(17.0, 9.1, 0.7, 1.05, 0.7, 'copper');

  // Rig. Masts from the 2019 broadside: fore 39.2 m, main 21.1 m, mizzen 10.7 m forward of the taffrail; trucks at
  // about 42, 45 and 35 m above the waterline (camera-matched render against TMX7316010203-001475_pano_0005_001172).
  const fore: SquareMastSpec = {
    s: -16.4,
    footY: deck(-16.4) + 0.9,
    rakeDeg: 1.5,
    doubling: 2.2,
    sections: [
      { length: 14.3, radiusBottom: 0.38, radiusTop: 0.3, colour: SPAR },
      { length: 13.4, radiusBottom: 0.22, radiusTop: 0.15, colour: SPAR },
      { length: 11.4, radiusBottom: 0.12, radiusTop: 0.06, colour: SPAR },
    ],
    tops: [
      { section: 0, radius: 1.85, colour: 'dark', round: true },
      { section: 1, radius: 1.3, colour: 'dark', round: false },
    ],
    yards: [
      { y: 17.9, length: 18.0, radius: 0.24, colour: SPAR, furled: { colour: CANVAS, radius: 0.36 }, lifts: { colour: RIG, radius: 0.03 } },
      { y: 27.2, length: 14.0, radius: 0.18, colour: SPAR, furled: { colour: CANVAS, radius: 0.3 }, lifts: { colour: RIG, radius: 0.025 } },
      { y: 35.8, length: 8.0, radius: 0.1, colour: SPAR },
    ],
    truck: { colour: 'dark', radius: 0.12 },
  };
  const main: SquareMastSpec = {
    s: 1.7,
    footY: deck(1.7),
    rakeDeg: 2,
    doubling: 2.4,
    sections: [
      { length: 17.6, radiusBottom: 0.45, radiusTop: 0.34, colour: SPAR },
      { length: 14.3, radiusBottom: 0.25, radiusTop: 0.17, colour: SPAR },
      { length: 12.5, radiusBottom: 0.13, radiusTop: 0.06, colour: SPAR },
    ],
    tops: [
      { section: 0, radius: 2.05, colour: 'dark', round: true },
      { section: 1, radius: 1.45, colour: 'dark', round: false },
    ],
    yards: [
      { y: 20.0, length: 20.0, radius: 0.27, colour: SPAR, furled: { colour: CANVAS, radius: 0.4 }, lifts: { colour: RIG, radius: 0.03 } },
      { y: 30.0, length: 15.5, radius: 0.2, colour: SPAR, furled: { colour: CANVAS, radius: 0.32 }, lifts: { colour: RIG, radius: 0.025 } },
      { y: 39.1, length: 9.0, radius: 0.1, colour: SPAR },
    ],
    truck: { colour: 'dark', radius: 0.13 },
  };
  const mizzen: SquareMastSpec = {
    s: 12.1,
    footY: 7.35,
    rakeDeg: 3,
    doubling: 1.8,
    sections: [
      { length: 11.4, radiusBottom: 0.3, radiusTop: 0.22, colour: SPAR },
      { length: 16.8, radiusBottom: 0.16, radiusTop: 0.06, colour: SPAR },
    ],
    tops: [{ section: 0, radius: 1.4, colour: 'dark', round: true }],
    yards: [
      { y: 15.8, length: 11.0, radius: 0.16, colour: SPAR, lifts: { colour: RIG, radius: 0.025 } },
      { y: 23.8, length: 8.0, radius: 0.12, colour: SPAR, furled: { colour: CANVAS, radius: 0.22 } },
    ],
    truck: { colour: 'dark', radius: 0.1 },
  };
  const pf = buildSquareMast(f, b, fore);
  const pm = buildSquareMast(f, b, main);
  const pz = buildSquareMast(f, b, mizzen);
  addLateenYard(f, b, pz.sAt(15.0), 15.0, 20.5, 41, 0.5, 0.17, SPAR, { colour: CANVAS, radius: 0.26 });

  // Shrouds with ratlines: lower shrouds from the chainwales to under the tops, topmast shrouds from the top rims.
  const shrouds = (p: ReturnType<typeof buildSquareMast>, spec: SquareMastSpec, chainS: number, chainY: number, n: number, chainHalf: number, topR: number) => {
    const h0 = p.sections[0].y1 - spec.doubling - 0.2;
    addShrouds(f, b, {
      headS: p.sAt(h0), headY: h0, headT: 0.45,
      chainS, chainSpacing: 0.85, chainY, chainT: chainHalf, count: n,
      radius: 0.045, colour: RIG, ratlineStep: 0.9, ratlineRadius: 0.025,
    });
    const h1 = p.sections[1].y1 - spec.doubling - 0.2;
    addShrouds(f, b, {
      headS: p.sAt(h1) + p.sections[1].ds, headY: h1, headT: 0.3,
      chainS: p.sAt(h0) - 0.2, chainSpacing: 0.55, chainY: h0 + 0.3, chainT: topR * 0.92, count: 4,
      radius: 0.035, colour: RIG, ratlineStep: 1.0, ratlineRadius: 0.02,
    });
  };
  const tOut = (s: number, y: number) => hull.halfBreadthAtY(s, y) + 0.55;
  shrouds(pf, fore, -17.4, 6.0, 6, tOut(-15, 6.0), 1.85);
  shrouds(pm, main, 0.6, 6.1, 7, tOut(3.3, 6.1), 2.05);
  shrouds(pz, mizzen, 11.6, 7.3, 4, tOut(13.1, 7.3), 1.4);

  // Bowsprit (31 deg, tip about 10.5 m before the stem head) and the stays.
  const tip = addBowsprit(f, b, { s: sBow + 4.2, y: 7.4 }, 31, 17.0, 0.36, 0.14, SPAR);
  // Sprit yard under the bowsprit end, sail furled.
  addSpar(f, b, [tip.s + 2.2, tip.y - 1.6, -4.2], [tip.s + 2.2, tip.y - 1.6, 4.2], 0.1, 0.1, SPAR);
  addSpar(f, b, [tip.s + 2.2, tip.y - 1.3, -3.4], [tip.s + 2.2, tip.y - 1.3, 3.4], 0.18, 0.18, CANVAS);
  const head = (p: ReturnType<typeof buildSquareMast>, i: number): V3 => [p.sAt(p.sections[i].y1) + p.sections[i].ds, p.sections[i].y1 - 0.4, 0];
  addLine(f, b, head(pf, 0), [sBow - 2.2, 8.3, 0], 0.07, RIG); // fore stay to the bow
  addLine(f, b, head(pf, 1), [tip.s + 1.0, tip.y - 0.5, 0], 0.05, RIG); // fore topmast stay to the bowsprit
  addLine(f, b, head(pf, 2), tip ? [tip.s, tip.y, 0] : [0, 0, 0], 0.03, RIG);
  addLine(f, b, head(pm, 0), [pf.sAt(7) + 0.5, 7.3, 0], 0.07, RIG); // main stay to the fore foot
  addLine(f, b, head(pm, 1), [pf.sAt(18.0), 18.0, 0], 0.05, RIG);
  addLine(f, b, head(pm, 2), [pf.sAt(29.0), 29.0, 0], 0.03, RIG);
  addLine(f, b, head(pz, 0), [pm.sAt(9.5) + 0.5, 8.6, 0], 0.05, RIG);
  addLine(f, b, head(pz, 1), [pm.sAt(24.0), 24.0, 0], 0.03, RIG);
  // Backstays from the topmast heads to the channels.
  for (const side of [-1, 1]) {
    addLine(f, b, head(pf, 1), [-10.8, 6.3, side * tOut(-10.8, 6.3)], 0.035, RIG);
    addLine(f, b, head(pm, 1), [7.6, 6.4, side * tOut(7.6, 6.4)], 0.035, RIG);
    addLine(f, b, head(pz, 1), [16.4, 7.8, side * tOut(16.4, 7.8)], 0.03, RIG);
  }

  // Ensign on the stern staff (red, white, blue), as in the 2017 and 2019 panoramas.
  const staffS = sStern + 0.2;
  addSpar(f, b, [staffS, 10.4, 0], [staffS + 0.9, 18.2, 0], 0.09, 0.05, SPAR);
  addFlag(f, b, { s: staffS + 0.95, y: 18.0, t: 0 }, 4.6, 3.0, ['red', 'stone', 'blue']);
}

/** Flat upper transom with two rows of windows, yellow frames, red panels and the arms of Amsterdam; quarter galleries. */
function buildVocStern(f: ReturnType<typeof frameFromAxis>, b: BuildingTools, hull: ReturnType<typeof buildTallShipHull>, sStern: number): void {
  const yAt = (y: number) => hull.sAtY(sStern, y);
  const half = (y: number) => hull.halfBreadthAtY(sStern, y);
  // Panels stand off the transom (+s) by `off`.
  // Panels stand on the transom, `back` proud of it, `off` deep; stacked panels get distinct backs (no shared plane).
  const panel = (y0: number, y1: number, w: number, off: number, c: Colour, t = 0, back = 0.03) => {
    const [x, z] = f.at(yAt((y0 + y1) / 2) + back + off / 2, t);
    b.box(x, y0, z, w, y1 - y0, off, c, f.ang);
  };
  // Lower transom: teal-green under the counter rail, gold counter rail.
  panel(4.0, 6.2, half(5) * 1.7, 0.06, 'green');
  panel(6.2, 6.45, half(6.3) * 1.85, 0.12, 'gold');
  // Two window rows, seven lights each, in a gold frame band with red panels between the rows.
  for (const [y0, y1] of [[6.75, 7.85], [8.45, 9.5]] as const) {
    const w = half(y1) * 1.7;
    panel(y0 - 0.18, y1 + 0.18, w, 0.08, 'gold');
    for (let i = 0; i < 7; i++) {
      const t = -w / 2 + (w * (i + 0.5)) / 7;
      panel(y0, y1, w / 7 - 0.24, 0.14, 'glass', t);
      panel(y0 + (y1 - y0) / 2 - 0.03, y0 + (y1 - y0) / 2 + 0.03, w / 7 - 0.24, 0.12, 'frame', t, 0.07);
    }
  }
  panel(7.95, 8.35, half(8) * 1.6, 0.12, 'red', 0, 0.045);
  // Taffrail crown with the arms of Amsterdam: red shield, black pale, three white saltires; gold surround.
  panel(9.7, 11.6, 3.4, 0.12, 'gold');
  panel(9.95, 11.25, 1.5, 0.14, 'red', 0, 0.08);
  panel(9.95, 11.25, 0.5, 0.15, 'dark', 0, 0.11);
  for (const y of [10.2, 10.6, 11.0]) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const g = new T.BoxGeometry(0.06, 0.38, 0.07);
      g.rotateZ(rot);
      g.rotateY(f.ang);
      const [x, z] = f.at(yAt(y) + 0.27, 0);
      b.add(g, 'stone', x, y, z, 0);
    }
  }
  // Gold side scrolls (supporters' place) beside the crown.
  for (const t of [-2.2, 2.2]) panel(9.7, 10.9, 0.9, 0.16, 'gold', t, 0.045);

  // Quarter galleries: yellow boxes on both quarters with two rows of three lights and a blue cap.
  for (const side of [-1, 1] as const) {
    const s0 = sStern - 4.6;
    const s1 = sStern - 0.9;
    const sm = (s0 + s1) / 2;
    const y0 = 6.4;
    const y1 = 10.0;
    const t = side * (hull.halfBreadthAtY(sm, 8.2) + 0.32);
    const [x, z] = f.at(sm, t);
    b.box(x, y0, z, 0.7, y1 - y0, s1 - s0, 'gold', f.ang);
    for (const [wy0, wy1] of [[6.9, 7.9], [8.6, 9.5]] as const) {
      for (let i = 0; i < 3; i++) {
        const ws = s0 + 0.55 + i * ((s1 - s0 - 1.1) / 2);
        const [wx, wz] = f.at(ws, t + side * 0.37);
        b.box(wx, wy0, wz, 0.08, wy1 - wy0, 0.72, 'glass', f.ang);
      }
    }
    // Cap and the drop below
    const [cx, cz] = f.at(sm, t - side * 0.05);
    b.box(cx, y1, cz, 0.9, 0.35, s1 - s0 + 0.3, 'blue', f.ang);
    b.box(cx, y0 - 0.5, cz, 0.6, 0.5, (s1 - s0) * 0.7, 'gold', f.ang);
  }
  // Rudder
  {
    const [x, z] = f.at(sStern - 0.6, 0);
    b.box(x, 0, z, 0.4, 5.9, 1.6, 'copper', f.ang);
  }
}

/** Beakhead platform, head rails, the gilded lion figurehead with red details, catheads and anchors. */
function buildVocBow(f: ReturnType<typeof frameFromAxis>, b: BuildingTools, hull: ReturnType<typeof buildTallShipHull>, sBow: number): void {
  const s0 = hull.sAtY(sBow, 6.0);
  // Beak platform (knee of the head) tapering forward
  addQuadSlab(f, b, [s0 + 0.4, 6.1, -1.5], [s0 + 0.4, 6.1, 1.5], [s0 - 3.4, 6.5, 0.35], [s0 - 3.4, 6.5, -0.35], 0.3, 'blue');
  // Knee of the head (cutwater) from the waterline up to the figurehead
  addQuadSlab(f, b, [s0 + 1.2, 0.2, 0], [s0 + 0.2, 6.1, 0], [s0 - 3.0, 6.4, 0], [s0 - 0.4, 2.0, 0], 0.4, 'copper');
  // Head rails: gold curved rails from the bow to the figurehead
  for (const side of [-1, 1]) {
    addSpar(f, b, [s0 + 1.0, 7.6, side * 1.9], [s0 - 3.2, 7.2, side * 0.3], 0.09, 0.07, 'gold');
    addSpar(f, b, [s0 + 1.0, 6.9, side * 2.1], [s0 - 3.0, 6.6, side * 0.35], 0.08, 0.07, 'gold');
  }
  // Lion figurehead: gilded crouching body leaning forward, red crown and mouth
  {
    const g = new T.BoxGeometry(0.8, 2.0, 1.0);
    g.rotateX(-0.62);
    g.rotateY(f.ang);
    const [x, z] = f.at(s0 - 3.55, 0);
    b.add(g, 'gold', x, 7.4, z, 0);
    const head = new T.SphereGeometry(0.62, 10, 8);
    const [hx, hz] = f.at(s0 - 4.15, 0);
    b.add(head, 'gold', hx, 8.25, hz, 0);
    b.add(new T.CylinderGeometry(0.42, 0.5, 0.36, 10), 'red', hx, 8.95, hz, 0);
    const mouth = new T.BoxGeometry(0.5, 0.18, 0.2);
    mouth.rotateY(f.ang);
    const [mx, mz] = f.at(s0 - 4.75, 0);
    b.add(mouth, 'red', mx, 8.1, mz, 0);
  }
  // Catheads with hanging anchors
  for (const side of [-1, 1] as const) {
    const s = sBow + 3.2;
    const tH = hull.halfBreadthAtY(s, 8.0);
    addSpar(f, b, [s, 8.0, side * (tH - 0.6)], [s - 0.6, 8.2, side * (tH + 1.0)], 0.17, 0.15, 'copper');
    const as = s + 1.4;
    const at = side * (hull.halfBreadthAtY(as, 5.0) + 0.25);
    addSpar(f, b, [as, 7.8, at], [as + 0.2, 4.6, at], 0.09, 0.09, 'greyBrick'); // shank
    addSpar(f, b, [as - 1.0, 5.0, at], [as + 1.4, 5.0, at], 0.08, 0.08, 'greyBrick'); // arms
    addSpar(f, b, [as + 0.1, 7.6, at - side * 0.9], [as + 0.1, 7.6, at + side * 0.6], 0.1, 0.1, 'copper'); // stock
  }
}
