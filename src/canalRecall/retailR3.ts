// Lane retail-r3-20261129: round 3's switches, one per change, each judged on its own blind A/B (docs/reports/
// retail-r3-20261129.md). A leaf module (no imports) so retailTemplates.ts, retailIndependents.ts, retailFront.ts and
// threeBuildingFeatures.ts can all read it; engine/workerPool.ts forwards the page's query to the mesh workers.
//   ?salon3=0      (SALON3=0)      the beauty salon stays undrawn, as round 2 left it (held).
//   ?shopBoard=0   (SHOP_BOARD=0)  every independent's board in its template colour, not the pand's measured one.
//   ?tplBlade=0    (TPL_BLADE=0)   a template's blade (`look.blade`) rises to the cap + 0.4 m, as before.
//   ?hbMark=0      (HB_MARK=0)     Holland & Barrett's dark board lettered in the plain serif, as round 2.
//   ?bladeClear=0  (BLADE_CLEAR=0) a template's blade at its own front's end even where a span's word runs past it (note 6a5d75e4).
type Flag = { enabled(search?: string | null, env?: string | null): boolean; on(): boolean };
function flag(param: string, envName: string, global: string): Flag {
  const re = new RegExp(`[?&]${param}=([01])\\b`);
  let cached: boolean | undefined;
  const enabled = (search?: string | null, env?: string | null) => {
    const q = search ? re.exec(search)?.[1] : undefined;
    const v = q ?? (env === '0' || env === '1' ? env : undefined);
    return v === undefined ? true : v === '1';
  };
  return {
    enabled,
    on() {
      const g = globalThis as Record<string, unknown> & { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
      if (typeof g[global] === 'boolean') return g[global] as boolean;
      return (cached ??= enabled(g.location?.search ?? null, g.process?.env?.[envName] ?? null));
    },
  };
}
export const SALON3 = flag('salon3', 'SALON3', '__canalRecallSalon3');
export const SHOP_BOARD = flag('shopBoard', 'SHOP_BOARD', '__canalRecallShopBoard');
export const TPL_BLADE = flag('tplBlade', 'TPL_BLADE', '__canalRecallTplBlade');
export const HB_MARK = flag('hbMark', 'HB_MARK', '__canalRecallHbMark');
export const BLADE_CLEAR = flag('bladeClear', 'BLADE_CLEAR', '__canalRecallBladeClear');
