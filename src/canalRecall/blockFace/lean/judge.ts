/**
 * Lean face pipeline, stage 6 (judge): a fresh-context model call on per-plot zoom crops (photo beside the orthographic
 * render of the same span) that passes or holds the face on STRUCTURE only, with closed tags. Colour is not judged here:
 * the sheet does not show the game's exposure lift (design correction 3); colour is the self-check's number.
 * Pure: schema, prompt and the verdict rule. The call and the crops are scripts/block-face/lean/judge.ts.
 */

export const JUDGE_TAGS = ['roofline', 'gable', 'cornice', 'white-detail', 'window-rows', 'window-count', 'house-count', 'identical-plots-differ', 'ground-floor', 'balconies', 'not-drawn'] as const;
export type JudgeTag = typeof JUDGE_TAGS[number];

export interface JudgeAnswer {
  plots: {n: number; verdict: 'pass' | 'hold'; tags: JudgeTag[]}[];
  identicalPlots: 'drawn-identical' | 'drawn-different' | 'none-identical';
  verdict: 'pass' | 'hold';
  note: string;
}

export const JUDGE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots', 'identicalPlots', 'verdict', 'note'],
  properties: {
    plots: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['n', 'verdict', 'tags'], properties: {n: {type: 'integer'}, verdict: {type: 'string', enum: ['pass', 'hold']}, tags: {type: 'array', items: {type: 'string', enum: [...JUDGE_TAGS]}}}}},
    identicalPlots: {type: 'string', enum: ['drawn-identical', 'drawn-different', 'none-identical']},
    verdict: {type: 'string', enum: ['pass', 'hold']},
    note: {type: 'string'},
  },
} as const;

export const JUDGE_SYSTEM = `You review a 3D model of one side of an Amsterdam street against the rectified street photo it was made from. You judge STRUCTURE only, the way a person who knows the street would: would they recognise each house?
Ignore entirely: colour, brightness, texture, the flat grey-blue model background, sky, trees, cars, bicycles, people, signs and lettering, small ornament (carvings, finials, ironwork patterns), curtains, and small proportional differences (a window 20 cm off).
Hold a plot only for a structural miss a passer-by would notice:
- roofline: the top is a different form (a gable where the photo has a cornice and dormer, or the reverse; a flat top where the photo has a roof or dormers; a very different height of the top line);
- gable: the gable kind is wrong (step, neck, bell, spout, pointed) or missing;
- cornice: a strong cornice line in the photo is missing, or one is drawn where the photo has none;
- white-detail: white window surrounds, white bands or painted stucco that dominate the photo's front are absent, or the reverse;
- window-rows: a different number of window storeys;
- window-count: a different number of windows per storey on most storeys;
- house-count: the photo shows a different number of house fronts in the plot than are drawn;
- ground-floor: a shop front drawn as a house door or the reverse;
- balconies: projecting balconies stacked over three or more storeys are missing or drawn flush (a railing on the wall), or drawn where the photo has none;
- identical-plots-differ: neighbouring plots that are clearly one design in the photo are drawn as visibly different designs;
- not-drawn: the plot's model side is empty (background only) or shows only part of the house: a house that is not drawn always holds, however simple the rest of the face is.
Scope: a miss confined to one element of one storey (one door, one shop entrance, one bay window, one chimney, one dormer's shape) is worth a word in the note but does not hold the plot, unless it changes the outline of the top. A miss that repeats over the storeys, or changes the outline, holds.
Pass a plot when none of these holds; a model is simpler than the photo, and that alone is not a miss. Answer only with JSON matching the schema.`;

export function judgePrompt(a: {street: string; plots: number; images: string[]}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
For every plot give pass or hold with the tags of its misses (empty when it passes). identicalPlots: if some plots are one design in the photo, are they drawn identical (drawn-identical) or visibly different (drawn-different); none-identical if no two plots share a design. verdict: hold if any plot holds, else pass. note: one sentence on the worst miss.`;
}

/** The face verdict: the model's plot verdicts decide (a hold anywhere holds the face); its own face verdict is a check. */
export function faceVerdict(a: JudgeAnswer): {verdict: 'pass' | 'hold'; tags: JudgeTag[]; holds: number[]} {
  const holds = a.plots.filter(p => p.verdict === 'hold').map(p => p.n);
  const tags = [...new Set(a.plots.flatMap(p => p.tags))];
  if (a.identicalPlots === 'drawn-different' && !tags.includes('identical-plots-differ')) tags.push('identical-plots-differ');
  const verdict = holds.length || a.identicalPlots === 'drawn-different' ? 'hold' : 'pass';
  return {verdict, tags, holds};
}
