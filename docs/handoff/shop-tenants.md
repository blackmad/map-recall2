# Handoff: shop-tenants (job A) — mistral/shop-tenants, 2026-12-23

## What you did (five lines)

Extracted who trades in each of the 867 ground-floor shop units (BAG, shop-ish use) on Haarlemmerdijk,
Haarlemmerstraat, Kinkerstraat, Jan Evertsenstraat, Ferdinand Bolstraat and Utrechtsestraat, and compared it with
the name the ride draws today (published `shop-templates.json`, note fixes included). Pass 1 fused a fresh Overpass
pull (2026-12-23, out meta) with the project's dated datasets (FSQ 2026-11-17, Overture 2026-10-21, horeca licences,
gemeenteblad, panorama sign reads). Pass 2 was a blind re-check: three subagents re-looked-up a random 5 of every 50
units (90 units) by web search only, without seeing pass 1. Every disagreement was investigated; confirmed
corrections and conflicts are recorded per line. Output: `docs/extraction/shop-tenants.jsonl` (867 lines) plus
`docs/extraction/shop-tenants-web-overlay.json` (40 web-checked lines); the repeatable pipeline is
`scripts/retail-ground/extract-shop-tenants.ts`.

## What you found (counts)

- **867 units** (Haarlemmerdijk 128, Haarlemmerstraat 108, Kinkerstraat 241, Jan Evertsenstraat 122,
  Ferdinand Bolstraat 141, Utrechtsestraat 127 — after excluding 5 upper-floor units with a numeric toevoeging).
- **Status**: same 508, changed 209, unknown 150, vacant 0, closed 0. (No unit on these streets has only-vacant or
  only-closed evidence; closed FSQ records all belong to *previous* tenants at the address.)
- Of the 209 changed: **85 name a different tenant than the game letters; 124 are units where the game draws no
  tenant name at all** while evidence names a business.
- **Confidence**: high 269, medium 418, low 180. 40 lines carry a web source retrieved 2026-12-23 (own websites,
  store locators, directories — the overlay file); 84 unknown lines have no evidence at all.
- **7 units are pinned by note fixes** (Haarlemmerdijk 21 Evenstars; Haarlemmerstraat 30/131 Shop 30, 110 Sukha,
  the Ekoplaza corner units 165/175, 179 Snackcorner; Jan Evertsenstraat 58 Akdeniz Reizen, 66 Ufuk). Recorded, not
  disputed; fresh evidence agrees on 4, is absent on 3.
- **Blind second pass (90 units, random 5 of every 50)**: substantive agreement **59/90 (65.6%)** — below the job's
  4-of-5 bar, so per the job I stopped and found out why (below), then corrected what could be corrected. Raw
  name-match agreement was 51/90; +4 where the blind answer confirmed the game's name while pass 1 was
  inconclusive; +4 pass-1 errors the blind pass caught and I fixed (below).
- **Why agreement was below the bar** (causes, with counts over the 39 initial non-matches):
  - *Suffix-unit artifact (~8)*: BAG units like `79A`, `126H`, `131A` rarely exist as such on the web; blind workers
    answered for the base number and said so ("suffix unconfirmed"). Both answers can be right for different units.
  - *Blind single-source answers (~7)*: workers themselves flagged low confidence (one directory, stale listings,
    one misread: "Coffee Room" at Kinkerstraat 11, which is at 110).
  - *Blind coverage gaps (6)*: worker found nothing where pass 1 had dataset evidence (LOVA, Art Dent, Greasy Spoon…).
  - *Genuine conflicts (~7)*: both sides have real evidence (Colima vs Copal at Utrechtsestraat 128; Ins & Outs vs
    Best Kept Secret at Kinkerstraat 96H; Magic Touch vs Queen G Nails at Jan Evertsenstraat 60H…). All now carry a
    note and lowered confidence where appropriate; each needs a street photo.
  - *Real pass-1 errors found and fixed (4)*: Kinkerstraat 55H (Radio Rotor closed definitively 2023-01-01 per NPO
    Radio 1 — FSQ's 2023-05 refresh was stale), Kinkerstraat 142H (Dr. Pieper there; Takumi Ramen is at 140A),
    Kinkerstraat 209 (Specsavers at 207-209; Pearle is at 211), Kinkerstraat 161 (VILA Clothes per Yelp 2026-09;
    our BEST STYLES rested on an undated Overture record).
- **The 20 most certain changes** (all web-checked 2026-12-23, high confidence unless noted):
  1. Haarlemmerstraat 142: KOFFIEHUIS → Hairstyling Manous
  2. Kinkerstraat 21H: SILKTHAI → Salumeria Italiana
  3. Kinkerstraat 58A: TEAHOUSE → Tea's Delight (own site)
  4. Kinkerstraat 71A: Vitaminstore → Poké Perfect (own site)
  5. Kinkerstraat 99: LOWIE KOPIE → "alles" Ongeregelde Goederen (Lowie's own site puts the printshop at 101-103)
  6. Kinkerstraat 142H: TAKUMI RAMEN → Dr. Pieper (Takumi is at 140A — wrong number in the game)
  7. Kinkerstraat 161: BEST STYLES → VILA Clothes
  8. Kinkerstraat 209: Pearle → Specsavers (Pearle is at 211 — wrong number)
  9. Kinkerstraat 237: ZEEMAN → Ferganza (own site)
  10. Kinkerstraat 256H: MAPFOUR → Intertoys
  11. Kinkerstraat 317: UNIVERSAL NAILS → Beijing Massage (Universal Nails' own site: 319 — wrong number)
  12. Ferdinand Bolstraat 1: PHOTOQBOOKSHOP → Salsa Shop (own site)
  13. Ferdinand Bolstraat 75: Rituals → Vodafone en Ziggo (Rituals moved to 23)
  14. Ferdinand Bolstraat 93A: RIPS VINTAGE → HEMA (Rips Vintage's own site: 112 — wrong number)
  15. Ferdinand Bolstraat 131: KELLYS EXPAT SHOPPING → Sessions Hairdressing
  16. Utrechtsestraat 82: RITUALS → Holland & Barrett (Rituals' own locator: 84hs)
  17. Jan Evertsenstraat 129A: HAARSALON → Haarsalon Beauty – Kingsway Beauty Wholesale (medium)
  18. Kinkerstraat 110H: ROOM → Coffee Room — *same tenant*, lettering should read COFFEE ROOM
  19. Utrechtsestraat 34C: SAMS E SAMS → Samsøe Samsøe — *same tenant*, misspelled brand
  20. Haarlemmerdijk 26H: AVALON PLANTS → VkusVill (medium; CONFLICTED — Avalon's own site could not be verified,
      see below)
- Also found: **Ferdinand Bolstraat 112H** — the game letters RIPS VINTAGE there too, and that one is *correct*
  (Rips' own website confirms 112); the error is only at 93A. **Utrechtsestraat 14H** — the game's HUNTER'S is
  current: coffeeshop Sevilla was renamed Hunter's Downtown at the same address (FSQ/Overture still carry the old
  name). **Haarlemmerdijk 1A** — likely the Kaasland cheese shop (KvK + OSM 2026-10-03) while the game letters
  Albert Heijn across the whole pand.

## What you are unsure of

- **~20 hard conflicts remain** (listed per line in the jsonl notes, each flagged "street photo advised"): e.g.
  Utrechtsestraat 26 (Mochi vs New Balance), 128H (Colima vs Copal — the live licence names Colima at 128-H),
  Kinkerstraat 96H, 273 (three different claims), 49H, 390H, 11; Jan Evertsenstraat 60H, 100H; Haarlemmerdijk 40,
  26H; Haarlemmerstraat 38A, 124B; Ferdinand Bolstraat 15H. Dataset evidence and web directories genuinely disagree
  on these; I did not guess.
- **Haarlemmerdijk 21 (Evenstars, pinned)**: web shows both Evenstars and Mary-Ann Lingerie associated with the
  address; David's 2026-12-19 ride note pins Evenstars — recorded, not disputed.
- **Haarlemmerdijk 26H**: FSQ 2026-09 names VkusVill; OSM 2025-03 names Avalon Plants; a web search claimed
  Avalon's own site lists Haarlemmerdijk 26 but a direct fetch of avalonplants.com/pages/store-locations
  (JS-rendered) could not confirm it. Newest dated evidence leads per the job's rule; confidence capped at medium.
- **Suffix units generally**: BAG letters/toevoegingen (H, A, B…) often don't match marketing addresses; per-unit
  attribution for multi-unit panden is the weakest part of this extraction.
- **Blind-pass coverage**: 90 units re-checked, not the full 867; the job's factory model (a worker per batch of 50)
  was approximated with dataset fusion + targeted web checks + one blind sample, in a single session.
- **14 units span multiple panden** (bag-units joins their ids with commas); `building_id` keeps the full
  comma-joined list, as in the source. 5 upper-floor units with numeric toevoeging were excluded (project rule).
- Pass 1 is only as fresh as its inputs: OSM pulled 2026-12-23, FSQ 2026-11-17, Overture 2026-10-21, licences
  2026-11-28, gemeenteblad 2026-12-20, panorama reads 2024–2025.

## Commands to repeat it

```bash
git switch mistral/shop-tenants
npm install
# fresh OSM pull (one request per tag, slow; saved under .cache/, gitignored):
curl -A "map-recall2-shop-tenants-extraction/1.0" -g "https://overpass-api.de/api/interpreter" \
  --data-urlencode 'data=[out:json][timeout:120];nwr["name"]["addr:street"~"^(Haarlemmerdijk|Haarlemmerstraat|Kinkerstraat|Jan Evertsenstraat|Ferdinand Bolstraat|Utrechtsestraat)$"](52.34,4.80,52.40,4.95);out meta;' \
  -o .cache/retail-ground/overpass-shoptenants-20261223.json
# (plus overpass-st-{shop,amenity,craft,office,healthcare}-20261223.json, same bbox, one tag each)
node --import tsx scripts/retail-ground/extract-shop-tenants.ts \
  --overlay=docs/extraction/shop-tenants-web-overlay.json
# writes docs/extraction/shop-tenants.jsonl and prints the counts
npm run lint   # green on this tree (recorded as tree 10ff4b988e1b)
```

The blind second pass: sample 5 random units per 50 lines of the jsonl (seeded RNG, seed 20261223), hand the
addresses to a worker that may only use web search, compare answers with `looseSameName`.

## What you would do next

1. **Street-photo the ~20 flagged conflicts** (city panoramas, api.data.amsterdam.nl) — they are the difference
   between this list and a fully verified one; each jsonl note names the address.
2. **Fix the 16 web-confirmed wrong names/numbers** in the extract (top-20 list above), especially the wrong-number
   cases: Takumi Ramen (140A not 142H), Pearle (211 not 209), Universal Nails (319 not 317), Lowie Kopie (101-103
   not 99), Rips Vintage (112 not 93A), Rituals (moved from FB 75 and Utrechtsestraat 82).
3. **Letter the confirmed same-tenant names properly**: COFFEE ROOM (Kinkerstraat 110H), Samsøe Samsøe
   (Utrechtsestraat 34C), and give names to the 124 units where the game draws none but evidence names a business.
4. Re-run the blind pass on the remaining ~780 units with more workers (the job's batch factory) before treating
   the medium/low-confidence lines as settled.
5. Feed the confirmed changes back through `scripts/retail-ground/apply-note-fixes.ts` as note fixes, so they are
   pinned with their evidence like the existing ones.
