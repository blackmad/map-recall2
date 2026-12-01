/**
 * Entablature (`entablature`, Helmersbuurt 1893-1900 rows: Eerste Helmersstraat 116-122 and 42-56; issue #81): the
 * deep white band that crowns a late-19th-c. brick front, measured as one `rise` instead of a cornice style's fixed
 * 0.35-1.6 m. From the top: a projecting `cap` (moulded underside), a `frieze` (a flush white band, `trim`, or open
 * brick between consoles, `wall`), an `architrave` fillet at its foot, and `consoles`: console brackets hanging from
 * the cap through the frieze, evenly from end to end. Drawn through the recipe cornice's `layers` and `console`
 * accents (canalhouseRecipes.ts); the band replaces the style's cornice height in the storey layout. Absent = the
 * style's cornice, byte-identical.
 *
 * Measured on the 2023-01-12 strips at 40 px/m: Eerste 120 white band 11.4-12.6 m (1.2 m), cap about 0.35 m; Eerste
 * 54-56 a 0.3 m cap over a brick frieze with white consoles at the piers, about 1.1 m in all.
 */
import type {FrontIntent} from './intent.ts';

/** maxHeightM 3.0 (was 2.4): the Louis XIV attic of Keizersgracht 244-246 stands 2.8 m, 14.2-17.0 m (lane belt-gg-west 2026-11-10).
 * maxCapM 1.0 (was 0.7): the cream crowning band of Van Lennepkade 19-43 reads about 0.9 m as one projecting cap (face-r4 2026-12-02). */
export const ENTABLATURE = {
  minHeightM: 0.4, maxHeightM: 3.0, minCapM: 0.15, maxCapM: 1.0, capDepthM: 0.4, maxCapDepthM: 0.8,
  friezeDepthM: 0.04, architraveDepthM: 0.08, maxArchitraveM: 0.4, consoleWidthM: 0.18, consoleInsetM: 0.08, maxConsoles: 24, maxDentils: 60, dentilInsetM: 0.7,
} as const;

export type EntablatureIntent = NonNullable<FrontIntent['entablature']>;
type Cornice = {bottomM: number; heightM: number; depthM: number; brackets: number;
  layers: {bottomM: number; heightM: number; depthM: number; underside?: {riseM: number; insetM: number}}[];
  accents?: {id: string; kind: 'slab'; leftM: number; bottomM: number; widthM: number; heightM: number; depthM: number; surface: 'stone'; profile?: 'console'}[]};

const r = (v: number) => Math.round(v * 1000) / 1000;

export function entablatureProblems(f: FrontIntent, at: string): string[] {
  const e = f.entablature as Record<string, unknown> | undefined, p: string[] = [];
  const keys = ['rise', 'cap', 'capDepth', 'frieze', 'architrave', 'consoles', 'dentils'];
  if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).some(k => !keys.includes(k))) return [`${at}.entablature: {rise, cap, frieze, capDepth?, architrave?, consoles?}`];
  const num = (k: string, lo: number, hi: number, optional = false) => {
    if (optional && e[k] === undefined) return;
    if (!(typeof e[k] === 'number' && (e[k] as number) >= lo && (e[k] as number) <= hi)) p.push(`${at}.entablature.${k}: ${lo}..${hi}`);
  };
  num('rise', ENTABLATURE.minHeightM, ENTABLATURE.maxHeightM);
  num('cap', ENTABLATURE.minCapM, ENTABLATURE.maxCapM);
  num('capDepth', 0.1, ENTABLATURE.maxCapDepthM, true);
  num('architrave', 0, ENTABLATURE.maxArchitraveM, true);
  if (e.consoles !== undefined && !(Number.isInteger(e.consoles) && (e.consoles as number) >= 2 && (e.consoles as number) <= ENTABLATURE.maxConsoles)) p.push(`${at}.entablature.consoles: an integer 2..${ENTABLATURE.maxConsoles}`);
  if (e.dentils !== undefined) {
    const d = e.dentils as Record<string, unknown>;
    const ok = d && typeof d === 'object' && Object.keys(d).every(k => ['pitch', 'block', 'rise'].includes(k)) && typeof d.pitch === 'number' && typeof d.block === 'number' && typeof d.rise === 'number'
      && d.pitch >= 0.15 && d.pitch <= 1 && d.block >= 0.05 && d.block < d.pitch && d.rise >= 0.05 && d.rise <= 0.6;
    if (!ok) p.push(`${at}.entablature.dentils: {pitch 0.15..1, block 0.05..pitch, rise 0.05..0.6} m`);
    else if (typeof e.rise === 'number' && typeof e.cap === 'number' && e.cap + (d.rise as number) > e.rise - 0.05) p.push(`${at}.entablature.dentils: no room under the cap`);
  }
  if (e.frieze !== 'trim' && e.frieze !== 'wall') p.push(`${at}.entablature.frieze: "trim" (a white band) or "wall" (brick between consoles)`);
  if (typeof e.rise === 'number' && typeof e.cap === 'number' && e.cap + ((e.architrave as number | undefined) ?? 0) > e.rise - 0.1) p.push(`${at}.entablature: cap + architrave leave no frieze under ${e.rise} m`);
  if (f.cornice === undefined || f.cornice === 'none') p.push(`${at}.entablature: needs a cornice (it replaces the style's band)`);
  if (f.parapet) p.push(`${at}.entablature: a parapet front has no cornice band`);
  return p;
}

/**
 * The heavy console entablature (`cornice: heavy` with an `entablature` that names `consoles`; lennepkade-1-17, 2026-12-01),
 * ported from the landmark builders' console cornices (herengracht-475-builder.ts: a 0.42 m console plate standing on
 * the architrave through the frieze, a console block 0.5 x 0.35 m and 0.3 m deep under a corona projecting 0.62 m).
 * Per console: a scrolled block hanging from the cap (`blockM` of the frieze, at most `maxBlockM` tall, `consoleM` wide,
 * `blockDepthK` of the corona deep) and a flat plate (`plateM` wide, `plateDepthM` proud) from the frieze foot to the
 * block; the corona projects at least `capDepthM`. Any other cornice style keeps the plain entablature, byte-identical.
 */
export const HEAVY_ENTABLATURE = {capDepthM: 0.6, consoleM: 0.32, blockK: 0.55, maxBlockM: 0.5, blockDepthK: 0.8, plateM: 0.22, plateDepthM: 0.1} as const;

/** The recipe cornice of a front with an entablature, its top at `eaves` across `width` metres (`heavy`: HEAVY_ENTABLATURE). */
export function entablatureCornice(e: EntablatureIntent, eaves: number, width: number, heavyStyle = false): Cornice {
  // Only an entablature that names its consoles turns heavy: dapper-1882 and helmers-1889 state `cornice: heavy` over a
  // console-less entablature and stay byte-identical.
  const heavy = heavyStyle && (e.consoles ?? 0) >= 2;
  const capDepth = heavy ? Math.max(e.capDepth ?? ENTABLATURE.capDepthM, HEAVY_ENTABLATURE.capDepthM) : e.capDepth ?? ENTABLATURE.capDepthM, arch = e.architrave ?? 0, bottom = r(eaves - e.rise);
  const friezeBottom = r(bottom + arch), friezeH = r(eaves - e.cap - friezeBottom);
  const layers: Cornice['layers'] = [{bottomM: r(eaves - e.cap), heightM: e.cap, depthM: capDepth, underside: {riseM: r(e.cap * 0.4), insetM: r(capDepth * 0.5)}}];
  if (e.frieze === 'trim') layers.push({bottomM: friezeBottom, heightM: friezeH, depthM: ENTABLATURE.friezeDepthM});
  if (arch > 0) layers.push({bottomM: bottom, heightM: arch, depthM: ENTABLATURE.architraveDepthM});
  const cornice: Cornice = {bottomM: bottom, heightM: e.rise, depthM: capDepth, brackets: 0, layers};
  const n = e.consoles ?? 0, w = ENTABLATURE.consoleWidthM, span = width - 2 * ENTABLATURE.consoleInsetM - w;
  if (heavy && n >= 2) {
    const H = HEAVY_ENTABLATURE, cw = H.consoleM, cspan = width - 2 * ENTABLATURE.consoleInsetM - cw;
    const blockH = r(Math.min(H.maxBlockM, friezeH * H.blockK)), blockBottom = r(eaves - e.cap - blockH);
    if (cspan > 0) cornice.accents = Array.from({length: n}, (_, k) => {
      const left = ENTABLATURE.consoleInsetM + cspan * k / (n - 1);
      return [{id: `entablature-console-${k}`, kind: 'slab' as const, leftM: r(left), bottomM: blockBottom, widthM: cw, heightM: blockH, depthM: r(capDepth * H.blockDepthK), surface: 'stone' as const, profile: 'console' as const},
        ...(blockBottom - friezeBottom > 0.05 ? [{id: `entablature-plate-${k}`, kind: 'slab' as const, leftM: r(left + (cw - H.plateM) / 2), bottomM: friezeBottom, widthM: H.plateM, heightM: r(blockBottom - friezeBottom), depthM: H.plateDepthM, surface: 'stone' as const}] : [])];
    }).flat();
  } else if (n >= 2 && span > 0) cornice.accents = Array.from({length: n}, (_, k) => ({id: `entablature-console-${k}`, kind: 'slab' as const,
    leftM: r(ENTABLATURE.consoleInsetM + span * k / (n - 1)), bottomM: friezeBottom, widthM: w, heightM: friezeH,
    depthM: r(capDepth * 0.8), surface: 'stone' as const, profile: 'console' as const}));
  // `dentils` (Keizersgracht 616A, 610: the modillion row under the cap): small blocks at `pitch` hanging from the cap.
  const dn = e.dentils;
  if (dn) {
    // Kept 0.35 m off the party walls: an end block over the trimmed party line reads past the wall silhouette (glb audit, Keizersgracht 616A).
    const count = Math.min(ENTABLATURE.maxDentils, Math.floor((width - 2 * ENTABLATURE.dentilInsetM - dn.block) / dn.pitch) + 1);
    const first = (width - (count - 1) * dn.pitch - dn.block) / 2;
    cornice.accents = [...(cornice.accents ?? []), ...Array.from({length: count}, (_, k) => ({id: `entablature-dentil-${k}`, kind: 'slab' as const,
      leftM: r(first + k * dn.pitch), bottomM: r(eaves - e.cap - dn.rise), widthM: dn.block, heightM: dn.rise, depthM: r(capDepth * 0.7), surface: 'stone' as const}))];
  }
  return cornice;
}
