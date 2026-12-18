import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import data from './pollux-footprints.json';
import type { Colour } from './houseboat-kit';
import {
  addBowsprit,
  addGaffRig,
  addLine,
  addQuadSlab,
  addShrouds,
  addSpar,
  buildSquareMast,
  buildTallShipHull,
  frameFromAxis,
  piecewise,
  planHalfBreadth,
  type SquareMastSpec,
  type SquareYard,
} from './tall-ship-kit';

/**
 * Pollux (1940): the three-masted bark built by Verschure, Amsterdam, as a training ship (a replica of an 1850s bark),
 * at the west end of the NDSM wharf in 2026, being fitted out as accommodation. Plan, stem, counter, deckhouse roofs and
 * mast stations from the PDOK 2026 ortho (0.1 m/px); colours and rig from Gemeente Amsterdam panorama
 * recording_2025-09-16_08-55-04_00005 (CC BY 4.0): dark green hull with a yellow sheer line, white rail, red boot top,
 * gilded bow scrolls, yellow lower masts, lower yards and bowsprit, blackish-brown topmasts and upper yards.
 * Heights at f = 500 px (90 deg, 1000 px) from that capture, mast distances from the ortho.
 */

const RIG: Colour = 'slate';
const YELLOW: Colour = 'gold';
const BROWN: Colour = 'dark';
const CANVAS: Colour = 'stone';

export function buildPollux(_w: number, _d: number, b: BuildingTools): void {
  const ring = data.ring as [number, number][];
  const f = frameFromAxis(data.bow as [number, number], data.stern as [number, number], ring);
  const L = f.L; // 64.9
  const sBow = -L / 2;
  const sStern = L / 2;
  const plan = (s: number) => Math.max(0.35, planHalfBreadth(f.localRing, Math.max(sBow + 0.05, Math.min(sStern - 0.05, s))));
  const rail = piecewise([[sBow, 6.5], [sBow + 10, 5.8], [0, 5.5], [sStern - 10, 5.7], [sStern, 6.1]]);
  const deck = (s: number) => rail(s) - 1.15;
  const hull = buildTallShipHull(f, b, {
    halfBreadthAt: plan,
    sBow,
    sStern,
    railTopAt: rail,
    deckAt: deck,
    keelY: 0,
    maxBreadthY: 3.6,
    keelBreadth: 0.8,
    tumblehome: 0.03,
    stemRake: 3.2,
    counterCut: 3.0,
    counterTopY: 3.8,
    innerColour: 'green',
    capColour: 'stone',
    deckColour: 'concrete',
    stations: 80,
    bands: [
      { top: () => 0.45, colour: 'red' },
      { top: s => rail(s) - 0.62, colour: 'green' },
      { top: s => rail(s) - 0.54, colour: YELLOW },
      { top: s => rail(s) - 0.34, colour: 'green' },
      { top: s => rail(s), colour: 'stone' },
    ],
  });

  // Deckhouses being fitted out as accommodation: red-brown walls, white roofs (the two white blocks on the 2026 ortho,
  // either side of the main mast), and the raised white poop aft.
  const house = (s0: number, s1: number, width: number, height: number) => {
    const sm = (s0 + s1) / 2;
    const y0 = deck(sm) - 0.05;
    const [x, z] = f.at(sm, 0);
    b.box(x, y0, z, width, height, s1 - s0, 'brick', f.ang);
    b.box(x, y0 + height, z, width + 0.3, 0.22, s1 - s0 + 0.3, CANVAS, f.ang);
    // Windows: small dark lights along both sides
    for (const side of [-1, 1]) {
      for (let s = s0 + 1.2; s < s1 - 0.8; s += 2.1) {
        const [wx, wz] = f.at(s, side * (width / 2 + 0.03));
        b.box(wx, y0 + 1.1, wz, 0.08, 0.7, 0.8, 'glass', f.ang);
      }
    }
  };
  house(4.9, 15.6, 6.8, 2.5);
  house(-13.8, 0.4, 7.0, 2.5);
  {
    const s0 = 17.2;
    const s1 = sStern - 1.2;
    const sm = (s0 + s1) / 2;
    const [x, z] = f.at(sm, 0);
    const w = 2 * Math.max(1, hull.halfBreadthAtY(sm, rail(sm)) - 0.45);
    b.box(x, deck(sm) - 0.05, z, w, 1.1, s1 - s0, 'brick', f.ang);
    b.box(x, deck(sm) + 1.05, z, w + 0.2, 0.15, s1 - s0 + 0.2, CANVAS, f.ang);
  }
  // Wheel box and skylight on the poop
  {
    const [x, z] = f.at(sStern - 4.0, 0);
    b.box(x, deck(sStern - 4) + 1.2, z, 1.4, 0.9, 1.0, 'ochre', f.ang);
  }

  // Gilded bow scrolls (trailboards): a thin gold sweep along each bow under the rail, in short pieces that follow the
  // flare. No anchors hang at the hawse on the 2025 panorama, so none are drawn.
  for (const side of [-1, 1]) {
    const n = 4;
    const sA = sBow + 0.5;
    const sB = sBow + 4.8;
    const top = (u: number) => rail(sA) - 0.7 - 0.2 * u;
    const bottom = (u: number) => top(u) - (0.42 - 0.24 * u);
    const tAt = (sv: number, y0: number, y1: number) =>
      Math.max(hull.halfBreadthAtY(sv, y0), hull.halfBreadthAtY(sv, y1), hull.halfBreadthAtY(sv, (y0 + y1) / 2)) + 0.05;
    for (let i = 0; i < n; i++) {
      const u0 = i / n;
      const u1 = (i + 1) / n;
      const s0 = sA + (sB - sA) * u0;
      const s1 = sA + (sB - sA) * u1;
      const t0 = side * tAt(s0, bottom(u0), top(u0));
      const t1 = side * tAt(s1, bottom(u1), top(u1));
      addQuadSlab(f, b, [s0, top(u0), t0], [s1, top(u1), t1], [s1, bottom(u1), t1], [s0, bottom(u0), t0], 0.05, YELLOW);
    }
  }

  // Portholes: a row of small light round ports under the sheer, either side, clear of the bow scrolls and the counter.
  for (const side of [-1, 1]) {
    for (let s = sBow + 10.6; s < sStern - 4; s += 2.4) {
      const y = rail(s) - 1.05;
      const t = side * (hull.halfBreadthAtY(s, y) + 0.015);
      const [x, z] = f.at(s, t);
      const disc = new T.CylinderGeometry(0.17, 0.17, 0.05, 10);
      disc.rotateZ(Math.PI / 2);
      b.add(disc, 'frame', x, y, z, f.ang);
    }
  }

  // Rig. Fore and main square-rigged (course, double topsails, topgallant, royal), mizzen fore-and-aft.
  const yard = (y: number, length: number, colour: Colour, furled = false): SquareYard => ({
    y,
    length,
    radius: length > 15 ? 0.2 : length > 10 ? 0.15 : 0.11,
    colour,
    ...(furled ? { furled: { colour: CANVAS, radius: 0.24, share: 0.75 } } : {}),
    lifts: { colour: RIG, radius: 0.025 },
  });
  const fore: SquareMastSpec = {
    s: -17.6,
    footY: deck(-17.6),
    rakeDeg: 1.5,
    doubling: 1.6,
    sections: [
      { length: 13.3, radiusBottom: 0.3, radiusTop: 0.24, colour: YELLOW },
      { length: 10.5, radiusBottom: 0.18, radiusTop: 0.13, colour: BROWN },
      { length: 8.0, radiusBottom: 0.1, radiusTop: 0.05, colour: BROWN },
    ],
    tops: [
      { section: 0, radius: 1.5, colour: BROWN, round: true, depth: 0.3 },
      { section: 1, radius: 1.1, colour: BROWN, round: false },
    ],
    yards: [yard(15.7, 17.0, YELLOW), yard(20.2, 15.0, BROWN), yard(22.2, 13.5, BROWN), yard(25.4, 10.0, BROWN), yard(28.8, 7.5, BROWN)],
    truck: { colour: BROWN, radius: 0.09 },
  };
  const main: SquareMastSpec = {
    s: 2.9,
    footY: deck(2.9),
    rakeDeg: 2,
    doubling: 1.7,
    sections: [
      { length: 14.6, radiusBottom: 0.32, radiusTop: 0.26, colour: YELLOW },
      { length: 11.6, radiusBottom: 0.19, radiusTop: 0.14, colour: BROWN },
      { length: 10.0, radiusBottom: 0.11, radiusTop: 0.05, colour: BROWN },
    ],
    tops: [
      { section: 0, radius: 1.6, colour: BROWN, round: true, depth: 0.3 },
      { section: 1, radius: 1.2, colour: BROWN, round: false },
    ],
    yards: [yard(16.6, 18.3, YELLOW), yard(21.6, 16.0, BROWN), yard(23.7, 14.5, BROWN), yard(28.0, 11.0, BROWN), yard(32.0, 8.0, BROWN)],
    truck: { colour: BROWN, radius: 0.09 },
  };
  const mizzen: SquareMastSpec = {
    s: 19.9,
    footY: deck(19.9) + 1.1,
    rakeDeg: 2.5,
    doubling: 1.4,
    sections: [
      { length: 12.3, radiusBottom: 0.27, radiusTop: 0.21, colour: YELLOW },
      { length: 13.0, radiusBottom: 0.15, radiusTop: 0.05, colour: BROWN },
    ],
    tops: [{ section: 0, radius: 1.0, colour: BROWN, round: false }],
    truck: { colour: BROWN, radius: 0.08 },
  };
  const pf = buildSquareMast(f, b, fore);
  const pm = buildSquareMast(f, b, main);
  const pz = buildSquareMast(f, b, mizzen);
  // Spanker: boom over the counter (it reaches the stern on the ortho), gaff peaked up, sail furled on the boom.
  addGaffRig(f, b, pz.sAt(8), deck(19.9) + 3.2, 12.6, 15.6, 9.0, 28, 0.15, YELLOW, { colour: CANVAS, radius: 0.28 });

  const tOut = (s: number, y: number) => hull.halfBreadthAtY(s, y) + 0.2;
  const shrouds = (p: ReturnType<typeof buildSquareMast>, spec: SquareMastSpec, n: number, chainS: number) => {
    const y = rail(chainS) - 0.3;
    const h0 = p.sections[0].y1 - spec.doubling - 0.1;
    addShrouds(f, b, {
      headS: p.sAt(h0), headY: h0, headT: 0.35,
      chainS, chainSpacing: 0.8, chainY: y, chainT: tOut(chainS + 2, y), count: n,
      radius: 0.04, colour: RIG, ratlineStep: 0.9, ratlineRadius: 0.022,
    });
    if (p.sections.length > 1) {
      const h1 = p.sections[1].y1 - spec.doubling - 0.1;
      const topR = spec.tops?.[0]?.radius ?? 1;
      addShrouds(f, b, {
        headS: p.sAt(h1) + p.sections[1].ds, headY: h1, headT: 0.25,
        chainS: p.sAt(h0) - 0.2, chainSpacing: 0.5, chainY: h0 + 0.2, chainT: topR * 0.95, count: 3,
        radius: 0.03, colour: RIG, ratlineStep: 1.0, ratlineRadius: 0.018,
      });
    }
  };
  shrouds(pf, fore, 6, -18.6);
  shrouds(pm, main, 6, 1.8);
  shrouds(pz, mizzen, 4, 19.0);

  // Bowsprit (yellow) with its black jibboom end, about 11 m beyond the stem on the ortho; furled jibs.
  const tip = addBowsprit(f, b, { s: sBow + 3.0, y: rail(sBow) - 0.3 }, 12, 14.2, 0.3, 0.17, YELLOW);
  const jib = addBowsprit(f, b, { s: tip.s + 1.5, y: tip.y - 0.3 }, 12, 4.0, 0.13, 0.08, BROWN);
  const head = (p: ReturnType<typeof buildSquareMast>, i: number) => [p.sAt(p.sections[i].y1) + p.sections[i].ds, p.sections[i].y1 - 0.3, 0] as [number, number, number];
  addLine(f, b, head(pf, 0), [sBow + 0.3, rail(sBow) + 0.1, 0], 0.05, RIG);
  addLine(f, b, head(pf, 1), [tip.s + 0.6, tip.y, 0], 0.04, RIG);
  addLine(f, b, head(pf, 2), [jib.s, jib.y, 0], 0.03, RIG);
  addLine(f, b, [sBow + 1.0, 0.8, 0], [tip.s + 0.6, tip.y - 0.1, 0], 0.035, RIG); // bobstay
  // Martingale (dolphin striker): the short yellow spar hanging under the bowsprit end, guyed to the jibboom and the stem.
  {
    const ms = tip.s + 0.3;
    const foot: [number, number, number] = [ms + 0.3, tip.y - 2.6, 0];
    addSpar(f, b, [ms, tip.y - 0.15, 0], foot, 0.07, 0.06, YELLOW);
    addLine(f, b, foot, [jib.s - 0.3, jib.y - 0.1, 0], 0.025, RIG);
    addLine(f, b, foot, [sBow + 1.2, 1.6, 0], 0.025, RIG);
  }
  addLine(f, b, head(pm, 0), [pf.sAt(deck(-17.6) + 1.2) + 0.4, deck(-17.6) + 1.2, 0], 0.05, RIG);
  addLine(f, b, head(pm, 1), [pf.sAt(pf.sections[0].y1 - 1), pf.sections[0].y1 - 1, 0], 0.04, RIG);
  addLine(f, b, head(pm, 2), [pf.sAt(pf.sections[1].y1 - 1), pf.sections[1].y1 - 1, 0], 0.03, RIG);
  addLine(f, b, head(pz, 0), [pm.sAt(pm.sections[0].y1 - 1), pm.sections[0].y1 - 1, 0], 0.04, RIG);
  addLine(f, b, head(pz, 1), [pm.sAt(pm.sections[1].y1 - 1), pm.sections[1].y1 - 1, 0], 0.03, RIG);
  for (const side of [-1, 1]) {
    addLine(f, b, head(pf, 1), [-12.5, rail(-12.5), side * tOut(-12.5, rail(-12.5))], 0.03, RIG);
    addLine(f, b, head(pm, 1), [8.0, rail(8), side * tOut(8, rail(8))], 0.03, RIG);
    addLine(f, b, head(pz, 1), [24.5, rail(24.5), side * tOut(24.5, rail(24.5))], 0.03, RIG);
  }
}
