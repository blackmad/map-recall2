# Lane: are the painted and rendered shares real? (audit for Lane A)

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/wall-audit-20261211`, branch
  `lane/wall-audit-20261211`, port 4734. Model: Sonnet.
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`.
- Your files: a new report `docs/reports/wall-family-audit-20261211.md`, and at most one sampling script
  under `scripts/look/`. No change to how anything is drawn.

## Why

The default wall palette (`src/canalRecall/look/wall-families.json`, written by
`scripts/look/wall-family-survey.ts`) gives, for the 19th-century ring built 1900–1944: red brick 30 %,
brown brick 32.9 %, dark brick 9 %, buff 3.8 %, light paint 0.8 %, **grey render 17.9 %**, **dark paint
5.8 %**. Before 1900: dark paint 10.2 %, grey render 10.8 %. Those shares put a charcoal or grey front on
roughly one house in four, which is what David sees and objects to. A known confusion: shaded or overcast
brown brick reads as grey render (`look/measuredWalls.ts`, the `brick-dull` note).

Lane A will draw paint and render only where a house has its own reading. This audit says whether that
loses something real.

## Steps

1. **Learn the survey.** Read `scripts/look/wall-family-survey.ts` and the JSON: how a crop becomes a
   family, where the per-pand readings and their crops are kept (caches, the source-data archive), and
   how many pands were read per stratum. Report that in five lines.
2. **Sample**, with a fixed seed, from pands the survey called: grey render (30 from ring19 before 1900,
   30 from ring19 1900–1944), dark paint (20), light paint (20), and as a control red or brown brick
   (20). If the survey kept only the shares and the 869 measured pands, sample from those 869 and say so.
3. **Look at each front yourself.** Get the front crop (the survey's own crop if cached; otherwise the
   existing crop tooling over the city panorama API; leaf-off captures where there is a choice). Open
   each image and record what the wall is: red brick, brown brick, dark brick, buff brick, painted light,
   painted dark, render or stucco, stone, or cannot tell (tree, scaffolding, wrong building). Note when
   the front is in shade or the capture is overcast, and when only the ground floor is painted or
   rendered over brick above.
4. **For every front that really is painted or rendered,** look at its two neighbours: is it one house
   in a brick run, or part of a run built that way?

## Report (`docs/reports/wall-family-audit-20261211.md`)

- A table: survey family × what you saw, with counts; precision per survey family.
- A corrected share estimate for the two ring strata, with the sample size beside it.
- Of the real painted or rendered fronts: how many are single exceptions, how many are whole runs.
- Ten example crops by path (three correct, seven wrong if there are that many), each with one line.
  Images go to `_pruned-sheets/depth-20261211/wall-audit/`, not into the repository.
- One paragraph: does "paint and render only with a measurement" lose anything a rider would miss?
  State what you could not check.

Do not call any paid API. You read the crops yourself.
