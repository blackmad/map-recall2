// `?basesIdleSkip` (lane hitch-bases-baked 2026-11-30; default on, `=0` or `window.__canalRecallBasesIdleSkip = false`
// restores the full re-queue): the baked shell lifts' restart asks again only the buildings whose ground changed.
//
// Measured on the centre free ride (perf:free-ride-hitches --route centre, 53 s): 21 own-ground revisions, each queuing
// all ~25,000 buildings of the lifted cells again; 497,000 bases asked, 17,000 moved; the base memo missed 129,000 times
// because every prepare also re-plans the tunnel cuts (a global cutVersion). `bases-baked` ran 888 slices a minute at
// p50 2.2 ms, the whole per-frame budget, all ride long.
//
// Now a restart starts a scan per resident instead: the cell's box asks the ground (ownGround/baseStamp.ts) whether
// anything a base there reads changed since the cell's stamp; if not, nothing is queued; if so, each building's own box
// is asked, in slices within the same budget, and only the changed ones are queued. Buildings already pending stay
// pending (they read the ground afresh).
//
// Pure helpers here; bakedCoarse.ts owns the state.

export function basesIdleSkipFlag(): boolean {
  const g = globalThis as { __canalRecallBasesIdleSkip?: boolean | string; location?: { search?: string } };
  const m = /[?&]basesIdleSkip=([^&]*)/.exec(g.location?.search ?? '');
  const asked = g.__canalRecallBasesIdleSkip ?? (m ? m[1] : null);
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

/**
 * Each building's horizontal box from its vertices (x, y × unit), in `ids` order: [x0, y0, x1, y1] at 4 i, and the
 * union of them all. A building with no vertices gets an empty box (never asked: it has nothing to lift).
 */
export function buildingBoxes(positions: ArrayLike<number>, ranges: ReadonlyMap<string, { start: number; count: number }>, unit = 1): { ids: string[]; boxes: Float64Array; cell: [number, number, number, number] } {
  const ids = [...ranges.keys()], boxes = new Float64Array(ids.length * 4);
  let c0 = Infinity, c1 = Infinity, c2 = -Infinity, c3 = -Infinity;
  for (let i = 0; i < ids.length; i++) {
    const r = ranges.get(ids[i])!;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let v = r.start; v < r.start + r.count; v++) {
      const x = positions[v * 3] * unit, y = positions[v * 3 + 1] * unit;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    boxes[4 * i] = x0; boxes[4 * i + 1] = y0; boxes[4 * i + 2] = x1; boxes[4 * i + 3] = y1;
    if (r.count) { if (x0 < c0) c0 = x0; if (y0 < c1) c1 = y0; if (x1 > c2) c2 = x1; if (y1 > c3) c3 = y1; }
  }
  return { ids, boxes, cell: [c0, c1, c2, c3] };
}

/**
 * One resident's restart scan: the stamp it compares against, how far it got, how many it queued, whether any box
 * changed (a waiting building's relief may have come: the stalled cell is read again), and the ids pending when it began.
 */
export interface LiftScan { since: unknown; cursor: number; queued: number; changed: boolean; pending: ReadonlySet<string> }

/**
 * Advance a scan over `ids` from its cursor: queue (`push`) every building whose box `changed` says changed and that
 * was not already pending. Checks the clock every 32 ids; returns true when the scan reached the end.
 */
export function stepScan(scan: LiftScan, ids: readonly string[], boxes: Float64Array, changed: (x0: number, y0: number, x1: number, y1: number) => boolean, push: (id: string) => void, deadline: number, now: () => number, checkMask = 31): boolean {
  let i = scan.cursor;
  for (; i < ids.length; i++) {
    if ((i & checkMask) === checkMask && now() > deadline) break;
    const x0 = boxes[4 * i];
    if (!(x0 <= boxes[4 * i + 2])) continue; // no vertices
    if (!changed(x0, boxes[4 * i + 1], boxes[4 * i + 2], boxes[4 * i + 3])) continue;
    scan.changed = true;
    if (!scan.pending.has(ids[i])) { push(ids[i]); scan.queued++; }
  }
  scan.cursor = i;
  return i >= ids.length;
}
