# Shops without an inside (job B, 2026-12-23)

## Cause (file and line)

Jodenbreestraat 11 = BAG VBO 0363010000980007 (701 m2 winkelfunctie, bouwjaar 1996, status *Verbouwing*),
pand **0363100012185418** — the 1996 block at the south end of the street that also holds nrs 19/25 and, per OSM,
Etos (13), Tony's Bagels (15), Albert Heijn (21) and Gall & Gall (23). The pand is covered by the bespoke GLB model
**`jodenbreestraat-11`** (`public/canal-drive/models/covers.json` → `models.jodenbreestraat-11.p = ["0363100012185418"]`,
model file `public/canal-drive/models/jodenbreestraat-11.glb`).

The mechanism is `src/canalRecall/modelFronts.ts` (lane shop-interiors-20261211, `?modelFronts=1`, **off by
default**): "a template shop whose pand a bespoke model covers (models/covers.json) draws no front while the model
shows" — the comment counted **571 template pands under bespoke models on 2026-12-12**. So the pand's template rows
(published shop-templates.json: `buildings[pand] = [0, 4.903662, 52.368846]`, template `ah`; `units[pand]` spans
with templates `ah` and `gallgall`) draw no pui; what the rider sees is the model's own ground floor. The GLB bakes
its own shop signs (materials `sign-label-gold` 20 verts / 0.79x0.27x0.54 m — a small round-ish disc,
`sign-label-dark` 36 verts / 2.27x1.54 m, `sign-label-stone` 40 verts / 12.1x8.2 m) and its `glass` material
(2,724 verts over the whole facade) draws the **plain grey panes**. The pand has **no live interior**: not in
`retail-bays.json` (bays), not in `bespoke-rooms.json` (140 pands), so no room is drawn behind the glass.

The **bright white squares on the upper windows** are likewise baked into the same GLB: materials `white`
(432 verts spread over 32x5x22 m of upper facade) and `frame` (25,811 verts) — modelled window frames standing proud
of the wall plane, which is why their **corners stick out** (they are boxes protruding from the facade, not flush
paint). Secondary candidate if a chunk predates 2026-12-17: the removed satellite-dish extra
(`src/canalRecall/facadeExtras.ts:398-401` — "drew each dish as a flat 0.6 m white square standing 0.9 m off the
wall", removed after feedback "what's this white artifact?"); baked chunks keep removed extras.

## Count (citywide)

Command: `node --import tsx scripts/investigations/shops-without-rooms.ts --json=docs/investigations/shops-without-rooms.json`

**597 custom-building pands have shops at their address but no live shop interior** — of 5,602 pands covered by
bespoke models (1,595 models in covers.json): 556 with a drawn template row (the modelFronts case; consistent with
the 571 recorded in the code comment on 2026-12-12) + 41 with shop-anchor evidence only, after excluding pands with
retail bays (1,003) or bespoke rooms (140). 3,950 covered pands have no shop evidence at all (correctly excluded).
Full list with coordinates: `docs/investigations/shops-without-rooms.json` (`worst20` sample; `byModel` top models:
singel-480-500 (10), chunk-face-wallen-oza-41-57 (7), kleine-komedie (6), epen-roelof-hartstraat (6),
prinsengracht-375-411 (6)). Notable entries: haarlemmerpoort, het-schip, scheepvaarthuis — landmarks whose template
shop rows draw no front under their models.

20 worst places with coordinates: `docs/investigations/shops-without-rooms.json` → `worst20` (pand, model, lng, lat).

## Validation (10 found / 10 passed over)

- Found: 10/10 re-verified independently — each is in covers.json, has shop evidence (template row or anchor), and
  is absent from both retail-bays.json and bespoke-rooms.json.
- Passed over: 10/10 covered pands that DO have a live interior (bays/rooms) were correctly excluded; 3,950 covered
  pands without shop evidence were correctly excluded.

## Proposed fix (in words)

Turn `?modelFronts=1` on by default (the board-alone path already exists: fascia, cap and name at the model's
ground-storey top, `model-fronts.json` table via scripts/shop-interiors/model-fronts.ts), or give covered pands
retail bays (`open`/`aperture` modes, retailBays/types.ts) where the model leaves a void. For jodenbreestraat-11
specifically: either add its shop units to retail-bays.json or re-bake the model with real openings behind its signs.

## Command to repeat

`node --import tsx scripts/investigations/shops-without-rooms.ts [--json=out.json]`
