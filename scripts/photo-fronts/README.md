# Photo fronts

Streets where every house differs (Museumkwartier, Willemspark) have no row template. Each house front there is read from its
own street photo and drawn with the parts the row fronts already have. Module: `src/canalRecall/photoFronts/generate.ts`.

1. **Photos and readings.** Straight cut photos in sets of about 250, read in bulk by Antigravity (`answers-agy.json` per set, brief
   and schema beside it). Check 20 by eye for a new district before trusting a field. In the Museumkwartier: storeys, roof edge,
   gable, wall words, bays, bands and bay windows held; balconies failed on flat 1920s fronts (`trusted` drops those); door,
   window type before 1910, the model's own colour code and "warehouse" are not used.
2. `node --import tsx scripts/photo-fronts/generate.ts --district=museumkwartier --import=<folder of the sets>/ --measure`
   writes `data/photo-fronts/<district>/readings.json` and prints the command that reads the wall heights from the height survey.
3. The same command without the options draws the records and reports what it left out and why. `--stage-data` stages them.
4. To see them: publish locally (step 5 with `--write`), `npm run world:compile -- --shell --at=<lat,lng> --install`, then
   `npm run frame`. Never commit those two results from a lane.
5. The integrator: `node --import tsx scripts/buurt-generators/publish.ts --photo-fronts=museumkwartier --approved='<his words>' --write`,
   recompile the world, then `npm run check:building-coverage -- --update` (a front counts when storeys and bays were both read).

A new district: add its buurt codes to `DISTRICTS` in `scripts/photo-fronts/generate.ts`.
