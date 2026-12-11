import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, type P2, type Src, type Zone} from './hand-block-kit';
import type {Col, OpenOpts} from './modern-front-kit';
import {pavZone, WG} from './wg-gasthuis-kit';
import source from './wg-pesthuislaan-2-88-footprints.json';

/**
 * Wilhelmina Gasthuis, Pesthuislaan 2-88 (BAG pand 0363100012138947; lane models-kinker-wg-20261211, feedback 70948387): two
 * brick ward pavilions with cream courses, keystoned segmental sashes and a white attic storey, joined on the west by a later
 * glazed block of white-framed curtain walls with timber spandrels and a curved end (panoramas recording_2025 w01-247 /
 * w02-247, 2021 TMX7316010203-002060 w03/w04-67; artifacts/landmark-briefs/wg-pesthuislaan-2-88). BAG gives 1936 for the
 * whole pand; no register text links it. Massing the 3DBAG LoD2.2 shell. Brick walls take the WG pavilion style
 * (wg-gasthuis-kit.ts `pavZone`, measured on w04-67); the glazed block's walls (on the w01/w02 line and its short 4 m ends) a
 * curtain-wall grid read off w01-247: lights 1.45 m on a 1.6 m pitch in rows of 2.9 m between 0.5 m timber spandrels.
 * INFERRED: the courtyard walls. Not drawn: the tower's lettering, the oriel on w07, the white rendered curved stair (w10)
 * drawn as plain render, entrance canopies.
 */
const src = source as unknown as Src;
const TIMBER: Col = 'green';
const WEST_N: P2 = [-0.9225, 0.3861];
const WEST_A: P2 = [-7.87, 6.7];
const off = (g: {cx: number; cz: number}) => (g.cx - WEST_A[0]) * WEST_N[0] + (g.cz - WEST_A[1]) * WEST_N[1];
/** the glazed block: walls on the w01/w02 line, and the short (< 4.3 m) north and south ends standing up to 4.6 m behind it */
function glazed(g: {n: P2; cx: number; cz: number; len: number}): boolean {
  const d = off(g), along = g.n[0] * WEST_N[0] + g.n[1] * WEST_N[1];
  if (along > 0.95) return Math.abs(d) < 0.6;
  return Math.abs(along) < 0.3 && g.len < 4.3 && d < 0.6 && d > -4.8;
}
const CURTAIN: OpenOpts = {depth: 0.08, edge: 0.07, bar: 0.05, frame: WG.frame, cols: 1, rows: 2};
function curtain(g: {len: number; yb: number; yt: number}): Zone {
  const rows: Zone['rows'] = [];
  // the curved end's facets under 2.5 m stay plain timber (a light across a facet seam stood past its wall)
  if (g.len < 2.5) return {bands: [[99, TIMBER]], rows};
  for (let y = Math.max(0.15, g.yb + 0.15); y + 2.0 < g.yt - 0.2; y += 3.4) rows.push({y: [y, Math.min(y + 2.9, g.yt - 0.25)], pitch: 1.6, gap: 0.15, o: CURTAIN});
  return {bands: [[99, TIMBER]], rows};
}

export function buildWgPesthuislaan288(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [], wall: WG.brick, roof: WG.roof, ledge: WG.stone, setbackAbove: 99,
    defaults: {edge: 0.07}, gridDefaults: {edge: 0.07},
    wallFor: g => (glazed(g) ? TIMBER : g.yb > 13 ? WG.iron : WG.brick),
    zoned: g => (glazed(g) ? curtain(g) : pavZone(g)),
  });
}
