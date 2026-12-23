# Handoff: house-fronts (job C) — STOPPED at the self-test gate

## What I did
Built the panorama fetch pipeline (`scripts/postwar-fronts/fetch-photos.ts`, same wall/pano selection as
`scripts/postwar-kit/sample-photos.ts`), fetched aimed thumbnails for 20 fronts that already have stored
readings, read all 20 **blind** (answers untouched until every read was recorded), then compared.
**The self-test failed the job's bar (fewer than 16 of 20 agree), so per the job rule I stopped before
reading any of the 100 unread fronts.** No game code changed.

## What I found
- Self-test agreement (20 fronts, `docs/extraction/house-fronts-selftest.jsonl` + `-comparison.md`):
  **material 13/20 strict, 16/19 lenient** (render≈painted counted as agree); **balcony yes/no 16/19**
  (the 3 misses are `french` railings I saw and described but scored "no full balcony" — a vocabulary
  mismatch, not a seeing error); **storeys 10/19** vs round(heightM/3), a *derived* estimate that is
  confounded (the aimed wall can be a lower wing of a taller pand); **all three fields agree: 7/19**.
- Failure pattern: at thumbnail distance I confuse **render/paint with brick and concrete** (5 of the
  material misses are stored `render-*` read as brick/concrete/panel); summer foliage hid 2 fronts
  completely or partly; 1 front (Hoofdweg 458-576) was aimed at a low wall and I could not tell which
  building was the pand.
- Path corrections (job notes vs repo): `scripts/postwar-fronts/readings.json` does not exist — the
  earlier readings are `src/canalRecall/postwarKit/measured-fronts.json` (60 fronts) plus
  `feature-reads.json` (92), `corrected-walls.json`, `sibling-features.json` (351 known pands total).
  `scripts/postwar-fronts/census.ts` does not exist; the post-war population I could verify is
  **151 unread 1945-1984 housing candidates** in `docs/reports/ordinary-backlog-20261120.json`
  (the notes' "~1,360 citywide" is unverified — no census script found).
- The fetch pipeline works: 20/21 self-test photos fetched (1 skipped: oblique 36° > 35° limit,
  replaced), panoramas from api.data.amsterdam.nl via the shared `.cache/pand-reference`.

## What I am unsure of
- Whether a better method (zoomed wall crops for material, winter panos, explicit french/juliet
  vocabulary) would pass the bar — untested; the job says stop, so I did not iterate.
- The storeys comparison itself: heightM/3 is a crude derived estimate, so 10/19 may understate or
  overstate my real storeys accuracy.
- The notes' ~1,360 unread rows citywide: I could not reproduce that count from any script in the repo.

## Commands to repeat
- Fetch photos for a set: `node --import tsx scripts/postwar-fronts/fetch-photos.ts --set=selftest`
  (ids in `scripts/postwar-fronts/id-list.json`; output `artifacts/postwar-fronts/photos/<id>.jpg` +
  `photos.json`; cache `.cache/pand-reference`).
- Rebuild the self-test evidence: `python3` comparison over `docs/extraction/house-fronts-selftest.jsonl`
  against `src/canalRecall/postwarKit/measured-fronts.json`.

## What I would do next
1. Re-run the self-test with **zoomed wall crops** (material close-ups) and **winter panoramas**
   (fetch-alternates pattern in `scripts/postwar-kit/fetch-alternates.ts`), and score `french` as a
   balcony type, not a yes/no.
2. Only if that passes 16/20: read the 100 unread fronts (ids already queued in `id-list.json`,
   set `batch`), write `docs/extraction/house-fronts.jsonl`.
3. Find or write the missing citywide census for 1945-1984 housing to verify the ~1,360 figure.
