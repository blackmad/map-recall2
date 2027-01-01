// The hand-built models that stood in the ground on their anchor's base (scripts/own-ground/stage-model-bases.ts, feedback
// e383d4e5 Hoofdweg): their lift over it, and for a row of houses the slope of its street (metres up per metre east and north).
// The models, the shop fronts inside them and the Node renderer read it here, so they move together.
import TABLE from './modelBases.json' with { type: 'json' };

/** `foot`: how far the walls run on into the ground, metres, where the usual foot (landmarks/modelFoot.ts) would end over a lower yard. */
export interface ModelBase { lift: number; gx: number; gy: number; foot?: number }
const BASES = TABLE as unknown as Record<string, ModelBase>;
/** A model's correction; undefined: it stands on its anchor's base as it is. */
export const modelBaseOf = (id: string | undefined): ModelBase | undefined => (id ? BASES[id] : undefined);
/** The correction's height over the anchor's base, `dx` metres east and `dy` north of the anchor. */
export const modelRise = (b: ModelBase | undefined, dx = 0, dy = 0): number => (b ? b.lift + b.gx * dx + b.gy * dy : 0);
