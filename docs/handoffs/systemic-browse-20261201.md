# Systemic browse, 2026-12-01 (audit lane `lane/systemic-browse-20261201`)

David asked for a browse of the game to find systemic faults in rendering and measuring: faults that recur across the city, not one-off houses. This is an audit only. Nothing in the game was changed.

## Setup

- **Pose.** Own engine (`?engine=own&ride=free`), Free Ride, David's street-level chase pose: chase camera, tilt +15, zoom multiplier 1.43, 1352 x 761 at dpr 1. This is the pose `free-ride-hitches.mjs --real` uses. The eye sits about 25 m up and about 99 m behind the rider.
- **Places.** 22 places: canal belt, Jordaan, De Pijp, Oud-Zuid, Oost, Magere Brug, Amstel station (meant as Berlagebrug), Dam, Rembrandtplein, the IJ (De Ruijterkade, Piet Heinkade, Java-eiland), Kattenburg, the Singelgracht, and the ring edge (Bos en Lommerweg, Amstelveenseweg).
- **Verification places.** 5 more places, for the faults the measurements found.
- **Frames** are under `artifacts/systemic-browse/`. That folder is gitignored, so the frames stay local and are not in the repository:
  - `run1/<place>.png`: the frame.
  - `run1/<place>-flicker.png`: the z-fight map.
  - `run1/analysis.json`: every number below.
  - `verify/`: the verification places.
  - `tiers/` and `trees/`: tier and tree maps.

### Tools added (`scripts/audit/`)

| Script | What it does |
|---|---|
| `systemic-browse.mjs` | Pose, settle and frames. Measures in the page: footprint base against the relief, trees and furniture against the ground's water (`GroundStore.wetAt`), and `frameDriftM` (linear building frame against exact Mercator at the rider). |
| `systemicBrowse.ts` | Analysis: the z-fight map, base statistics, drawn top against 3DBAG ridge using the worker's own builder (`buildFeatureChunk`), and tier and tree shares (`--tiers`). |
| `tier-split.mjs` | Hides near, baked, far, landmarks, ground or trees in turn, so each can be diffed. |
| `wet-points.ts` | Node only. Tests every municipal tree and street-furniture item against the ground's water: once at its data position, once where the layer draws it. |
| `contact-sheet.mjs` | Grid of frames. |

The z-fight detector renders the same frame twice. The second time only the clip depth is remapped (`d' = 0.9 d + 0.05`). Screen positions, shading, fog and shadows stay put, so the only pixels that change are surfaces within depth precision of each other. A third frame with no change at all gives the temporal floor.

To reproduce:

```
PORT=4503 /tmp/canal-pw.sh node scripts/audit/systemic-browse.mjs artifacts/systemic-browse/run1 --settle 45 --sweep
node --import tsx scripts/audit/systemicBrowse.ts artifacts/systemic-browse/run1
npx tsx scripts/audit/wet-points.ts [--box=w,s,e,n]
PORT=4503 /tmp/canal-pw.sh node scripts/audit/tier-split.mjs artifacts/systemic-browse/tiers [--places all] [--groups trees]
npx tsx scripts/own-ground/probe-deck-ends.ts --box=4.78,52.32,5.02,52.42
```

## Findings, ranked by how visible they are to a rider

### 1. Trees, lamps, landmarks and the rider are drawn north of the buildings and ground, by up to 4–6 m in the south (measured)

**What.** The buildings and the own ground use a linear local frame: `threeBuildingFeatures.ts:584-585` (110,540 m per degree north) and `buildingProjectionScale.ts:16-27`, which is compensated only at the origin (4.9, 52.37). Several other layers place each point by exact Web Mercator with `MercatorCoordinate.fromLngLat`:

- the trees: `public/canal-drive/js/inventory-trees-source.js:293`;
- street furniture: `street-furniture-source.js:168`;
- GLB landmarks: `signature-landmarks-source.js:1350`;
- the player vehicles: `player-vehicles-source.js:185`.

The two frames differ by the second-order Mercator term, ½·tan φ·d²/R. The offset is purely north–south and grows with the square of the distance from 52.37.

**Measured in the running game** (`frameDriftM` in `verify/*.json`):

| Place | Offset (buildings and ground against exact Mercator) |
|---|---|
| Westerdok | −0.23 m north |
| Ferdinand Bolstraat | −0.48 m |
| Zuid, Schinkeleilanden | −0.89 m |
| Zuidoost, lamps | −2.88 m |
| Zuidoost, pollard row | −4.00 m |

East–west stays at 0.00. Analytically the offset is 1.3 m at the Zuidas, 2.0 m at 52.33 and 52.41, and 6.2 m at 52.30.

**Consequence: trees on water.** `wet-points.ts` tested 310,981 municipal trees and 134,175 furniture items against the ground's water:

| Area | Trees on water at data position | Trees on water where drawn | Furniture at data position | Furniture where drawn |
|---|---|---|---|---|
| Whole city | 1,997 | 4,479 | 745 | 916 |
| South box (52.30–52.345) | 439 | 1,159 | 84 | 145 |
| Zuidoost (52.28–52.33) | 224 | 1,187 | 25 | 102 |

The drift adds the extra 2,482 trees on water city-wide; in Zuidoost it multiplies them by 5.3.

**Frame.** `verify/zo-knotbomen.png` (Zuidoost, about 4.9306 E, 52.3131 N): a row of trees stands in the ditch, and a crown stands on the roof of the orange building on the left.

Landmark GLBs are anchored the same way, so a Zuidoost or Zuidas landmark sits that far north of its hidden footprint and the ground. This follows from the code; I did not verify it in a frame.

**Suggested lane (domain / presentation, small).** Choose one projection. Simplest: project the point layers through the same linear local frame (`toLocal`, then `buildingMercatorFromLocal`) instead of `fromLngLat`. Alternatively, give the buildings and ground an exact Mercator mapping (more work: the whole ground and baked cells are in the local frame).

Named regression pins are ready in `systemic-browse.mjs` `VERIFY`:
- `zo-knotbomen` (Zuidoost pollard row, `ams-963006`…`963011`);
- `zo-lamps` (`bgt-G0363.38f7cc69…`);
- `zuid-trees` (`ams-949590`…).

A gate should assert `|frameDriftM| < 0.1 m` at those three places.

### 2. Crowns and blocks between the camera and the rider (measured, depends on the pose)

**Rider hidden.** At David's pose the rider is hidden behind geometry in 7 of 22 frames; the game shows only the yellow X-ray silhouette:
- buildings: Bloemgracht, Keizersgracht/Leliegracht, Cornelis Schuytstraat area, Javaplein, Rembrandtplein;
- a tree: Ferdinand Bolstraat, Linnaeusstraat.

Part of this is my placement. A heading not along the street puts the 99 m chase eye over a block, so take the building cases as an upper bound. The tree cases are on straight streets.

**Tree crowns.** Share of the frame that tree crowns cover, from hiding the tree layer (`trees/tiers.json`; the diff includes tree shadows, so read it as an upper bound):
- median about 10 %;
- Herengracht 24 %;
- Wibautstraat 21 %;
- Kattenburgerstraat 25 %;
- Linnaeusstraat 47 %.

In `run1/linnaeusstraat.png` one low-poly crown fills about 40 % of the screen, between the eye and the rider. The Herengracht frame has another in the bottom-right.

**Cause.** `engine/cameraClearance.ts` only clears measured building footprints (lines 1-12). Nothing fades or clears a crown on the eye-to-rider sightline.

**Suggested lane (presentation).** Fade or dither crowns within the eye-to-rider sightline cylinder, or within about 30 m of the eye. Optionally, let the clearance pitch rule also count tall crowns. Gate it on `tier-split.mjs --groups trees` shares at Linnaeusstraat and Herengracht.

### 3. Trees and street furniture placed on water in the data itself (measured)

Apart from the drift above, 1,997 trees and 745 furniture items (719 lamps, 14 containers, 12 shelters) already stand on the ground's water at their own lng/lat.

Neither layer filters against water: no water test appears in `inventory-trees-source.js`, `rendererShared/treeCells.ts` or `street-furniture-source.js`.

- Canal-belt box: 134 trees and 249 furniture items. Most of the lamps are on bridges or decks, which is legitimate, so the furniture count overstates the fault.
- Examples: trees `ams-4778436`…`4778441` (a row at 4.8646 E, 52.3758 N, Kostverlorenvaart); shelters `bgt-G0363.210e4012…` and `…94f9ca47…` at Westerdok (4.8770 E, 52.3832 N).

**Suggested lane (content/data, or in the layer).** Drop a tree whose trunk point `GroundStore.wetAt` and not a deck; snap furniture onto the deck or quay. Pin `wet-points.ts` counts per box as a baseline that may only go down.

### 4. Bridge deck ends that float (measured offline, not framed)

`scripts/own-ground/probe-deck-ends.ts` over the whole city (4.78–5.02 E, 52.32–52.42 N): 60 of 1,580 measured decks (3.8 %) still have an end that floats after the reach:
- 58 are "over water 12 m past the deck";
- 2 are 2.1 m off the bank: `OSM168588073` and `OSM160237533`.

The centre box has 5 of 250. Repeat offenders:
- both ends float: `BRU0172`, `BRU0232`, `BRU0275`, `BRU0388`, `BRU0390`, `BRU0511`, `BRU1893`, `OSM38282912`, `OSM796936487`;
- one end floats: `BRU0001`, `BRU0252`, `BRU0831`, `BRU0891`, `BRU1801`, `BRU2197`, `BRU2430`.

The game's own `ownGround.status().lastBuild.bridges.floating` lists `OSM38282912` near the Herengracht pose.

The probe runs without `deckWidth`; the game has `reachDeckWidth` on, so its numbers may differ slightly.

- Output: `artifacts/systemic-browse/deck-ends-city.txt` and `deck-ends-centre.txt`.
- Cause: `ownGround/decks.ts:65-101`, where the reach stops at `DECK_REACH_MAX_M = 12`.

**Suggested lane (ground/bridges).** Frame the top 10 against the panorama. Most are water polygons drawn under the approach, so the fix is to extend the reach or cut the water.

### 5. Building heights: source fields disagree (measured)

I built 4,249 BAG pands at the 22 places with the worker's builder and compared the drawn top with the 3DBAG ridge in `bag-tiles`:
- the median difference per place is between −0.6 and +0.6 m;
- 8.1 % are more than 2 m low;
- 10.0 % are more than 2 m high.

By roof shape: gable +0.17 m (1,677), no roof shape −0.60 m (798), pitched −0.18 m (704), parapet −0.55 m (332), mansard −0.69 m (199), `gabled` −2.24 m (29).

City-wide, `bag-tiles` `height` exceeds `ridge` by more than 2 m on 3.3 % of pands that have a ridge (5,016 of 150,180). Example: `NL.IMBAG.Pand.0363100012165111` near the Herengracht has height 23.77 m and is drawn at 25.4 m, but its ridge is 10.1 m. Only 150,180 of 350,965 pands carry a ridge at all.

**Suggested lane (content/data).** Reconcile `height` against `ridge` and `eaves`. Decide which field wins where they disagree by more than 2 m, and list the outliers for a panorama check. This is not urgent: the row-coherence clamp hides many of them.

### 6. Footprint bases (measured, minor)

Of 8,072 footprints around the 22 places, 264 (3.3 %) sit more than 1 m above the lowest relief at a ring vertex. The wall feet drape down to 3 m on fronts (`placement.ts:52`, `FRONT_MAX_RAISE_M`).

- None is more than 3 m, but several OSM `w…` buildings sit exactly at the 3.00 m cap, which suggests their walls do not reach the relief:
  - `w754324679` and `w754324681` at Museumplein;
  - `w1088839239` and `w1088839240` at De Ruijterkade.
- Only 4 footprints are buried by more than 1 m.
- A MultiPolygon pand takes its base from its first polygon only (`engine/ownWorldView.ts:1044`); 5 were seen.

**Suggested lane (ground).** Frame the four capped `w…` buildings, and take a MultiPolygon pand's base from all of its rings.

### 7. Not systemic, or not found

- **Z-fighting.** The depth-remap test moved at most 0.6 ‰ of pixels at every place, against a floor of 0. The worst were Berlagebrug/Amstel station (0.59 ‰) and Albert Cuypstraat (0.38 ‰), all on distant rooftops. The city-wide generic-mesh audit (`audit-building-coplanar --all`) finds 16 conflicts, all under 0.63 m² (`coplanar-all.txt`). Earlier lanes have cleaned this up.
- **LOD tiers.**
  - Share of the frame at David's pose: the near tier draws 12–49 %, the baked tier about 1 % (horizon only), far shells 0 %.
  - Mean colour: baked buildings average a cool grey (luma about 145–155 against about 110–120 near, chroma 23–39); most of that is fog.
  - Visible: at Bos en Lommerweg the baked horizon blocks are windowless grey slabs (`tiers/bos-en-lommerweg-all.png` top band) behind brick near rows. This is low priority.
  - Pops: the `--sweep` frames (`run1/*-sweep-*.png`, 25 m steps) were captured; I have not analysed them.
- **Missing buildings.** `building-tiles` lacks 2 of BAG's 350,965 pands, and no gaps showed in the frames. My in-page "missing" count compared BAG with the near-tier feature list only. Baked cells draw the rest, so that count is not evidence; ignore `analysis.json` `missing`.
- **Quay walls and water edges** looked right at the Herengracht, Java-eiland, Nassaukade and IJ frames.

### Not covered

- **Shadow acne.** The depth remap does not move shadows. I saw none by eye.
- **Windows crossing floor lines and doors at the wrong height.** These are kit-level and need close frames; none stood out at this pose.
- **Labels or HUD leaking the answer.** Only Free Ride was browsed, where the HUD naming the current street is intended. The quiz path still relies on `tests/e2e/dutch-ride.spec.ts` and `engine/spoilerSources.ts`.

## Suggested lanes, in order

1. **One projection for point layers.** Trees, furniture, landmarks and vehicles through the linear frame (finding 1). Small, and the most visible fix in Zuid, Zuidoost and Noord. Gate on `frameDriftM` at the three `VERIFY` places.
2. **Crown fade on the camera sightline (finding 2).**
3. **Water filter for trees and furniture (finding 3).** Can share a lane with 1.
4. **The 60 floating deck ends (finding 4):** frame them, then fix the reach or water.
5. **Height-field reconciliation (finding 5).**
