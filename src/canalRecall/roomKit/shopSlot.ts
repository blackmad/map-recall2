/** A shop bay's hand-over to the kit: retailFront.ts asks here before it builds a bay's room or its pane. */
import type { RetailFrontInput } from '../retailFront.js';
import { archetypeFor } from '../shopProps/archetypes/index.js';
import { ROOM } from '../shopProps/interiors.js';
import { MIN_DEPTH_M, STEP_M, fitRoom, type DepthSpan } from './fit.js';
import { KIT_DEPTH_M, bayScope, collecting, recordSlot, roomKitAll, roomKitOn, tradeOfArchetype } from './slots.js';

type Frame = { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number };
const STAND_INS = ['shoes', 'sports', 'candy', 'cafe'] as const;

/**
 * True when the kit furnishes this bay, which then draws neither pane nor room. Both tiers ask with the same inputs, so
 * they agree; the slot itself is recorded once, by the walls chunk. Without the near-room tier (galleries, exports) or
 * outside a chunk build that collects slots, the bay keeps its triangles.
 * An open bay of a hand-made building has no near-room tier: its front draws once (slots.ts inBay).
 */
export function kitSlot(input: RetailFrontInput, e: Frame, c0: number, c1: number, z0: number, z1: number, shell?: { r0: number; r1: number }, depthM?: number, glassZ0: number = z0): boolean {
  const bay = bayScope();
  // A bay no live tenant is known for keeps its plain glass: the kit would invent a shop.
  if (!roomKitOn() || !(input.roomTier || bay && !input.neutral) || !collecting()) return false;
  const key = (input.chain?.word ?? input.word ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const own = tradeOfArchetype(archetypeFor(input.template, key)), trade = own ?? (roomKitAll() ? STAND_INS[input.seed.charCodeAt(input.seed.length - 1) % 4] : null), room = bay?.limits(e, shell?.r0 ?? c0, shell?.r1 ?? c1), r0 = Math.max(shell?.r0 ?? c0, room?.a0 ?? -Infinity), r1 = Math.min(shell?.r1 ?? c1, room?.a1 ?? Infinity), depth = Math.min(depthM ?? ROOM.depthM, room?.depthM ?? Infinity);
  if (!trade || z1 - z0 < 1.6 || !(r1 - r0 > 0.3)) return false;
  let spans: DepthSpan[] | undefined;
  if (depth < KIT_DEPTH_M - 0.01 && input.roomDepthM) {
    const n = Math.ceil((r1 - r0) / STEP_M), w = (r1 - r0) / n;
    spans = Array.from({ length: n }, (_, i): DepthSpan => { const a = r0 + i * w, b = a + w; return [a, b, Math.min(input.roomDepthM!(a, b), bay?.limits(e, a, b).depthM ?? Infinity)]; });
    if (!fitRoom(spans, r0, r1, KIT_DEPTH_M)) return false;
  } else if (depth < MIN_DEPTH_M) return false;
  // Behind the riser the floor stands a hand higher than the pavement, which climbs along the building and would show through.
  const step = Math.max(0, Math.min(0.16, glassZ0 - z0 - 0.08));
  if (bay || input.roomTier === 'walls') recordSlot({ id: bay?.id ?? input.seed, key: key || input.template, trade, seed: input.seed, e: { x0: e.x0, y0: e.y0, ux: e.ux, uy: e.uy, nx: e.nx, ny: e.ny }, c0, c1, r0, r1, ...(spans ? { spans } : {}), z0: z0 + step, z1: z1 + 0.18, depth, sill: Math.max(0, glassZ0 - z0 - step) });
  return true;
}
