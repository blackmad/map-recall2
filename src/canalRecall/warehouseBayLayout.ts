/**
 * Shared opening layout for Amsterdam converted warehouse fronts (`row-warehouse-bay`, Prinseneiland pakhuizen).
 *
 * Consumed by BOTH:
 * - `threeBuildingMesh.ts` (`mode === 'walls'`): cuts real 0.20–0.26 m deep openings with shaded brick reveal jambs,
 *   head soffits, sill reveals, and recessed dark backs directly into the `warehousePlain` brick wall.
 * - `facadeOrnaments.ts` (`row-warehouse-bay`, `mode === 'extras'`): builds the 3D timber frames (`kozijn`), mullions,
 *   transoms, curved arch soffits/voussoirs, projecting stone sills, 3D open wooden shutters (`luiken`), 3D Juliet
 *   railings, and deeply recessed panelled ground doors seated inside those exact openings.
 */

export type WarehouseBaySpec = {
  x0: number;
  x1: number;
  shutterHex?: string;
  groundShutters?: boolean;
  shutterStoreys?: number[];
  quoins?: boolean;
  archedImposts?: boolean;
  hoist?: boolean;
  sideBays?: number;
  groundDoorHex?: string;
  frameHex?: string;
  sideFrameHex?: string;
  sideShape?: 'arch' | 'square';
  continuousShaft?: boolean;
  variant?: 'pakhuis' | 'modern-split';
};

export type WarehouseOpeningKind =
  | 'loading-arch'
  | 'loading-shaft'
  | 'ground-portal'
  | 'side-arch'
  | 'side-square'
  | 'side-door'
  | 'modern-wide';

export type WarehouseOpening = {
  /** Opening horizontal span in edge-local metres (unclipped; mesher clips to [0, edgeLen]). */
  a0: number;
  a1: number;
  /** Opening vertical span in world Z metres (wall cut bounds). */
  z0: number;
  z1: number;
  /** Recess depth into the brick wall (metres, 0.20–0.26 m). */
  depth: number;
  /** Ground storey flag (ground-floor openings cut cleanly to `base` when doors/portals). */
  isGround: boolean;
  /** Recessed back-face colour (used in walls chunk before extras load, and behind glass/doors). */
  backHex: string;
  kind: WarehouseOpeningKind;
};

export type WarehouseLayoutParams = {
  edgeLen: number;
  base: number;
  top: number;
  groundLevel: boolean;
  storeys: number;
  groundM: number;
  storeyM: number;
  warehouseBays: readonly WarehouseBaySpec[];
};

export const WAREHOUSE_RECESS_M = {
  window: 0.20,
  loadingDoor: 0.22,
  groundDoor: 0.24,
  groundPortal: 0.26,
} as const;

export const WAREHOUSE_GLASS_HEX = '#1e2a34';

/**
 * Compute all wall-opening cutouts for a warehouse street edge.
 * Every opening is guaranteed to lie inside its storey band (`[base, base + groundM]` for ground,
 * `[base + groundM, top]` for upper storeys) and never overlap another opening.
 */
export function computeWarehouseOpenings(p: WarehouseLayoutParams): WarehouseOpening[] {
  if (!p.warehouseBays.length || p.storeys < 2) return [];
  const out: WarehouseOpening[] = [];
  const totalRows = p.storeys + (p.groundLevel ? 1 : 0);
  const groundTop = p.base + p.groundM;

  const push = (op: WarehouseOpening) => {
    if (op.a1 <= 0 || op.a0 >= p.edgeLen) return;
    if (op.a1 - op.a0 < 0.12 || op.z1 - op.z0 < 0.25) return;
    out.push(op);
  };

  for (const wb of p.warehouseBays) {
    const fw = wb.x1 - wb.x0;
    const cx = (wb.x0 + wb.x1) / 2;
    if (fw < 2.2 || wb.x1 <= 0 || wb.x0 >= p.edgeLen) continue;

    if (wb.variant === 'modern-split') {
      const winA = wb.x0 + fw * 0.08;
      const winB = wb.x0 + fw * 0.35;
      const archX = wb.x0 + fw * 0.46;
      const maxWhw = Math.min(0.42, Math.max(0.20, (archX - winB) - 0.14));
      for (let k = 0; k < totalRows; k++) {
        const isGround = k === 0 && p.groundLevel;
        const baseZ = isGround ? p.base : groundTop + (k - (p.groundLevel ? 1 : 0)) * p.storeyM;
        const sh = isGround ? p.groundM : p.storeyM;
        const z0 = baseZ + (isGround ? 0.14 : sh * 0.34);
        const z1 = Math.min(p.top - 0.62, isGround ? groundTop - 0.08 : baseZ + sh * 0.90);
        if (z1 - z0 >= 0.65) {
          push({ a0: winA, a1: winB, z0, z1, depth: WAREHOUSE_RECESS_M.window, isGround, backHex: WAREHOUSE_GLASS_HEX, kind: 'modern-wide' });
        }
        const az0 = baseZ + sh * 0.26;
        const az1 = Math.min(p.top - 0.68, isGround ? groundTop - 0.10 : baseZ + sh * 0.78);
        if (az1 - az0 >= 0.45) {
          push({ a0: archX - maxWhw, a1: archX + maxWhw, z0: az0, z1: az1, depth: WAREHOUSE_RECESS_M.window, isGround, backHex: WAREHOUSE_GLASS_HEX, kind: 'side-arch' });
        }
      }
      continue;
    }

    const sideCount = wb.sideBays ?? (fw >= 9.5 ? 3 : 1);
    const hw = Math.max(0.55, Math.min(0.88, fw * (sideCount >= 3 ? 0.075 : 0.145)));
    const sw = Math.max(0.46, Math.min(0.80, hw * 0.92));
    const fx0 = cx - hw;
    const fx1 = cx + hw;

    // Ground-floor wide portal for continuous-shaft warehouses (Prinseneiland 71-75 & 23)
    if (wb.continuousShaft && p.groundLevel) {
      const sHw = hw * 0.92;
      const sx0 = cx - sHw;
      const sx1 = cx + sHw;
      const gTop = Math.min(groundTop - 0.04, p.base + p.groundM * 0.96);
      push({
        a0: sx0 - 0.56,
        a1: sx1 + 0.56,
        z0: p.base,
        z1: gTop - 0.12,
        depth: WAREHOUSE_RECESS_M.groundPortal,
        isGround: true,
        backHex: '#202428',
        kind: 'ground-portal',
      });
    }

    for (let k = 0; k < totalRows; k++) {
      const isGround = k === 0 && p.groundLevel;
      const baseZ = isGround ? p.base : groundTop + (k - (p.groundLevel ? 1 : 0)) * p.storeyM;
      const sh = isGround ? p.groundM : p.storeyM;
      const z0 = baseZ + (isGround ? 0.06 : 0.14);
      const z1 = Math.min(p.top - 0.14, isGround ? groundTop - 0.10 : baseZ + sh * 0.85);
      if (z1 - z0 < 0.80) continue;

      if (wb.continuousShaft) {
        if (!isGround) {
          const sHw = hw * 0.92;
          push({
            a0: cx - sHw,
            a1: cx + sHw,
            z0: z0 + 0.04,
            z1: z1 - 0.04,
            depth: WAREHOUSE_RECESS_M.loadingDoor,
            isGround: false,
            backHex: WAREHOUSE_GLASS_HEX,
            kind: 'loading-shaft',
          });
        }
      } else {
        const isPaintedGround = isGround && !!wb.groundDoorHex;
        const isPaleGround = isPaintedGround && /^#[d-f]/i.test(wb.groundDoorHex!);
        const backHex = isPaintedGround && !isPaleGround ? wb.groundDoorHex! : WAREHOUSE_GLASS_HEX;
        push({
          a0: fx0,
          a1: fx1,
          z0: isGround ? p.base : z0,
          z1,
          depth: isGround ? WAREHOUSE_RECESS_M.groundDoor : WAREHOUSE_RECESS_M.loadingDoor,
          isGround,
          backHex,
          kind: 'loading-arch',
        });
      }

      if (sideCount > 0) {
        const hasShuttersAny = !!wb.shutterHex && (!wb.shutterStoreys || wb.shutterStoreys.some(idx => idx > 0));
        const leftA = wb.x0 + 0.22;
        const leftB = hasShuttersAny
          ? Math.max(leftA + 0.72, fx0 - 0.05 - sw * 0.88)
          : (wb.continuousShaft && isGround ? fx0 - 0.75 : fx0 - 0.16);
        const rightB = wb.x1 - 0.22;
        const rightA = hasShuttersAny
          ? Math.min(rightB - 0.72, fx1 + 0.05 + sw * 0.88)
          : (wb.continuousShaft && isGround ? fx1 + 0.75 : fx1 + 0.16);
        const tallGround = isGround && wb.continuousShaft;
        const wz0 = isGround ? p.base + sh * (tallGround ? 0.10 : 0.24) : baseZ + sh * (wb.sideShape === 'square' ? 0.24 : 0.30);
        const wz1 = Math.min(p.top - 0.20, isGround ? groundTop - 0.10 : baseZ + sh * (wb.sideShape === 'square' ? 0.80 : 0.76));
        for (const [isRight, za, zb] of [[false, leftA, leftB], [true, rightA, rightB]] as const) {
          const spanW = zb - za;
          if (spanW < 0.50) continue;
          const cellW = spanW / sideCount;
          const whw = Math.max(
            0.24,
            Math.min(
              wb.sideShape === 'square' ? 0.48 : (wb.continuousShaft ? 0.34 : 0.42),
              cellW * (wb.sideShape === 'square' ? 0.38 : 0.30),
            ),
          );
          for (let j = 0; j < sideCount; j++) {
            const wx = za + (j + 0.5) * cellW;
            const sideDoor = isGround && isRight && j === sideCount - 1 && sideCount === 1;
            const oz0 = sideDoor ? p.base : wz0;
            const oz1 = sideDoor ? Math.min(p.top - 0.20, groundTop - 0.10) : wz1;
            if (oz1 - oz0 < 0.45) continue;
            const isPaleSideDoor = !!(sideDoor && wb.groundDoorHex && /^#[d-f]/i.test(wb.groundDoorHex));
            const backHex = sideDoor && wb.groundDoorHex && !isPaleSideDoor ? wb.groundDoorHex : WAREHOUSE_GLASS_HEX;
            push({
              a0: wx - whw,
              a1: wx + whw,
              z0: oz0,
              z1: oz1,
              depth: sideDoor ? WAREHOUSE_RECESS_M.groundDoor : WAREHOUSE_RECESS_M.window,
              isGround,
              backHex,
              kind: sideDoor ? 'side-door' : wb.sideShape === 'square' ? 'side-square' : 'side-arch',
            });
          }
        }
      }
    }
  }

  return out;
}
