/**
 * Lean face pipeline, stage 6 (judge): a fresh-context model call on per-plot zoom crops (photo beside the orthographic
 * render of the same span) that passes or holds the face on STRUCTURE only, with closed tags. Colour is not judged here:
 * the sheet does not show the game's exposure lift (design correction 3); colour is the self-check's number.
 * Pure: schema, prompt and the verdict rule. The call and the crops are scripts/block-face/lean/judge.ts.
 */

export const JUDGE_TAGS = ['roofline', 'gable', 'cornice', 'white-detail', 'window-rows', 'window-count', 'house-count', 'identical-plots-differ', 'ground-floor', 'balconies', 'not-drawn', 'wall-colour'] as const;
export type JudgeTag = typeof JUDGE_TAGS[number];

/**
 * Round 6: the judge also states, per plot, what it counted and named, and code holds on a disagreement (the model's own
 * pass/hold passed nassau-145-152 with a window row missing under an oversized cornice, its charcoal fronts drawn olive
 * and its white lintels and bands drawn tan; David's planner would not have passed it). Colour is named as a FAMILY a
 * person would say, never as brightness: the ortho render is flat-lit and the game lifts exposure.
 */
export const JUDGE_WALLS = ['black-charcoal', 'red-orange-brick', 'red-brown-brick', 'brown-brick', 'yellow-buff-brick', 'olive-khaki', 'white-cream', 'grey', 'other-paint'] as const;
export type JudgeWall = typeof JUDGE_WALLS[number];
export const JUDGE_WHITES = ['white', 'tan-or-grey', 'absent', 'none-in-photo'] as const;
/** Wall names a person would accept for each other (one brick seen in other light); every other pair holds. */
export const WALL_NEIGHBOURS: [JudgeWall, JudgeWall][] = [['red-orange-brick', 'red-brown-brick'], ['red-brown-brick', 'brown-brick'], ['black-charcoal', 'grey'], ['yellow-buff-brick', 'white-cream']];
export const wallsAgree = (a: JudgeWall, b: JudgeWall) => a === b || WALL_NEIGHBOURS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export interface JudgePlotCounts {
  /** Window storeys above the ground floor, counted on the photo and on the model (dormers and gable windows not counted). */
  photoUpperRows: number; modelUpperRows: number;
  photoWall: JudgeWall; modelWall: JudgeWall;
  /** The model's white detail (window surrounds, lintel blocks, bands, cornice) against the photo's. */
  whiteDetail: typeof JUDGE_WHITES[number];
}

export interface JudgeAnswer {
  plots: ({n: number; verdict: 'pass' | 'hold'; tags: JudgeTag[]} & Partial<JudgePlotCounts>)[];
  identicalPlots: 'drawn-identical' | 'drawn-different' | 'none-identical';
  verdict: 'pass' | 'hold';
  note: string;
}

export const JUDGE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots', 'identicalPlots', 'verdict', 'note'],
  properties: {
    plots: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['n', 'photoUpperRows', 'modelUpperRows', 'photoWall', 'modelWall', 'whiteDetail', 'verdict', 'tags'], properties: {n: {type: 'integer'},
      photoUpperRows: {type: 'integer'}, modelUpperRows: {type: 'integer'}, photoWall: {type: 'string', enum: [...JUDGE_WALLS]}, modelWall: {type: 'string', enum: [...JUDGE_WALLS]}, whiteDetail: {type: 'string', enum: [...JUDGE_WHITES]},
      verdict: {type: 'string', enum: ['pass', 'hold']}, tags: {type: 'array', items: {type: 'string', enum: [...JUDGE_TAGS]}}}}},
    identicalPlots: {type: 'string', enum: ['drawn-identical', 'drawn-different', 'none-identical']},
    verdict: {type: 'string', enum: ['pass', 'hold']},
    note: {type: 'string'},
  },
} as const;

export const JUDGE_SYSTEM = `You review a 3D model of one side of an Amsterdam street against the rectified street photo it was made from, the way a person who knows the street would: would they recognise each house, and would they say it is the right colour?
Ignore entirely: brightness and exposure (the model is flat-lit and lighter or darker than the photo), texture, the flat grey-blue model background, sky, trees, cars, bicycles, people, signs and lettering, small ornament (carvings, finials, ironwork patterns), curtains, and small proportional differences (a window 20 cm off).
First, per plot, COUNT and NAME (these are checked by code, so be literal):
- photoUpperRows / modelUpperRows: the rows of windows ABOVE the ground floor, on the photo and on the model, up to the cornice (not dormers, not windows in a gable or roof). Count each row of the front, even one half hidden by a cornice or a band drawn over it.
- photoWall / modelWall: the colour family of the main wall as a person would name it, ignoring how light or dark the picture is: black-charcoal (black, anthracite, very dark grey paint), red-orange-brick, red-brown-brick, brown-brick, yellow-buff-brick, olive-khaki (a green-brown or khaki tone), white-cream, grey, other-paint. A black front drawn olive-khaki or brown is two different names.
- whiteDetail: the model's white detail (window surrounds, lintel or jack blocks, bands, white cornice) against the photo's: white (drawn white, as in the photo), tan-or-grey (the photo's white detail is drawn beige, tan, sand, khaki or grey, so it no longer reads as white paint), absent (the photo's white detail is not drawn), none-in-photo (the photo has no white detail that matters).
Then hold a plot for any miss a passer-by would notice:
- roofline: the top is a different form (a gable where the photo has a cornice and dormer, or the reverse; a flat top where the photo has a roof or dormers; a very different height of the top line);
- gable: the gable kind is wrong (step, neck, bell, spout, pointed) or missing;
- cornice: a strong cornice line in the photo is missing, one is drawn where the photo has none, or the drawn cornice or band is so tall that it covers the top row of windows;
- white-detail: white window surrounds, white bands or painted stucco that dominate the photo's front are absent or drawn tan, beige or grey, or the reverse;
- wall-colour: the wall's colour class differs: dark paint, brick (any brick tone), light paint, grey (a black or charcoal front drawn olive, khaki or brown; a white front drawn brick). One brick tone drawn as another is named in photoWall/modelWall but does not hold;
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
For every plot give photoUpperRows, modelUpperRows, photoWall, modelWall and whiteDetail, then pass or hold with the tags of its misses (empty when it passes). identicalPlots: if some plots are one design in the photo, are they drawn identical (drawn-identical) or visibly different (drawn-different); none-identical if no two plots share a design. verdict: hold if any plot holds, else pass. note: one sentence on the worst miss.`;
}

/** The face verdict: the model's plot verdicts decide (a hold anywhere holds the face); its own face verdict is a check. */
export function faceVerdict(a: JudgeAnswer): {verdict: 'pass' | 'hold'; tags: JudgeTag[]; holds: number[]} {
  const plots = codedPlots(a);
  const holds = plots.filter(p => p.verdict === 'hold').map(p => p.n);
  const tags = [...new Set(plots.flatMap(p => p.tags))];
  if (a.identicalPlots === 'drawn-different' && !tags.includes('identical-plots-differ')) tags.push('identical-plots-differ');
  const verdict = holds.length || a.identicalPlots === 'drawn-different' ? 'hold' : 'pass';
  return {verdict, tags, holds};
}

/**
 * Round 6: what the judge counted and named holds a plot in code, whatever its own verdict (codeTags).
 * Code is the authority on the counted and named tags (window-rows, wall-colour) when the counts are present: the model's
 * own tag is dropped when its counts agree, added when they differ. The plots with their code-settled tags and verdicts.
 */
export function codedPlots(a: JudgeAnswer): JudgeAnswer['plots'] {
  return a.plots.map(p => {
    if (!hasCounts(p)) return p;
    const code = codeTags(p), kept = p.tags.filter(t => !CODE_DECIDED.includes(t)), tags = [...new Set([...kept, ...code])];
    return {...p, tags, verdict: tags.length ? 'hold' as const : (p.verdict === 'hold' && p.tags.some(t => !CODE_DECIDED.includes(t)) ? 'hold' as const : 'pass' as const)};
  });
}

/** Tags code decides from the counts and names, whatever the model tagged. */
export const CODE_DECIDED: JudgeTag[] = ['window-rows', 'wall-colour'];
const hasCounts = (p: Partial<JudgePlotCounts>) => typeof p.photoUpperRows === 'number' && typeof p.modelUpperRows === 'number' && !!p.photoWall && !!p.modelWall;
/**
 * The wall CLASS a name falls in: dark paint, brick (any brick tone, olive-khaki included), light paint, grey or other
 * paint. A plot holds on wall-colour only across classes (a black front drawn olive or brown, a white front drawn brick):
 * a brick tone drawn as a neighbouring tone is reported in the names but does not hold, because the lane faces David
 * liked draw such tones (hooft-13-27 plots 6-7 red-brown drawn olive-brown, nassau-145-152 plot 5 red-orange drawn red-brown).
 */
export const wallClass = (w: JudgeWall) => w === 'black-charcoal' ? 'dark' : w === 'white-cream' ? 'light' : w === 'grey' || w === 'other-paint' ? w : 'brick';
/** The tags a plot's own counts and names imply (round 6); none when the answer predates them. */
export function codeTags(p: Partial<JudgePlotCounts>): JudgeTag[] {
  const out: JudgeTag[] = [];
  if (typeof p.photoUpperRows === 'number' && typeof p.modelUpperRows === 'number' && p.photoUpperRows !== p.modelUpperRows) out.push('window-rows');
  if (p.photoWall && p.modelWall && wallClass(p.photoWall) !== wallClass(p.modelWall) && !wallsAgree(p.photoWall, p.modelWall)) out.push('wall-colour');
  if (p.whiteDetail === 'tan-or-grey' || p.whiteDetail === 'absent') out.push('white-detail');
  return out;
}
