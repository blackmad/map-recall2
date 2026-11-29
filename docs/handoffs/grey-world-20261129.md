# Grey world at Brouwersgracht (2026-11-29): diagnosis

David, live build 5335bac (rideamsterdam.nl /ride, Chrome, dpr 2, governor at notch 4 / dpr 1 during the ride):
"a ton of the world is grey now?" Feedback note ee750a08 (Pastoorsbrug, chase zoom 1.17) and a06617a3
(Haarlemmerdijk).

## Verdict

**Not a regression from today.** At David's exact pose, every build back to 2026-11-22 renders the same
grey houses, pixel for pixel. Today's world recompiles (r25-d f638eebd92, r25-h 9452e774c3, r25-i
5335bac300) and today's runtime code did not change a wall colour there. The governor does not cause it
either: notch 0, 2, 3, 4 and `?frameBudget=0` all give the same frame, and `?tier=low` only drops shadows.

So nothing on main needs reverting and there is no recompile input missing. The grey is the look the
canal belt has had for a week or more. The afternoon brick screenshots (78cb35a notes cdf3ec11…5debbca6)
are all east of Centraal (4.90–4.93 E), not at Brouwersgracht, so they cannot show a before and after.

## Evidence

Captures are 1326×761 at dpr 2, settled (`ownGround.status()` ready, then 15 s), with the pose taken from
note ee750a08's context: `artifacts/grey-world/note-pose.mjs`, a copy of
`scripts/roof-glazing/user-pose.mjs` that reads `NOTE_JSON` and logs console errors. Image diffs come from
`artifacts/grey-world/cmp.mjs`: mean |ΔRGB| per pixel, plus the share of pixels with Δ>60.

| frame (artifacts/grey-world/) | what was served | vs HEAD |
|---|---|---|
| desktop-user-pose-note-head.jpg | origin/main 5335bac300 | — |
| …-note-oldbundles.jpg | HEAD data, 78cb35a bundles | 0.03 / 0.01 % |
| …-note-old-public.jpg | whole `public/` at 78cb35a (afternoon build) | 0.05 / 0.02 % |
| …-note-public-9a1354476b.jpg | whole `public/` at 2026-11-26 | 1.09 / 0.4 % |
| …-note-public-67f45ae24b.jpg | whole `public/` at 2026-11-22 | 2.72 / 1.3 % |
| …-note-n2/n3/n4.jpg | `?detailNotch=2/3/4` | ≤0.29 |
| …-note-low-n4.jpg | `?tier=low&detailNotch=4` (David's state) | 19.7: no shadows, same grey walls |
| desktop-user-pose-aerial-{fb0,n0,n2,n4,oldbundles,old-all}.jpg | aerial at zoom 0.16 over Pastoorsbrug | all within 4.1, old-all 0.58 |

The pages logged no console errors at HEAD; the only warning came from Firebase, which the harness does
not provide.

Cell data (`artifacts/grey-world/decode-cell.ts`, `decode-shell.ts`, `palette.ts`). Cell -1_1 holds
Pastoorsbrug:

- Every colour key (sideColour, groundColour, roofColour, kitWallHex, facadeMappedColour,
  registerFinish, the `*StyleSource` keys) has identical counts at a2902a9806^ (before today's first
  recompile) and at HEAD (`cell-1_1-*.txt`).
- The SHEL tints are 54.7 % → 57.7 % greyish vertices. The extra are storefront geometry (layers 194/250);
  no wall tint changed. The far prisms are 1311 both times, 574 of them with a grey wall both times.
- Low-saturation walls in the cell: 461/1449 on 11-22 and 464/1449 at HEAD (32 %). 1433 of the 1449 walls
  carry `wallAppearanceStyleSource = citywide-identity-palette-v3-not-measured`.
- `explorer-recipe-pands/*.json` and `explorer-looks.json` change only `generatedAt` in the three
  recompiles. Those files list landmark models only; there is no Brouwersgracht pand in them.

## Why it reads grey (standing look, not today's)

Pastoorsbrug's ordinary houses carry no measured wall colour. They draw the citywide identity palette
(`citywide-identity-palette-v3-not-measured`), and a third of its entries are low-saturation: #cdc3ae
plaster ×260, #7f898f modern grey ×110, #c0bdb6 ×75, #b59c77 ×89. Grey slate roofs make up roughly two
thirds of the roof slots. In the shade of the sun pass, plaster #cdc3ae and the grey family read as grey.
Even the brown entries (#5c4038, #745548) mostly look slate-grey from 70 m up. The white kit window frames
then give the "grey walls, white windows" look.

If David wants the belt browner, this is a look or palette decision for the facade owner (Fable, per
the 11-29 ruling), not a bug fix. The options:

1. Re-weight the canal palette (`src/canalRecall/look/palette.ts`, the `canal` list of
   `priorBrickRed/Brown/Dark/Plaster`) and the citywide identity prior toward brick for pre-1900 panden.
2. Measure the belt walls (the D1 / design-unit lanes) so they stop using the prior.

Both need a world recompile by the integrator. I made no code change and no commit on
`lane/grey-world-20261129`.

## Open: if David is certain it changed today

The deploy note carries `feedbackBuild.workspaceDirty: true` with builtAt 21:02, ahead of the 5335bac
commit. Check whether the hosted `?v=` set matches 5335bac's bundles before assuming main is the build he
saw. `?houseSpecs=0` (`…-note-nospecs.jpg`) is also identical (0.01), so the house line is not the grey either.
