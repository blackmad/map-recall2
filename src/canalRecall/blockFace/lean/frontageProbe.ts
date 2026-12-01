/**
 * Frontage probe (integrator 2026-12-02): before any model call, the face is compiled once with a plain design per plot
 * (three storeys, two axes, a cornice) so a surveyed frontage the kit cannot build is found at 0 tokens. Round 2 of the
 * face restage spent ~415k tokens authoring helmers-14-26, toussaint-53-71 and eeghen-59-67 before the compile refused
 * their frontage ("Grouped frontage is not a straight surveyed wall", canalhouseRecipes.ts): the refusal depends on the
 * surveyed footprint and the frontage chain, never on the design. Such a face is held `held:frontage`.
 *
 * Pure parts: the plain intent and the classification of a compile error. The compile is run-face.ts's.
 */
import type {BlockFaceIntent} from '../intent.ts';
import type {FaceFacts} from './facts.ts';

/** Compile refusals of the surveyed frontage itself (canalhouseRecipes.ts, buildingRecipe/fit.ts). */
export const FRONTAGE_REFUSALS = [
  /Grouped frontage is not a straight surveyed wall/,
  /Unsupported principal facade (inset|outset)/,
  /Unsupported facade-plane approximation/,
  /frontage endpoints are not footprint vertices/,
  /Elevation edge absent from surveyed footprint/,
] as const;

/** The refusal as a hold reason, or null when the error is not about the frontage (the probe then does not hold). */
export function frontageRefusal(error: string): string | null {
  if (!FRONTAGE_REFUSALS.some(r => r.test(error))) return null;
  const pand = /(\d{16})/.exec(error)?.[1];
  return `the kit refuses the surveyed frontage${pand ? ` of ${pand.slice(-6)}` : ''} with any design: ${error.split('\n')[0].slice(0, 200)}`;
}

/** Ground uses the validator lets stand without a shop or ground front. */
const PLAIN_USES = new Set(['residential', 'office', 'vacant']);

/** A plain block-face intent over the face's plots: one own design each, no measurements, nothing the author would say. */
export function probeIntent(ff: FaceFacts): BlockFaceIntent {
  const rhythm = {bays: '2 axes (probe)', windowsPerStorey: '2', symmetry: 'probe', groundFloor: 'probe', signage: 'none', roofline: 'cornice', citation: 'frontage probe (frontageProbe.ts), no reading'};
  return {
    schemaVersion: 1, kind: 'block-face', id: ff.face, street: ff.street,
    sources: [{id: 'probe', kind: 'street-panorama', capturedAt: ff.stripDate, image: ff.strip.image, license: 'Gemeente Amsterdam panorama, CC BY 4.0'}],
    authoring: {author: 'frontage probe', passes: 0, note: 'frontageProbe.ts: plain design per plot, compiled before any model call'},
    houses: ff.plots.map(p => ({
      pandId: p.pandId, slug: p.slug, address: p.address,
      design: {
        fronts: [{id: 'front0', street: ff.street, gable: 'cornice', cornice: 'simple', windows: 'casement-toplight', bays: 2, storeys: 3, doorBay: 0, basement: 'none', hoist: false, partyClip: true,
          ...(PLAIN_USES.has(p.ground.use) ? {} : {groundFront: {kind: 'wall', bays: ['door', 'window']}})}],
        roof: {material: 'slate', source: 'front'},
        palette: {brick: '#7a4a3a', frame: 'white', door: '#2a2a28', stone: '#d8d2c4', cornice: '#d8d2c4', wallMaterial: 'brick'},
      },
      groundFloor: {...p.ground, photoDate: ff.stripDate},
      rhythm,
    })),
    continuity: {streetLevel: 'shared', corniceGroups: [], identical: [], partyClip: true},
  } as unknown as BlockFaceIntent;
}
