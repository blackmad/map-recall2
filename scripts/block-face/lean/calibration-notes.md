- **Reference.** Opus was not the best on any model stage, so the pick rule compares against the best observed score
  (tolerance 0.05; 0 for the judge) and takes the cheapest price tier inside it. Sonnet is the pick for partition,
  author and judge. In raw tokens through `claude -p` haiku is not cheaper: it takes more tool turns (judge 19.8k a call
  against sonnet 15.5k, author 63k a design against 59k).
- **Qwen (Ollama) not scored.** Machine load stayed 11–35 for the whole session (the rule is under 8), so no local
  candidate ran.
- **Judge prompt.** v1 had no scope rule and held liked faces on one-element misses (a shop door, a chimney). v2 added
  the `balconies` tag and the scope rule "one element of one storey does not hold". v3 counts balconies only when
  stacked over three or more storeys. Every row above is v3.
- **nassau-145-152 (expected pass) is held by every model, rightly.** The lane render draws plot 4's tall bell/mansard
  front, which rises above the cornice, as a roof with one dormer (`artifacts/lean-faces/calibration/judge/nassau-145-152/judge-plots-4-6.jpg`).
  The bar "must pass nassau" was set on the lane render, and that render has this miss. Separately, `review.ts`
  drew trimmed faces shifted: the strip frame includes a pand the face dropped (116526), and the chunk is framed on its
  members. That is fixed in this lane, and the first judge run on nassau, made on the shifted sheet, was discarded.
- **schuyt-18-34.** Sonnet passes. Opus holds plot 1, the corner block whose separate fronts and two-storey white bay
  are drawn as two brick fronts. That is a real miss the lane accepted.
- **ruysch-307-393-r1.** Structurally the auto-placed pair is close. It holds on `balconies`: projecting iron stacks
  over three storeys are drawn flush. Its real fault is the grey palette from another street, which a structure judge
  does not see by design; the self-check's colour number does.
- **Author.** Haiku completes 0 of 3 faces, because validator refusals survive its repair; it is out. Sonnet and Opus
  score alike on the designs they complete (quality 0.847 against 0.850), but sonnet completes 3 of 4 faces and Opus 2.
  Refusals left after the one repair are settled in code (`settleRefusals`): the refused optional field is dropped, or a
  missing cornice or roof covering takes the plain value. Each settlement is a schema limit ("read, not drawn").
  One refusal is not settled: a non-residential ground with no shopfront after a bad `groundFront` is dropped
  (kinker-49-63, kinker-56-84). Adding a plain shopfront would be dice.
- **Faces left out.** luthuli-21-41-r1 is out of the author table: its lane intent no longer compiles at this
  checkout after a re-intake rewrote its 3DBAG records ("Grouped frontage is not a straight surveyed wall").
  evertsen-145-155 was dropped for budget.
- **Partition.** Code is split-heavy with high precision. Lanes group plots into coarse types, and a pand of several
  modules (kinker-56-84) defeats the plot-level body feature. The one regroup call helps most on kinker-31-49 (sonnet
  0.82 against code 0.67).
- **Where the tokens go.** `claude -p` has about 5k of fixed overhead a call, and every image read is a tool turn that
  re-reads the cache (cacheRead counts). Author: about 37k for the first call plus 11–20k for the repair. Judge: 15–20k.
  Partition regroup: about 12k.
- **Kit digest bug.** `palette.cornice` is listed as an enum (none|simple|...), and models copy it into a colour slot.
  `cleanPalette` drops it.

## End to end (sonnet for partition, author and judge)

| Face | Designs | Status | Tokens (author / repair / judge) | Instancing |
|---|---|---|---|---|
| ruysch-307-393 (11 plots) | 1 shared type, crown variants dormer / ornament dormer / neck / bell, door side per plot | held:judge (all plots: balconies; 3, 6, 9 gable/roofline; 6, 9 ground floor) | 77k (42k / 14k / 21k); one earlier attempt stopped `held:author-invalid` on a crown variant without a cornice (fixed: `completeCrowns`) | 4 groups ([1,5] [2,4] [3,9] [8,10]), 36 % saved |
| nassau-145-152 (6 plots) | 4 (1 / 2+6 / 3+5 / 4) | held:judge (plot 1 step gable drawn as a block, plot 4 bell/mansard drawn as a box) | attempt 1 stopped at the cap: 172k (4 author calls of ~34k, repairs 38k); attempt 2 (own cap account, cached authoring) 32k | 1 group ([3,5]), 17 % saved |

Ruysch: the code partition finds one body design (correct: one architect, 1900, eaves within 17 cm); the author
names its crown variants per plot. Storeys, axes, wall colour and the cornice line read right. Misses:
projecting balconies drawn flush, a kit gap (no stone-console iron balcony; `rail` is only for timber-bracketed);
the small curved dormer gables of plots 3 and 9 drawn as tall necks; plot 6's broad gable too narrow; the frieze too
bright; 3DBAG rear volumes above the roof on plots 4 and 7; the plot 6 and 9 shopfronts missing. Nassau: plots 2, 3, 5
and 6 align with the photo; plot 1's measured eaves were refused under the 3DBAG shell, so it stands 0.9 m tall.
