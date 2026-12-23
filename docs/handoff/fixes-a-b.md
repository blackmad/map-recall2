# Handoff: fixes-a-b (applied fixes + interactive review)

## What I did
Branch `mistral/fixes-a-b` from origin/main. Applied three fixes with real before/after frames:
(1) low-awnings clearance clamp in `src/canalRecall/retailFront.ts` (valance never below base + 2.3 m,
shallower awning, skip when the attachment cannot clear; fronts that already cleared keep old geometry);
(2) Kinkerstraat 209 `@pearle` → `@specsavers` as a note fix in `src/canalRecall/shopNoteFixes.ts`,
rebuilt into `shop-templates.json`;
(3) Kinkerstraat 21H beautySalon/SILKTHAI → deli/SALUMERIA ITALIANA, same note-fix path, applied after
David confirmed it on 2026-12-23. Built and measured the 32-side shop-bike wheels, then **reverted**
them: the repo's triangle-budget checks cap the side-on LOD at 150–300 tris and the perpendicular LOD at
≤ 340, and no side increase fits (32 sides = 404/693 tris; even 13 sides breaks the perp cap) — per the
rules I did not loosen the checks. Built the interactive review doc `docs/handoff/fixes-review/index.html`
(before/after sliders, approve/reject per item, decisions download as JSON).

## What I found
- All three applied fixes verified visually with `npm run frame -- --before` (before = origin/main): the awning
  pair at a template-path florist (SEVGI, 52.374930,4.873075 h90) shows the raised valance; the name pair at
  Kinkerstraat 209 shows the Pearle board redrawn as Specsavers; the 21H pair (52.368066,4.875270 h150) shows
  the SILKTHAI fascia and pink salon interior redrawn as SALUMERIA with a stocked deli interior (2.8% of the
  picture differs). The fascia shows "SALUMERIA" alone because `fitWord` (retailFront.ts) deliberately fits the
  shortest legible form of a long name — by design, not clipping.
- **Café Pollux's awning is baked into the bespoke GLB `prins-hendrikkade-120-129`** (covers.json covers pand
  0363100012170453) — job B's attribution of the Pollux awning to the retailFront template path was wrong;
  the clamp does not touch that model.
- The published extract already carries many of job A's "new" names (KITSCH KITCHEN, KEMA VLEES, FERGANZA,
  BEIJING MASSAGE, @holland-and-barrett…) while stale words linger on other units/rows — so the other 37
  high-confidence corrections are **not safe as bulk row swaps**; each is classified in the review doc
  (16 layout-review, 11 already-present, 7 no-row, 2 shared-pand, 1 multi-pand).
- **Job A's Dr. Pieper at Kinkerstraat 142H was a misread**: 140A and 142 share pand 0363100012237340, where
  the game already draws TAKUMI RAMEN at 140A (David confirmed Takumi is still there). No rename made.
- The game draws TAKUMI RAMEN on 4 further pands/units across the city (listed with coordinates in the doc) —
  flagged for street checks, not edited.
- **The 21H fix exposed a misplaced tenant, corroborated by the city's own 2025 panoramas**: real number 21
  carries SALUMERIA ITALIANA window lettering and an "Italiaanse Delicatessen" blade sign, while SILKTHAI
  MASSAGE sits at number 19 (plate 19 beside the door) — the game had Silkthai on the wrong pand. After the
  fix the word SILKTHAI appears nowhere in the game: 19H (pand 0363100012158983) draws a famGoods row with no
  name. Proposed follow-up (in the review doc, not applied): beautySalon row + SILKTHAI word at 19H — needs
  David's go-ahead.
- Job A's "high" confidence for 21H rested on one RestaurantGuru URL entered twice (one source under job A's
  own rules) — same aggregator-duplication weakness as the disputed 256H row. The panorama + David's
  confirmation are the real evidence here.
- Final state: 39/39 targeted tests green (shopNoteFixes, shopfrontFeedback, shopfrontIndex, shopProps,
  retailPass), lint green. No world cells, bundles, covers.json or retail-bays.json committed.

## What I am unsure of
- The 104 storefront-spec awnings use a separate path (`storefronts.ts`) and are untouched by the clamp.
- Whether the coordinator will deliberately raise the bike triangle budgets for 32-side wheels.
- The 36 remaining name corrections all need per-unit layout decisions with street photos — none were verified
  visually (21H is now applied; 142H rejected by David; 256H disputed by David).

## Commands to repeat
- Tests: `node --import tsx --test src/canalRecall/shopNoteFixes.test.ts src/canalRecall/shopfrontFeedback.test.ts src/canalRecall/shopfrontIndex.test.ts src/canalRecall/shopProps/shopProps.test.ts src/canalRecall/shopProps/retailPass.test.ts`; lint: `npm run lint -- --no-cache`.
- Name fixes: edit `NOTE_FIXES`, then `node --import tsx scripts/retail-ground/apply-note-fixes.ts`.
- Frames: rebuild stale bundles (`node --import tsx scripts/check-bundles-fresh.ts` lists them), then
  `npm run world:compile -- --shell --against=none --at=lat,lng --install` for the pose cells (local only),
  then `npm run frame -- --before --at name:lat,lng,heading`; restore `public/canal-drive/js/` and
  `public/data/extracts/amsterdam/world-v1/` afterwards (never commit them).
- Review doc: open `docs/handoff/fixes-review/index.html`; decisions download as JSON from the bottom bar.

## What I would do next
1. David reviews the doc and sends the decisions JSON back.
2. If David approves: add the SILKTHAI note fix at Kinkerstraat 19H (pand 0363100012158983, beautySalon row +
   SILKTHAI word) — panorama evidence is in the review doc.
3. Follow-up branch: per-unit layout pass (with street photos) for the name rows he approves.
4. Coordinator decision on the bike triangle budget; if raised, re-apply the 32-side bake (script edit is
   documented in the doc) and re-run `scripts/shop-props/bake-shop-bikes.ts`.
5. Street-check the five wrong TAKUMI RAMEN spellings.
