// Ground base stamps (lane hitch-bases-baked 2026-11-30, `?basesIdleSkip`): what a footprint base (OwnGround.footprintBase)
// reads besides the ring itself, taken at one moment, and whether any of it changed since over an area.
//
// David's fourth recorded ride ranked the baked shell lifts (`bases-baked`, bakedCoarse.ts refreshShellBases) as the
// largest steady arrival. Every own-ground revision (a ground cell prepared, ~22 a minute riding the centre) queued
// every building of every lifted cell again (~25,000 within BAKED_LIFT_RADIUS_M), and each prepare also re-plans the
// tunnel cuts (a global cutVersion), so the base memo missed for a quarter of them: ~1.7 s of 2.2 ms slices a minute,
// 97 % of the bases asked coming back unchanged. A cell or building whose stamp says nothing under it changed keeps its
// base and is not asked again.
//
// What a base reads, and how the stamp covers it:
//   - the relief tiles under the ring padded by FRONT_OUT_M: GroundField.changedSince over the box, per tile;
//   - the tunnel cuts (`ground` subtracts them inside their box): the surface's cut log;
//   - bridge-house seats (bridgeHouses.ts, rings of at most 40 m2 by a deck): the decks placed or widened over the box
//     (the surface's deck log) and the water made resident or forgotten there (the store's water log);
//   - the fallback level, the rule (`?groundFronts`, `?bridgeHouses`), the store and surface: any change is global.
import { applyLocalToRdInto, type GroundField, type LocalToRd } from './heightField.js';

interface Log { readonly version: number; changedSince(version: number, x0: number, y0: number, x1: number, y1: number): boolean }

/** The parts of the ground store a base reads (GroundStore). */
export interface BaseStampStore {
  readonly field: GroundField;
  readonly waterLog: Log;
  readonly surface: { readonly fallbackZ: number; readonly localToRd: LocalToRd; readonly cutLog: Log; readonly deckLog: Log };
}

export interface BaseStamp {
  readonly field: number; readonly cuts: number; readonly decks: number; readonly water: number; readonly fallback: number;
  readonly fronts: boolean; readonly bridges: boolean; readonly store: BaseStampStore; readonly surface: unknown; readonly f: GroundField;
}

/** Metres added around a box before asking the relief and the cuts (frontBase samples FRONT_OUT_M outside the walls, plus slack). */
export const STAMP_RELIEF_PAD_M = 6;
/** Scene metres added around a box before asking for decks and water (a seat looks BRIDGE_HOUSE_BESIDE_M + 1 out, plus slack). */
export const STAMP_DECK_PAD_M = 12;

export function takeBaseStamp(store: BaseStampStore, fronts: boolean, bridges: boolean): BaseStamp {
  const s = store.surface;
  return { field: store.field.version, cuts: s.cutLog.version, decks: s.deckLog.version, water: store.waterLog.version, fallback: s.fallbackZ, fronts, bridges, store, surface: s, f: store.field };
}

/** Whether anything a footprint base within the local box [x0, x1] × [y0, y1] reads may have changed since `stamp` (none: changed). */
export function baseChangedSince(stamp: BaseStamp | null | undefined, store: BaseStampStore, fronts: boolean, bridges: boolean, x0: number, y0: number, x1: number, y1: number, rd = new Float64Array(2)): boolean {
  if (!stamp) return true;
  const s = store.surface, field = store.field;
  if (stamp.store !== store || stamp.surface !== s || stamp.f !== field || stamp.fallback !== s.fallbackZ || stamp.fronts !== fronts || stamp.bridges !== bridges) return true;
  if (bridges) {
    const q = STAMP_DECK_PAD_M;
    if (s.deckLog.changedSince(stamp.decks, x0 - q, y0 - q, x1 + q, y1 + q) || store.waterLog.changedSince(stamp.water, x0 - q, y0 - q, x1 + q, y1 + q)) return true;
  }
  const p = STAMP_RELIEF_PAD_M;
  if (s.cutLog.changedSince(stamp.cuts, x0 - p, y0 - p, x1 + p, y1 + p)) return true;
  if (stamp.field >= field.version) return false;
  // The box's corners in RD (the local → RD fit is a smooth quadratic: over a building or a cell its extremes are at the
  // corners to within centimetres, inside the pad).
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let k = 0; k < 4; k++) {
    applyLocalToRdInto(s.localToRd, k & 1 ? x1 : x0, k & 2 ? y1 : y0, rd);
    if (rd[0] < a) a = rd[0]; if (rd[0] > c) c = rd[0]; if (rd[1] < b) b = rd[1]; if (rd[1] > d) d = rd[1];
  }
  return field.changedSince(stamp.field, a - p, b - p, c + p, d + p);
}
