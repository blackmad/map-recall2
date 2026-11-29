# Shopfront coverage to ~100 % (plan, 2026-11-29)

David: "look at JPH as an example, figure out how to get to near 100% shopfront coverage, make a plan", and "when a
business is multi-building / multi-bay, we continue the look".

**Goal.** Every ground-floor shop unit on a shopping street draws one of two things, and never the blank generic shop cell:
- a front whose trade a rider can read, matching the photo; or
- a front that is honestly vacant.

**Measure.** The high-street census (`scripts/retail-ground/high-street-census.ts --json`), reported per reason, plus a
panorama-vs-game contact sheet of every front on the pilot street.

## The pilot: Jan Pieter Heijestraat today (census after r25-a)

50 fronts: 29 dressed, 2 bespoke, **19 generic**. Every generic one has a nameable cause.

| reason | JPH | 15 streets* | what it is on JPH | fix |
|---|---|---|---|---|
| (a') template exists but held | 5 | 31 | De ijdeltuit, Vief, Juni nails, Sunny Days massage (beautySalon); pipoos (variety) | get the salon and variety looks through the blind test (step 2) |
| (c) template exists, join or placement failed | 4 | 25 | Arzu butcher, Warung Celebes (toko), Wiel tot Wiel (bike), Night Kitchen (eatery) | debug each join (step 1) |
| (a) trade known, no template | 4 | 669 | Body & Beauty (chemist), J&B craft drinks (beverages), Fight Fans (sports), Speijers Platen (music) | new looks + category-family fallback (step 3) |
| (b) no trade in OSM | 6 | 205 | 4 have a fresh FSQ place that lost to precedence or the host rule (My Broodje, BBROOD, Grillroom Roz, Abyssinia); 1 is Body & Beauty's second building (FSQ "JPH 150"); 1 has nothing | hosting by address + multi-building runs (steps 4–5) |

\* 15-street counts from the 2026-11-28 census; (b) is today's count.

So JPH reaches 100 % of its 50 fronts only if all five steps land. No single source or template round gets there.

## Steps

1. **Join failures (c).** Cheapest: the look exists. Trace each of the 25 (4 on JPH) through hosting
   (`retailHosting.ts`) and placement, fix the rule, and add each as a named regression.
2. **Held looks (a').** The salon and variety templates are real-only and not accepted. They pass a blind A/B or are
   redrawn until they do. This is in lane r25-c.
3. **Category gaps (a).** This is the bulk, 669 fronts.
   - Lane r25-c adds looks for the top categories, read from contact sheets.
   - For the long tail, add a **category-family fallback**. Any shop with a known trade but no template draws a family
     front instead of the generic cell. The family (food, goods, services, health, horeca) picks a goods cell, a fascia
     colour and an awning. The business name goes on the board.
   - Expected result: a known trade never draws generic.
4. **Hosting by address (b).** 19 fresh FSQ fills lost to a same-name OSM node within 60 m on another building. 5 were
   dropped for having no address.
   - Settle each by the BAG address (nummeraanduiding to verblijfsobject to pand), as the ATP gate does.
   - Where OSM's node sits on the wrong building, move the host. Where both are right, it is a multi-building business
     (step 5).
   - What is left with no trade from any source falls back by BAG function. A winkel unit gets a goods-family front;
     a bijeenkomst unit gets a café-family front.
   - Fronts that are vacant in the photo or in OSM (`shop=vacant`, `disused:*`, 14 of the (b) set) get a real vacant
     look: papered glass and a "te huur" board.
5. **Multi-building and multi-bay businesses (David).** The gap today:
   - `shopRun.ts` keeps one building's shop across its own street runs (corner shops).
   - Nothing carries a business across **neighbouring buildings**. One shop is drawn on one building, and the building
     next door draws generic or a different template.

   Detect a business across buildings from:
   - a BAG verblijfsobject whose pand relations list several buildings;
   - an address range in OSM or FSQ (`150-152`, `150 + 150/3`);
   - the same name on adjacent buildings from two sources;
   - a contiguous OSM shop area or way.

   Draw it as one front over the joined street runs:
   - the same template;
   - one continuous fascia, with the board centred on the whole run;
   - the shared interior.

   Off-switch `?shopSpan=0`, byte-identical when off. Named regressions: Body & Beauty (JPH 150, buildings 164223 and
   164915) and a multi-bay supermarket. Blind A/B on JPH and two more streets.
6. **Quiet shops.** 106 buildings registered by BAG as shops draw no shop cell at all. Give them a shop cell (by BAG
   unit position), then they go through steps 1–5.

## Acceptance

- **JPH first.** A contact sheet of all 50 fronts (panorama | game). A fresh blind judge reads the trade family
  correctly on at least 90 %. Zero blank generic cells.
- **Then the 15 census streets.** Census generic → about 0; trade-family reads checked on a 30-front sample.
- **Then city-wide shopping streets**, in buurt-priority order (where players ride).

## Lanes

- **r25-c (running):** steps 2 and 3, the looks and the category-family fallback. JPH is its pilot street.
- **r25-d (proposed):** steps 1, 4, 5 and 6: hosting, multi-building runs and quiet shops. It touches `retailHosting.ts`,
  `shopRun.ts`, `second-sources.ts` and `shop-anchors`. r25-c touches templates. The integrator merges `shop-templates.json`
  and rebuilds.
- Both need a world recompile at merge, because baked cells carry the shop templates.
