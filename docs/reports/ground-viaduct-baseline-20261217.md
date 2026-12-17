# Ground and viaduct baseline, 2026-12-17 (lane 0-A, ground census)

Lane 0 "ground and viaducts", sub-lane 0-A: today's city ground audit on main as the baseline, a census of every bridge
way over land (dry decks, viaducts), and the feedback queue's ground and viaduct notes turned into named places. Branch
`lane/ground-census-20261217` from `origin/main` 97a7731475. Node only, the worker's build path (`GroundStore.cellInput`
+ `buildCell`, production defaults); no browser.

Files:

- `docs/reports/ground-audit-baseline-20261217.json`: the compact audit summary (city and ride-priority totals, causes,
  the ranked cells, every cell in one line, where each named place ranks). Full output:
  `artifacts/ground-audit/baseline-20261217.json` (force-added; `--merge` writes `baseline.json`, renamed afterwards)
  and the gitignored `part0-3.json` (`audit-ground.ts --city --shard=i/4`, then `--merge`). The tracked
  `artifacts/ground-audit/baseline.json` stays the 2026-11-10 G0 baseline (34e809901), which `audit-ground.ts --named`
  reads; the "previous" totals below are from it.
- `docs/reports/viaduct-census-top100-20261217.json`: the top 100 viaducts with their worst crossings, counts per class.
  Every row (2,100): `artifacts/ground-audit/viaduct-census.json` (gitignored).
- `scripts/own-ground/viaduct-census.ts` (the census), `scripts/own-ground/audit-summary.ts` (the summary).
- `src/canalRecall/ownGround/groundRegressions.ts` `FEEDBACK_GROUND_SPOTS` and `scripts/own-ground/check-ground-spots.ts`
  (the queue's places, pinned as open defects).

Reproduce:

    node --import tsx scripts/own-ground/audit-ground.ts --city --shard=0/4 --out artifacts/ground-audit   # … 1/4, 2/4, 3/4 in parallel (~25 min)
    node --import tsx scripts/own-ground/audit-ground.ts --merge --out <dir>                            # then rename <dir>/baseline.json to baseline-20261217.json
    node --import tsx scripts/own-ground/audit-summary.ts --baseline artifacts/ground-audit/baseline-20261217.json --prev artifacts/ground-audit/baseline.json --out docs/reports/ground-audit-baseline-20261217.json
    node --import tsx scripts/own-ground/viaduct-census.ts --shard=0/4 --queue <queue-all.json>          # … 1/4 .. 3/4 in parallel (~25 min)
    node --import tsx scripts/own-ground/viaduct-census.ts --merge
    node --import tsx scripts/own-ground/check-ground-spots.ts --feedback-only                         # the queue's places alone (~3 min)

## 1. City audit baseline

`audit-ground.ts --city` (0.5 m raster, LOD 0, 294 cells, 17,320 tiles of 125 m with >= 1 m2 of shard). Definitions are
in its HELP (sliver: aspect > 8 and > 0.05 m2; poke: a lower layer over a higher one by > 5 mm; z-fight: two layers within
5 mm; crack: a raster sample under no layer; float: natural ground > 0.5 m over the DTM). "Ride priority" is the cells
whose 100 m sample grid lies at least half inside the ride-priority gebieden (`ridePriority.ts`: Centrum-West/-Oost,
Oud-West/De Baarsjes, Westerpark, Oud-Zuid, De Pijp/Rivierenbuurt, Oud-Oost): 31 cells; "weighted" sums every cell times
its share.

| m2 (tj: count) | 2026-11-10 (34e809901) | city today | ride priority (31 cells) | ride priority, weighted |
|---|---|---|---|---|
| shard (sliver + flagged) | 28,510,328 | 19,038,947 | 2,167,532 | 1,984,440 |
| sliver | 14,514,799 | 13,513,909 | 1,953,965 | 1,811,205 |
| thin sliver | 10,484,956 | 10,160,437 | 1,328,148 | 1,228,825 |
| poke-through > 5 mm | 2,278,288 | 1,234,794 | 242,324 | 222,917 |
| poke-through > 5 cm | 691,416 | 498,548 | 109,031 | 100,832 |
| z-fight | 5,857,748 | 2,390,102 | 220,866 | 207,288 |
| cracks | 648,116 | 901,134 | 105,978 | 94,977 |
| float | 9,241,250 | 4,352,510 | 270,220 | 230,435 |
| float, severe | 364,563 | 63,180 | 11,786 | 10,714 |
| void | 8,094,366 | 9,321,390 | 425,493 | 335,922 |
| T-junction cracks, severe (count) | 800,778 | 317,976 | 61,229 | 56,515 |
| shard in open ground | 6,564,552 | 2,574,286 | 128,335 | 104,694 |

Against the 2026-11-10 G0 baseline: shard area is down a third (28.5 M to 19.0 M m2), poke
> 5 mm nearly halved, z-fight down 59 %, float down 53 %, severe T-junction cracks down 60 %. Two numbers went up:
**cracks +39 % (648 k to 901 k m2)** and void +15 %. The ride-priority area is about 11 % of the city's shard and 22 % of
its > 5 cm poke-through (109 k of 499 k m2): the old centre has the steps.

Causes (layer pairs, m2, city): `void:none` 9.3 M, `float:lawn` 4.1 M, `sliver:paving` 3.7 M, `sliver:garden` 2.3 M,
`thin:paving` 2.2 M, `sliver:asphalt` 1.6 M, `sliver:klinker` 1.4 M, `crack:none` 0.9 M, `zfight:lawn` 0.8 M,
`zfight:garden` 0.6 M, `zfight:land` 0.4 M, `poke:paving` 0.23 M, `poke:land` 0.22 M (all in the summary JSON).

Cells by the gate score (`tear` = > 5 cm poke + cracks + 20 per severe T-junction, times 1 + priority share):

| rank | cell | centre | priority share | score | shard m2 |
|---|---|---|---|---|---|
| 1 | 3_-3 | 52.3475, 4.9515 (Watergraafsmeer) | 0 | 252,582 | 105,275 |
| 2 | -2_1 | 52.3835, 4.8779 (Spaarndammerbuurt / Haarlemmer Houttuinen) | 1 | 216,208 | 80,053 |
| 3 | -2_2 | 52.3925, 4.8779 (Houthavens) | 0.86 | 186,924 | 74,532 |
| 4 | 1_-3 | 52.3475, 4.9221 (Omval / Amstel) | 0.07 | 182,126 | 99,317 |
| 5 | 3_-2 | 52.3565, 4.9515 | 0 | 147,871 | 85,349 |
| 6 | 1_-1 | 52.3655, 4.9221 (Plantage / Weesperzijde) | 1 | 143,307 | 93,473 |
| 7 | 5_-3 | 52.3475, 4.9809 | 0 | 135,285 | 119,878 |
| 8 | 2_0 | 52.3745, 4.9368 (Oostelijke eilanden) | 0.07 | 131,743 | 66,845 |
| 9 | 0_0 | 52.3745, 4.9074 (Centraal / Nieuwmarkt) | 0.93 | 128,669 | 69,167 |
| 10 | -1_-4 | 52.3386, 4.8926 (Rivierenbuurt) | 0.54 | 126,060 | 86,209 |

Ride-priority cells (share > 0) by tear x (1 + share): -2_1, -2_2, 1_-3, 1_-1, 2_0, 0_0, -1_-4, 1_0, 0_-1, -1_-1 (the
first 30 with their poke, crack, z-fight and float are in the summary JSON, `ridePriorityCellRank`).

**The audit does not find the queue's places.** Ranked among the 17,320 tiles, the G0 named places now sit at tear rank
498 to 6,519 (Piet Kranenbergpad 498, Lelylaan 1,171, Radarweg 4,658): `audit-ground.ts --named`'s gate ("every named
place in the top 50") would fail today, because G1/G2 fixed most of what put them there. The 27 places from the queue
(section 4) mostly rank low too: Haarlemmer Houttuinen tear 553, A10 West 2,280, Ten Katestraat 9,486, the pavement
notes 1,468 to 6,873; only a few rank high (the Spaarndammerstraat mound 4, Rembrandtplein 36, Museumstraat 100,
Rozengracht 173). The audit measures layers fighting in plan; what the queue reports is mostly in section: a street
climbing onto a deck, a deck drawn flush with the street under it, a step at a bridge ramp. That is what the census
below measures, and why it, not the audit tiles, is the ranking for the viaduct work.

## 2. Viaduct census: method

`scripts/own-ground/viaduct-census.ts` (HELP inside). Candidates: every OSM way with `bridge` (not `no`) and a highway
of the road, path or cycle classes (own-ground-osm-v1), and every rail-v1 track flagged bridge (rail, light rail,
subway, tram). Pieces meeting end to end are chained; a chain is kept when at least 6 m and at least half of its 2 m
stations are dry (not in a water polygon, and not with water on both sides within the half-width + 6 m: a deck over a
canal is not a viaduct). Parallel chains of one family (rail, road) with at least half their stations within 15 m of
each other are one viaduct (tracks side by side, a dual carriageway); its row is its worst member. 6,462 bridge pieces
→ 5,962 chains → 3,199 over land → **2,100 viaducts**.

For each, cell by cell (every cell built once, the store's production options; triangles bucketed for point queries):

- **class**: `registered` when at least half its dry stations lie in a reviewed record's deck polygon
  (`data/crossings/runtime.json`, 39 records, or `railViaducts.ts`); `inferred deck` when at least half lie on a
  runtime deck: for a road way, `surface.deckWeight >= 0.5` (measured decks, way decks, the rail dry decks, the dry
  overpasses) or a flat footprint; for a track, the drawn bed (ballast, track, deck top) >= 0.5 m over the relief;
  otherwise `not a deck` (drawn on the ground).
- **saddle**: at every street or track passing under the dry stretch, the relief (AHN DTM, `surface.relief`) at the
  crossing less the street's own level (median relief along that street 6-20 m clear of the deck, both ways). With
  nothing passing under: the median relief on the centreline less the lower quartile 10-25 m to the sides ("lat").
  A positive saddle is AHN interpolating across the gap under the deck.
- **end steps**: the drawn surface 1 m inside each dry end against 3 m outside it, less 0.3 m of grade. A way's own end
  counts only where a way at grade (not steps) meets it within 2 m (a stair or a station hall is not a step).
- **clearance**: at each crossing, the drawn deck top over the lowest street or ground surface drawn there (under a road
  deck over track the rail bed counts). The **intended** clearance is the deck ends' line (relief 3 m outside each dry
  end) over the street's own level.
- **defect** = the largest of: saddle; end step; clearance deficit (2.5 m less the drawn clearance, where the intended
  clearance is >= 2.5 m: a real underpass drawn flush); "street under lifted or missing" (the lowest surface drawn at
  such a crossing over the street's own level: the street climbs onto the deck, or only the deck is drawn there).
- **priority** = 1 + gebied share (ride-priority buurten within 150 m, 50 m grid) + ride nearness (feedback notes of all
  statuses whose view centre lies within 300 m, / 10, at most 1) + **1.5 when a feedback ground place lies within its
  radius + 50 m**. **score** = priority x defect x (1 + log10(1 + dry length / 10)).

How the ranking was fixed so that the queue's places rank high: with the gebied share alone (the audit's weighting)
the A10 West / Jan van Galenstraat viaduct ranked about 100th (Bos en Lommer is outside the ride-priority gebieden) and
Tussen de Bogen 23rd. Two terms were added: ride nearness from where the notes were written (679 notes, any status:
the queue is the only record of where the rider actually rides), and a boost for a feedback ground place. With them,
the queue places rank: Haarlemmer Houttuinen **1** (1 without the boost), Tussen de Bogen (the same rail viaduct)
**11** (23), A10 West / Jan van Galenstraat **14, 20, 22** (86, 96, 107), Spaarndammerbuurt rail bridge 92 (293), the
De Ruijterkade footway 6 (11), the Radarweg (in-progress note bd03c59a) 2, 3 and 5 (16, 18, 44). Both orders are in the
JSON (`rank`, `rankNoFeedback`). The boost is a choice (decision 3 below).

Two earlier versions of the measure were wrong and were fixed before this run: the lowest surface under a road deck
over track left the rail bed out (every road bridge over the Sloterdijk yard read as "street lifted"), and a footbridge
ending at a station hall or a stair counted its 7 m drop as an end step.

## 3. Viaduct census: results

| class | viaducts | dry length m | with defect >= 1 m |
|---|---|---|---|
| registered | 55 | 3,678 | 34 |
| inferred deck | 818 | 27,672 | 166 |
| not a deck | 1,227 | 41,646 | 352 |
| **all** | **2,100** | **72,996** | **552** |

By what they carry: road 247 inferred / 485 not a deck / 8 registered; foot 289 / 465 / 4; cycle 106 / 104 / 1;
motorway 45 / 153 / 20; rail 78 / 11 / 13; metro 42 / 2 / 8; tram 11 / 7 / 1. Defects >= 1 m by kind: clearance
(an underpass drawn flush) 242, saddle 178, street under lifted or missing 102, end step 30. 34 viaducts have a
crossing with nothing drawn under the deck. In the top 100: 62 inferred decks, 24 not a deck, 14 registered.

Registered is not fixed: 34 of 55 registered viaducts still carry >= 1 m of defect, mostly a saddle under the deck
(Radarweg over the Sloterdijk yard 5.3 m, the A10 over the rail at the Coenplein 6.1 m and 5.4 m, the Ringweg-Zuid
decks 2-2.5 m). That is `floorCaps` (crossings.ts) having no caller and `deckCaps` (groundFixes.ts) unimplemented: the
records carry `heights.streetUnder` and the deck polygons, and nothing flattens the relief under them yet.

Top 100 (score order; `(+n)`: n more parallel ways merged; saddle "(lat)": no street under, lateral estimate; notes:
the feedback place's note ids within reach):

| # | id | name | lat, lng | class | carries | saddle m | end steps m | clearance m | defect m (what) | priority | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | road:w445997919 (+4) | Haarlemmer Houttuinen | 52.38222, 4.89033 | inferred deck | cycle | 0.4 | 0.0 / 1.8 | 0.0 | 4.4 (street under lifted or missing) | 4.50 | ceee65cd 895cd86f 8dcca1ef eae7797a d78b9d53 b5131096 9a94f2dd 76b10d46 1ac67000 2726e964 |
| 2 | road:w1494002849 (+2) | Radarweg | 52.38874, 4.83634 | registered (sloterdijk-radarweg-orlyplein-over-rail) | road | 5.3 | 0.0 / 0.1 | 1.1 | 5.3 (saddle) | 2.80 | bd03c59a |
| 3 | road:w306838421 (+1) | Radarweg | 52.38874, 4.83589 | inferred deck | cycle | 3.8 | 0.0 / 0.7 | 1.2 | 5.0 (street under lifted or missing) | 2.80 | bd03c59a |
| 4 | road:w424283770 (+1) | Amsterdamse Baan | 52.34355, 4.75666 | inferred deck | motorway | 0.4 | 0.0 / – | 0.0 | 11.1 (street under lifted or missing) | 1.00 |  |
| 5 | rail:-5_0@-4228,975 (+9) | railway=rail | 52.379, 4.83772 | inferred deck | rail | 0.2 | 0.0 / 0.0 | 0.1 | 2.4 (clearance) | 2.90 | bd03c59a |
| 6 | road:w547532246 | highway=footway layer=1 | 52.38095, 4.89577 | not a deck | foot | 3.8 (lat) | 0.0 / 0.0 | – | 3.8 (saddle) | 4.40 | f6a26c49 |
| 7 | road:w139713338 (+1) | Westrandweg | 52.3837, 4.76772 | inferred deck | motorway | 2.8 | 0.0 / 0.0 | 0.0 | 10.1 (street under lifted or missing) | 1.00 |  |
| 8 | road:w148483003 (+10) | Piet Heinkade | 52.37729, 4.9122 | not a deck | foot | 4.0 (lat) | – / – | – | 4.0 (saddle) | 2.16 |  |
| 9 | road:w27244085 (+1) | Ringweg-West | 52.3862, 4.84442 | inferred deck | motorway | 4.1 | 0.0 / 0.2 | 0.0 | 6.6 (street under lifted or missing) | 1.71 |  |
| 10 | road:w455563529 (+3) | Gaasperdammerweg | 52.3177, 4.99774 | not a deck | motorway | 3.6 | – / 0.0 | 0.0 | 8.5 (street under lifted or missing) | 1.00 |  |
| 11 | rail:-1_1@-635,1362 (+6) | railway=rail | 52.38224, 4.89057 | inferred deck | rail | -0.0 | 1.5 / 0.0 | 5.5 | 1.5 (end step) | 4.50 | ceee65cd 895cd86f 8dcca1ef eae7797a d78b9d53 b5131096 9a94f2dd 76b10d46 1ac67000 2726e964 96773f34 |
| 12 | road:w409282361 | Gaasperdammerweg | 52.31792, 4.99743 | not a deck | motorway | 1.1 | 0.1 / 0.0 | 0.0 | 8.1 (street under lifted or missing) | 1.00 |  |
| 13 | road:w196697762 (+1) | Westrandweg | 52.37766, 4.76753 | inferred deck | motorway | 2.3 | 0.0 / – | 0.0 | 8.5 (street under lifted or missing) | 1.00 |  |
| 14 | road:w36962353 | Jan van Galenstraat | 52.37229, 4.84313 | not a deck | road | 3.7 (lat) | 0.0 / 0.0 | – | 3.7 (saddle) | 2.94 | 4b0c676d beb400ef |
| 15 | rail:2_-1@2134,-436 (+4) | railway=rail | 52.36615, 4.93145 | not a deck | rail | 4.8 | 0.0 / 6.3 | 0.3 | 6.3 (end step) | 1.57 |  |
| 16 | road:w1194755867 (+1) | Ringweg-West | 52.39522, 4.84399 | registered (a10-coen-junction-over-rail) | motorway | 6.1 | 0.0 / 0.0 | 0.4 | 7.0 (street under lifted or missing) | 1.29 |  |
| 17 | road:w1387874392 (+1) | Gooiseweg | 52.32133, 4.95917 | inferred deck | motorway | 1.8 | 0.3 / 0.0 | 0.0 | 8.6 (street under lifted or missing) | 1.00 |  |
| 18 | road:w1460881442 (+3) | Gooiseweg | 52.31024, 4.9693 | inferred deck | motorway | 2.9 | 0.0 / 0.0 | 0.0 | 8.4 (street under lifted or missing) | 1.00 |  |
| 19 | road:w7382983 | highway=motorway_link layer=1 | 52.35632, 4.84297 | inferred deck | motorway | 0.2 | 0.0 / 0.0 | 0.0 | 5.9 (street under lifted or missing) | 1.30 |  |
| 20 | road:w35217026 (+1) | Jan van Galenstraat | 52.37201, 4.84203 | not a deck | road | 1.0 | 0.0 / 0.0 | 0.0 | 2.5 (clearance) | 3.11 | 4b0c676d beb400ef |
| 21 | road:w293658307 | Ringweg-West | 52.3952, 4.84469 | registered (a10-coen-junction-over-rail) | motorway | 5.4 | 0.0 / 0.0 | 0.3 | 6.2 (street under lifted or missing) | 1.33 |  |
| 22 | road:w119440847 (+1) | Jan van Galenstraat | 52.37254, 4.84207 | not a deck | cycle | 0.1 | 0.2 / 0.4 | 0.0 | 2.5 (clearance) | 3.01 | 4b0c676d beb400ef |
| 23 | road:w43388857 (+1) | Australiëhavenweg | 52.38597, 4.80161 | inferred deck | cycle | 0.5 | 0.0 / 0.0 | 0.0 | 7.1 (street under lifted or missing) | 1.00 |  |
| 24 | road:w7382981 (+1) | Ringweg-West | 52.35627, 4.84264 | inferred deck | motorway | 2.4 | 0.0 / 0.0 | 0.0 | 5.1 (street under lifted or missing) | 1.30 |  |
| 25 | rail:-4_2@-3358,2775 (+9) | railway=subway service | 52.39531, 4.85072 | inferred deck | metro | -0.4 | 1.4 / 4.7 | 1.0 | 4.7 (end step) | 1.69 |  |
| 26 | road:w7382994 | highway=motorway_link layer=1 | 52.35631, 4.84211 | inferred deck | motorway | 0.8 | 0.5 / 0.0 | 0.0 | 5.1 (street under lifted or missing) | 1.30 |  |
| 27 | road:w7370137 | Ringweg-Zuid | 52.33645, 4.89028 | registered (europaboulevard-ring-decks) | motorway | 2.0 | 0.0 / 0.4 | 0.0 | 4.5 (street under lifted or missing) | 1.32 |  |
| 28 | rail:3_-7@3177,-6406 (+1) | railway=rail | 52.31074, 4.94789 | inferred deck | rail | 4.8 | 0.0 / 0.0 | 7.7 | 4.8 (saddle) | 1.00 |  |
| 29 | road:w30985195 | Ringweg-Zuid | 52.33848, 4.85328 | registered (piet-kranenbergpad-a10-south-abutment) | motorway | 2.5 | 0.1 / 0.0 | 0.0 | 5.8 (street under lifted or missing) | 1.39 |  |
| 30 | road:w1221605945 | Nieuwe Leeuwarderweg | 52.40263, 4.9335 | not a deck | road | 3.2 | 1.9 / 5.1 | 0.0 | 5.1 (end step) | 1.00 |  |
| 31 | rail:2_0@2200,208 (+1) | railway=rail | 52.37179, 4.93243 | not a deck | rail | 0.3 | 1.4 / 5.3 | 1.3 | 5.3 (end step) | 1.49 |  |
| 32 | road:w1275368974 | Nieuwe Leeuwarderweg | 52.40279, 4.93304 | not a deck | road | 5.0 | 3.1 / 0.4 | 0.0 | 5.0 (saddle) | 1.00 |  |
| 33 | rail:2_0@2262,91 (+2) | railway=rail | 52.37064, 4.93331 | inferred deck | rail | -0.5 | 0.0 / 5.2 | 1.3 | 5.2 (end step) | 1.28 |  |
| 34 | rail:2_-1@2089,-971 (+1) | railway=rail | 52.36112, 4.93084 | inferred deck | rail | 4.0 | 0.0 / 0.0 | 1.4 | 4.0 (saddle) | 1.82 |  |
| 35 | road:w143163511 (+5) | De Ruijterkade | 52.37884, 4.90268 | not a deck | road | 1.0 | 0.0 / – | 0.0 | 1.0 (saddle) | 4.50 | f6a26c49 |
| 36 | rail:1_-3@1036,-2272 | railway=rail | 52.34941, 4.91527 | inferred deck | rail | 4.1 (lat) | 0.0 / 0.0 | – | 4.1 (saddle) | 1.54 |  |
| 37 | road:w7375163 | Ringweg-Zuid | 52.3383, 4.86857 | registered (parnassusweg-ring-decks) | motorway | 1.9 | 0.0 / – | 0.0 | 6.2 (street under lifted or missing) | 1.00 |  |
| 38 | rail:1_-3@1070,-2265 | railway=rail | 52.34948, 4.91577 | inferred deck | rail | 4.2 (lat) | 0.0 / 0.0 | – | 4.2 (saddle) | 1.46 |  |
| 39 | rail:1_-4@1801,-3970 (+30) | railway=subway | 52.33408, 4.9265 | inferred deck | metro | 4.1 (lat) | – / 0.3 | – | 4.1 (saddle) | 1.00 |  |
| 40 | road:w459171058 | highway=cycleway layer=2 | 52.39426, 4.92396 | inferred deck | cycle | 0.1 | 0.0 / – | 0.0 | 6.0 (street under lifted or missing) | 1.00 |  |
| 41 | road:w802596040 | Hederabrug | 52.39168, 4.92185 | inferred deck | foot | 1.6 | 0.0 / 0.1 | 0.0 | 6.6 (street under lifted or missing) | 1.00 |  |
| 42 | road:w7042485 | Ringweg-Noord | 52.41111, 4.92925 | inferred deck | motorway | 0.6 | 0.1 / 0.2 | 0.0 | 5.9 (street under lifted or missing) | 1.00 |  |
| 43 | road:w1093974657 (+1) | Westrandweg | 52.39236, 4.83632 | not a deck | motorway | 1.3 | – / 0.4 | 0.0 | 2.5 (clearance) | 1.30 |  |
| 44 | road:w1549883470 | Ringweg-Zuid | 52.33837, 4.87041 | not a deck | motorway | 5.9 (lat) | – / – | – | 5.9 (saddle) | 1.00 |  |
| 45 | rail:2_-1@2132,-972 (+1) | railway=rail | 52.36134, 4.93124 | inferred deck | rail | -0.1 | 4.0 / 2.0 | 0.5 | 4.0 (end step) | 1.71 |  |
| 46 | road:w1156115624 | highway=path layer=1 | 52.37726, 4.90407 | not a deck | foot | -0.1 | – / 0.0 | 0.0 | 2.5 (clearance) | 2.70 |  |
| 47 | road:w7044743 | Gooiseweg | 52.33436, 4.94645 | inferred deck | motorway | 1.0 | 0.0 / 0.0 | 0.0 | 6.4 (street under lifted or missing) | 1.00 |  |
| 48 | road:w7044742 | Gooiseweg | 52.33447, 4.94661 | inferred deck | motorway | 1.1 | 0.0 / 0.0 | 0.0 | 6.3 (street under lifted or missing) | 1.00 |  |
| 49 | road:w315917103 | highway=motorway layer=1 | 52.34826, 4.75356 | inferred deck | motorway | 3.9 | 0.0 / 0.3 | 0.0 | 6.6 (street under lifted or missing) | 1.00 |  |
| 50 | rail:3_-7@3240,-6386 (+1) | railway=rail | 52.31104, 4.94874 | inferred deck | rail | 4.4 | 0.0 / 0.0 | 2.9 | 4.4 (saddle) | 1.00 |  |
| 51 | road:w315917100 | highway=motorway layer=1 | 52.34841, 4.75378 | inferred deck | motorway | 4.8 | 0.0 / – | 0.0 | 6.6 (street under lifted or missing) | 1.00 |  |
| 52 | road:w7376770 | Ringweg-Noord | 52.42403, 4.89904 | inferred deck | motorway | 1.7 | 0.2 / 0.0 | 0.0 | 6.2 (street under lifted or missing) | 1.00 |  |
| 53 | rail:2_0@2246,67 (+1) | railway=rail | 52.37044, 4.93302 | not a deck | rail | 0.2 | 0.3 / 4.7 | 1.4 | 4.7 (end step) | 1.39 |  |
| 54 | road:w459171056 | Klimopbrug | 52.39294, 4.9231 | inferred deck | foot | 0.0 | 0.0 / – | 0.0 | 6.0 (street under lifted or missing) | 1.00 |  |
| 55 | road:w7039967 | Ringweg-Oost | 52.36766, 4.97218 | inferred deck | motorway | 0.9 | 0.0 / 0.0 | 0.0 | 5.8 (street under lifted or missing) | 1.00 |  |
| 56 | road:w7041280 (+1) | Ringweg-Noord | 52.40116, 4.95495 | inferred deck | motorway | 0.8 | 0.0 / 0.0 | 0.0 | 6.2 (street under lifted or missing) | 1.00 |  |
| 57 | road:w7376548 | Ringweg-Noord | 52.42052, 4.90769 | inferred deck | motorway | 1.1 | 0.0 / 0.0 | 0.0 | 6.5 (street under lifted or missing) | 1.00 |  |
| 58 | road:w221205617 | Ringweg-West | 52.40621, 4.8557 | inferred deck | motorway | 1.3 | 0.0 / 0.7 | 0.0 | 5.5 (street under lifted or missing) | 1.00 |  |
| 59 | road:w7376551 | Ringweg-Noord | 52.42069, 4.90779 | inferred deck | motorway | 0.8 | 0.0 / 0.1 | 0.0 | 6.5 (street under lifted or missing) | 1.00 |  |
| 60 | road:w68353212 | highway=motorway layer=1 | 52.27844, 4.95448 | inferred deck | motorway | 5.0 | 0.0 / 0.0 | 0.0 | 6.0 (street under lifted or missing) | 1.00 |  |
| 61 | road:w7376771 | Ringweg-Noord | 52.42402, 4.8984 | inferred deck | motorway | 2.2 | 0.0 / 0.0 | 0.0 | 5.9 (street under lifted or missing) | 1.00 |  |
| 62 | road:w7050532 | highway=motorway layer=1 | 52.27833, 4.95383 | inferred deck | motorway | 3.8 | 0.0 / 0.0 | 0.0 | 6.0 (street under lifted or missing) | 1.00 |  |
| 63 | road:w9533423 | highway=cycleway layer=1 | 52.27788, 4.95387 | inferred deck | cycle | 1.4 | 1.1 / 0.0 | 0.0 | 5.8 (street under lifted or missing) | 1.00 |  |
| 64 | road:w32011117 | Henk Sneevlietweg | 52.34591, 4.84217 | not a deck | road | 4.5 | 0.0 / 0.0 | 0.0 | 4.5 (saddle) | 1.34 |  |
| 65 | road:w476962237 | Nieuwe Leeuwarderweg | 52.40557, 4.9366 | inferred deck | road | 0.5 | 0.0 / 0.0 | 0.0 | 5.9 (street under lifted or missing) | 1.00 |  |
| 66 | rail:2_-2@2083,-1051 | railway=rail | 52.36045, 4.93063 | inferred deck | rail | 3.3 | 0.0 / 0.0 | 5.7 | 3.3 (saddle) | 1.94 |  |
| 67 | rail:1_0@1457,626 (+3) | railway=rail | 52.37578, 4.92144 | not a deck | rail | 3.8 | 3.7 / 3.7 | 0.3 | 3.8 (saddle) | 1.72 |  |
| 68 | road:w7374867 | Ringweg-Zuid | 52.3392, 4.86831 | registered (parnassusweg-ring-decks) | motorway | 0.8 | – / 0.0 | 0.0 | 5.0 (street under lifted or missing) | 1.00 |  |
| 69 | road:w1523586522 (+1) | Ringweg-Zuid | 52.33745, 4.85364 | registered (piet-kranenbergpad-ring-decks) | road | 0.9 | 0.1 / 0.0 | 0.0 | 5.8 (street under lifted or missing) | 1.06 |  |
| 70 | road:w1549883472 | Ringweg-Zuid | 52.3393, 4.87048 | not a deck | motorway | 4.5 (lat) | – / – | – | 4.5 (saddle) | 1.00 |  |
| 71 | road:w38300141 | Eenhoornsluis | 52.38146, 4.88936 | not a deck | road | 1.5 (lat) | 0.0 / 0.0 | – | 1.5 (saddle) | 4.50 | ceee65cd 895cd86f 8dcca1ef eae7797a d78b9d53 b5131096 9a94f2dd 76b10d46 1ac67000 2726e964 |
| 72 | road:w58301764 (+2) | Vondelbrug | 52.36059, 4.87682 | inferred deck | road | 1.9 | 0.0 / 0.0 | 0.0 | 1.9 (saddle) | 3.00 |  |
| 73 | rail:3_-5@3106,-4794 (+6) | railway=rail | 52.32679, 4.94535 | inferred deck | rail | 2.7 | 5.7 / 1.1 | 1.3 | 5.7 (end step) | 1.00 |  |
| 74 | road:w730038904 (+3) | highway=cycleway layer=1 | 52.31609, 4.87052 | not a deck | cycle | 2.6 | – / 0.0 | 0.0 | 5.3 (street under lifted or missing) | 1.00 |  |
| 75 | road:w424265004 | highway=motorway layer=1 | 52.34386, 4.75609 | inferred deck | motorway | 1.3 | – / 0.0 | 0.0 | 5.2 (street under lifted or missing) | 1.00 |  |
| 76 | road:w1217522733 (+12) | Johan van Hasseltweg | 52.3893, 4.91976 | inferred deck | road | 3.1 | 0.0 / 0.0 | 0.0 | 4.5 (street under lifted or missing) | 1.00 |  |
| 77 | rail:2_-5@2102,-4530 (+7) | railway=subway | 52.32931, 4.93087 | inferred deck | metro | 2.4 | 0.0 / 4.7 | 0.8 | 4.7 (end step) | 1.00 |  |
| 78 | road:w32039310 (+2) | Gooilandseweg | 52.30261, 5.02708 | not a deck | road | 5.8 (lat) | 0.0 / 0.0 | – | 5.8 (saddle) | 1.00 |  |
| 79 | road:w422941563 | Gaasperdammerweg | 52.32471, 5.00688 | inferred deck | motorway | 0.2 | 0.0 / 0.5 | 0.0 | 5.3 (street under lifted or missing) | 1.00 |  |
| 80 | rail:0_0@255,860 (+9) | railway=rail | 52.37731, 4.9042 | inferred deck | rail | 0.6 | 0.0 / 1.8 | 7.0 | 1.8 (end step) | 2.70 |  |
| 81 | road:w1333532314 (+5) | Ringweg-West | 52.38922, 4.84461 | registered (a10-changiweg-over-rail) | motorway | 1.4 | – / 0.0 | 0.0 | 2.4 (clearance) | 1.70 |  |
| 82 | road:w7040586 | highway=motorway layer=1 | 52.34855, 4.97057 | inferred deck | motorway | 2.9 | 0.0 / 0.0 | 0.0 | 4.6 (street under lifted or missing) | 1.00 |  |
| 83 | rail:-2_1@-1265,1840 (+7) | railway=rail | 52.38657, 4.88164 | inferred deck | rail | 1.1 | 0.0 / 0.0 | 3.6 | 1.1 (saddle) | 4.20 | 1bf42726 |
| 84 | road:w1332839356 | Ringweg-West | 52.3916, 4.84431 | registered (a10-basisweg) | motorway | 2.1 | 0.6 / 0.5 | 0.0 | 2.5 (clearance) | 1.63 |  |
| 85 | road:w221205615 (+2) | Ringweg-West | 52.40618, 4.85603 | inferred deck | motorway | 1.7 | – / 0.0 | 0.0 | 4.5 (street under lifted or missing) | 1.00 |  |
| 86 | road:w1462604723 | Ringweg-Zuid | 52.33801, 4.84645 | registered (schinkel-jaagpad-ring-decks) | motorway | 0.8 | 1.3 / 1.0 | 0.0 | 2.5 (clearance) | 1.61 |  |
| 87 | road:w7040584 | highway=motorway layer=1 | 52.34838, 4.9704 | inferred deck | motorway | 1.1 | 0.1 / 0.6 | 0.0 | 4.4 (street under lifted or missing) | 1.00 |  |
| 88 | rail:0_0@267,885 (+2) | railway=rail | 52.378, 4.9038 | inferred deck | rail | 0.6 | 1.8 / – | 7.4 | 1.8 (end step) | 2.70 |  |
| 89 | road:w26956988 | Ringweg-West | 52.34056, 4.84104 | registered (ringweg-west-fly-over) | motorway | 0.1 | 0.4 / 0.7 | 0.0 | 2.5 (clearance) | 1.47 |  |
| 90 | road:w7370134 | Ringweg-Zuid | 52.33688, 4.89195 | registered (europaboulevard-ring-decks) | motorway | 1.4 | 1.0 / 0.8 | 0.0 | 2.5 (clearance) | 1.50 |  |
| 91 | road:w176510421 (+1) | Dolingadreef | 52.31634, 4.95112 | inferred deck | road | 0.6 | 0.0 / 0.0 | 0.0 | 4.6 (street under lifted or missing) | 1.00 |  |
| 92 | rail:-4_2@-3361,2109 (+3) | railway=rail | 52.38904, 4.85033 | inferred deck | rail | 1.2 | 0.0 / 0.0 | 4.5 | 1.2 (street under lifted or missing) | 3.60 | 3ddc4cbf |
| 93 | rail:-7_2@-6361,2670 (+8) | railway=rail service | 52.39415, 4.80642 | inferred deck | rail | 4.0 (lat) | – / 0.0 | – | 4.0 (saddle) | 1.00 |  |
| 94 | road:w138353847 (+2) | highway=cycleway layer=1 | 52.38761, 4.83872 | registered (sloterdijk-carrascoplein) | cycle | 1.5 | 0.0 / 0.0 | 0.0 | 2.5 (street under lifted or missing) | 1.40 |  |
| 95 | road:w7039970 (+2) | Ringweg-Oost | 52.36765, 4.97243 | inferred deck | motorway | 0.4 | – / 0.0 | 0.0 | 4.3 (street under lifted or missing) | 1.00 |  |
| 96 | road:w7370159 | Ringweg-Zuid | 52.33363, 4.89804 | not a deck | motorway | 0.1 | 0.7 / 1.1 | 0.0 | 2.5 (clearance) | 1.41 |  |
| 97 | road:w28770897 (+3) | Kanaaldijk | 52.42336, 4.95208 | inferred deck | cycle | 0.9 | 0.0 / 0.0 | 0.0 | 4.8 (street under lifted or missing) | 1.00 |  |
| 98 | road:w440995083 (+2) | Ringweg-West | 52.40649, 4.85535 | inferred deck | motorway | 1.0 | 0.0 / – | 0.0 | 4.1 (street under lifted or missing) | 1.00 |  |
| 99 | road:w384968862 (+3) | Burgemeester Stramanweg | 52.3138, 4.93818 | not a deck | road | 3.9 (lat) | 0.0 / 0.0 | – | 3.9 (saddle) | 1.00 |  |
| 100 | road:w1251743255 | Van der Madeweg | 52.32953, 4.93744 | inferred deck | road | 1.2 | 0.0 / 0.0 | 0.0 | 4.3 (street under lifted or missing) | 1.00 |  |

## 4. The feedback queue: notes to named places

Queue pulled 2026-12-17 (679 notes: 191 open, 98 in progress, 24 deferred, 366 resolved; no status changed). Every
open, in-progress or deferred note was read with its screenshot; the ground, pavement and viaduct ones are 42 notes in
27 places, `FEEDBACK_GROUND_SPOTS` in `src/canalRecall/ownGround/groundRegressions.ts`. A follow-up from the screenshot
triage lane added 13 more notes (bridges over water, rails, a plinth, a shadow) as 12 more places, at the triage's
coordinates: 39 places, 55 notes (below, "Owned elsewhere"). Position: the note's view centre
(`context.mapCenter`, about 20 m ahead of the rider), except c57c04bc (an aerial view whose centre is over the IJ: the
rider's position, Houthavens).

`check-ground-spots.ts` measures each place's shard area within its radius (the G1 pins' measure) and prints it as an
`open` line; it fails only when the area grows past the 2026-12-17 reading + 5 % (`shardM2`), so an open defect never
fails the gate and a fix lowers `shardM2` in the same commit. `--feedback-only` runs them alone (about 3 minutes). The
places are a separate list from `GROUND_SPOTS`, so `audit-ground.ts --named`'s G0 gate and its A/B are unchanged.

Audit ranks: tear / shard / > 5 cm poke among the 17,320 tiles (the best tile within max(r, 90) m); census rank: the
best viaduct row naming the place.

| place | kind | notes | shard m2 (reading) | tear | shard | poke 5 cm | census |
|---|---|---|---|---|---|---|---|
| haarlemmer-houttuinen-rail-viaduct | viaduct | ceee65cd 895cd86f 8dcca1ef eae7797a d78b9d53 b5131096 9a94f2dd 76b10d46 1ac67000 2726e964 | 4,930 | 553 | 259 | 316 | 1 |
| tussen-de-bogen-viaduct | viaduct | 96773f34 | 1,092 | 7054 | 3596 | 2527 | 11 |
| buiten-oranjestraat-junction | road | 9749f3b9 7f9ec75c d3d4d950 | 345 | 4755 | 1540 | 1611 | – |
| a10-west-jan-van-galenstraat | viaduct | 4b0c676d beb400ef | 6,635 | 2280 | 1028 | 1918 | 14 |
| jan-tooropstraat-a10 | road | 3eaa1d60 da42e691 | 2,214 | 664 | 4999 | 1442 | 550 |
| van-galenbuurt-footbridge | pavement | c972cefb | 1,285 | 936 | 341 | 1225 | 200 |
| herengracht-bridge-pavement | pavement | 107a2785 | 401 | 2816 | 2826 | 577 | – |
| prinsengracht-bridge-pavement | pavement | 01e0bffd | 543 | 3940 | 3220 | 394 | – |
| koningsplein-pavement | pavement | 7e17335c | 706 | 1468 | 2339 | 262 | – |
| keizersgracht-bridge-pavement | pavement | 8aaf01b7 | 577 | 2403 | 3223 | 543 | – |
| oost-indisch-huis-bridge | pavement | abbe7440 | 421 | 3205 | 3634 | 365 | – |
| oudezijds-voorburgwal-pavement | pavement | dc7836ba | 277 | 6873 | 3747 | 883 | – |
| warmoesstraat-road | road | 66ca4509 | 199 | 1748 | 5234 | 6169 | – |
| rozengracht-road | road | 0052abb2 | 1,182 | 173 | 747 | 251 | – |
| museumstraat-ground | ground | 9b6ab131 | 298 | 100 | 2555 | 2358 | – |
| rijksmuseum-passage | ground | 4f960194 | 512 | 720 | 523 | 760 | – |
| houthavens-wiborgeiland | ground | c57c04bc | 2,697 | 1265 | 4397 | 405 | 532 |
| sloterdijk-radarweg-rails | rails | bd03c59a | 5,592 | 1558 | 1164 | 156 | 2 |
| spaarndammerbuurt-rail-bridge | viaduct | 3ddc4cbf | 1,769 | 4926 | 2096 | 3870 | 92 |
| westerpark-rail-uncovering | rails | 0664edc9 | 1,812 | 1988 | 1159 | 138 | – |
| spaarndammerstraat-mound | ground | 1bf42726 | 1,817 | 4 | 89 | 2895 | 83 |
| ten-katestraat-sunken-slab | road | a631e11d 5ac45027 | 195 | 9486 | 8571 | 9529 | – |
| bilderdijkstraat-black-slabs | pavement | 33667bc3 | 393 | 192 | 2506 | 2838 | – |
| nicolaas-beetsstraat-lines | road | 17b8da22 | 380 | 219 | 2799 | 4556 | – |
| rembrandtplein-green-patches | ground | 53b04137 | 1,550 | 36 | 1101 | 1950 | – |
| de-ruijterkade-west | ground | f6a26c49 | 4,934 | 661 | 189 | 51 | 6 |
| ijdok-texture-fighting | ground | fc427560 | 289 | 5011 | 8535 | 5202 | – |
| jacob-van-lennepkade-bridge | bridge | fd835ca9 | owned | 4581 | 3010 | 448 | – |
| trapjesbrug-lijnbaansgracht | bridge | 3522b91a 70271a7e | owned | 4981 | 2250 | 757 | – |
| bullebakssluis-bloemgracht | bridge | d569ddf6 | owned | 244 | 1769 | 335 | – |
| rosa-overbeekbrug | bridge | f13db3ca | owned | 3804 | 4502 | 1422 | – |
| wiborgeiland-truss-bridge | bridge | e9b18f19 | owned | 983 | 8109 | 475 | – |
| blauwbrug-amstel-lattice | bridge | 38c3e49c | owned | 873 | 1154 | 283 | – |
| hogesluis-amstel-pier | bridge | 55185e2d | owned | 1655 | 702 | 158 | – |
| van-diemenstraat-plinth | ground | 707193ab | owned | 13631 | 5054 | 3415 | – |
| frederik-hendrikplantsoen-rails | rails | e60afc55 | owned | 507 | 906 | 456 | – |
| kinkerstraat-bridge-rails | rails | df3df7f5 | owned | 192 | 2506 | 1930 | – |
| brederodestraat-klinker | road | 3802ecd9 | owned | 7736 | 4040 | 7831 | – |
| nieuwe-hoogstraat-shadow | render | 4d29f506 | owned | 1810 | 2665 | 1471 | – |

What the screenshots show, by place group:

- **Haarlemmer Houttuinen rail viaduct** (10 notes, 2026-12-12/14). The place entry's `parts` name the groups:
  **the Eenhoornsluis deck** (1ac67000, 8dcca1ef, 9a94f2dd, 76b10d46): renders as water, a wall across the approach,
  see-through; **viaduct deck gaps** (2726e964, 895cd86f): gaps between the deck's strips overhead; a floating grey
  strip (b5131096); and the pavement crumpled up into the deck end (ceee65cd, eae7797a, d78b9d53). Census rank 1: the
  Haarlemmer Houttuinen bridge way (cycle, inferred deck, OSM w445997919 +4) has the street under lifted or missing by
  4.4 m and a 1.8 m end step; the rail viaduct itself (rank 11) a 1.5 m step at its west end.
- **Tussen de Bogen** (96773f34): the same viaduct further west; water under the arches, gaps in the deck.
- **A10 West / Jan van Galenstraat** (4b0c676d, beb400ef "should there be a bridge?"): the Jan van Galenstraat bridge
  ways over the A10 are `not a deck`: drawn on the relief, flush with the motorway under them (drawn clearance 0 where
  the deck ends' line says 5.3 m), and a 3.7 m saddle on the next piece. Elsewhere on the A10 West the
  census finds the same (ranks 9, 16, 21: the street under lifted, saddles of 4-6 m).
- **Pavement** (107a2785 "must fix city-wide", 01e0bffd, 7e17335c, 8aaf01b7, abbe7440): steps in the pavement on the
  canal-belt bridge ramps (> 5 cm poke 125-282 m2 within 40 m of each); dc7836ba, 66ca4509, 0052abb2 are street
  surfaces (Oudezijds Voorburgwal, Warmoesstraat, Rozengracht); 9b6ab131 and 4f960194 the Museumstraat and the
  Rijksmuseum passage.
- **Older, in progress**: c57c04bc (Houthavens torn ground; asks for a detector), bd03c59a (Radarweg over the Sloterdijk
  yard: census ranks 2, 3, 5), 3ddc4cbf (Spaarndammerbuurt rail bridge: 92), 0664edc9 (rails uncovering west of the
  Westerpark).
- **Other open ground notes**: 1bf42726 (Spaarndammerstraat mound by the rail embankment), a631e11d + 5ac45027 (Ten
  Katestraat sunken slab), 33667bc3 (Bilderdijkstraat black slabs), 17b8da22 (Nicolaas Beetsstraat lines), 53b04137
  (Rembrandtplein green patches), f6a26c49 (De Ruijterkade west: census rank 6, a footway on a 3.8 m saddle), fc427560
  (IJdok texture fighting), 9749f3b9 + 7f9ec75c + d3d4d950 (Buiten Oranjestraat junction flashing and overlap).

**Owned elsewhere** (the triage follow-up; table rows marked `owned`). Their defects are a floating structure, a
railing, rails, a plinth or a shadow, which the shard reading does not express, so no measure is invented: each place
has `shardM2: 0` and an `owner` naming the check that should pin it, and `check-ground-spots.ts` prints it `open` with
its reading and the owner, never failing on it.

| place | notes | what | owner |
|---|---|---|---|
| jacob-van-lennepkade-bridge | fd835ca9 | grey deck floats above and overhangs the red arch, stubs into the quay walls | bridge kit: `bridge-census.ts` floating ends, `bridge-feedback-pins.ts` |
| trapjesbrug-lijnbaansgracht | 3522b91a, 70271a7e | water gap between quay wall and ramp; grey diagonal seam across the brick deck | quay faces at the bridge opening (`wetFaces`), deck top material (`coveredTop`) |
| bullebakssluis-bloemgracht | d569ddf6 | dark slot between parapet and quay | bridge kit parapet against the quay (`bridge-feedback-pins.ts`) |
| rosa-overbeekbrug | f13db3ca | railing runs diagonally out over the water, gap at the stone end | `npm run check:bridge-railings` (`audit-bridge-railings.ts`) |
| wiborgeiland-truss-bridge | e9b18f19 | steel truss deck floats high over the far bank | deck ends: `bridge-census.ts` floating ends, `probe-deck-ends.ts` |
| blauwbrug-amstel-lattice | 38c3e49c | white beam lattice floats over the cycle path | bridge structure placement (bridge kit, movable-frame and bespoke-bridge pins) |
| hogesluis-amstel-pier | 55185e2d | grey outline and a lone plank in the river: a pier footprint without its deck | `piers.ts` / `piers.test.ts` |
| van-diemenstraat-plinth | 707193ab | pavement above the plinth, basement windows half buried | `reliefRegressions.ts` `PENDING_BASE_SPOTS`, `check-ground-cells.ts` |
| frederik-hendrikplantsoen-rails | e60afc55 | tram rails stop dead in the asphalt | `npm run check:rail-joins`, `railRegressions.ts` |
| kinkerstraat-bridge-rails | df3df7f5 | dozens of tram rails criss-cross the deck | `npm run check:rail-street`, `railCentre.ts` |
| brederodestraat-klinker | 3802ecd9 | multicoloured herringbone klinker (style question, low) | road surface material (`roadSurfaces.ts`) |
| nieuwe-hoogstraat-shadow | 4d29f506 | shadow acne on the kerb crawls as the rider moves | renderer shadow bias (a browser frame check, not the ground mesh) |

Census: none of these carries a census row. The census counts dry decks only (>= 6 m dry, at least half dry); these
bridges span water (the Wiborgeiland truss reaches the bank but is not half dry), and no dry chain lies within any
place's radius + 50 m (the nearest worst-defect points are 137-345 m away). The census was re-run with the places in
(4 shards, `--merge`): the top 100 and every rank are unchanged, and `feedbackRanks` in the top-100 JSON now lists the
bridge places with `best: null`.

Read and left out (not ground; for their own lanes): 35876a31 "random white box", 68427cca, efe909ed, df2059f4, fee44c49
(fronts and buildings around the Haarlemmer Houttuinen, part of the 18 notes there), 9a61e03a and c75f2445 (flicker on a
facade, Oudezijds Voorburgwal), 977fdcbd (lines on the Radarweg: road paint), 218082f3 and 36bb3f52 (routing), be2293bc
(the Kinkerstraat fronts).

## 5. Checks

- `npm run lint`: green.
- `npm run test:own-ground`: 503 tests, 502 pass, 1 skipped, 0 fail.
- `npm run check:ground-spots`: every G0, R2, front, quay and new feedback pin passes, and all 39 feedback places report
  `open` (27 at their reading, 12 owned elsewhere). **One failure, not from this lane**: `Korte Prinsengracht east quay at the Haarlemmer
  Houttuinen (434f9ae2): without kerbLevels 1.03 m (>= 3, the pin is live)` in `bridge-feedback-pins.ts`: with the fix
  on, the kerb is fine (1.05 m <= 1.3); the "pin is live" half no longer reproduces the bug with `kerbLevels: false`,
  so something else on main now keeps the kerb down. The code path is untouched by this branch.

## 6. Decisions for the integrator

1. **The ranking uses the queue.** Priority adds ride nearness from note positions and a 1.5 boost for a feedback
   place; without them A10 West ranks ~86-107. Keep it, or replace the note density with a real ride-route layer when
   one exists (the repo has none: `ridePriority.ts` is gebieden only). **Settled 2026-12-17: feedback note positions
   stand in for ride routes for now**, until a ride-route layer exists.
2. **The G0 gate is stale.** `audit-ground.ts --named` requires every G0 place in the top 50 tiles; they are now
   498-6,519. Either retire the gate or move it to the census (the feedback viaduct places all rank in its top 100).
3. **Registered records do not cap the relief.** 34 of 55 registered viaducts keep >= 1 m defects because
   `floorCaps` has no caller and `deckCaps` is unimplemented; that is the next ground v2 step and should go before
   adding more records.
4. **"Street under lifted or missing"** merges two cases the mesh cannot tell apart from a point query (the street
   drawn on the deck's level, or nothing but the deck drawn there): 102 viaducts. The top ones (Amsterdamse Baan,
   Westrandweg, Gaasperdammerweg, Gooiseweg, A10 West motorway decks) want a look in the game before work is planned.
5. **Notes**: no status changed. The 55 notes could be marked in progress against this lane's places, the integrator's
   call.
