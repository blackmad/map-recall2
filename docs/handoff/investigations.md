# Handoff: investigations (job B)

## What I did
Read the code and counted citywide for five reported faults; wrote one report per fault in
`docs/investigations/` with cause (file + line), counts, 20 worst places with coordinates, a
proposed fix in words, and the repeat command. Counting scripts live in
`scripts/investigations/`; raw counts in the sibling `.json` files. No game code changed.

## What I found
- **kerb-shadows**: the soft kerb shadow is a tint ramp drawn at
  `src/canalRecall/world/roadSurfaces.ts:1142`; it ramps across the path width only, with no end
  cap, which gives the slanted ends, and several early-return/skip paths leave whole stretches
  untinted. Measured on built cell `-4_0` (De Vlugtlaan): **68 gaps ≥ 0.5 m**, worst 26.99 m at
  4.844606, 52.374541. Citywide run is partial (25 of 291 cells, 229 gaps) — full run needs
  ~1.5–3 h; command documented in the report.
- **shops-without-rooms**: Jodenbreestraat 11 is pand `0363100012185418` under bespoke model
  `jodenbreestraat-11` (covers.json); `modelFronts.ts` draws no front for it by default, so the
  glass stays plain grey while signs and the white window frames are baked into the GLB (the
  white squares with sticking-out corners are baked frame geometry). Citywide: **597 covered
  pands with shops but no live shop interior** (556 with template rows).
- **slivers**: the What's New "Hotels look like hotels" building is the SWEETS bridge-keeper
  house, Nassauplein 64, pand `0363100012196113` (38 m², 1994) — `tourism=apartment` routes it
  to the hotel look (`retailIndependents.ts:196`). Counts: 409,339 rings under 4 m min-caliper
  width (method caveats documented in the report); 3,264 pands / 26,928 roof-furniture items
  draw as bare boxes.
- **low-awnings**: Café Pollux = Prins Hendrikkade 121, pand `0363100012170453`. The ride
  template path (`retailFront.ts:1401-1636`) has no clearance check; valance sits at
  base + effGroundM − 1.45 (0.75–2.15 m). **149 template awning fronts** (108 florist + 41
  greengrocer); 7 measured, 104 specs; effectively all template fronts hang under 2.3 m.
- **round-things**: 24 object classes under 16 sides. Shop-bike wheels are baked at 12 sides
  (`bake-shop-bikes.ts:32-36`, 336 bike fronts); lamp posts **113,617 at 6 sides**, lanterns
  6,322, containers 14,149, abri 1,135, reclamezuil 241.

Each count was validated by inspecting 10 places it found and 10 it passed over; results per
report (all 10/10 unless the report says otherwise).

## What I am unsure of
- Kerb-shadow citywide total is a partial pass, not the full 291 cells.
- The sliver width metric counts OSM rings, which is not identical to the drawn set.
- Low-awning heights are mostly spec-derived; per-wall groundM was not staged for all fronts.

## Commands to repeat
Each report ends with its command, e.g.:
`npx tsx scripts/investigations/kerb-shadow-gaps.ts` (add `--all-cells` for the full citywide run),
`npx tsx scripts/investigations/shops-without-rooms.ts`, `.../slivers.ts`, `.../low-awnings.ts`,
`.../round-things.ts`. Lint: `npm run lint -- --no-cache` (green at commit time).

## What I would do next
- Run the full 291-cell kerb-shadow count unattended (~1.5–3 h) to replace the partial number.
- Fix order suggestion: round-things lamp posts (biggest visual win per change), low-awnings
  clearance check in retailFront.ts, modelFronts default for covered shop pands.
- Street-photo the ~20 flagged name conflicts from job A (shop-tenants branch).
