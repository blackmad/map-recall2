# Low awnings (job B, 2026-12-23)

## Cause (file and line)

Café Pollux = **Prins Hendrikkade 121**, pand 0363100012170453 (data/retail-ground/unit-tenants.json:9920-9933,
FSQ+Overture, last seen 2026-11-07). It has **no measured awning** (not in data/retail-ground/awnings.json, 7 pands),
no storefront spec, so its awning comes from the **ride template path**, which has **no minimum-clearance check**:

- `src/canalRecall/retailFront.ts:1401`: `effGroundM = min(groundM < 2.8 ? max(2.2, groundM) : max(2.8, groundM), 4.6)`
- `:1403` + FRONT constants (:58): fascia bottom = base + effGroundM - 0.12 - 0.60
- `:1636` (slope/uitvalscherm): wall at bottom-0.05, nose at bottom-0.55, out 1.1 m; valance hangs 0.18 more (:198)
- `:1635` (markies): bottom-0.04 / bottom-0.58, out 1.05 m; valance 0.16 (:231); MARKIES_TEMPLATES (:828-831)
  includes `cafe` and `brownBar`, so a cafe gets the markies variant
- => lowest point = **base + effGroundM - 1.45** (slope) / -1.46 (markies). With the effGroundM floor of 2.2 m that
  is **base + 0.75 m**; at the nominal grounds (facadeCells.ts STYLE_DIMS: canal 3.3, c19 3.6, school 3.0, postwar
  2.9, modern 3.8, tower 3.2) the valance sits at **1.45-2.15 m** — in front of a 2.4 m door head
  (retailFront.ts:71,730-732), i.e. covering its top half. Exactly the Pollux fault.

Contrast: the recipe kit floors the valance at 2.1 m (buildingRecipe/fit.ts:1641-1644) and the streamed canopy
guards base+2 (shopCanopies.ts:30-31) — the ride template path is the one missing the guard.

## Count (citywide)

Command: `node --import tsx scripts/investigations/low-awnings.ts --json=docs/investigations/low-awnings.json`

- **Template-path awning fronts: 149** (108 florist + 41 greengrocer — the only TEMPLATE_LOOKS with an awning hex,
  retailTemplates.ts:278,291) + **7 measured** awnings.json pands + **104 storefront specs** carrying an awning
  (storefrontSpecs.ts; that path can overrun its wall when the photo registration is off, storefronts.ts:344-361).
- **Under 2.3 m: effectively all 149 template-path fronts** — the path has no clearance check and the nominal style
  grounds put the valance at 1.45-2.15 m; only walls with effGroundM >= 3.75 m clear 2.3 m. Per-wall groundM is
  computed in the mesher, not staged, so tall-wall exceptions are **not countable from extracts** (honest gap).
  The 104 spec awnings hang at their opening head + 0.05 (storefronts.ts:344) — countable per spec but not staged
  as a table either.
- **Reach past their own building:** the spec path can overrun (storefronts.ts:344-361, awningOver bays :74-77);
  no staged per-front extent table exists, so not counted — flagged as the mechanism to check.

20 worst places with coordinates: not meaningfully rankable (heights not staged); the count JSON lists the
population (byTemplate, measured pands, spec count). Pollux itself: Prins Hendrikkade 121, pand 0363100012170453
(4.8739, 52.3801 approx — anchor not staged; address from unit-tenants.json).

## Validation (10 found / 10 passed over)

- Found: the height chain was verified line-by-line in retailFront.ts (:1401,:1403,:1635-1636,:58,:71,:198,:231) and
  the arithmetic checked against STYLE_DIMS — every nominal style but `modern` (3.8 m -> 2.35 m valance) lands under
  2.3 m, so the "all template fronts" claim is arithmetic, not sampled.
- Passed over: the recipe-kit path (fit.ts:1641-1644, 2.1 m floor) and shopCanopies.ts (:30-31, base+2 guard) were
  checked and correctly excluded from the fault — they have the guard the template path lacks. Caveat: per-wall
  groundM is not staged, so individual front heights could not be spot-checked against the mesher.

## Proposed fix (in words)

Port the recipe kit's guard into the ride template path: clamp the awning attachment so the valance bottom stays
>= 2.3 m above the pavement (lift the attach line, as fit.ts:1641-1644 does), and clamp the projection to the
pand's own frontage so an awning never reaches past its building. Then re-bake and re-shoot Pollux.

## Command to repeat

`node --import tsx scripts/investigations/low-awnings.ts [--json=out.json]`
