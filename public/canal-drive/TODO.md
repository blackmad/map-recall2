# Canal Recall — what is left

The work board. Everything finished lives in `HISTORY.md`; this file is only
things that are not done. Keep it current in the same change that moves an
item, not afterwards.

Ordered by one rule: **a learning game that teaches the wrong thing is broken
in a way that a plain-looking one is not.** So correctness of what the game
teaches outranks the depth of what it teaches, which outranks how it looks.
Within a tier, cheap-and-blocking comes before expensive-and-isolated.

Building / façade / 3D mesh work is owned by other agents — do not queue it
here. Their design notes stay in `BUILDING_*.md`, `FACADE_*.md`, `LOD.md`, and
`HISTORY.md`.

---

## Smooth rides, no pop-in, room for the whole city (P1, 2026-12-31) — HISTORY "House detail on a phone arrives earlier"

The plan and its targets: https://claude.ai/artifact/Ng4R1pVg5mTuTPu9kyisbn. Left, in order:

- **Ready-made houses, near and far** (HISTORY "The far city as light ready-made pieces", "Ready-made house detail: a trial, off"): built and published by `finished-houses.yml`, behind `?finishedHouses=all` (`1` detail, `far` far shells). In the cloud the phone's building worker has next to nothing left to do, and with `?restBuilder=1` it is ended meanwhile (HISTORY "The building worker rests").
  Left: after the first build with far shells and rooms (index version 2), David rides "Compare ready-made houses" on /phone-test; then on or off for good. Detail alone, 31 Dec, two tests: no clear gain in pauses (24 against 22). Computers (z16 squares) have no files.
- **Hitches on the phone come first** (David, 31 Dec). Next: fewer memory clean-ups. Kept on the page: about 2.35 million arrays and objects; outlines, street corners and row house records are number lists since 2 Jan (HISTORY), some 500,000 fewer. An iPhone ride must show the gain (`/phone-test?start=try&sides=|flatTables=0`) before more tables follow: the ground store, 73,000 street pieces, trees, tables in the buildings bundle. Safari cleans up a quarter as often since it no longer smooths the canvas itself (HISTORY). Largest source of thrown-away memory: planning the ground on the page (about a quarter); next step, if David's ride still shows pauses, is a plan that comes with the finished ground files. After the fixes of 31 Dec are live: one ride of the phone test, which now names each pause.

- **Room for the workers' memory on a phone** (HISTORY "Fewer memory clean-ups in the workers"): ride `/phone-test?start=try&sides=|groundRoom=1` on the iPhone. On for phones if the picture stands still at least a quarter less and less in at least three of four pairs; else take it out.
- **Hitches on the phone come first** (David, 31 Dec). Next: fewer memory clean-ups. Kept on the page: 5 million small objects, of them 0.9 million coordinates of building outlines, 1.1 million of data in the buildings bundle, 0.5 million each for the ground and the trees. Safari cleans up a quarter as often since it no longer smooths the canvas itself (HISTORY). Largest source of thrown-away memory: planning the ground on the page (about a quarter); next step, if David's ride still shows pauses, is a plan that comes with the finished ground files. After the fixes of 31 Dec are live: one ride of the phone test, which now names each pause.
- **The phone's frame under 16.7 ms**: on David's iPhone (31 Dec) half the frames take 17 ms; the slow ones mostly wait for the graphics chip. The far map's streets are skipped from the saddle now. Largest left there, of 265 draws: ground 64, trees 52, houses about 70 with half of all triangles; then the bike's 14 and the HUD's redraw. Ride `?farLines=1` against the plain address on the iPhone. Also to ride: `?tileDraw=spans` (fewer, larger draws; same picture): faster, then make it the phone's default, slower, then triangles are what counts. Phones draw far houses plain (HISTORY "Phones draw far houses plain"). Simpler paving (`?simpler=ground`), which David also wants, needs a level between `full` and `touch` in `groundCell.ts`: coarse kerbs and drapes, but park lamps, benches, play pieces, bollards and fences kept, and the full cross-section of the road (the coarse one shows a faint crease on the Jacob van Lennepstraat, 52.366683,4.874735). That builds the whole city's ground again, so do it with the next change that does.
- **A start that does not grow with the city**: the building list is 0.58 MB (HISTORY "The building list without its outlines") and still grows about 0.25 KB a building. Next largest: credits 55 KB, ids 32 KB, versions 35 KB.
- **Ordinary hand-made houses in the same squares**, then a stress scene at the density of a finished city.
- Computers rebuild some near squares twice while the city streams in (7 of 31 jobs in one ride, 16 of 91 s of worker time): find out why.

## Old houses that lean and sag (P3, 2027-01-02) — a trial, off, `?crooked=1`

`src/canalRecall/crooked/crooked.ts` bends a finished old house as a whole (front out to the street, floors sunk to one side, shared walls out of plumb), with a dark joint behind each seam. David picked the strength on 2 Jan 2027 ("Twice as strong"), which is now `1`. About 0.9 % more triangles near the Westerstraat, no extra draws; not ridden on a phone. `scripts/crooked/measure.ts` counts and looks for slits at the seams. Houses with a hand-made model stay straight and their neighbours know it (`crooked/modelled.ts`). Blocks of 1850 and later built as one (`wallRun`) stay straight too (David on the Marnixstraat, 2 Jan 2027). Left before it could go citywide:

- Slits: 177 of 45,183 sight lines at seams near the Westerstraat (24 by chance on straight houses); two houses with odd outlines make 67 of them (pands ...168812, ...173431).
- The ready-made cells and house files hold straight houses; the flag switches them off. They need the bend built in.
- A ride on David's iPhone.
- The lean is made up from the building year; no measured lean is open to us.
- All windows of a house tilt together: they are painted on one wall.

## Where the building models are kept (P2, 2026-12-31) — HISTORY "Building models leave the site"

- Before a second models project (at 18,000 files, about 38,000 covered buildings): the models are 776 MB in git and the whole city would be near 10 GB; decide where they are kept.

## Gaps and flicker: the ground's last pass (P1, 2026-12-25) — HISTORY "One owner for every spot of ground"

The plan is to end patches between pairs of layers: one pass over a finished ground square (`groundResolver.ts`), proven by a validator (`groundValidator.ts`).
It is built and off (`?groundWhole=1`). It goes on when the trial squares (-5_-3, -1_1, -2_-2, -2_0, -1_-1) meet all four conditions; no limit goes up for it.

- **Not on yet (28 Dec):** 100 rider views over the five squares have 7 faulty with it and 6 without. Better or worse only by a hair: `wrong` falls 16 % in area, `steep` rises 13 % (strips a hand wide whose
  heights are joined to their neighbour's, 52.36832,4.88791 and 52.37588,4.88049). What it is for, two surfaces fighting over one spot, is rare in a still picture; count it in `flicker.ts` rides before deciding.
- **Cost:** none for a rider's computer (it runs in `build-finished-ground.ts --repair` only), files 1.4 times as big (2.2-2.4 to 3.3-3.6 MB a near square). Phones: left out (`repairLater`), it would give them half as many
  triangles again and files 1.8 times as big.
- **Viaducts, 88 of 209 looked at:** three fail with it that pass without: `parnassusweg-ring-decks` and `auto-jan-van-galenstraat-3959-226` (deck-level road drawn at ground level), `auto-cycleway-layer-2-1624-2709` (a deck-end
  step of 18 cm). Six of the Ringweg are over their edge limit, `auto-ringweg-west-3399-3424` most (139 against 91 m2).
- **Squares over their limits since 27 Dec** (nightly: 264 to 312 squares; six of them measured before and after). (1) `mismatch` of 5_-1, 438 m2: the count changed, not the ground (0c901ea4f2: a standing bridge's end is no
  longer `deckless`, what was there now counts as `mismatch`). (2) `steep` of 5_-1, 48 of 54 m2: the paved strip along the quay (`cornerPaving.ts`), which counts where bare land did not. (3) `steep` of -2_-3, 19 of 20 m2: a paved
  yard shows its own slope where an OSM street gave way to it (`streets.ts` `yard`, 52.351544,4.871209); smooth yards as streets are. 8_-5, 8_2, -5_3 and 2_-2 were over by the same amount before (within 4 m2).
- **Beside railways at Centraal** the ballast and deck tops still overlap, and pieces that cross two squares are only closed on one side.
- **Steep relief under real streets, no deck there:** -8_3 (port yard, 52.403621,4.796821), 10_-5 (brick parking), 8_2 (Uitdammerdijk). Give them a level or smooth them.
- **Test places from the weird-ground lane:** the bank beside the Houtmankade (52.38640,4.88262, heading 180: paving and grass tear through each other), the heaped pavement at Tussen de
  Bogen, the brick wall on the bus-station side of Centraal, the flickering alley floor in the Museumkwartier.
- **Nieuwezijds Voorburgwal, the green strip between the tracks** (52.371397,4.890828 heading 330): drawn as one waist-high flat green block; the 2025 street photo shows low mixed planting and grass beside the tram. Same view: a blank dark red slab on the tall cream house at the right, a windowless tan block behind the houses at the left, shop signs without letters.
- **Cornelis Lelylaan, both tram bridges** (52.35782,4.84213 and 52.35815,4.84286): the street meets the deck at 3.97 m and dips to 3.2 m within 5 m. Let the ramp ends run on at
  deck level; the gravel patches of PR 763 can go then.

## The rest of the Middenweg, house by house (P2, 2026-12-28) — HISTORY "The Middenweg's shopping stretch, house by house"

- Done: the Ringdijk to the tram stop (3-57 and 14-54). David: "start with shopping stretch, put the rest on backlog".
- Left, in this order: 56-64 and 59-75 at the tram stop, then the even side 72-168, then the odd side from 77 on and 324-564. Check `scripts/block-face/faces/*/install.json` and the catalogue first: some houses already have a model.
- How: one line per house in `scripts/landmarks/middenweg-builder.ts`, its helpers (`helm`, `curled`, `edged`, `rounded`, `dug`, `strip`) fit the rest of the street too; tenants go in `shopNoteFixesMiddenweg.ts`.
- To look at again: Dille & Kamille (13-17, boarded up on the photo of June 2025), the name of the bicycle shop at 5, and who moved into 20.

## The riding screen: what is left (P1, 2026-12-27) — HISTORY "The riding screen looks like the street"

- **The painted arrow** (HISTORY "An arrow on the road shows which way you go"): it is for the turn buttons only. Riding with the stick or the keys has none, nor has the boat. In `test:street-follow` 1 arrow in 166
  is not kept, where short ways of a junction lie within a few metres (Stadhouderskade, 52.3578, 4.8893).
- **Settings sheet and report form on a phone** still have the cream paper and copper look (31 Dec); the pause card that opens them is a white plate.
- **Place pictures:** about 1,150 streets whose story is newer than the last run show their photo, or no picture. `node --import tsx scripts/place-pictures/build.ts --kind=street --part=1/2` and `2/2` (9 s each, it goes on where it stopped), look at them, then `--publish`. New stories for new places need the same.

## The low view as the phone's default (P1, 2026-12-26) — HISTORY "A low view behind the bike on phones"

Since 27 Dec the phone's `chase` is the tilted view from above (HISTORY "The phone's view from above shows the fronts"), which draws less than half of the old one: ask David which of the two should open first before changing it. Set `PHONE_CAM_DEFAULT` (engine/fpsCamera.ts) to `'close'` once `/phone-test` on a real iPhone has ridden `chase`, `close`, `fps` and `chase` again (after PRs 941 and 944 are live), and the low view has no more slow frames, no longer stalls and no lower final sharpness than `chase`. David picked the view itself (first-floor height) on 26 Dec. Riders who chose a view keep it. Also
left: look at the IJ ferry in it (its distance is worked out, not seen), and the `applyAerialPower` line under the Bright light below, which holds for this view too.

## House fronts on the Prinsengracht near the Amstelveld (P3, 2026-12-26)

At 52.362893,4.888017 heading 317, read against the 2025 street photo: the dark house with the high steps has a flat black hole for a door and a plain white cornice (the photo shows hoist beams), and the orange house beside it has a nearly blank white ground floor. Also check which house carries the white bay window. No one has these yet.

## Buildings look flat on phones: what is left (P1, 2026-12-27) — HISTORY "Hand-made buildings keep their colours on phones"

David (27 Dec): buildings look flatter on the iPhone than on a computer. In order of how much they show, at the same camera:
- **Shadows on phones:** the governor switches them off for good in a slow ride. With redraws seven times rarer (`shadowGapMs`) a ride with shadows all the way still gave 33.7 frames a second and 30 pauses against 39.5 and 16 (28 Dec). Next idea: simple boxes that cast the houses' shadows.
- **Sun shadows:** at the iPhone's 32 to 38 frames a second the detail governor's rule switches them off about 14 s into a ride, for good, because shadows are the only step left since phones keep one pixel a point
  (worked out by replaying those rates, not seen on the phone). "With shadows all the way" in `/phone-test` measures what keeping them costs.
- **Sharpness:** one pixel a point; left alone, it was the fix for stutter.
- **Window and door depth** is built (HISTORY "Windows and doors sit back in the wall"); left: time it on the iPhone (`?windowInset=0` against the default), and measure the real depths per period.
- **Van Ostadestraat, the red block at 52.3528,4.8963:** the photo has a zinc top storey with dormers and wide windows beside narrow ones; we draw a flat top and equal windows.
- **Canal rows as one wall** (HISTORY "Canal rows read as separate houses"): some 19,600 old houses in the old town and around it are still unread and copy a neighbour's
  brown, most of them in narrow streets where no photo shows a row; the canals are read as far as the photos listed on 1 Jan reach (not the Plantage, the eastern islands or the Haarlemmerbuurt: run `scripts/look/row-photos.ts` there once the city's panorama search answers). Then: white wooden ground floors under dark fronts (common in the photos, the game runs the brick down to the street), how many 19th-century
  houses outside the centre have courses (the game: about half), and thin grey drainpipes where two houses meet, which need David's yes (the random dark ones went on 2026-11-13).
- **Thin gable ornaments and hoist beams** break into loose dots at one pixel a point (Van Ostadestraat, `look/thinFade.ts`).

## Golden hour and night: what is left (P3, 2026-12-26) — HISTORY "Golden hour and night"

Phones and tablets stay on the Bright day until their crash is understood (`look/timeOfDay.ts` `touch`). Lamps baked into the ground (parks), floodlit churches and bridges, boats and the bike's own lamp give no light yet.
The light changes only with a new page, not in the middle of a ride.

## Tool pages: what the shared look has not reached (P3, 2026-12-26) — HISTORY "Every tool page on What's New"

The neighbourhood pages (`buurt/`, `buurtPages/template.ts`), credits and privacy still have a header of their own. Several tool pages print words for builders
(coverage: "Bespoke GLB"; Building parts: "canal / upper"; Building queue: "Factory queue"). `allotment-houses-demo` needs new camera controls or can go.
## Shops in hand-made buildings: what is left (P2, 2026-12-26) — HISTORY "Shops turn their corner"

- 102 shop fronts in hand-made blocks still have no name (`npm run check:nameless-bays` lists them). Read them off street photos, and check the newest listing first.
- 1,295 shop openings in landmark models, 634 matched to a tenant. Their rooms are flat pictures; the 3D rooms need the model's own glass cut out first. HEMA and Albert Heijn there have a plain dark board, not the chain's.
- About 65 shop sides that hand-made models leave closed, mostly arcades (Kinkerstraat 109 and 173, the Schuytstraat side of French Connection).
- Roomless side bays still draw a flat picture: 22 bays on 14 block faces (49 before 1 Jan). Faces that do not rebuild cleanly today (gates or drifted geometry): evertsen-7-41 (4), utrechtse-48-76 (2), vijzel-39-59 (2), evertsen-52-66, bilder-159426-165632; with a kit-retail variant: evertsen-145-155; baked rooms: schuyt-18-34. The rest have no photo-read `shop` row on that wall (`wall-windows.json`), or the wall holds something the cut cannot pass (`shop void: an opening already` in the compile's photo-read line): read those walls off a photo, or fix the face, then recompile and install it, rebuild its lod2 (`build:landmark-lods -- --chunks --only=`) and republish retail bays.
- Aperture pictures (Haarlemmerplein, note 92129549): 675 panes with a tenant in 81 aperture-mode models draw a parallax picture from `look/shopRoomAtlas.ts`, not a room. Sharpen the atlas first; real rooms need the model's glass cut out.

- Shop rooms behind glass are sharp on computers only (HISTORY "Sharper shop rooms on computers"): phones and tablets wait for the iPhone memory work. Sharper than 2x needs a room texture of its own.
- Lombardo's: a name lettered on the glass is not drawn. Trattoria Graziella (Nieuwe Doelenstraat 12): its raised windows are 1.2 m wide, under the 1.5 m an opening needs.
- HEMA on the Haarlemmerplein (52.38456, 4.8841) has small white letters on a black board; the street photo of December 2024 shows large red letters. Cause: boards in hand-made models (landmarks) do not take a chain's colours or logo size. Albert Heijn next to it has the same fault, so fix it for every chain there.
- Haarlemmerplein, between Albert Heijn and HEMA: a wide shop window with a blank black board and an empty pale room. Likely cause, not confirmed: the opening falls in the gap between the two shops as laid out in `shopNoteFixes.ts` (`1fcd668d`, 4.884149 to 4.884251), so no shop claims it. Read off the street photo what is there (a shop, or the homes' entrance) before changing it.
- Blueprint, the bike shop at the back of the same building (52.38499, 4.88451): a bare brown room without bikes, and two other windows on that wall show an empty room or plain glass. Cause not known: a flat bike room exists (`bikeWorkshop` in `look/shopRoomAtlas.ts`), so either this window does not get it, or its narrow glass shows only bare wall.

## Shop trades: what is left (P3, 2026-12-26) — HISTORY "Shops sell what they sell"

- Hotels drawn as a restaurant (Bastion Noord, Park Plaza Victoria, Amadi Panorama, Jaz, Andaz) wait for the paused hotel lobbies.
- MIDI Amsterdam's real sign has two lines, a sound wave and a plug; the kit letters one line.
- Shops on neither list keep the trade their name suggests; street photos would settle them.
- 550 named eateries keep the shared dining room: 261 have no category anywhere, the rest only say "Restaurant". Menus or signs on street photos would settle them.

## Living rooms behind home windows (P2, 2026-12-25) — HISTORY "Living rooms behind home windows"

On by default on computers. Left: phones draw the glass without rooms (`?homeRooms=1` there, not timed on a phone); described rows (`row-sash`, `row-glazing`) and
hand-made models draw flat glass of their own; the made-up pictures (HISTORY "Pictures on the living-room walls") could go on to shop posters, menus and book covers once David has judged these; offices from before 1945 are not told apart from homes; the grand rooms (HISTORY "Grand rooms in the costly neighbourhoods") have not been timed on a real graphics card, nor the longer shader of 30 December (about 11 % more to prepare on software graphics); David's verdicts from the preview page (`scripts/home-rooms/`).

## The new shop interiors on phones (P1, 2026-12-25) — HISTORY "The shared-goods shop interiors are on again, on computers"

On for desktop, off on touch devices: nobody has ridden with them on a real phone. On a phone-sized page they made the full view about 4 s later (28.8 against 24.8 s) and the download 15 MB larger. Open `/phone-test` on a phone and press Compare (HISTORY "A speed test for a real phone"); if the ride with shop interiors holds, drop the touch test in `roomKit/roomKitOn.ts`. The longest single frame on a Mac has not been timed again since the rooms' work is spread over frames.

## Borrowed free models: clutter and birds (P3, 2026-12-25, thread free models)
On computers; `?cityLife=1` (`=clutter`, `=birds`) elsewhere: free models by other makers (`src/canalRecall/cityLife/`): planters, watering cans, cats, gnomes
and lifebuoys on houseboat decks and quays, blackboards at a third of the café terraces. Re-run
`npm run city-life:place` after any change to the houseboats' shapes (`check:city-life-places` in the gate says when), then `cityLife.test.ts`.
Birds, in the same list: ducks and coots drift on the water, pigeons stand on squares, gulls on houseboat roofs and circling. An animated
file is frozen in one pose (`slim.ts --still`). Within 110 m that is a median of 6,400 triangles, at most 37,000; at most 0.35 ms a frame on an M4 Pro.
- Left: try it on a real phone, then turn it on there. All ducks are drakes, and nothing flaps or walks.
- Ideas from Sketchfab's Amsterdam scenes: warm light behind only some of the windows, so that a row looks lived in; a snowy winter look
  for the season. Neither is started.
- The other Krop statue on the Joep Langebrug ("Nieuw leven", north-east corner) and the curved brick wall both stand on are not drawn.

## Speed (P1, 2026-12-25) — HISTORY "Shaders prepared ahead are the ones the frame draws with"

- Hand-made models take 126 of 354 draws at the Westerkerk (80 on 21 December): only the far ones are drawn together. The full-detail ones share a few materials, so they could be too.
- 3 or 4 shaders are still built inside a frame on desktop (HISTORY, 30 December); not yet named.
- The nightly browser tests (HISTORY "The night's browser tests, third round"): look at the first night after the third round has landed; every one of the 22 jobs should finish. Red on purpose until David decides: two time limits a cloud machine does not
  reach (`knowledge-map` 100 ms, `street-label-occlusion` 0.5 ms a frame), `keyboard-ride`, which wants 15 frames a second and which the driving job already runs, and
  `streaming-gaps` #46: after a lost graphics context the ground is not back within 20 s there, because it lets its arrays go and the workers compute every square again. Ready-made ground (`finishedGround`) may cure that one.
- No real phone has been measured.
- The Amsterdamsebrug asks for the IJmeer and stands over the Amsterdam-Rijnkanaal: `findBridgeCrossings` takes a shore before a course. Taking the course first also changes the Zeeburgerbrug, Vluchthavenbrug and Grimnessesluis; look each up before publishing.

## Free plant models: what is left (P2, 2026-12-25)

Trees, hedges, bushes, climbers and window boxes are on (HISTORY); on a phone only the window boxes and pots, until a real phone is timed (`?freePlants=all` against `=boxes`). Beside the Sarphatipark (52.35437,4.8990 heading 270) on David's Mac the trees cost 0.1 ms a frame more than our own. The small plants cost 0.4 ms.
Eight leaves stand for 1,600 species names (`leafOf`); the next worth drawing are birch and poplar.
The widest level of the city's beds is still our own shape; so would be palms, firs, weeping, pruned and trained trees with the grown ones on.
The "sill of flowers" of Keizersgracht 468 is still a plain stone panel. Pots at shop doors stand on their building's own level, so beside a bridge slope they hang a little above the pavement (Oudezijds Voorburgwal, 52.371754,4.895966 heading 128).

## Fronts by the Bloemgracht bridge (P2, 2026-12-26)

From 52.374404,4.879192 heading 89 the 2025 photo shows a business with a lettered cream ground floor and one with awnings right of the canal; the game draws homes.
Two fronts on the left have their windows off centre, one with a darker strip. Reading: `scripts/whats-new/picture-reads/2026-12-26-bloemgracht-railing-after.json`.

## Hand-read shop fronts still drawn as a relief (P2, 2026-12-25) — HISTORY "Hand-read shop fronts draw as live fronts"

59 of 291, listed with their reasons at the end of `storefrontLive.generated.ts`. About 22 hang on a name: the reading and the shop data name different businesses (Mamas & Tapas against
Viswinkel Tol), so look at the newest street photo and settle which one is there. The rest need something the live front can't draw yet: tile letters, arched signs, whole painted facades, patterns.
An awning over one window only (NK Thai Noodles) is drawn over the whole front.

## Street life: one street first (Claude, lane street-realism)

24 streets have plants and benches read from photos (HISTORY 2026-12-23; `front-sheet.ts --rank 25` lists the next). The whole city has its own bricks and tiles (`paving-v1`).
Left: red cycle asphalt is far duller in the city (redness 0.12 beside asphalt on 12,854 sights; the game draws about 0.9, which also tells riders where the path is: a choice for David), parking lines in streets the aerial shows in shade (two thirds of the edges, 85 % of the dividers), roads the register leaves out (the Polsbroekstraat may be asphalt).
Read from photos and registers so far (HISTORY 2026-12-23): plants, bollards and bins within 5 km of the Dam; containers, hanging lamps and covers everywhere. Next: the same beyond 5 km, red and white posts on cycle paths (`fietspaaltjes`), utility cabinets (BGT `kasten`), wall lamps, and a frame timing with all of it on a real phone.
Parked cars are built but off: David said "don't put cars in the city yet" (2026-12-22). Before any later yes is carried out, time a frame with them on a real phone.

## Low porches: what is left (P3, 2026-12-27) — HISTORY "Low steps and porches no longer rise to the roof"

- **55 buildings still raise a low jut to the roof** (`scripts/low-juts/check-low-juts.known.json`): counted at 57: 18 with a kit of their own, 7 described rows, 1 large recipe, the rest unsorted.
- **0363100012253832** has a low corner too, left at full height by hand (`LEFT_ALONE` in `build-low-juts.ts`): cut off, 1.1 m of blank wall stays beside a height step.
- **Juts with 10 to 60 % low laser cells** are left at full height: photos show real bays among them, so each needs a photo.
- **Porches with doors and a tiled roof** (52.389497,4.909065, Noord) are drawn as a flat-topped box with windows.
- **A shed in front of ground-floor windows** can cut a window in two at its edge (0363100012076205).

## Building heights: what is left (P2, 2026-12-22) — HISTORY "Buildings with more than one height"

- **World recompile** (`npm run world:compile -- --shell --against=none --install`): the default mode draws the baked cells, so the separate heights
  show there only after it.
- **Buildings under 250 m2** were not read. `scripts/roof-parts/read-3dbag.ts` takes them from the same 3DBAG tiles (on David's Mac; `data.3dbag.nl` is not
  reachable from the cloud).
- **Kits, house rows and walk-in shop walls** keep one height (`takesRoofParts`).
## Ornate gables and small panes (Claude, lane ornate-gables)

- Gables looked at beside their photo are in `scripts/look/gables-seen.json` (319 shapes, crests, carved attics). Left out because the photo was unclear, cut off or taken from
  the side: 161 of the 480 houses where the reading and the game disagree, plus the 235 whose top the photo cuts off. A photo from further away settles them.
- Old houses outside the canal belt and the Jordaan were never read: without a line in the monuments register they wear a straight cornice, and about one in eight has a real gable.
- About 611 street fronts in the inner city still have a lopsided roof: half built after 1915, the rest mostly corner houses.
- 260 old houses have no usable street view and 67 have a doubtful pane count; windows of 16 panes and more are drawn with twelve.
- Per-house models whose windows say `sash-small-panes` still draw 7 to 10 cm bars. Count their panes on the photo, put `panes` on the front and reinstall
  (41 done). Not reinstalled: Geldersekade 90 (over the triangle budget), Nieuwmarkt 20-22 (a reinstall would open its ground floor as a live shop).
- 11 stepped fronts and 25 pushed off the middle are left in the three tiles of `check:bare-fronts` (`--list`): their outline comes from another source.
- The readings of the city's front plants are only partly saved (`street-realism/readings`), so `build-front-leaves.ts` can't be run again for the whole city.

## Canal houses from photos (Claude, lane canal-gables)

- 21 second street fronts and about 148 other fronts still lack a full crown: outlines with a chamfer, bay or step in the end wall
  (`npx tsx scripts/audit-rear-crowns.ts --json=out.json`, field `bare`).
About 300 plain houses are done (HISTORY 2026-12-22 and 12-25). Left of block D: about 300 most-seen houses, nearly all singles between finished rows, list in
the project's `coverage/block-D.json`. Live shop fronts are approved in these rows (David's card, 2026-12-23). The corners with the
Leidsestraat and Heiligeweg are not built yet.
Driekoningenstraat 15 and Oude Leliestraat 8 lack their bell.
- Fifteen older models use 32 colour names their catalogue row does not state (de-bijenkorf, beurs-van-berlage, amstel-127-135 and others), the fault that made
  Keizersgracht 598-602 yellow-brown. Check each against its photo.
- Twenty shop names stay off their sign because the window under it is 1 to 2 m wide (HISTORY "338 more canal buildings").

## Antigravity pickup, night of 2026-12-19 (read this first)

Self-contained packets for Antigravity (Gemini) while Claude is out of quota. Read `GEMINI.md`, `AGENTS.md`, `CLAUDE.md`;
for any model or building work also `docs/MODELING-GUIDE-antigravity.md`. Each packet: one lane branch, one PR, stop
(the integrator merges; do not merge, do not edit `game.js`, bundles, `HISTORY.md`). Commit trailer `Agent: Antigravity (Gemini)`.

Rules for every packet:
- **Before/after frames from the default mode** (no `world=live`): the live game loads PRE-BUILT world cells. Building,
  shop and ground changes only show there after `npm run world:compile`; compile the cells round your spot for the frames
  (`npm run world:compile -- --shell --at=<lat>,<lng> --install`), but do not commit the cells (say in the PR that a recompile is needed). Same camera pose before and after, desktop and phone.
- **What's New needs a before/after pair.** No note in `whats-new-notes.json` without both images, uploaded to
  `blackmad/map-recall2-screenshots` and linked; put the pair in the PR body too.
- Turn every place you fix into a named regression (coordinates or way/pand id) in the matching check; never loosen a check.
- Report in the PR: what changed, the frames, checks run with results, and what is still wrong.

### Light and surfaces (Claude, lane lively-light-20261222)
- The contact shade's pass takes 4.7 to 5.8 ms on David's M4 Pro at 2880 x 1800, edges or not, though its shaders got much cheaper: what is left is probably
  the copy of the multisampled depth buffer (not measured apart). A depth texture drawn by the scene itself would end it.
- Scanned brick, eye within about 30 cm of a wall: single pixels take another spot of the scan where a wall's metres per uv sit halfway between two 0.1 m
  steps (`scanMetres` in `scannedSurfaces.ts`; derivatives are noisy that close). Seen at 52.37150,4.87180 heading 250. A per-vertex scale would end it.
- Window-box flowers show in the default game only after the next world recompile.
- Phones in first person: `applyAerialPower` still gets the chase camera's zoom, so street riding there probably runs under the limits meant for the
  view from the air (lower frame rate, held shadows). Skipping it in first person fixes it, but lifts the load on phones: measure first.
- Next scans: the pavement, then a second wall brick.
- Frame time of the Bright light and the scans has not been measured on a real GPU.
- Walls of the records variant (`CITY_FACADE_RECORD`) do not take the scan. Under Bright the pale paving gets close to white.

### Finished ground squares (P2, 2026-12-25) — HISTORY "Ground squares arrive finished"

- After the first landing: see that the `Finished ground` workflow published, and that `_ownGround.startup.finishedGround` says `on` on the live site. Without that every page builds as before.
- Phones and tablets: see on a real phone (`/phone-test`, "It crashes: find out why") what the finished squares save. In WebKit on Linux the page still peaks at 2.3 GB, over iOS's limit of 2.

### Ground counters after PR 615 (P1, 2026-12-25) — HISTORY "Two counters PR 615 left higher"

- **Asphalt up the A10's bank at the Eduard van Beinumstraat** (52.33933, 4.87002; about 1,100 m² of `steep` in -3_-4). The survey has a street at ground
  level there (building site of the Zuidasdok) and the panorama of 2022 shows the motorway on pillars behind it, but the AHN scan is older and still has the bank.
  Repair: a crossing record that draws Ringweg-Zuid (OSM 1549883472, `bridge=yes`) as a deck, with the street's level under it. Then lower -3_-4 `steep`.
- **Decks stick out past the asphalt at two bridge ends in 3_-7** (52.313624, 4.957533 and 52.311769, 4.95007; Claude, PR 689): up to 2 m of bare deck top, 5 m of hanging edge. The ceiling went 0 to 5, David approved once, 25 Dec;
  mend how a measured deck's end is drawn, then lower `hanging` in 3_-7 to 0 again, and `cut` and `shard` with it where they fall.
- **Motorway pieces drawn down a smeared bank** (`steep` in -8_3, 8_-5, 8_2, 10_-5, -3_4, 10_-6): streets that were missing before the border cuts, on relief that
  falls several metres across the lanes (52.403621, 4.796821: 0.7 to 7.7 m in 15 m). They need a deck or a level of their own (HISTORY "No grass under the sand").
- **6_-10 `cut` is 56 m² over its ceiling**: slivers of grass under the edge of bare ground, out of sight. The repair pass (one owner per point) takes them.
- **Squares outside the panel are over their ceilings too**: seven squares measured, six over on `steep` (up to 517 m², 3_-8), four slightly on `deckless`
  or `mismatch`. Same two causes as the eleven David accepted (24 Dec). Not measured citywide; the `--all` run fails until they are looked at.

### Next after the bridge ends (P1, 2026-12-27, Claude; a fresh branch, once `claude/bridge-ends-20261225` is with the merge)

`scripts/own-ground/check-under-decks.ts` on the whole city: 57 of 2,388 places under a bridge have something across the rider, on 52 ways. Main has all of them too, and 7 more.
- **Ringweg-West at the Overschiestraat underpass** (ways 7381785, 7381788, 7381783, 7381798, 1539432831; 52.34335, 4.84088): land, paving and the
  deck's body stand across the motorway over 2 to 2.5 m. From the bridge record `overschiestraat-underpass`. Cause not looked into.
- **Amstelveenseweg** (way 207001194; 52.33877, 4.85741): asphalt and deck top across 2.5 to 3.5 of 5 m. Record `amstelveenseweg-ring-decks`. Cause not looked into.
- **Lange Stammerdijk** (way 741044820; 52.317477, 4.997112): the rider goes over the side of OSM409282361, a bridge over water drawn 33 m wide, and drops
  2.7 m to the street within a metre. Look up how wide that bridge is first.
- **The A10 over the Heemstedestraat** (52.351567, 4.84517; -4_-3): pieces of deck and land and a white strip lie across the road. Main has the same.
  Four bridge ends there stand 0.8 to 1 m over the road past them (`check-stack-ends.known.json`), and the ramps were measured in a dip.
- **Pieces of deck through the road** at 52.389771, 4.844047 (-4_2), a bit larger than on main.
- **A strip of paving across the road, and bits of land**, at 52.391885, 4.912725 (0_2). Main is the same or slightly worse.
- **The check takes a bridge's own road for a road below it**: ways 1566811032 (52.31789, 4.95999), 984726151 (52.38113, 4.96995) and the Zuiderzeeweg
  984726155 (52.38112, 4.97002) run along their own deck, level with it, and are reported as lifted. A way like that should be left out.

### Kerbs after 2026-12-25 (P2) — HISTORY "Kerbs meet the street"

- 76 km of kerb still has pavement in front of the stone and 18 km has air under it (`check:kerb-contact -- --all`, 45 minutes). The gate holds two cells.
- **A raised tram stop ends in a step where a refuge or a pavement joins it** (Burgemeester De Vlugtlaan 52.38047, 4.82707). Now that the platform's kerb faces outwards the step
  has a face; a real stop slopes down there. The blind reviewer narrowly preferred the before (`verdicts/wn-kerbs-tram-stop.json`), where the slab hung open and the white line lay
  over the rails. Repair: slope the platform's last metres, in the resolver's levels, not as another patch.
- **Manhole and hydrant lids half sunk under a red cycle path** (Burgemeester De Vlugtlaan 52.37972, 4.83304): `roadCovers/extract.ts` lays them at the path's level, but the
  crossing path over the survey's is 2 to 4 cm higher there. Not counted.

### P0 ground (David's top priority; details in "Under rail bridges", "Lane 0" and "Footbridge decks" below)
State as of 2026-12-20. Claude's ground lane has stopped for the week; nothing in this section is claimed any more. PRs #472, #473, #474,
#476, #478, #487, #498 and #500 are on main, so branch from main.

Was Claude's, landed (A in #478, B in #487, C in #476; what is left of each is in the items below):
- A. **Grey layer showing through paving at bridge ends** (the drawbridge approach in #472's What's New frame 4).
  Cause not yet known; the layer is being identified now. PR 443's seam skirts cut the detector count but barely the
  visible tears, so judge by frames, not by the detector.
- B. **Zig-zag wall tops / sawtooth paved slopes under the metro** (Droogbak, #474 frame 4; Ganzenhoef cycle path,
  #474 frame 6) and the **road edge zig-zag where the road meets the quay path** at the Droogbak.
- C. **Sky through viaduct decks**. Cause found: the deck is drawn short of its real edge in a sawtooth. The fix clears
  Muiderpoort and Centraal east and takes Westerdokskade from 253 sky spots to 22. Photos and checks are in progress.

Free for Antigravity:
0a. **P0: draw the missing decks over streets we lowered**: landed in #512 (integrated 2026-12-20) — `decksOverFloors` draws registered motorway/viaduct decks over lowered streets (`Overschiestraat` `w115607423`, `Vlaardingenlaan` `w120416725`/`w125607506`, `Henk Sneevlietweg`, `Europaboulevard`, `A10 Basisweg`), fixing `slabOnly` and mid-air deck ends. Follow-up landed in Wave 11 (#556, 2026-12-21): `decksOverFloors` now retains all sibling spans per crossing record (`henk-sneevlietweg-a10-junction` `3 → 5`, `amstelveenseweg-ring-decks` `1 → 2`), `underRailRelief` smoothly blends `w37746966` floor ends without a vertical cliff, and `railTracks.ts` guards against flattening heavy-rail embankments >= 3 m above a street (removing the Muiderpoort/Wijttenbachstraat floating slab). World cell recompile needed for `-5_-3`, `-4_-3`, `3_-5`, `2_-1`, and the `amstelveenseweg-ring-decks` cell. Switching `--registered` on globally remains David's decision (citywide blocked count dropped from 339 → 230).
   **Registered decks everywhere (Claude, lane recorded-decks-default-20261221), measured 2026-12-21 on e1f600eba5:** 73 of 1,643 crossings
   blocked in default mode, 200 with `--registered` (142 new, 15 freed). Causes of the 142: `FLOORS_OFF` taking our lowered floors away 86, the
   records' floor caps 24, the decks themselves 22, no level embankments 5, only in combination 5. All decks on in default mode, without the caps
   (`VIADUCT_OPTS={"defaultRoadDecks":[...]}`): 98 blocked, 25 new. So clear those 25; do not switch `dryWayDecks` on.
   Left at the Naaldwijkstraat span (blind review): banks where the photo has upright abutments, bare thin deck ends, railing over the middle only.
   **Cycle paths, left after the red wedges (blind review 2026-12-22):** the Weteringschans path does not run on across the side street (52.359529, 4.890587);
   hard inside corners at the Rozengracht (52.372073, 4.875683) and the Jan van Galenstraat (52.371961, 4.841535); a loose red patch in the Nassaukade's median;
   a bite in the red between the rails at the Stadhouderskade (52.362767, 4.880712).
   **P0: 432 bridge ways still lie on the street they cross** (7.6 km, `npm run check:undecked-bridges`; were 741 and 18.6 km; Claude, lane
   generated-decks-20261222). Next: the free-standing cycle and foot bridges (`stage:stack-decks -- --light`), then the motor road bridges left out,
   each with its reason in `LEFT_OUT` (`stage-stack-decks.ts`): mostly a street that joins or passes under the deck would be blocked (Bijlmerdreef at
   the Anton de Komplein, Oude Haagseweg, Dijkwater, Stellingweg 28389856), and the A10 over the Gooiseweg (17 pieces, ~900 m).
   Left at the measured decks (blind reviews 2026-12-22): banks at the ends pulled up steep with pale shards in them (Oeverlandenweg 52.338557,4.82164;
   Europaboulevard 52.33894,4.891103, beside the cycle path); torn or bare grey deck ends on the upper road (Gooiseweg 52.348638,4.923662; Ringweg-Oost
   52.33495,4.936262; Langbroekdreef 52.303246,4.977396; Nieuwe Purmerweg 52.396752,4.928377); a pointed pillar (Jan Evertsenstraat 52.369193,4.842126);
   spikes in the bank (Oosterlengte 52.406918,4.921686); 24 deck ends with a step of 0.4 to 1.24 m (`check-stack-ends.known.json`).
   Cliffs (`check:deck-cliffs`, 2026-12-23): 272 pieces, 42 bridge ways. New with the measured decks, middle line of the road: Gooilandseweg cycle path
   52.302803,5.022175 (8.9 m, a gap between two pieces); motorway 52.328569,4.916946; Schiphol 52.307227,4.760405 and 52.308319,4.763298; Nieuwe Haagseweg
   52.338587,4.841564 (takes the deck above it); Gooiseweg 52.348568,4.92354, 52.348761,4.923922 and 52.346861,4.927346; Nieuwe Hemweg 52.393008,4.86509 and
   52.39297,4.864844; 52.364674,4.977154; 52.306129,5.039653; Johan van Hasseltweg 52.389691,4.918243 and 52.389748,4.917925; IJdoornlaan 52.400023,4.938502;
   Gaasperdammerweg 52.317797,4.997626.
   **P0, measured against the survey** (`npm run ground:survey`, 2026-12-22, PDOK photo checked; causes not traced). After a fix: `check:ground-counters -- --all --update`.
   - About 100 brick streets the survey calls asphalt are drawn as asphalt (108 candidates with tram beds among them: `/mnt/project-files/ground-viaducts/brick-as-asphalt/candidates.json`; each needs a look at the photo).
   - Level 1+ road pieces that drop off where a deck stops too early, a jagged wall across the path: 73 places (52.331932,4.899179; 52.364405,4.970906), with "Fix the ground and viaducts".
   - The small pieces, in the order of what a rider meets (HISTORY has the totals, `ground:survey` lists every one): gaps with no face 31 km, shards 14,290, kerbs in the
     grass 305 km, land through the flush verges of PR 615 (52.331747,4.947994; 52.402491,4.952801), sharp corners 3,415, loose red 787, bridge paving on the ground 346.
   - The A10 between the blocks at Bos en Lommer is missing: 200 m of motorway drawn as a paved square (52.381132,4.844643; 6,200 m2 deckless).
   - Raised streets drawn as bare land: Zuidoost (52.316441,4.955357; 13,900 m2), Schiphol (52.309721,4.763656), Piet Heinkade (52.377773,4.909003), Sloterdijk (52.388984,4.837314).
   - Decks still flat on the street: 52.33666,4.940281; 52.337353,4.942862; 52.315145,4.956087; 52.331737,5.022656; 52.357796,4.827355.
   - The four half-round banks at the Henk Sneevlietweg (52.345652,4.841392) are pale paving; the photo shows overgrown banks.
   - A dam in the water is not drawn (52.366366,4.995816).
   - Artificial-turf pitches are drawn as asphalt or pale paving: most of the 1.23 km2 drawn paved where the spring photo shows green (52.311755,4.964185; 52.318702,4.891356).
   - Park paths have their own material now (3,748 pieces). Left: about 1,450 pieces along streets where the register says asphalt or gravel; they stay grey on purpose
     (`surfaceLayer`, "why isn't the grey continuous?"). Small tile circles where gravel paths meet have no register row (Vondelpark 52.3602,4.8717).
   **P1, buildings that stand too deep:** a model follows its street now (HISTORY 2026-12-25, `streetBase.ts`). 126 fronts are still wrong at their street
   (`scripts/own-ground/stage-model-bases.known.json`, may only shrink): most need a stepped floor. Models with under 6 samples at a street (The Curve, Hilton, IJdock housing) are not judged.
   Ground faults found on the way: Ceramiquelaan 437, Kadijksplein 17-18, Sint Jacob, Wiborgeiland 76, Bercylaan, Mauritskade 61 (ground lane has the list).
   **P2, the bank under a wide deck that runs along it** (Haarlemmer Houttuinen over the Korte Prinsengracht, 52.38243,4.88990): no quay wall is drawn there, `bankUnderDeck` cannot tell it
   from a water polygon that stops at the bridge's face.
   **P2, buildings with daylight under a wall** (`npm run check:hovering-models`, 7 models left): the yard side of Haarlemmerstraat 165 (1.2 m) first; the others are 0.1 to 0.4 m.
   **P1, parts of building models that hang in the air** (`npm run check:floating-parts`, 34 models): Micropia, Social History, Frascati, He Hua temple, Studio K first.
   **P0, after the decks: paving on banks, shards through the green, loose kerbs** (named places from random rides, 2026-12-22, causes not traced; fix by
   cause, city-wide, and use these in the blind sheets). Shards in a green slope: Spoorpad 52.32013,5.02859; Uitdammerdijk 52.38554,5.01833; Akersluis
   52.343750,4.793733. Grey wedges in road and slope: Oostzanerdijk 52.42530,4.87382; IJdoornlaan 52.402565,4.933162 (loose paving across the road at the
   bridge). Paving in the carriageway: Willinklaan 52.37123,4.80246; Vechtstroomlaan 52.32080,5.05425; Kanaalpad 52.32545,5.01844. Red strip drawn as a
   raised pavement: Hornweg 52.414654,4.800544. Pale-blue slivers: Provincialeweg 52.30274,5.01964; Spyridon Louisweg 52.40208,4.91850. Loose kerbs:
   Westerhoofd 52.41102,4.86203; Westhavenweg 52.41557,4.82292; Ookmeerweg 52.361704,4.783396. Saw-tooth road edge: Meibergdreef 52.296607,4.955582.
   Polder ditch drawn as a canal with quay walls: Santoriniweg 52.418164,4.793749.
0b. **P0: open gaps between a wall and the bank and deck behind it, with sky showing**: landed in #514 (integrated 2026-12-20) — solid retaining walls (`WALL_DEPTH_M` top cap, closed end returns, buried foot) with `+2 m` wall-floor backing at `w37746966`, continuous deck-depth transition soffit on raised tracks, and Muiderpoort sky ray cleared (`1 → 0`).
1. **Bridge railings folding in, the remaining cases** (after #473 lands, or branch from lane/footbridge-rails-20261219):
   `npm run check:rail-folds` lists 203. Most of the ones checked are decks that narrow over the water, where the rail
   follows the drawn edge; 203 is not fully triaged. Fix the 3 that #473 made worse first: new folds of 1.2 m at
   5.01249,52.31211 and 0.5 m at 4.90621,52.40329, and at 4.90758,52.37557 the rail reaches the deck end over the water
   and clips the bending path for 1 m.
2. **32 columns still in streets** (after #474, or branch from lane/station-piers-20261219). They stand within a mapped
   street's width but off the BGT roadway, so the BGT test misses them. Columns on tram beds are real and must stay
   (Czaar Peterstraat was a regression caught in review). Also the metro viaduct at 4.83432,52.35156: the photo shows a
   pair of columns on a traffic island where BGT has plain asphalt.
3. **Under rail bridges**: `npm run check:under-rail -- --where`, 35 of 125 streets (list under "Under rail bridges").
4. **Streets still blocked under bridges and at stations** (updated 2026-12-20, after PRs 498 and 500; David gave this to Antigravity, and
   Claude's ground lane has stopped, so nothing here is claimed). 101 crossings of 1,643 are blocked. Work down the list, worst first, streets
   and cycle paths before footpaths and motorway lanes. Numbers are metres blocked; find a place by its way id.
   - **Sloterdijk / Carrascoplein**, **Muiderpoort / Wijttenbachstraat**, **Diemen Zuid**: rail underpasses cleared in the 2026-12-20 batch (#506; 14 → 7 rail crossings); remaining busways/footpaths/banks at those stations still need a pass.
   - **Duivendrecht** (4.93690,52.32321): Stationsplein busway 181251825 and footpaths 186822109, 186822113 cleared in #513 (integrated 2026-12-20; `0.0 m` blocked). Sky strips in the ground at 4.93519,52.32346 still open.
   - **Amstel** Julianapassage (4.91753,52.34650): footpaths 422954807, 398813090, 398813089 cleared in #513 (integrated 2026-12-20; `0.0 m` blocked).
   - **Cruquiuskade / Zeeburgerpad** (4.93257,52.36749): 124840798, 115708744, 115708745, 501057682 cleared in #513 (integrated 2026-12-20; `0.0 m` blocked).
   - **Changiweg** (4.84440,52.38881): 739567704, 122394040, 1448199666, 739569481, 492623148 cleared in #519 (integrated 2026-12-20; `0 of 9` blocked, including Kranenbergpad busways, Europaboulevard, Carrascoplein 437363914, and slip 48748729).
   - **Overschiestraat** (4.84099,52.34335): 7381205, 224504154, 93467504 cleared in #528 (integrated 2026-12-20); the A10's own lanes above it (6 ways, 4 to 11) remain.
   - **Saskia van Uijlenburgkade** (4.84305,52.35632): 7382879, 738608552, and cycle paths 667342070, 129929534 cleared in #528 (integrated 2026-12-20).
   - **Centraal busway** 143073718 (4.90370,52.37776; 41): a 4.9 m hump. Its floor needs a wall, and a wall needs a photo first.
   - Others over 5 m: Bijlmer 1066645308, Zeeburgerdijk 737950168, 392182805, Transformatorweg 35400278, and Ringweg-Noord 404740726 cleared in #528 (integrated 2026-12-20). Still open: 677481964 and 677481966
     (4.86885,52.32926), 408640599 (4.93680,52.40548; it really climbs),
     Tussen de Bogen 165287170 (the path runs through the arches), motorway slips 7047888 and 761458301 (4.928,52.332).
   - Still from the 2026-12-19 station sweep, not looked into: Centraal west, Noord service road, Gein floating slab. (Isolatorweg 909763528 cleared in #528, integrated 2026-12-20.)
   **Commands.** `node --import tsx scripts/own-ground/check-under-decks.ts --ways=<id,id> --out=<file>` tests named streets; without `--ways`, the whole
   city (`--shard=0/3` and so on to split it). `npm run check:under-rail -- --where` gives the metres along each lowered street, `npm run check:viaducts`
   tests every recorded bridge.
   **Known causes.** (a) The height survey has no ground under a deck and guesses: it starts sloping down 15 to 25 m before a bridge, and a deck
   takes its ends from that slope, so it is drawn 1 to 3.6 m too low. (b) The same guess leaves humps in the street below. (c) Some rail decks
   fall 0.1 to 0.5 m short of the 2.5 m a rider needs; the drawn slab is 1.1 m thick (`RAIL_SECTION.slabDepth`, railTracks.ts).
   **Pitfalls.** Never trust the survey's height under a deck. Run the FULL `check:viaducts` before reporting: PR 498 broke 32 bridges
   together with 499 and was merged before that check had finished. Draped surfaces use a 5 m height grid, which smears any sharp step.
   Run `npm run check:bundles-fresh`; if you may not rebuild a bundle, say in the PR which are stale. Check the pictures from above as well.
   **Landed:** `lane/deck-ends-on-embankment-20261220` finished and landed in #519 (integrated 2026-12-20; `embankment.ts`, `embankments.json`, `stage-embankments.ts`), clearing all 5 Changiweg streets, Kranenbergpad busways, Europaboulevard, Carrascoplein footpath 437363914, slip 48748729, and `OSM474659915` in `bridgeGaps.test.ts`.
5. **Ground heave under the ring-road decks**: Ringweg-West, Ringweg-Oost, Klimopbrug, Sloterdijk, Johan van Hasseltweg.
6. **Green/grey ground patchiness**: landed behind `?groundSettle=1` (default off, #490); awaits David's frame review to decide whether to enable by default.
- Not yet: the level model (`?levels=1`). It stays off and needs David's yes; don't build on lane/levels-default-on-20261218.

### P0 small broken road pieces (plan doc section 16; HISTORY 2026-12-22 has what is done)
- **The pavement storeys of Ruysdaelkade 3-13 are yellow brick (P2, seen 2027-01-01):** the block face `ruysdaelkade-3-13` draws them so; the street photos show white plaster with scored lines at numbers 11 and 13, sisters of the row in `scripts/twins/designs/ruysdaelkade.ts` (`framed` draws them: 159837 with its doors on the left, 155606 on the right with brown doors and plain iron balconies). Redo the face, or take those two houses out of it and draw them as building types.
- **Two dark pits in the pavement of the Plantage Parklaan (P2, seen 2027-01-01):** before the doors near 52.3665,4.9090, a hand deep and about 2 m long; they were there before the houses were drawn.
- **Holes in the pavement with no ground in them (2026-12-26; HISTORY "Pits in the pavement are paved"):** in 203 small holes of the survey's pavement the game draws no ground at all. Not looked at: they may be
  openings on purpose (a stair to a station) or a hole a rider can look through. `find-pavement-gaps.ts --all` lists them (`none`).
- 52 of 1,122 measured bridges still climb more than 16 % over 2 m (`scripts/own-ground/check-bridge-ramps.known.json`); not looked at one by one.
- **Red cycle paths you can see but not ride, what is left (2026-12-23):** 216 pieces, 4.7 ha (`npm run check:red-paths -- --list`), after 109 fell away with `red-paths-v1`. Most have no OSM way within 4 m (along the A4 at Sloten 52.3393,4.8017; Duivendrecht 52.3388,4.9510): they need a centreline from the survey piece itself. The rest are works or closed to bikes.
- **Tree islands and quay pavements that end in a blunt kerb (Nicolaas Witsenkade, 52.35811,4.89832, heading 69):** the raised kerb stops in mid-paving and road meets pavement in a straight line without one.
- **Quay wall hole and a kink in the railing where the Wisbybrug lands** (Houthavens, 52.3953,4.8791, OSM way 840840180): the wall is in the built cell, so look at the game's picture first.
- Small sideways steps at the quay corners of BRU0013, BRU0877 and BRU1331, new with the approach ramps (`deck-cliff-census.ts`: 4, 3 and 8 sample pairs).
- Open steps that are left: 54 m in five test cells (3_-5, -3_-1, -1_0, 5_-1, 8_4), mostly ballast, track and deck tops.
- Small holes at 52.3830, 4.9723 (the two of 241 and 211 m2 near 52.3326, 5.0050 are slip roads that cell 6_-5 draws: only open from afar, see the cut pieces
  above).
- A brick road with a narrow hump along its middle, 60 cm high and 1.5 m wide (OSM7039534, 52.351181, 4.999131): a deck kept to its core
  (`narrowOnSurvey`) under a road surveyed at ground level. Count them again once PR 640 and 660 have landed.
- **Streets under works** (`routing/roadworks.ts`): take the walk-your-bike notice off the Linnaeusstraat when the works end (late 2027). Still missing, 44 to
  77 m each, no word found on whether a bike can pass: Emmakade, Hettenheuvelweg, Leo Hornstraat, Daniël Goedkoopstraat, Palarstraat, Vondelstraat (closed).
- Gaps in height with no kerb face (PR 601 counted 6,984, before `seamTears.ts` `free`): recount with its counters, then trace what is left.
- Bike lanes: Frederiksplein is part plain, part red (107 m2 plain at 52.3606, 4.8996), all drawn red. Not readable in the photos: Westermarkt,
  Frans de Wollantstraat. Separate paths OSM calls black or grey (1,105 pieces) are left to the paving register (PR 601).
- A pale hairline of bare land beside some paths (Golfbaanpad 52.28129, 4.95413, right edge 5 to 20 m ahead): look again after PR 614.
- Then the finish test: 60 random rider frames, judged by someone who did not build it, under 1 in 20 with a broken piece.

### P1 open faults after PR 618 (owner: thread "Get the main checks green again")

- **Canal houses against their reference** (`tileBuildings/golden.test.ts`, tile 16/33655/21538 first): per-pand geometry no longer matches
  `pilot-golden.json`, on main before 618 too. Runs only where the source models are (David's Mac). Look at the houses before renewing the reference.
- **`test:baked-fabric`** needs a real graphics card, so the `rest` part cannot pass on a cloud machine.

### P1 bridges
- **Bridge ends, what the three bridge passes of 25 and 26 December leave** (counts: `node --import tsx scripts/own-ground/bridge-join-faults.ts`, reasons in HISTORY):
  - A step in the railing is left at 10 of 949 bridges: BRU0247 (1.9 m, real corners in the survey), 2522 (1.4 m), 0186, 0190 and six short footbridges (2268, 1189, 1190, 1753, 1345, 2357).
  - One sees in behind a wall at 22 places at 18 bridges, all slits under 1 m2 at a corner but BRU0767 (cell -8_-2: 4.7 and 1.4 m2, where the canal narrows).
  - 63 bridges still span further than the survey's ground beside them: most are small park bridges without a deck polygon of their own, so nothing says where the head starts.
  - Atlas Maiorbrug BRU0120 (52.37454,4.87933): the last metre of coping folds back on itself.
  - Diemerzeedijk (52.360588,4.969729 heading 270): a solid wall under the deck where the photo is open between piers.
  - Bullebakssluis BRU0119 (note d569ddf6, 52.37386,4.87686): beside the railing's end the pavement drops about 70 cm in half a metre and sticks out over the water.
  - Eenhoornsluis path (note 76b10d46, 52.38233,4.8898): the wooden bridge under the Haarlemmer Houttuinen ends about 40 cm below the quay, whose coping runs across the path.
  - Reguliersgracht at the Keizersgracht BRU0038 (52.3636,4.89636 heading 205): the second house from the left has its windows off centre (15 % wall left, 1 % right).
  - Prinsengracht bridge BRU0069 (52.362524,4.887989 heading 1): the hole of note 01e0bffd is closed. Left: two railing posts close together at the right end, the pavement's steep way down there, and at the left corner paving folded over a grey block.
  - Outside the centre the quay's stone edge lies buried under the ground: 14.3 of 721 km in 53 of the 158 bridge cells (`check:quay-coping -- --cells=…`, 2026-12-26, the other cells not counted), most in 0_5 (1,272 m, 52.41587,4.906446) and -5_0 (150 m in one piece at 52.374541,4.837192). The gate only holds three inner cells.
  - Quays that come in to a bridge at a slant (BRU0060 52.378013,4.886304; BRU0180 52.366627,4.874426) still meet it in two or three pieces of stone: `bridgeMouths` leaves them as the map has them.
- **6a. Small gap at the Westerdok drawbridge (BRU0317):** landed in #509 (integrated 2026-12-20).

### P1 storefronts (code: `src/canalRecall/shopTrades.ts`, `shopGenericRefine.ts`, `scripts/kit-retail/`)
- 226 fronts still have an empty sign (`settled-trades.json`, "nothing known" or "drawn next door"): 208 have no business on the map or on Foursquare, so
  the name must come off a street photo.
- Kiosks have one paint per trade, not their own: read each stall's colour and roof off a panorama (shopKiosk.ts). The one on the Paulusbroedersluis is
  brown timber with a mural of a VW bus.
11. **Per-trade templates for the remaining unknown shops** (list: `generic-shops/unknown-shops-20261218.csv`
    in the project files, ask David if you cannot reach it). (Items 7–10 and the Dec 18 ride shop notes landed in the 2026-12-20 batch.)
11c. **Shops hidden by custom models** (`npm run check:hidden-shops`, 498 on 2026-12-27, may only fall; David said yes to
    cutting them all and approved the plan, 2026-12-25 14:44 UTC). Done: group A, 72 ordinary shop floors (allGlass); group B batch 1, 4 rows (HISTORY). Left:
    60 per-house (10 canal houses with no shop in the intent, 33 large models already read in 11b, 14 with no intent), 26 block
    faces, 447 in hand-made models: group B row by row with photo pairs (8 held from batch 1, reasons in HISTORY), group D own
    rooms (Stedelijk pilot branch claude/stedelijk-rooms-179820375831881 waits for David), group C name on the building's card,
    7 records that may be no shops, to verify; the other 35 left the count on 2026-12-27 (groups in /mnt/project-files/retail-bays/tenants-20261225/handmade-groups.json).
    Group A models that matched no tenant: byzantium, europarking-marnixstraat, haarlemmerdijk-139, haarlemmerplein-2,
    oba-reigersbos, republica, sameplace, snackbar-constantijn, tweede-atjehstraat-2, tweede-hugo-de-grootstraat-43,
    voc-kade-600, wet-91-99, xavier-zuidas (check on photos where the shop's glass is). Refused for open mode (needs a
    builder void): adr-98-116, haarlemmerdijk-163-175, kinkerstraat-386-392, ove-558-576.

11d. **Shop fronts narrower than their houses** (HISTORY "Shop fronts as wide as their houses" and "Shop glass as wide as
    the photo's"): 733 pands at first count, but on the first 213 photo readings only about 3 in 10 have more glass in the
    photo than the model; the rest really are that narrow. Per-house slots, Haarlemmerdijk, Overtoom, Ferdinand Bolstraat,
    Kinkerstraat and Haarlemmerstraat done, then about 120 more hand-made fronts on 2026-12-26 (637 readings: 75 % of the
    photo glass covered, 117 fronts under 75 %). Left: 22 block-face fronts (kit-retail:
    Ceintuurbaan 105-153, Utrechtsestraat 48-76, Damrak 21-27), Kinkerstraat 1-29 / 173 faces with no bay, Kinkerstraat 32,
    and the other 520 readings as the sign-reading thread delivers them
    (/mnt/project-files/sign-reading/answers/narrow-fronts.json; compare with
    /mnt/project-files/retail-bays/narrow-fronts-20261225/photo-vs-bays.py, being ported to typed code). Then make the
    coverage a gate that may only rise. The script reads bays about 0.35 m off the model anchor, so a correct bay can
    score below 100 %.

11f. **Shop names from street photos: what is left** (HISTORY "Shop names read from the street photos"): 22 held back until the game's name has
    a date (`heldBack` in names-to-change.json), the listing-backed entries added at 09:10 UTC, 43 photo-only changes and 35 photo-only names (need David's yes on photo-only), and a check for one name
    lettered on two neighbouring pands.
11e. **Shop fronts on ordinary houses: what the end fix left** (HISTORY "Shop fronts run to their house's ends"): 68 ends on 63
    photo-read fronts still hide photo glass behind 1 m or more of house wall (unit splits and trade width caps; census scripts
    in /mnt/project-files/retail-bays/brick-strips-20261226/scripts/). Cartier (block face hooft-114-142): white stone frame,
    two brick piers and dark upper glass with sign panels, after the hooft faces can be recompiled.

11b. **Large models whose shops still do not open** (HISTORY "Live shop bays in large recipe models", list in
    /mnt/project-files/retail-bays/large-bays-20261222/models.md): 28 with no glazed ground near a shop unit (check on photos
    whether the shop has another front), 3 whose only units run over 40 m (Haarlemmerweg 325, Da Costakade 146, Spinozastraat 51:
    re-lay the units from photos), the Bos en Lommerplein pharmacy unit of 113 m, and 8 models a landmark draws over
    (Apollohal, Kinkerstraat 32 and 89, Europarking, Park Centraal, Westerdok 748, Weteringschans corner, Van Oldenbarneveldtstraat 48):
    their shops would need bays in the landmark itself.
12. **One P.C. Hooftstraat model installed with the geometry audit skipped** (David's card, 2026-12-22; red on main too).
    hooft-29-63: 0.7 m2 of doubled surfaces (0.3 glass/frame coplanar around the 157173 pediment dormer at (-16.2, 14.8),
    0.4 frame 2-3 cm over brick on 068180|159316 at (19.1, 15.9)) against 0.5 allowed. 67-99 and 114-142 pass since the
    follow-up to #621 (HISTORY 2026-12-22). Report: staging/block-face/hooft-29-63/report.json after `compile.ts --face=hooft-29-63`.

12. **Second round of shop rooms, left over** (2026-12-23): 21 other hand-built hotels still have flat glass on the ground floor (Hotel V's builder shows how: a lobby,
    a sidecar and an allow entry); Hotel V itself stands about 1 m too deep until the sunken-buildings work lands; NK Thai Noodles has blue painted bays beside
    its front that the photo does not show; the wool shop (85,000 triangles), shoes (81,000) and wine shop (53,000) are the heaviest rooms.
13. **Shops still hidden in custom models** (2026-12-22, lane house-bays): 50 converted per-house intents wait for their
    reinstall by "Fix weak large-building models" (list: /mnt/project-files/large-building-models/pand-list.json, second
    list); 56 kind "large" models with shop rows still bake their shopfronts (large kit, no retail bays yet); 4
    Bilderdijkstraat houses (bilder-079721, -152363, -153622, -153782) keep their shopfront because the slot leaves 4
    open edges (3.7 m); 30 houses bake a shopfront where the extract has no shop row.
    11 canal houses with a shop row draw a plain house ground floor (no shopfront in the intent). Street photos
    (2024-12/2025-06): Keizersgracht 94 (Pancakes, awning) and
    Geldersekade 90 (Wah Nam Hong) show a shopfront: give them a `retailSlot` once the photo is matched to the pand
    (David rejected a corner shop drawn in the next building); the rest are offices, a hotel and a GP (Herengracht 160, Kloveniersburgwal 97). 16 old hand-made
    `experiments/ordinary-ten` models with shop rows have no recipe and need one first. 56 kind "large" models: the
    live-retail thread adds large-kit bays on top of "Fix weak large-building models"' branch.

### P2 buildings (follow the modeling guide; acceptance is likeness to the photo)
- **A window over a bend in the wall** loses a third to a plain cream strip (seen 2026-12-25 on the Radisson, Rusland 17, `?at=52.370094,4.896221`, the window on the far right of every storey). Count it in the city, then keep windows off the bend.
- **Shops on the wrong side of the street:** Coffeeshop Rusland's map point put it on the hotel opposite. Compare each shop's street number with the building the register gives it, citywide.
12. **Prinseneiland warehouse type**: landed in #481 (integrated 2026-12-20) — reusable `row-warehouse-bay` house-row component (centred loading-door bays, curved-top paired shutters with iron strap hinges, Juliet railings, `boogvensters`, spout-gable hoist beams + dark coping) with `prinseneiland-63-83` and `prinseneiland-5-25` (11 surveyed pands / 19 fronts). Published 2026-12-22 after David's yes. The compiled world shows them only after `npm run world:compile` (integrator), with `house:specs -- --publish` for their 11 specs.
12. **Prinseneiland warehouse type**: landed in #481 (integrated 2026-12-20) — reusable `row-warehouse-bay` house-row component (centred loading-door bays, curved-top paired shutters with iron strap hinges, Juliet railings, `boogvensters`, spout-gable hoist beams + dark coping) with `prinseneiland-63-83` and `prinseneiland-5-25` (11 surveyed pands / 19 fronts).
13. **Houthavens, what is left** (HISTORY "The older sheds and offices round the Minervahaven", 2026-12-26): every building has its own model. Frame rate and flicker while riding were not measured.
14. **Large ordinary buildings, what is left** (HISTORY "Large ordinary buildings", 2026-12-22): Haarlemmerweg 325 screens as separate decks,
    glass balconies on the Louise Wentstraat towers, Windroosplein roof slabs, yellow brick in the Akbarstraat courtyard; recipes for `pand-094874`
    and `pand-137174`, the last two with the generic window grid. Then the poor and silly single houses, once PR 632 (live shops in them) is in.
12. **Prinseneiland warehouse type**: landed in #481 (integrated 2026-12-20) — reusable `row-warehouse-bay` house-row component (centred loading-door bays, curved-top paired shutters with iron strap hinges, Juliet railings, `boogvensters`, spout-gable hoist beams + dark coping) with `prinseneiland-63-83` and `prinseneiland-5-25` (11 surveyed pands / 19 fronts). **Not drawn in the game (checked 2026-12-22, ride note 5ffc029b):** the two rows were staged (`staged-prinseneiland-20261219`) but their specs never reached `house-specs/14/8414/5383.json.gz`, so the warehouses are still plain orange brick. Publish them with the next world compile.
15. **Next landmark models from the queue**: `public/canal-drive/landmark-backlog.json` (how to pick and build:
    `docs/START-HERE-buildings.md`), pending entries first, ordered by ride visibility
    (`scripts/building-recipes/ride-visibility.ts`). Includes the 49 Wikipedia buildings from PR 453; 8 of them are
    "check-pand" (article right, pand wrong): fix the pand before modelling. One model per PR, each with a street frame
    beside its photo. LODs and cell recompiles are the integrator's.
    Lesson from the Montessorischool trial (PR 482, passed review): the self-check over-claimed. It reported no guessed
    walls while its own sheet marked 3, and its "street-level" frames were aerial. Every model PR needs real
    street-level frames (rider's eye height, in the game) beside the photos, and colour and glass likeness is part
    of the bar (there: ground-floor glass too dark, red brick too orange).
    Ranked by how often they are ridden past and how well known they are (2026-12-22):
    De Hallen still lacks the brick piers and iron fence round its yard (outside the pand,
    2025 photos) and its walls towards the Kinkerstraat and the Ten Katestraat are plain. Stadsschouwburg, Paradiso, De Papegaai, the
    Beurs' Beursplein side and the Carrousel casino are done (HISTORY).
    The Beurs' Beursstraat side and its short north end still have the old window grid (the Damrak front is done). The model is at its size limit (499 of 500 KB), so that side needs a second
    model or a lighter Damrak front; photos of all of it are in recording_2025-07-03_03-29-47_02715 to 02741. The cruise terminal
    and the Mövenpick hotel on Piet Heinkade are done too; the low restaurant pavilion before them (sloping dark roof in the photos) is still a brick box.
16. **Low-poly leftovers** on existing models: see "Low-poly landmark upgrade: what is left" (Lane K Kinkerstraat
    kit fix, "still unlike the photo" list).


## Shop doors: what is left (P2, 2026-12-25) — HISTORY "Shop doors a rider can see"

- A building that runs between two streets of different height stands on the higher one, so its front on the lower street has a block of a step under the door (Amsterdam Today, Damrak 88: 1 m, held up by the Nieuwendijk side). Each front needs its own floor.
- Door places read from photos (the sign-reading lane is collecting them) should replace the guessed end or middle, chain by chain.
- 10 small shops still have no door (narrow pieces beside homes' doors and at corners); `npm run check:shop-doors` lists the central ones.

## Buildings without a front door: what is left (P2, 2026-12-25) — HISTORY "Real doors on 44 landmarks"

- 58 large ordinary buildings and 11 block faces that the triage calls doorless: same method (`<id>-doors.json`), once their installers call `addPhotoDoors`.
- 12 landmarks whose walls do not take the photographed door; their builders need the doorway (list in HISTORY).
- Black doorways left after the fifth batch: 927 patches on 172 models (`npm run check:flat-doors`). 34 models wait for open pull requests, about 50 have no photo of the door, and these need their builder changed first: Het Schip, Haarlemmermeerstation, DeLaMar, Oost-Indisch Huis, tram depot Lekstraat, De Bijenkorf, Petruskerk, Oude Kerk, Waldorf Astoria, Mercatorplein south tower.

## Tunnels under tracks: what is left (P1, 2026-12-22) — HISTORY "Cuyperspassage"

- 20 of 67 bores still have something in the way (2026-12-23): 15 in the lane, 5 at head height only (`scripts/own-ground/bores-known.json`;
  `npm run check:bores` prints each place and layer).
  Track parts at six places (425316696, 513872539, 529707940/1, 405890309, 553813489); at the rest kerbs and paving of a street nearby.
- Cuyperspassage: posts stand on the kerb line (from a station model, not the ground), a slit of sky above the west wall, a small
  scrap of paving on the tiled wall at the IJ side, the other wall's foot there in broken shards at the path's edge with red through it (the worst), a hairline seam in the road at the city side, a black strip
  along the wall foot, a plain slab where the city entrance has a brick front with a round concrete frame, no tile pattern and no lamps.
- Not counted yet: passages whose second way has no bore, and street highlights drawn well over or under the riding floor.
## Hand-built models: true north and leftover outlines (P2, 2026-12-22) — HISTORY "De Clercqstraat 1-136"

- **True north:** 597 of the 1,000 models have a native frame on the RD grid, and all but the De Clercqstraat rows are placed with
  `northOffsetDegrees: 0`, 0.41 degrees off. 381 reach further than 28 m from their anchor (0.2 m off at the end), 305 further than 42 m (0.3 m).
  Set -0.41 on those, rebuild their retail-bay sidecars, and check the ones that were lined up by hand against a neighbour.
- **Leftover outlines:** 25 OSM building outlines still lie inside 11 models without being suppressed (booking-hq 11, room-mate-aitana 5, and one or
  two each in noorderkerk, volkshotel, nieuw-engeland, conservatorium, mauritskade-61, pentagon, jan-swammerdam-complex, villa-heineken). Counted from
  the outlines only; look at each in the game first.
- **324 open pieces of outline on 105 hand-made models** (`npm run check:missing-fronts`, `missing-fronts.known.json`). On the rows they are yards, gates and low backs over the water (largest: Marnixstraat 307-317, about 50 m on the
  Lijnbaansgracht; Weteringschans 91-181). The 29 most seen on other buildings are read too: squares, gardens,
  underground garages and canopies. Vriesseveem 9 lacks its glass bridge and gate on the Piet Heinkade.
- **Rows of repeated houses, next (HISTORY "Ten streets of repeated houses", "The Willemsparkweg"):** no street is
  chosen yet. On the Ceintuurbaan no. 282 (the old cinema, Coffee & Coconuts) still needs a model. Left out so far: Eerste Constantijn Huygensstraat 4-64 (large blocks of 2006-2012); Weteringschans 24,
  140, 189-211, 231, 233, 257, 261, 275; Marnixstraat 48, 72, 114, 117; Sarphatistraat 370, 410; Admiraal de Ruijterweg 23-27,
  52-58, 79-96, 164-166, 212-226, 235-249, 273, 393-410; Da Costakade 2-8, 15-49, 56-72, 97-134; Zeeburgerdijk 1-25, 70, 84, 88-110.
- **De Clercqstraat 2-22:** rebuild with `clercq-odd-builder.ts` `house()` and retire `chunk-face-clercq-236681`.

## Footbridge decks that sag between their banks (2026-12-19, updated 2026-12-20)

- Fixed in #523 (Wave 7): Geert Geertsenbrug's deck sag reduced `0.90 → 0.26 m` (`fitLightDeck` / `toBankTops` + low-bank polder piers), the quay-coping corner gap is sealed via back-skirt, and ways `975251428` / `975251430` in cell `-4_0` are cleared.
- Remaining in cell `-4_0`: way `168588073` under the A10 viaduct still needs clearance.


## Paving still under a bridge's grey top (updated 2026-12-20)

- 504 m² at 110 spots citywide (`npm run check:deck-tops -- --city`, down from 827 m² / 179 spots after #537; pinned 6-spot `npm run check:deck-tops` down from 10 m² / 5 spots to 1 m² / 0 spots). Previously flagged locations `BRU2373` (4.87032,52.38743), `OSM7039534` (4.99913,52.35117), `BRU0147` (4.89680,52.38136), `BRU0245` (4.94577,52.34431), and `BRU2013` (4.96699,52.35513) are all now 0.0 m².

## Green beds level with the paving: what is left (2026-12-19, updated 2026-12-20)

- Beds over 80 m2 stay low: at 100 m2 lifting them fails check:ground-spots at the Spaarndammerstraat mound (its float test
  counts green over 10 cm above the relief).
- **Landed in #542 (Wave 9):** narrow-neck splitting and `<0.5 m` sub-cell barrier support in `greenBeds.ts` (with regressions in `greenBeds.test.ts`), lifting Haarlemmer Houttuinen (`local -799.1, 1378.6`) as well as the small beds behind narrow paving strips at `4.888243,52.382472` and `4.889526,52.380163`.
## Shops in viaduct arches: what is left (2026-12-19, updated 2026-12-25) — HISTORY "Shops set in De Bogen's arches"

- At the eastern passage (4.8886,52.3833) railBridge.ts draws red brick arches in front of unit 12169277, whose front is built behind them. The photos show
  concrete beams on pairs of round columns, about one pair every 14 m along the whole water side ("Fix the ground and viaducts" has it on its list).
- The Oostertoegang has no registered unit. The new fronts on the alley between the two rows are a guess: no panorama goes there.
- 26 of the 49 fronts have no shop in our data, so no name, and none has an interior. Tenants move: the 2022 photo shows Het Ei van
  Ubachs where the data has Unrobe (4.88731,52.38377). The photos
  show small varied decals low on the side panes; ours are one large white face on a band over the doors, with a bar the photos lack.
- railBridge.ts places no piers on the Houttuinen side for about 150 m and 72 m west of 4.8866 and draws one flat arch over
  each; the bays hide it except at the western units.
- The 49 fronts carry no shop name or interior (the photos show lettering on the glass): letter the glass from the POI.
- The one brick arch just west of the road through the viaduct (4.8850,52.3850) is not drawn.
- The brick is redder than in the photos, and the tall pale parapet over the arches is missing.
- After the arches change: `node --import tsx scripts/own-ground/build-arch-units.ts --check`, then `build-viaduct-fronts.ts --check`.
- A pale blue sliver (a hole in the pavement) beside the cycle path at about 4.8887,52.3830: there before and after this change.

## Prinseneiland warehouses and Montessorischool de Eilanden (P2)

- **Prinseneiland warehouses:** landed in #481 (integrated 2026-12-20) as reusable house-line rows (`prinseneiland-63-83` and `prinseneiland-5-25`, 11 surveyed pands / 19 fronts).
- Montessorischool de Eilanden, Grote Bickersstraat 102 (red-brick block by the
  Westerdok bridge): tracked in #482 / landmark backlog.

## Walls beside the streets under rail bridges: what is left (2026-12-20)

- Where a wall leaves the deck it steps down to a free-standing peak or fin, with the paved bank behind it (w35582942, w37746966, the
  Oostertoegang's near end). Small paving slivers at the foot of w1413821200's left wall (4.93382,52.32604).
- The Oostertoegang's left kerb has a corner where the real one curves: the drawn edge is the survey's polygon, checked 2026-12-19.
- After any run of `stage-under-rail.ts`, run `stage-under-rail-walls.ts`: the planner writes the jagged tops again.

## Streets under bridges, the whole city: what is left (2026-12-20)

- `node --import tsx scripts/own-ground/check-under-decks.ts --out=<file>`: 100 of 1,643 crossings blocked (18 motorway, 24 street,
  22 cycleway, 36 foot; some ways count under two decks). In 51 only the bridge or the tracks are in the way, in 23 only the ground, in 26 both.
- Same check with `--registered` (the bridge records on, `dryWayDecks`, off in the game): 339 blocked instead of 101. 14 are freed
  (three of the Changiweg's five: its deck goes from 3.0 to 6.5 m), about 250 are new (Kattenburgerstraat, Solitudolaan,
  Europaboulevard, Weesperzijde). Not traced yet, and to be solved before the records go on: `check:viaducts` does not see it.
- Road decks drawn too low: Changiweg (5; drawn at 3.0 m, its record says about 6.5), Overschiestraat (9, seven of them the A10's own lanes),
  Carrascoplein's bus lanes (5), Saskia van Uijlenburgkade (4), Europaboulevard, Parnassusweg. The road-height model is the real fix.
- Station decks over footpaths: 4.85706,52.33837 (5), Amstel Julianapassage (3), Duivendrecht Stationsplein (3), 4.95497,52.33012 (3),
  Sloterdijk 4.83697,52.38755 (2; they clip the deck's lowest metre).
- Low rail or road decks: Wijttenbachstraat (3), Cruquiuskade (3), 4.98191,52.29631 (3), 4.95495,52.40108 (3), Transformatorweg (2).
- Tussen de Bogen's footway 165287170 runs through the arches themselves. Centraal's busway 143073718 has a 4.9 m hump: its floor
  needs a wall, and a wall needs a photo.
- Riders still lifted onto the deck above: busways 1523586521 and 1534027802 at Kranenbergpad, cycleway 408640599 (it really climbs).
- Looks: the bank beside the Europaboulevard's path (4.8917,52.3367) is steep and spiky; grey still covers part of the Radarweg's cycle
  path with a jagged edge (4.83588,52.38803).
- Oostertoegang: the kerb pieces at the traffic island's tip leave small notches with red showing through (270.9,799.9 local).

## Under rail bridges: what still crosses the rider (2026-12-19)

- `npm run check:under-rail -- --where`: 35 of 125 streets still have something in the rider's way (15 wrong meshes, 9 piers, 11 low decks):
  - a hump of 0.5-1 m in the middle of a floor: ways 117831958 (56-64 m along), 183435999 (20-29 m); up to 6 m: 161975536 (10-20 m).
  - paving or a path at the old height at a floor's end: 119160865, 27557629, 66188104, 183558810, 739107380, 48798133.
  - a raised track bed's side wall at a bridge's end across a skew street: 739107380, 30768416 (railTracks.ts: `decked` false, walls to the land).
  - Centraal's passage wall along the line: 1014938186; not looked at: 526583461, 777304341, 1150459011, 609828090, 83012559.
  - low decks at the Dijksgracht (1178529647, 738245705, 328849644): check the rail levels.
- Streets still drawn as before under the tracks (`underRailBack.json`, whole city): 38751333 Van der Madeweg and 909763528
  Isolatorweg (the photos show no wall at the bank), 858175204 Diemen Zuid (no photo within 45 m), 408640599 (the path itself climbs
  to the deck), and four at Holendrecht (1564763544, 181863416, 222610227, 222610230): the photo
  recording_2024-10-18_11-02-58_00093 shows a steep tiled slope up to the deck, not a wall. They need a slope steeper than the planner allows.
- Under the ring roads' decks: the ground still heaves or has gaps at Ringweg-West (4.85585,52.40615), Ringweg-Oost (4.97235,52.36745),
  the Klimopbrug (4.92298,52.39307) and Sloterdijk (4.83880,52.38770). Johan van Hasseltweg over the Nieuwe Leeuwarderweg
  (4.91975,52.38945): the junction has steps across it; the road below lies 2 to 3 m under the deck in the relief, less than in reality.
- `npm run check:deck-sky` still finds sky at the Westerdokskade's east tip (22 rays near local -603,1389: the tracks have left the bridge
  there, its outline runs on) and single rays at 2127,-984 (Muiderpoort) and 1173,-2609 (metro Amstel).
- The metro viaduct at 4.83432,52.35156 has no pillars between the tram and the road (2026-12-19): the photo shows a pair on an
  island there, the survey has asphalt, so the rule that keeps pillars out of the road leaves them out. Needs the island drawn.
- Station sweep of 2026-12-19, not looked into yet: Sloterdijk (cycle path
  ends at a parapet, 4.83720,52.38759), RAI (low wall across a cycle path, 4.89087,52.33617), strips of sky in the ground at Centraal west (4.89615,52.37995) and Duivendrecht
  (4.93519,52.32346), Noord (service road, 4.93299,52.40282), a floating roof slab at Gein (4.98821,52.29615). `rail-infra-buildings.json`
  still lists arch infill for buildings at the Oostertoegang, if there are any: rebuild it when it is next published.

- 4 streets wait for a panorama or a better bank (`underRailBack.json`): 38751333 and 909763528 (the photo shows no bank wall), 858175204
  (no photo within 45 m), 408640599 (the path itself climbs to the deck).
- The new walls end as free-standing tips where the bank behind falls away (up-1413821200, up-35582942).
- Left by the blind review of ten floored streets (2026-12-19, artifacts/ground-sheet/verdicts/u-*, w-*), on main's drawing too:
  - way 408640599 (4.9369,52.4054): the path climbs from -2.6 to 3.3 m NAP, the deck's level, just past the bridge, and a pale void stands where the water should be.
  - way 51202955 (4.8365,52.3766): a brick wall straight across the cycle path.
  - way 66188104 (4.8915,52.3366): a dark gap at the left kerb, slightly larger with the floors.
- **Blind, 2026-12-19 (`under-rail-blind-2/`): 9 win, 2 tie, 0 loss.** Still broken before and after: path ramps into the deck
  (u-408640599 52.405444,4.936884; u-38751333 52.329092,4.930365); wall across the path (u-51202955 52.376649,4.836489;
  u-119160865 52.338453,4.868395; u-161975536 52.360511,4.930305). Sky shows between the deck beams where photos have a solid ceiling.
- The 12 ways in `stage-under-rail.ts` EXCLUDED have the track itself under 2.5 m up: check their rail levels.
- Tussen de Bogen (4.8889,52.3829): a blue strip in a sunken channel, not looked into. The road and the arches' end: HISTORY 2026-12-20. The paving
  strips in the water by the railway bridge (52.38500,4.88549) are gone: HISTORY 2026-12-26.
- **Pits where a skew bridge deck stops short of its road (52.31157,4.950703, both carriageways):** the road polygon on the deck runs on past the deck's
  own end and falls up to 1.5 m into the ground there. Raising the edge from the deck's level further in (tried 2026-12-26) moved the pits and did not close
  them: the deck profile itself has to reach the polygon's end. Until then `fallsAway` (underStanding.ts) leaves the paving that hides them. When the deck is right, drop it.
- Railings that still close in at an end (`npm run check:rail-folds`, 203 bridges): most of those looked at are decks that narrow over
  the water, where the railing follows the drawn edge. Largest: BRU5034 (5.04203,52.30637, 1.5 m), BRU1936 (4.83482,52.38494), BRU0274
  (4.91442,52.37109), BRU0307 (4.84649,52.34235). The deck's own outline would have to run straight there.
  The footway at BRU2210 (4.90758,52.37557, way 1512307767) bends right at its deck's end, so its railing, which now reaches the end over
  the water, clips the mapped line for 1 m. Two footprint decks got a fold they did not have before the 2026-12-19 fix: 5.01249,52.31211
  (1.2 m and 0.5 m, at both corners of one end) and 4.90621,52.40329 (0.5 m).
- Haarlemmer Houttuinen west abutment (4.8892,52.3825): the concrete wall stands alone; the photo shows it running on along the ramp.
- `npm run check:under-rail-edges`: one tall open edge, 1112816184 (4.93662,52.40548, 2.6 m); steps on the line at 27557629, 119160865,
  161975536, 183558810, 48798133, 66188104; the rest are single grid points.


- **Viaduct soffit, piece 2 (David's ride on build 32fb98d):** one closed soffit under the rail decks at the Westerdok (panoramas
  show riveted beams, then a concrete slab; we draw separate girders with sky between), the generated wall only where the deck is,
  deck-end edges, and Tussen de Bogen (0.74 km: blank brown boxes, no arches, a blue strip in a sunken channel).
- `npm run check:under-rail-edges`: levelled streets still not closed. None was put back: the old drawing is no better there.
  Holes: ways 984730110 (4.97059,52.34797) and 27715018 (4.83438,52.35204). Open edge: 1112816184 (4.93662,52.40548). Steps on the
  line: 27557629, 119160865, 161975536, 183558810, 48798133. The rest are single grid points.
- Haarlemmer Houttuinen: the lone brick box under the viaduct at 4.8897,52.3822: a real BAG building or a stray? Not checked.
- Steel girder spans' wall piers are brick only by the Westerdok (panorama); the other girder bridges' material is unchecked.

## Decisions waiting to be carried out (2026-12-17)

- **Return wall colour: anchor-only** (David delegated the round 54 call). `FALLBACK_WALL_GAIN` 1.106 is not
  applied; the 16 unanchored brick reads stay `notDrawn` until a measured front in the same photo anchors them.
  Reason: the gain draws Marnix 169033 19 luma too light, and a wrong colour teaches more harm than a held one.
- **Health practices: approved.** Base layer from BAG health-care units, joined by address with OSM and FSQ
  health places (a union, not BAG-only: BAG files Van Oldenbarneveldtstraat 48A as "overige gebruiksfunctie").
  AGB (Vektis) / LRZa bulk availability is still unchecked.
- **`lane/heije-high-streets-20261214`** is fully on main as cherry-picks 970444a1b and e88c58eff; archive it.

## Shop card leftovers (P3, 2026-12-22)

- 294 of 12,002 shops are matched on a looser name; `npm run shops:directory -- --report=<file>` lists them for a read-through.
- Refresh `data/shops/listings.json.gz` (`shops:listings`) with the monthly `retail:refresh`: hours and websites age.
- Building stories on the card are English in the Dutch game (`buildingFacts.ts` has no Dutch).

## Trivia facts (P2, 2026-12-26; HISTORY "Every trivia fact read against its source")

- The building story on a shop's card (`_shopBuildingStory`) still shows the article's first lines, not the building's facts.
- Other sources than Wikipedia for the places it does not cover (Commons, the monuments register, the city's own street histories); licence first.
- The closed card on a phone, or on a window under about 1,000 pixels, shows three or four lines, and the opening line (what the place is) takes most of them, so the story is cut off. The card that grows upwards ("Make the UI consistent") must show it whole; else put the story first.
- The "more" button for the 189 longer stories (`rideMore.ts`, `rideMoreLoader`) is not on the card yet; same work.
- The Dutch opening lines (`openingNl`) are still the articles' own first sentences.
- About 2,920 of 4,902 streets still have only their name line. About 390 are named after a person without an article found by birth and death year; the rest after places, ships, birds, plants and trades, whose articles could be read the same way (HISTORY "Streets tell who they are named after").
- Paused to save budget: 798 titles from Dutch Wikipedia's lists of Amsterdam streets, bridges and parks are left: 137 belong to a place that already got its share, 509 were fetched but no place of ours matches their title, 152 were not fetched. List, longest streets first: `/mnt/project-files/trivia/unread-articles-20261227/still-to-read.json`; the briefs and scripts are beside it.
- 1,040 streets and waters that got their first story on 27 Dec have a place for a card picture but no picture yet: `scripts/place-pictures/build.ts` draws what is missing (about 40 s each, `--part` splits it), then `--publish`.
- The ride has no card for five waters with an article (Afwateringstocht, Osdorpervaart, Ringwater, Molenwetering, Tweede Molenwetering).
- About 55 parks, markets and squares with facts are not the name of a street (Amsterdamse Bos, Beatrixpark, Museumplein, Bloemenmarkt, Albert Cuypmarkt), so no card of the ride asks for them: they need a card of their own.
- Rotterdam, Den Haag and Utrecht facts come from the same writer and have not had the editor's pass.

## Fresher shop tenants (P2, queued by David 2026-12-19)

Plan reviewed with David on 2026-12-19. Only about 3 of the 20 shop notes from his 18 Dec ride were stale tenants. The rest were
wrong bays or categories (BAG unit matching) and drawing bugs. Order, each step added as an Evidence source in
`src/canalRecall/retailStaleness.ts`:
1. Gemeenteblad horeca notices (repository.overheid.nl/sru, public domain, so names may be drawn). "(Nieuw)" exploitatievergunning
   notices name the business and the exact unit (e.g. Poyito, Kinkerstraat 142-H, 2026-12-18), months before the licence register.
2. Shipping landed 2026-12-22 (`publish-staleness.ts`, HISTORY "Stale shop names"); the 13 held rows are in its log. Left:
   run the refresh monthly, then `publish-staleness.ts` and a world compile. The refresh needs `.cache/retail-ground`
   (Overpass, Overture), absent in fresh cloud clones. `npm run retail:refresh`, run monthly: newest Overture (operating_status + confidence), FSQ (open + closed), Overpass with meta,
   ATP chains and horeca licences, then staleness with a diff. Add the FSQ recency rule: a place refreshed in the last 18 months
   beats OSM. The BAG unit decides the bay, because recency alone can't separate neighbours (Dubble and Monks at Bilderdijkstraat 46
   were refreshed 5 days apart).
3. A "this shop is wrong" action on the shop card (`overlay/ShopCard.tsx`), feeding the Firestore feedback queue with the pand id. Needs a What's New note.
4. Truth set: David's feedback notes plus one short phone video ride (Kinkerstraat) instead of a 300-front walk. Key it by BAG VBO
   (address unit) and score every source against it in retailStaleness.test.ts.
5. Later: KvK API used as a signal only (the terms forbid passing names on). Mainly catches closures. About EUR 6.40/month plus a
   few hundred euros in profiles, which David is OK with in principle.
6. Optional: quarterly phone-on-bike survey rides of about 15 high streets, read by the sign reader. Locatus is out of scope.

## Live retail in custom buildings: leftovers (P1, flip merged 2026-12-17; 2D sweep 2026-12-18)

Goal (David 2026-12-17): no 2D storefront look anywhere. Inventory of ~1,900 flat fronts in 10 kinds:
`/mnt/project-files/retail-bays/2d-storefront-inventory.md` (project files). Done so far: painted cells -> template fronts
(`?paintedShops=0`), storefront specs -> rooms (`?specRooms=0`), 7 baked faces + ~45 dead-glass models opened,
raised-sill bays, 17 PC Hooftstraat brand fronts to live slots (170 models in retail-bays.json).

- **Shopping centres round De Opgang**: the rest of Boven 't Y (BAG 0363100012098984, 135701, 149096, 144835, 74248), Osdorpplein, Gelderlandplein,
  Amsterdamse Poort and the Arena boulevard still draw as generated blocks.
- Dark void on the grey corner model near Haarlemmerplein (first person at 4.886088,52.383067, heading 0): the same in default and `world=live` after the 2026-12-18 world-v1 recompile, so not the bay table. Find which model's void it is (finding-stray-geometry recipe) and give it a bay or close it.
- Storefronts rez in at close range (David 2026-12-18): room tiers lead the rider (nearRooms.ts ROOM_LEAD_M 30, CELL_ROOM_LEAD_M 25). Measured 2026-12-22 on a 490 m Kalverstraat ride at 5 m/s in the cloud (headless, 4 cores, software GL): wanted to drawn 15 s median (queue 9 s, worker 1.5 s, install 4.6 s), so rooms drew 25-60 m off. Rooms now rank before facades/extras up to 60 m nearer (ROOM_RANK_M, `?roomFirst=0`): 12 s median (queue 6.7 s, install 2.9 s), within the noise of n=13. Room triangles resident stayed about 8k, far under the 60k line. A longer lead (60/50 m) changed nothing measurable (14 s). Real machine 2026-12-22 (David's M4 Pro, loaded at ~20, origin/main 84e1c2d472, `/mnt/project-files/retail-bays/popin-ride.mjs`): rooms 13.6 s median (queue 11.0 s, worker 2.5 s), all chunks 6.3 s, 3 room chunks never drawn; that run rode the boat (camera under the street), the script now forces the bike. Repeat on a quiet machine before calling it a baseline; in the cloud the CPU is the limit (rooms wait for one of at most 3 workers behind facade builds).
- **Bespoke block-face fronts**: the ~145 kept displays open onto furnished rooms (`?bespokeRooms=0`, 2026-12-18);
  57 baked past tenants stripped to live slots (Heijestraat 108, Nieuwendijk 15/161). Left: schuyt-8-16 (base intent
  does not compile: "Dormer front wall leaves no window"); the rooms behind P.C. Hooftstraat glass are sparse (grey back
  wall, lamps, a rail). Kept on purpose: same-brand aliases (`aliasMatches`), Celine 71, Omoda Van Baerlestraat, hoardings.
- **Corner shops in custom rows (feedback 1965242d)**: a pand with a `retailSlot` gets no shop on its side street (`blockFace/compile.ts` `cornerShops`), and
  the live bays draw the front only. 68 of 452 (e.g. 0363100012156137 Gebrouwen, Jan Pieter Heijestraat 119D; BAR BAARSCH, Jan Evertsenstraat).
- **Storefront notes left (feedback 2026-12-18)**: notes and screenshots now in `/mnt/project-files/reported-issues/feedback-20261218a/`
  (notes.json; frames at each note's pose via `note-pose-shots.mjs --queue`). Rechecked 2026-12-22: Hazenstraat bench (28579dad) stood too high (HISTORY 2026-12-22); what else was
  fixed on main. AH Karel du Jardinstraat (536f9c62), Carletto planters (ca3b5a57) and the cut windows beside fronts
  (615d5496, ab7186f3, db34cca0) fixed 2026-12-22 (HISTORY). Still open:
  Also open: the
  Kinkerstraat models e958c711, 8e888d83, ca5ce614, 09fec58d, cebbb5b2. Gall & Gall posters: only 3 are lettered (lettering
  every chain poster pushes Jumbo and Kruidvat past the triangle budget). Gallery thumbnails of stripped fronts are dark.
- **Dead glass in ~440 more custom models** (608 pands under 484 models; ~50 models done). Skipped on purpose: monumental
  shopfronts (Geldersekade 39, Westermarkt 1/11-15, Raadhuisstraat 46-50, Oude Hoogstraat 2, Herengracht 169A,
  Herengracht 184, Singel 184-208, Nieuwe Spiegelstraat 8-10, Intercodam, Ship Chandlers, zuiveringshal-west, ...) want
  aperture rooms, not bays; hotels/theatres; generated module rhythms (lammers, baanders, kuipers, wijdeveld); and
  sticker-window shells (worship-shell addShell + big-facade slabs: blankenstraat-15, damrak-37, leidsestraat-40,
  condomerie, in-t-aepjen, noma-house, ...) that the kit cannot cut a bay into. Raised sills draw now, so OZA 133-149,
  OZV 92-160, churchill-oost Dianto and gulden-mesdag-noord can be reopened.
- **Baarsjesweg 310-312 model sits ~1 m below the pavement** (anchor base at Surinameplein); live fronts follow the
  model's anchor, so their pavement props may sit low. Model placement fix for a model lane.
- **Painted leftovers**: 17 supermarket second pands (front already on a sibling, correct) and 41 pands with no tile footprint.
  Spec glass tint works but is too faint to see on near-neutral specs (`SPEC_GLASS_TINT` 0.5/0.22).
- **Curated fits**: Utrechtsestraat 48-76 never draws (attachRetailFit skips chunk-face models); Hirschgebouw arches could
  become open bays for AH/Apple under the landmark safeguard.
- **Name heights on the five rebuilt Kinkerstraat blocks** (2-30, 31-49, 49-63, 65-87, 112-116): their store bays now end at 2.4 to 3.75 m. On the 2025 panoramas the
  boards reach 4.1, 4.1, 3.95, 3.75 and 4.6 m, so the live names probably hang too low. 109-161 has letters on the beam on 3 bays, was 7. Look beside the photo first; "Build live retail in custom buildings" offered to do it.
- **Multi-bay shops on hand-built Kinkerstraat blocks** (109's arcade grid, 227, 142-178, 1-29): each pier bay is its own
  void with lined sides, so one store still shows walls between bays. Decide whether those piers are real architecture;
  where they are only pane divisions, cut one void per business.
- **Generic family fronts still left (2026-12-21)**: after the name routing (HISTORY "Casino fronts and generic shops routed by name") famServices 108, famHealth 11, famHoreca 120 (118 unnamed) and famFood 16 rows keep a family front; the unnamed horeca need a source (FSQ/Gemeenteblad) before a trade.
- **Walls inside one business, citywide count** (2026-12-22): businessRooms.ts removed them per wall and round corners
  (Kruidvat corner pinned in businessRooms.test.ts). Left: a citywide count in CI that may only fall (businessRoomProbe
  over every shop building's walls chunk; the world compile does not mesh rooms, so it needs its own pass), and the
  stock without shelving the coordinator saw in the Kruidvat "after" picture (props placed per pane, not per room).
- **Two models on one corner pand (2026-12-21)**: Kinkerstraat 49 (Mensink, 133467: kinkerstraat-49-63 + chunk-face-bilder-133467-159649) and 233580 (kinkerstraat-86-110 + chunk-face-bilder-233580-162444) are drawn by both models. The bays now show a pane instead of the brick (`clearM`), but the real fix is a model one: drop the corner pand's Kinkerstraat side from the face model (or the pand from the hand-built one) so the 3D room fits. Mensink's pui is now dark as in the June 2025 photos (2026-12-22, HISTORY); still missing there: the black awnings and the "BAKERY CAFE MENSINK" fascia over both streets (a sign bay, `signs` on the bay, sign-bays lane), and the model cut (it breaks the pinned returnGrid.test.ts pilot, eb79eb08).
- **Vacant bays left by the tenant split (2026-12-21)**: 43 bays on 36 pands had no unit; most were slivers that now join their shop. Kinkerstraat 227 (to let) and the two 1.3 m bays at the Nicolaas Beetsstraat end of 227-263 are vacant. A new tenant source (Gemeenteblad, BAG unit addresses) can fill them.
- **Kinkerstraat 392** has a live shop and no bay.
- Models with a baked sign label lose their lod2 on rebuild (galerij, NZV 159-177 and 20 others).
- **Wall exposure**: the pilot faces' and the migrated faces' chunkWallExposureData entries need the strip archive to regenerate.
## Room kit: what is left (P1, 2026-12-22) — HISTORY "Room kit: every shop, on by default"

- Seen on the Shopfronts page (2026-12-25): the logos of Printerette, D-reizen, Mr Sushi and Doppio Espresso are too small to read; the generic hotel is an empty dark window.
- Chain records for the chains with most shops that have none: New York Pizza, IJscuypje, Benu, Coffee Company, Lidl, Action, Bruna. Only supermarkets have one room behind windows and
  doors together; other shops still show a separate aisle through the door.
- Time the worst single frame on a real graphics card again (0.4-0.5 s before it was spread over frames), and a ride on a phone.
- A world recompile, so the cells take the moved bays and the chains' names. If triangles hurt, `NEAR_M` in `roomKit/layer.ts` first.
- Record sleeves, magazines and the pictures in galleries are still plain shapes; `shopArt.ts` has no free cells, so they need a taller sheet.
- Doors of the ground-floor records (`groundFloorFrontTris`) still draw a panel, not the shop behind it.
- 73 shop windows stay flat (HISTORY "Shop windows that stayed flat"). Most stand over a wall with a 0.35 to 0.9 m gap between two pieces, where the wall turns inward: Nudie Jeans, DC Store, Ernos, Simply Fish. `roomPieces`
  could cross such a gap where `jogEdges` finds the wall between the two pieces.
- Kinderboekwinkel, Rozengracht (0363100012167939, David's note 1bf13ccb): about 1 m of a painted cell stands beside the front, a window without a frame, and its cream name is hard to read before the lit shelves.

## Sign bays and overhangs: what is left (P2, 2026-12-22) — HISTORY "One row, one level"

- **Names behind a flat canopy (2026-12-25)**: `nameOnAwning.ts` moved 30 names to an awning's front edge. 14 still have a board that a canopy half covers (`npm run check:shop-signs`, `canopy` in `scripts/shop-signs/known.json`): Overtoom 460-474, Admiraal de Ruijterweg 57-63, Loogman Maasstraat, Stadhouderskade 105-114 and four more.
- **Low awnings on models**: `scripts/awnings/census.known.json` lists 103 low or overhanging sheets, most of them arches, boats and roofs; look through the real awnings beside a photo.
- **Cornelis Schuytstraat 8-10**: the brasserie's one red awning is drawn 0.25 m lower on no. 8 than on no. 10 (`npm run check:row-steps -- --list`, the one step left; lower `scripts/row-levels/steps.json` when it is fixed).
- **Jan Evertsenstraat 52-56**: the stair window on the row's end wall and the french windows on the quay side are not drawn.
- **662 shop buildings still show painted shop windows beside a front** (`node --import tsx scripts/sign-line/census.ts --list`): a second business is registered on that wall but has no front of its own. Give it one from `shop-templates.json` units, then lower `scripts/sign-line/max.json`.
- **Bestseller, De Clercqstraat 46**: the stair-house door beside the shop is not drawn (the home-doors lane covers such doors).
- **HEMA, Kinkerstraat 265**: the photo's lowest curved balcony has a tall brick front and a rail reaching out over the columns (the game shows a nearly flat wall); on the Jan Pieter Heijestraat side the letters are still 0.33 m tall, the balcony's slab leaves no more room.
- **Shop signs in the street rows (block faces)**: all 92 other custom models with low store bays were laid over 131 panoramas of 2024-2025 (22 Dec). Most boards are within 0.3 m. Clearly low (0.4-1.2 m): Jan Pieter Heijestraat 97-107 (Weleda, Ekoplaza), 94-106 (My Corner, Makelaar Bert), 123-131 (Aldisco), Dapperstraat side of `swinden-383-581` (Dapper Post, Nura's, Goudexpert, Cosme, Losyana), Utrechtsestraat 4-18 (Pita Queen, Burgermeester), Leidsestraat 2-24 (12, Sophe's Kitchen), Nieuwendijk 161-179 (Cavani), Damrak 21-27 (the supermarket). The board alone cannot move up: the face draws its whole ground storey that much too low, so a board at its real height covers the first-floor windows (tried and dropped). Needs the storey heights in those faces' intents read again and the faces reinstalled. Anadolu (`staalk-orteliusstraat-west-noord`) wants its name on the white fascia over its bay (a `signs` slot), not under it.
- **Kinkerstraat 168-184**: the boards on the canopy hang about 0.3 m lower than on the photos (3.6 m against 3.9 m); the canopy itself would have to go up.
- **Kinkerstraat names that differ from the 2025 photos** (nos. 142, 144-150, 176, 182, 208 and others) are listed in the project file `sign-bays/kinkerstraat-signs-read-from-photos.json`; check each against newer listings first.
- House doors baked into a row model keep the row's level, so on the high side (Jan Evertsenstraat 33, 41, 43-45) their foot is up to 0.4 m under the pavement.

## Leafy trees: what is left (P2, 2026-12-22) — HISTORY "Leafy trees, one model per kind"

- No real phone has been timed in a park (52.35437, 4.8990 facing west). With phone settings on an M4 Pro the trees take about 0.7 ms there. The
  near distance on phones is already 12 m; if one is slow, the pixels the leaves fill are what costs, so try a cheaper leaf material next.
- The tree inventory dates from 3 October 2026. The city's current list drops 1,800 of its trees and adds about 1,100: import it again
  (`scripts/import-amsterdam-trees.mjs`, needs osmium for the OSM part), then `scripts/trees/measure-crowns.ts` and `size-trees.ts`.
- Planting (HISTORY "Planting that stands up"): graphics-chip time and a real phone are not measured. 6,534 of 13,801 hedges
  could not be measured and stand 0.85 m; those under trees could borrow the measured height of their row. The Vondelpark's and Westerpark's paths are drawn as clinker but are asphalt or gravel.

## Ride notes of 22 December: what is left (P2, 2026-12-22) — HISTORY "Ride notes of 22 December"

- The shop fix (`shopRunWall`) reaches the compiled world only with the next world compile; live chunks have it at once.
- 17 more fronts in three centre tiles stand over 20 cm past their own building (worst 0.76 m, pand 0363100012168500): short walls that bend.
- The ground by the Beurs wall on Beursplein humps 0.6 m over 5 m; the four terrace sets there stand on the hump.
  A model whose doors lack the `door` material is not seen. 16 terraces lost their only table; a smaller set beside the door would suit them.
- Street furniture, flags and markets use the same 15 cm lift as the terraces did; not counted yet.
- Two markets keep their traced rows although the city numbers their pitches: Tussen Meer (gmb-2023-443010 draws two rows, the 2025 photos show one) and
  Lambertus Zijlplein (gmb-2024-420745 is a temporary place). Look for a newer decision or photo. Lindengracht has no Saturday photo to check its rows against.
## Street look: what is left (P1, 2026-12-22) — HISTORY "Windows the size they are"

- **Clear windows:** the glass of oriels on described rows is still one flat teal (`facadeOrnaments.ts`).
- **Lighter fronts (2026-12-25), left:** the middle upright of two-pane-wide sashes is 4.5 cm everywhere; the photos show 8 to 12 cm on geldersekade-3-55, haarlemmerstraat-46-56, herengracht-141-147,
  keizersgracht-181-183 and -574-590, kloveniersburgwal-47-55, prins-hendrikkade-142-152, prinsengracht-525-531 and -791-807, oudezijds-achterburgwal-74-82 and -133-149, and on some houses of kloveniersburgwal-77-85 and -105-115: set `stile` per house.
  Kalkmarkt 1-6's brick is redder than the photo. Oude Waal 17-21 is still busy: the grey blocks and black balconies are real.
- 1,362 rows of 1945-1984 homes and 86 houses with a half window (a ground storey over a slope) are left.

- **World recompile for the brick colours and roof edges** (`world:compile -- --changed`): near houses have them, baked shells do not.
- **`check:bare-fronts` leftovers:** 152 blank wall pieces and 205 roofs without their edge on two tiles (`--list` names them).
- **Arch rise.** The painted segmental arch rises 0.12 of the window width; De Clercqstraat 38 measures 0.21. One house is no default yet.
- **Storey height.** Drawn 1860-1914 storeys are about 3.0 m, read ones 3.3-3.6 m; the storey prior was not touched.
- **More balcony and dormer readings.** 1,173 houses have one; `scripts/look/build-read-fronts.ts` adds new answers to the table.
- Door surrounds and bay windows stay held until a reader gets them right.

## Kalverstraat faults: what is left (P2, 2026-12-22) — HISTORY "Kalverstraat: Uniqlo, painted things drawn as brick"

- 18 brick surfaces in a colour no Amsterdam brick has (`UNREAD_BRICK_COLOURS` in `scripts/landmarks/painted-not-brick.ts`): read each against a photo,
  then tag it brick or paint. Silodam's containers and the Atrium's blue-grey walls first.
- The paving's edge runs in teeth along the dark wall near Kalverstraat 150 (52.36880, 4.89110): ground work.
- The shop frames of Overtoom 250-262 stand 0.4 m up behind the new arched glass above them: end them at the arch's foot.
- 23 shops in hand-built blocks (Menno Kroon, Cornelis Schuytstraat) have their name in the extract, but the block's own board is modelled blank.
- Fronts with a trade word or an awning in place of a name: 395, list by `node --import tsx scripts/retail-ground/fill-by-address.ts`.
## Every building in the city: what is left (P1, 2026-12-22) — HISTORY "Zeeburgerdijk: 22 buildings from their street photos"

David: "continue to try to march towards 100% coverage of the city buildings". `npm run check:building-coverage -- --rides` ranks what is uncovered by what riders see.

- **Share that looks right** (HISTORY "The colour of walls riders pass"): 29 % on 27 December before the wall colours. Repeat with `npm run check:look-sample` and another seed after a large change. Next shared faults of rule-drawn
  buildings: windows (count and rhythm; 44 of 75 misses), roofs and dormers (29), ground floors (23), and modern offices of glass or metal drawn as white blocks with punched windows.
- **Wall colours not read:** 860 of the 4,000 most-seen buildings (behind trees or scaffolding, or two readings that disagree), and the 24,800 less-seen ones.
- **Row templates by district** (`docs/handoffs/buurt-generators-20261115.md`, round 10): Bos en Lommer and the measured De Baarsjes are staged and need David's yes on the look, then
  `publish.ts` and a world recompile. Next in the template: bay windows, balconies, stair strips, wide and narrow windows, paired doors. Next area: Museumkwartier and Willemspark, front by front (3,255
  fronts, readings in the project's `coverage/reads/museumkwartier`).
- **Most-seen buildings that look plainly wrong beside their photo** (HISTORY "Eight more much-seen buildings"). Left, last six digits of the pand: 222388, 128727, 182986, 092333, 079455, 098026.
  Ferdinand Bolstraat 82-86 (236454) too, but it holds Etos and De Stadsfiets, whose live rooms a model would hide until David answers on live shops in rebuilt fronts.
- **Zeeburgerdijk, three left:** the low round church hall (pand 0363100012119304), the gate lodge (0363100012184242) and a hut hidden in trees (0363100012186784).
- **Sarphatistraat and Weteringschans:** after-1950 buildings are done (HISTORY). Left: 181046, 180766, 170467, 570341 and Weteringschans 171974, 172644, 193147, 184747, 167511, 175092.
- **Sint Antoniesbreestraat:** main blocks done; neighbours left: panden 171628 (Pentagon), 182986-182988, 183056, 182579, 182578, 182320, 182329-182331, 182909, 185844, 171311.
- **Beethovenstraat:** both sides between the Stadionkade and the De Boelelaan are done (HISTORY). Left: 088744, 126552, 105329, number 1 and Apollolaan 86.
- **Ferdinand Bolstraat:** 1985 to 1987 is done (HISTORY). Left: 098285, 130876, 086323 (1993), 244385 (2016), and the hall 116974, 114096, 135128.
- **Spaarndammerbuurt:** the blocks of 1975 to 1991 are done (HISTORY). Left: 156474, 162590, 153400 (old fronts), 245770 (2017), 127052 (1981), 134214, 130356, 089186, and the care home 065969.
  New blocks with a complicated outline: use `outline-block-kit.ts`.
- **Marnixstraat:** 1 to 199 done (HISTORY). Left: 185421 (1972), 169858 (2010), 251648 (2021), 170795 and 170732 (1962), 172600 (old front of 1956), 168446, 169798, and the 27 equal
  houses of 1872. Reuse `slice`, `ribbon` and `strip` in `scripts/landmarks/marnixstraat-1980-1999-builder.ts`.
- **Nieuwendammerdijk and Schellingwouderdijk:** 267 houses done (HISTORY). Left: the churches 0363100012166825 and 0363100012120986, set-back houses (145275, 190082, 249729,
  249109, 156716, 135532, 135081, 159747) and 085551 behind a tree. Parts to reuse: `row`, `kink`, `dorm`, `banded` in `scripts/landmarks/schellingwouderdijk-kit.ts`, `clock`, `steep`, `boards`, `casing`, `body` in `scripts/landmarks/nieuwendammerdijk-builder.ts`, `pediment`,
  `scale` in `-oost-builder.ts`, `mansard`, `crown` in `-dorp-builder.ts`, `zaan`, `low1888` in `-begin-builder.ts`.
- **Demolished buildings still drawn (citywide, not counted yet):** five on the Zeeburgerpad are gone from the BAG but still in our extract (HISTORY "Zeeburgerpad"). Compare
  every pand of the extract with the BAG's current list and drop the ones that are gone.
- **Plain-looking buildings riders pass most (P2, David 31 December: go on "filling out" the city):** rank with `npm run check:building-coverage -- --rides`. Left on the Weteringschans and the Vondelstraat: the houses with a shop (a building
  type cannot hold a live shop yet) and the corner houses 168123 and 172130. Climbing plants stand where the photo has them and can cover a new door (Weteringschans 168041).
  Stepped corner stones (`quoins`) still to hold beside a photo: `wet-quoined-middle`, `wet-terrace-plaster`, `von-villa`, and `nas-red-white-balconies`, which stood in scaffolding in 2025.
  Side street walls still blank on five houses from photos, if the photo shows windows there (`Design.outline`; found with the project's `twins/tools/corners.mts`): 168164 and 168230 (`marnix-step-gable`), 158433 (`nas-grey-front`), 146349 (`churchill-deep-eave-end`), 066524 (`vrijheid-long-066524`).
  Next, by street and most ridden first (about 450 groups of 2 to 5 houses left in the project's `twins/next-groups.json`): what is left on the Jacob van Lennepkade (three folded blocks of flats with blue-green balcony rails, 151346, 151264 and 062705, drawn edge by edge with `outline`; the corner 155890; the school-like block 236442), the rest of the museum quarter (on the Hobbemakade number 68, 153251, and 162664; on the Johannes Vermeerstraat the villa 123938), the stone band of Jacob van Lennepkade 2, which must run on level from number 4 and has joints in its stone, the odd side of the Vondelstraat (villas one by one: 236079, 163350, 160576 and about ten more) with its corners 104 and 106, then the other streets west and south of the Bilderdijkkade, the black corner house 237141 on the Jacob van Lennepstraat (two street walls) (Kwadijkerstraat: end walls of garden village rows, do it with the whole rows; Nicolaas Maesstraat and Sarphatipark: what is left is in HISTORY.md). Older building types (not from `scripts/twins`) are not in `model-heights.json` yet: a plain house beside a lower one may lack its side wall. The Churchill-laan and the Vrijheidslaan still have their corner buildings to do, and the Vrijheidslaan five houses of 1928.
- **200 older building types stand on houses that a landmark model also covers (P2, 2 January 2027):** `we-or-wide` and `we-or-three` on the Orteliusstraat, Hoofdweg and Vespuccistraat (count: pands of `building-types/instances.json` that are in `models` of `models/covers.json`). A game picture on the Orteliusstraat shows no fault; find out which of the two is drawn and drop the other. Houses from `scripts/twins` can no longer do this.
- **Eerste Helmersbuurt to 100 % (P2, David 27 December: "put it on the backlog"; the official Helmersbuurt-Oost, scripts/twins/README.md):** 297 of 393 buildings have no model of their own. 288 fronts were seen and
  sorted by eye: 133 have a true twin, 89 a near twin, 66 stand alone. The sorted sets, with each house's place among the most seen (`mostSeen`), are in the project's `twins/helmersbuurt-families.json`. No usable photo: 8; one is an
  electricity hut.
  1. Start with the 100 most-seen houses, about 60 designs: they bring the share of what riders see there from 58 % to 95 %.
  2. For the near twins, try one base design with parts to swap: gable or dormer, bay window, balconies, stone bands. All houses need about 145 designs (204 if only true twins share); if every near twin fits, 114.
     Check a set on large photos before drawing it: 8 of 9 twin pairs held, but only 5 of 8 near pairs.
  3. 18 of the true twins match a finished house in the neighbourhood: reuse that model first. Live shops in these rows need David's yes.
- **The kit cannot say yet:** corrugated sheets (drawn as flat colour with seams), painted murals (flat shapes), hedges and gardens in front of the timber rows.

## Random rides: what is left (P2, 2026-12-22) — HISTORY "Offices, schools and halls stop looking like houses"
- Measured roofs (ride 12): 10,812 pands with a slanted roof have no eaves in bag-tiles and stay flat; pre-war blocks with a slate slope and a flat top behind it
  (measured share over 0.82) still draw their roof by chance; hips are drawn as gables.
- Pitched roofs after the laser check (2026-12-25): 2,500 houses in the city have a long and a short side (wall heights more than 2 m apart) and are drawn with two equal sides, the
  street's, because the kit has one wall height per house (52.3009,4.9920 is one). The part behind the roof (2,500 kitchens) is a flat lid at the height of the house wall, not at its
  own. Which house has a chimney is a draw at its decade's rate; the laser raster could say it per house. New-build walls of 3.8 to 4.6 m (about 450) are still one floor with a tall door.
- Greenhouses under 400 m2, or more than 700 m from a known one, are not read yet. Multi-ridge sheds in Aalsmeer draw a flat roof.
- Paths of asphalt on dikes are drawn as slabs (Osdorp dike 52.37273,4.75901), and the grass bank beside one as paving with grey shards on the path
  (Kreugerlaan 52.29241,5.08492, heading 39): check after PR 608.
- Pitched transformer houses still draw as little houses.
- Wall colours: 1,300 smaller complexes of 14 m and more are photographed but not read, and some 5,000 lower ones since 1945 have no reading (`scripts/look/postwar-walls.ts --list`).

- **Streets that still run through a solid building: 236 stretches, 126 buildings** (`check:street-passages` counts them). The camera car did not drive these (Radioweg 52.34826,4.94396, Hannie Dankbaarpassage 52.36645,4.86775,
  Esplanade de Meer, Waagdragerhof 52.37582,4.92737), so each needs a look at a photo: a walk-through goes in `passage-overrides.json`, a hall gets its street taken out of the routes.
- **260 torn-down buildings are held** (`scripts/data/torn-down.json`, fate `held`): the finished new building is in the register but not in our tiles. Add its outline (`scripts/survey-new-pands.ts`), then the old one goes.
- **Buildings stored in pieces: the raised piece starts its storeys anew** (ride 10, 2026-12-22). A piece over a passage or a road (`part:`, `passage:`) counts its ground floor from its own underside, so its floor bands and windows sit 0.5 m off the piece beside it (0363100012131622, 3.49/6.53 beside 6.99/10.03). Count the storeys from the street instead.
- **Mapped heights that do not match the laser** (ride 10, 2026-12-22): 17 buildings that stand alone are mapped 6 m or more taller than AHN4 sees (w279860318, w277272774, w274439367, w280839130). Some are new, some are half court, some are wrong: look at a photo of each.
- **Brown notches at the foot of the houses on the Zwanebloemlaan** (52.35511,4.99307, heading 325): the pavement stops 20 to 40 cm short of some fronts and the wall below street level shows. The paving outlines leave
  20 cm or more along 625 of 1,624 km of paved fronts, but the game closes most of it (the row at 52.3513,4.9987 is whole), so find out first why it does not here.
- **Homes since 2005 have old windows**: Meer en Vaart draws sash-like windows and no shops in its ground floor; the photo has tall narrow windows and a glass shop storey.

- One-storey schools, clubs and site offices now have a glazed front, but no blank walls: the Westpoort yard cabin (52.38, 4.85, pand 0363100012252846) is mostly closed panels in the photo.
- An office drawn in pieces (`part:`, `passage:`, 184 buildings) gets one entrance per piece, not per building. Its place (the middle of the
  longest wall on the nearest street) is a guess; no photo was read for it.
- Sheds get no doors or office front from the register unless they are `works`.
- Offices get house doors (David Ricardostraat).
- Units with un-hipped ends in a hipped row (`hipFreeEnds`) have the gable-foot fix in the generator only; their published GLBs are not patched.

## New homepage and teaser video: what is left (P2, 2026-12-22) — HISTORY "Film a ride frame by frame"

- **Homepage:** put four silent loops (`npm run film -- shops boat rijksmuseum question --seconds 6.7`, then `npm run teaser:loops`) on the media server
  and name them in `LOOPS` in `landing.html`; retake "My progress" (`knowledge.webp`).
- **Teasers and the What's New trailer** (2026-12-26, first cuts in `/mnt/project-files/homepage/final-1227/` and `whats-new-trailer/`): wait for David's remarks, then a place on the site.
  The trailer can take in the bridges (PR 925) and the new planting beds. Upright versions of the trailer are not filmed.

## Real playgrounds and children's farms (P2, 2026-12-22) — HISTORY "A real playground and a real children's farm"

- David wants more of them, the best photographed first, any designer (2026-12-22). Built: Vondelpark, De Dierencapel, Westerpark climbing frame and stones, Zeeburgerdijk, Vrolikstraat, Willem Augustinpark, Timorplein, Spinozastraat, Quellijnstraat, Vrolikstraat towers, Celebesstraat, Willem Augustinpark hammocks, Hobbemakade. Worth a look next: OSM 624754646 (third terrace of the Willem Augustinpark), 909159697, 4734243 (Hercules Seghersplein), 858103545, 1163010337, 1357062581.
- The sunken play basin on the Nieuwezijds Voorburgwal (OSM 1493043258) is well photographed but needs a pit in the ground, which the ground cannot draw.
- Not clear enough in any photo: Frederik Hendrikplantsoen, the Westerpark sandpit, Mendes da Costahof.
- The Westerpark's sandy paths are drawn as grey tiles (seen round the climbing frame, 52.38616, 4.87783).
- About 900 mapped play pieces are still drawn in generic shapes.

## Canal water: what is left (P3, 2026-12-25) — HISTORY "Livelier canal water"

- Not timed on a real phone (there it draws without the copied house colours, which should cost less than the water before it).
- Once it has been live a while: remove `?water=0` and the water shader of `canalSurfaces.ts` it replaced.

## Iconic things in the street and on the water: what is left (P2, 2026-12-22) — HISTORY "Harbour cranes and herring stalls"

- David said no to street organs, herons and opening drawbridges. Canal cruise landings are built at Leidseplein, Damrak, Rokin, Prins Hendrikkade and
  Stadhouderskade; boats that sail wait for his answer.
- Bike racks: OpenStreetMap maps few in some quarters, so those stay bare; look for a city register. Parkings mapped as a point follow the street as a guess.
- He did not pick pedal boats, barges, a cruise ship, planes, climbing frames, post boxes, book cases or clocks.
- 22 mapped cranes were left out because no photo confirmed them.

## Gaps and flicker from the bike: what is left (P1, 2026-12-25) — HISTORY "Gaps and flicker measured from the bike"

- Gaps between buildings (3 of 14 notes caught) and sunken or floating buildings (1 of 7) have no detector to trust: the sampler draws neighbours as plain blocks.
- The flicker test needs places known to be calm before it can be a pass or fail: its false alarms are counted at places where flicker was never looked for.
- Count the 1,000 views again after each ground landing (`eye:views`, `eye:measure`); the closing bar is 1 in 100.
- `test:coplanar-surfaces` should read decorated walls, as `eye:overlap` does.

## Checks that only let faults fall: what is left (P1, 2026-12-22) — HISTORY "Random rides, round 4"

- `check:brand-looks`: 38 chains (105 shops) still have no colour we can state. Read their boards on open panoramas into `EYE_READ_BOARDS`.
- `check:band-steps`: 293 steps left on the four gate tiles, mostly a described house beside generic ones. The whole city has not been counted yet (`--all`).
- `check:empty-bays`: 0363100012233580 (Kinkerstraat 86, claimed by two models) is in no cell; kinkerstraat-86-110 draws baked glass there, and a drainpipe
  stands in front of it. The three filled houses need tenants: Javastraat 99 is La Fucina (`unit-tenants.json` "missing").
- `scripts/retail-ground/seethrough-bay-census.ts` (rooms behind cut glass) is slow: 34 and 69 s on David's Mac for the two tiles timed on 27 Dec (47 and 93 s before it remembered its sines); an earlier note had over five minutes for one busy tile. Nearly all of the rest is building the tile itself. Still too slow for a gate.
- `check:hidden-houses`: 22 pands a model hides with ground nobody draws. Seen from above: whole small buildings at the Westerkerk tower's foot
  (0363100012174220, …174222) and De Mirandabad (…208430); wings at the Nationaal Holocaustmuseum (rear half), W139, Radion's yard and Pulitzer. The rest are
  models a few metres off their outline (ING House, EYE, Koivistokade 24, Klapmutsenveem 30). Add the part to the model, or stop hiding the pand.
- `check:under-bridges`: 35 bridges still have land under them, mostly where a waterway's drawn line ends or bends at the bridge.
- Petrol stations: 5 roofs have no street photo and 11 one from before 2021, so their brand comes from OSM. Kiosks still look like small shops or houses, and
  there is no price sign. OSM stations without a BGT roof draw nothing. `roads-v1` has the real pump islands as small `island` pieces
  (seen at the Shell on the Gooiseweg): put the pumps on those instead of the assumed grid.
- `check:see-through` (`scripts/frame/see-through.known.json`): places where the sky shows through the ground. All five are open, also with PR 615 (it takes
  the kerb at Uitdammerdijk away and leaves the hole). Run it with `--update` once one is mended. The citywide count of such gaps is `check:ground-counters` (PR 601); this one sees what a rider sees.
- Lead: one business drawn as two kinds of shop (Tours & Tickets, Chipsy King, Soup en Zo, Le Smash, Poke Perfect, Sushito).

## Low-poly landmark upgrade: what is left (2026-12-17, updated 2026-12-20)

The 26 models are on main (HISTORY "Low-poly Antigravity landmarks upgraded"). Left:

- **Lane K, the 26 custom Kinkerstraat blocks** (P2): one shared kit fix in `hand-block-kit.ts` /
  `kinkerstraat-row-kit.ts` (frames, sills, lintels; plinth, band and cornice lines; the roof spikes on 56-84, 65-87,
  2-30), elevations from the October street survey, then re-export against the retired `chunk-face-kinker-*` chunks.
  Upper storeys only: the shop zone belongs to the live-retail thread (`retailBay()`), whose pilot (2-30, 86-110) lands
  first; re-export those two after it.
- **Still unlike the photo** (P3, per the lane hand-backs): hva-wibauthuis reads red brick under 2024-25 scaffolding (2016 views
  used) and keeps four ~115 m2 blank-wall warnings on corner facets (an audit clustering artefact, would fail as a new
  export); OLV-kerk front aisle bays still blind panels and its great window the old proud glass; AVL curved w29 wall drawn straight. *(Landed in #539, Wave 9: `huis-met-de-kabouters` pointed-arch doors and street-facing `galleryView`, plus `danzigerkade-165` white blade undersides and wavy south balcony bands. Landed in #548, Wave 10: `koivistokade-24` curved pavilion roof edge, `stadsloket-nieuw-west` curved stone wall `w05`, `oba-bijlmerplein` recessed plinth, and `astoria` verified pale stone on upper side walls.)*
- **Window stickers on four upgraded models** (P3): **landed** — `museum-of-bags-and-purses` ratcheted `0.305 → 0.033` in #503, and `danzigerkade-165` (`0.961 → 0.000`), `moermanskkade-241` (`1 → 0.000`), and `spinoza20first` (`1 → 0.000`) were eliminated in #539 (Wave 9).
- **Rule-made kits to real models** (P2, 2026-12-25): sixty-four of 392 are done and fourteen were never a church, cinema or hall (HISTORY); 314 left (counted with PRs 847, 848, 852, 863, 891, 908, 910 and 921), 268 of the 392 are schools. Next: down the ranking
  (`building-triage/rule-made-only.json` in the project files). New models need `build-covers` and a world compile before they show in the default world.
- **Weak-model pass, rounds 1 to 12** (P2, 2026-12-27): a hundred and eighteen models are done (HISTORY); the rest of the ranking is not. Look in the game first: of the 40 most seen, 17 were plainly wrong and all 17 are done. Next: the most-passed rule-drawn buildings that look wrong, with the kit `amsterdam-plaster-row.ts` (Sarphatistraat 4-125 and 546-594 and Plantage Middenlaan 1-40 are done, HISTORY): paused on 2026-12-27 to save budget; next Plantage Middenlaan 46-60 (four corner houses, their fronts still to be found), then Amsteldijk and Stadhouderskade. The black plinth of Plantage Middenlaan 30 stands about a third too high; sorted list in the project's `coverage/sarphatistraat/houses-near-by-kind.json`. Also the 1940 Albert Heijn block on the Vijzelstraat (pand 180192, now an old brick house) and the neck gable beside it (180191).
  Three gallery flats joined to Kattenburgerstraat 206-266 (panden 0363100012164931, 170404, 180592) still draw as plain blocks. The Spuistraat corner has closed windows where Filling Pieces is (live shop: David's yes first). Seen on the new pictures, not done: the house beside the Rode Hoed (Euro Business Center) wears a shop front where the photo has a carved door,
  the wide dark front on its other side is two houses with a neck gable, and the hotel left of Carré has no bay window. Known gaps: `de-bazel` has 7
  plain patches nobody has checked on a photo; `pentagon` has close-lying faces (2-8 cm) in its frame; `arcam` lod2 is crude round its window; Melkweg's gable has a wall anchor across its name;
  the west end wall and garden side of `artis-library` need a photo; `huize-lydia` and `vondelstraat-39` keep about a quarter of their panes flush with the wall.
  `industrieele-groote-club` has a blank side wall on its Dam 21 house; the synagogue's south-east front, H'ART's courtyard and both court fronts are inferred.
  Round 4: `olvg-oost` has two unconfirmed plain patches (stair core 140 m2, garden wall 79 m2), a flat garage ramp and no tower balconies; court sides of the Begijnhof,
  Harmoniehof and Holocaust Museum school are inferred; greenhouse glass is opaque; the catalogue name of `kloveniersburgwal-29-39` ("29-67") does not fit its house numbers.
  Round 5: `rapenburgerstraat-220` counts 1.4 % stickers for real glazed bays that stand out from the wall (baseline 0); the clinic `allard-pierson` carries the museum's
  name; its open passage (74 m2) and the Schreierstoren terrace (48 m2) are new in `check:hidden-houses`; the Raadhuisstraat stone of the Handelsbank is fitted on one frame.
  Round 9: the rebuilt `monk-amsterdam` lands separately; `check-landmark-attachment.ts` (in no gate) cannot read
  `muiderkerk` or `hva-rhijnspoorplein-2`, whose builders mark no shell.
  Round 10: `noorlander-hasebroekstraat` still has the half gables and dark brick its Bellamystraat neighbour lost; the pool side of `flevoparkbad`, the back of the
  Hulpwacht on the Wittenburgergracht and the south walls of `atrium-zuidas` have no photo.
- **Houseboats** (P3): `houseboat-kit.ts` `addBowWindlassAndAnchors` **landed** in #548 (Wave 10) — anchors now follow curved hulls across all 12 iconic houseboats.
  Nessy's skylight triangulates ~6 m ENE of OSM w268452907's centre: check whether that way is the neighbour boat.
- **Pre-existing gate failures seen on origin/main** (not from this work): check:manual-landmarks stops on
  muziekgebouw-bimhuis's stale byte count (91,236 vs 77,680, from 54d696a7c) and then on textured GLBs
  (sportcity-haarlemmer-houttuinen, da-costakade-49, squash-city, olvg-west, olvg-oost, the astoria sign);
  check:landmark-lods on scheltema, hash-marihuana-hemp-museum, hemp-gallery, madame-tussauds lod2 bytes and three
  missing lod1s; check:osm-under-models on the-movies, houseboat-schoonschip-south, chunk-face-ceintuurbaan-93-101 and
  chunk-face-overtoom-73-87.
## Waiting on David (2026-12-18)

- **What a frame may cost** (HISTORY 2026-12-25, `tests/perf/quick-counts.json`): the old ceilings (`frame-budget.json`) are from November and every pose is over
  them. The gate now holds the counts of 25 December. Only David lowers or raises the aim.

## Lane 0: ground and viaducts (P0, David approved 2026-12-17) — plan https://claude.ai/artifact/9ouPojrmWRUbDZqzp3fv3a

Decisions: ground v2 budgets accepted as measured (LOD 1 p95 0.36 MB, pose index ~2.7 MB/cell); viaducts turn on
record by record (`dryWayDecks` gets a `registered` state); David rides the named places before any default flips.

- **On main, default off:** ground v2 G2a (bake, GRD2, audit, `?groundV2=1`) and G2b (a baked LOD 0 cell skips its own
  surface passes; the rider stands on the pose index). Off is byte-identical (30 cell builds hashed). 49 ride-priority
  cells are baked and **staged only** (`artifacts/ground-v2/staging/`, not in the extract tree): publishing them is
  David's call and is what the `GROUND_V2_FRAMES` ride frames need first. `docs/ground-v2.md` "Re-landed 2026-12-17".
- **P1, after 0-B lands and before G2d: LOD 1 refinement pass.** The baked LOD 1 cells have 25–80 m² of crack per
  cell (2,182 m² over the 49) and about a fifth of each cell floats > 5 cm (p99.9 0.25–4.9 m); far cells keep today's
  worker build until then (G2b uses the bake at LOD 0 only).
- **Decisions 2026-12-18 (relayed from David):**
  - **Retire the add-on lids.** Bridges and tunnels get built into the ground itself (G2c constraints in the bake), so
    the road and embankment run straight over, even though it takes longer. G2c is the priority fix for covered
    passages and decks. Until then the covered passages are "looks right, or off behind `?coveredPassages=1`", with no
    growth of the lid code.
  - **Road markings:** phase 1 is a census plus carrying the existing paint unbroken over decks and junctions (for
    example the lane paint and medians that stop over the passage roofs). Lane and edge lines on big roads are phase 2.
  - **Covered passages What's New note taken down** (David: the after frame looked worse than before). It comes back
    with new frames only once a pair passes a blind before/after review.
  - **Ground v2 may go on by default after a blind review sheet** too (the 12 places plus the baked cells' named
    places, same rules as for decks), instead of David riding each place; David is still asked directly, with the
    sheet, before any default flips or anything is published.
  - **Registered decks go on by default** after a blind review sheet passes (every registered record, default vs
    registered, path level and air, beside the ortho/panorama, shuffled, judged by a fresh reviewer; a loss demotes
    the record) and five rides of David's choice come back OK; then flip with the caps published and
    `?dryWayDecks=0` kept for a week. Ground v2's default still waits on David's own ride.
- **Open in ground v2:** raised fills 1–3 m above the bake around Oosterdok / Prins Hendrikkade (cell 0_0) need a
  ride look; G2c (decks, caps, cuts, portals as partition constraints, retire `clipMeshAtCuts` and lids) waits on the
  crossing records; G2d (default on) waits on David's ride, keep `?groundV2=0` a week after.
- **Seam tears leftovers (P2, after seam skirts 2026-12-18, HISTORY "Seam skirts").** 1,519 m² of slit is left over the A10 ring (steps over 0.3 m and seams beside
  furniture are not skirted). Build-time cost: +0.4-0.6 s per nearby (LOD 0) cell build, in the ground worker (buildCell),
  not on the main thread. Ride A/B (free-ride-hitches `--route vondel`, two runs each, order swapped): frames > 33 ms
  171 / 252 off against 221 / 235 on, within run-to-run noise; own-ground main-thread script time 1374 / 1943 ms off,
  2256 / 1932 ms on. If it shows later, the measure could move offline into the extract.
- **IJ viaduct notes (lane ij-viaduct-notes-20261218, HISTORY):** blind sheet `artifacts/ground-sheet/ij-blind/` awaits a
  fresh reviewer; then the What's New note gets its pictures. The IJ canopy ribs' footings (15de4de9) await the
  `ij-blind-2` reshoot's verdict. Open: the separate slabs of the diverging tracks over the Westerdokskade are unchanged (fabf8259's "see through ceiling"
  may still show between them; the sheet will say).
- **Census (0-A):** `docs/reports/ground-viaduct-baseline-20261217.md`, `npm run ground:viaducts`. 2,100 dry viaducts:
  55 registered (34 still ≥ 1 m defect: `floorCaps` has no caller, `deckCaps` unimplemented), 818 inferred decks, 1,227
  not drawn as decks. Its priority uses feedback note positions as a ride-route proxy (no ride-route layer yet).
- **Queue places:** 55 ground/viaduct notes as 39 places in `FEEDBACK_GROUND_SPOTS` (`npm run check:feedback-ground`,
  +5 % ratchet; 12 owned by other checks print `open (owner: …)`). Owned places move into their owners' checks as each
  check gets a pin. Today's city audit: `artifacts/ground-audit/baseline-20261217.json`; the `--named` gate still reads
  the 2026-11-10 baseline and no longer finds the named places in the top 50 (earlier fixes removed them): retire it
  or move the gate to the census.
- **Registered decks (0-B1, on main behind `?dryWayDecks=registered`, default byte-identical):** a bridge way over
  land inside a reviewed record's deck becomes a deck with its road, paint and railings, heights from the record's
  gradeSides (AHN surface for chains over `GRADE_CHAIN_MAX_M` 150 m). `npm run check:viaducts` (in the gate) measures
  every record: default 0/28 pass, registered 16/28; the 12 failing are in `check-viaducts.known.json` with reasons
  (Kranenbergpad south abutment step 2.27 m, Overschiestraat and Changiweg ramps not bridge-tagged in OSM, Vlaardingenlaan
  saddle/clearance, Carrascoplein, Orlyplein deck-end steps, Ringweg-West fly-over road at 58/127 stations, Europaboulevard
  saddle 1.69 m, Henk Sneevlietweg slips, two records without `streetUnder`). Floor caps lower the relief only
  (`capRecordFloors`); the capped extract is **staged** (`artifacts/own-ground/staging/ground-height-v1-caps`, 14 tiles,
  32,397 samples lowered, max 7.73 m Europaboulevard). Publishing it changes the default (roads drawn on the relief over
  a deck drop into the passage unless registered decks are on): ship it together with the registered default, after
  David's ride. Open questions for David: ways without OSM bridge tags (a way list in the record?), multi-record roads.
- **OSM tags to take in (David 2026-12-17, ranked by faults near the centre):**
  - AHN ramp relief for untagged slip roads and ramps (no bridge/layer/embankment tags in OSM), first case A10 West /
    Jan van Galenstraat (~52.3731, 4.8423, notes beb400ef 4b0c676d; the kerb across the road there is gone, HISTORY 2026-12-26): only the street is a viaduct there; the A10 is at
    grade under it and the ramps rise to the deck ends.
  - Steps with `layer` (409 ways, 106 within 3 km of the Dam) as deck-end height anchors in the bulk records.
  - `layer=` on non-bridge, non-tunnel ways (1,221, 194 within 3 km) as a source-agreement cross-check in the bulk
    records' automatic checks (disagreement → reader, never auto-pass).
  - Not worth it: man_made=bridge (BGT overbruggingsdeel is better), embankment/cutting/incline/maxheight (0–2 ways on
    Amsterdam highways; AHN is the source), bridge:structure (25), level= (stations/indoor).
- **Registered decks, round 3 (on main, still behind `?dryWayDecks=registered`):** water-crossing chains get their
  registered deck (`waterDeckUnder`, `cutWaterDeckAt`), the hole runs the whole deck stretch where the record has a
  street level, records whose rings overlap ≥0.3 m taper as one region, T-junction seal (`tjSeal.ts`, `?tjSeal=0`;
  Jan van Galenstraat band 251 → 55 T-junctions), lowest streetsUnder level wins where polygons overlap.
  check:viaducts: 75/82 runtime records pass registered (the 7 in known.json). Drawfail drafts: 98/207 now pass on the
  drawing (`artifacts/viaducts/r3/check-viaducts-drawfail-8km.json` in the draw worktree); the records lane
  re-admits them after a rail-joins run. Still failing drafts: deck-end 52, clearance 39, saddle 32, grounded road 27.
  Level steps: smoothed per record with `game.levelsFlat` (whole region at its lowest level, no steps); the Jan van
  Galenstraat ring-rail has its levels back that way (524.9 m² edge faults, limit 528.3). Ramps (1:10) and a global
  floor or flat rule were measured and fail ceilings elsewhere (lane/viaduct-levels-20261218 report). Still held
  (`game.levelsHeld`): Robert Fruinlaan (flat 306.2 vs limit 304.7), A10 Coen and Solitudolaan (any cap at all adds
  edge faults; their ceilings date from before they had a street level). **David:** Fruinlaan with "floor" (302, keeps
  ≤0.14 m steps down into lower polygons)? Re-measure Coen/Solitudolaan ceilings now that they are capped?
  Oosterdoksdraaibrug canal-bridge drafts stay out of the register (canal bridges are the canal-bridge code's); their
  0.7 m end step only exists when the draft is admitted, so the default drawing has nothing to fix.
- **Crossing records (0-B2):** 5 km ring all decided (30 reader + 2 auto registered, 145 drafts/held); 8 km auto ring
  drafted, 221 rows from 5 to 8 km for the reader (lane/crossing-records-20261217). Runtime 94 records, 227 kB.
  Demoted pending fixes: auto-tram-674-826, auto-rail-1296-1587, auto-rail-4134-1645, auto-rail-service-692-739 (edge
  ceilings), auto-rail-6616-4101 / -6566-4050 (no ceiling yet), auto-rail-1046-2292 (rail-joins on the default
  drawing; a covered-passage candidate). Saddle tolerance stays 0.15 m (23 rows fail by 0.15–0.25 m, list in the
  records lane's report). Held for hand records: stations (Zuid, Noorderpark, Strawinskylaan), three rail rows with no
  axis, Westrandweg (AHN tile reads big-endian).
- **Lane L looks gate (on main):** `npm run ground:sheet`, `ground:sheet-detectors`, and `check:whats-new-ground` (in
  the gate: a ground/viaduct note with a before/after pair needs a recorded "after is better" verdict for those exact
  images; 37 older notes exempt). Sheets in the deck-blind-review worktree: deck sheet (49 registered records inside the
  ring), 25 pinned places (registered), 24 ground v2 places. **Deck verdict (fresh reviewer, 2026-12-18): 15 win, 26
  tie, 8 loss.** Losses, to keep out of registered drawing before any ring turns on (needs a `game` exclusion that keeps
  the record for the default drawing and pins): piet-kranenbergpad-ring-decks, amstelveenseweg-ring-decks,
  beethovenstraat-ring-decks, a10-coen-junction-over-rail, auto-rail-2088-977, -2133-978, -2158-978,
  auto-cornelis-lelylaan-3884-1301. Wins that still show breaks after: Piet Kranenbergpad A10 south abutment, Henk
  Sneevlietweg A10 junction, A10 Changiweg. Wrong in both drawings: auto-rail-238-835 and -267-885 (water where the
  photo has a road), Kruislaan under the Gooilijn (road into a wall; the registered page also crashes at
  4.9491,52.3527), auto-rail-2248-53 (warped valley). Places and ground v2 sheets not reviewed yet (save tokens; v2
  after the next bake).
- **G2c (behind `?groundV2=1`, lane ground-v2-g2c-20261218):** the bake stands on the worker's surface with floor caps,
  cut strips and lifted land as level regions (files flagged `FLAG_WORKER_SURFACE`); LOD 0 numbers unchanged, bake
  72 → 165 s/cell. The G2c own-zone rule (−67 %) regressed cover at 8/15 places, so it is opt-in
  (`?groundV2Zone=g2c`). Lids and clipMeshAtCuts not retired: needs a second baked sheet for the passage floor under
  each roof, a loader rule for the nearest sheet below, and relief over the roof. LOD 1: cracks 2,182 → 1.25 m²,
  float p99.9 max 4.9 → 0.48 m, but float p99 still 164 mm (0.05 m tolerance would give 46 mm at 0.59 MB p95), so LOD
  1 is not wired. **David:** LOD 1 budget ~0.6 MB p95, or accept ~15 cm float at 1 km? Start the two-sheet passage
  design?
- **Covered passages off by default** (`?coveredPassages=1`; flag-off cells hash-identical to 2a9071bc64). Overschiestraat
  and Ringdijk are deck underpasses (need plan.decks records), the other 21 single-deck embankment tunnels.
- **P2, parked (outside the ring): Nieuwe Hemweg over the Westpoort / Hemboog rail yard.** David (build 52b6a4d,
  `?travel=car`): should be a viaduct, drawn as earth humps across the tracks with guardrails at grade; the ride follows
  the grass median, not a carriageway, and the left turn at the junction ~0.26 km in is not offered. Likely the deck
  is interpolated as relief while the road stays at grade, and the drive graph uses a merged centreline; may belong to
  the routing lane. Not diagnosed or pinned yet (stopped to save tokens; David: inside the ring first).
- **Deck verdict corrected:** about 21 of the 26 ties show identical panes (registered changes nothing there, e.g. 20
  solitudolaan-rail); count them as "no change", not ties: 15 win, ~5 tie, 8 loss. Place 18 (a10-changiweg-over-rail):
  registered adds the deck but walls the under-space with grey boxes and a slab where the photo is open.
- **Ground night (2026-12-18, lane/ground-tonight-20261218, behind `?levels=1`; HISTORY):** open after it:
  - 8 registered decks that lost the blind review, `auto-motorway-link-layer-1-3931-1556` and `auto-rail-2177-979` are drawn as the default
    draws them (`game.levelsOff` with the reason in data/crossings): each needs its deck fixed, then the key removed.
  - Places where one levels rule stands down by name: LAND_CULLED (auto-ringweg-west-3425-3389, auto-ringweg-zuid-3585-3624)
    and BANKS_KEPT (a5806a8e, auto-ringweg-zuid-133-4020).
  - Build time with levels is 1.31 times the default's (24.4 against 18.6 CPU-s over 4 cells, 2026-12-20; target 1.15). What is left is
    spread out: settling 1.5 s, the slope field and its normals about 0.6 s, the road smoothing 0.7 s, the paving off banks 0.5 s.
  - `check:ground-spots --levels` fails at Overschiestraat only (`--only=overschiestraat`), 2026-12-20: the footway's paving rises 28 cm at the
    east mouth. The held street level stops at the deck's outline, and the measured relief just outside spreads the bank's foot over the
    street. Fix: hold the level a few metres past every record's mouths, over road polygons; moves ground at many records, so re-check citywide.
  - `levels-envelope.ts --opts '{"levels":true}' --check` is over its ratchet: 7,501 m2 against 6,628, 43 records (mostly the
    `levelsOff` ones, which the default draws with solid ground there).
  - Streets under rail bridges with levels on: the floors stand down at 40 records (FLOORS_OFF in underRail.ts), whose own
    street level then does not clear the rider. `npm run check:under-rail -- --levels`: 77 of 124 blocked, against 49 without levels (2026-12-19, before the walls went; 52 without levels since). Fix before levels become the default: the records' street
    levels under the deck have to meet the floor (solitudolaan-rail: the cycle path climbs into the embankment).
  - Class k (shallow paved slopes) is barely touched, and paving moved off a bank leaves steep land under it.
  - 34 untagged crossings stay unexplained (29 with approaches 1-2.5 m apart); no rule settles them without guessing.
  - Raised ways with no span: the Ringweg-West fly-over is fixed and pinned; the others are only classified
    (`levels-crossing-gate.ts --spans-only`), no deck built.
- **Level-first road model (plan section 9; David: go, step 1 only, inside the ring, `?levels=1`):** extract fixes (rail
  bridge/tunnel/layer/covered, `bridge:structure`, BGT below-ground surfaces and overbruggingsdeel) plus a typed `levels`
  module and `npm run levels:audit` (lane/levels-step1-20261218). Node passes (lane0-levels-passes-20261218): 434 of
  739 "bridge on BGT ground" ways are a street under a deck BGT does carry, real disagreements 305 ways / 5.8 km; deck
  span must follow the joined bridge chain, not a way's own ends (OSM splits at piers). David approved the model
  (inside the ring, lean) and smoothed car roads (plan row 12). Step 2 merged behind `?levels=1` (off by default,
  byte-identical): deck tops from the DSM where cached, else the registered record, else the chain chord; kind rules
  per plan section 11 (portal first; roofed passage only rail over a street; road over a motorway slab/piers; truss and
  arches only by record); stack order (same-level 3, bgt-stack 21, tunnel-layer 3, approach 1, DSM 2, 128 left drawn as
  today); 8 records fall back to registered heights (data/crossings/levels-fallback.json). Smoothing is on inside
  `?levels=1` since 2026-12-18, blended out within 35-65 m of every deck, record ring and envelope (it caused 7 of 12
  worse deck edges before); `?levelsSmooth=0` turns it off.
  Blind sheet vs registered decks: 2 wins (14, 20), 1 loss (15, since fixed to the record's 4.91 m), 11 identical.
  Open: Ouderkerkerdijk 1.7 m ripple already with dryWayDecks=registered; auto-ringweg-zuid-40-4202 DSM 6.96 vs record
  8.91; step 3a (clear envelope under every lower section, piers outside the road, slab soffit) in progress.
  Paused until it lands, since they move into it: structure kit kinds (steel truss for the Centraal rail bridges, 26;
  roofed passage on columns for wide rail viaducts over a street: 22-25, 39 Muiderpoort), grey infill (f, places 03 and
  18), missing A10 deck (h, place 14: roads over the A10 carry no bridge tag, ground filled 1.16 m over it), embankment
  tunnel at 20 (path drawn over the embankment).
- **A1 step measure (lane/ground-steps-a1-20261218, bc0070dd18, not merged):** 336k m² of undeclared step face inside
  the ring (133k on paved riding surface); it ranks David's places low (Haarlemmer Houttuinen 6th, Overschiestraat
  1,135th of 4,756 tiles), so it stays out of the gate until a contact sheet of the worst ~40 tiles shows what the
  ~100k m² outside the named classes is. Contact sheet running. Ripple/spike measure exists: `npm run levels:ripple`.
- **Deck ends:** merged behind dryWayDecks=registered (`deckEndLift`): the paving beside an approach lifts with the deck
  where AHN falls away at the abutment. Henk Sneevlietweg teeth 347 -> 205 m, joint 12 -> 10.5 m, Europaboulevard
  6 -> 0 (pins in check-viaducts.deck-ends.json). Blind: 3 wins, 2 ties, 1 low-confidence loss at the Vlaardingenlaan
  west slip (untouched end). Left: colour seam at the deck/street joint, pasted-on abutment wedges, see-through deck
  grass, Henk's 5 m joint near the gap between its decks; most A1 area is deck sides, not ends.
- **B1 marking census** (lane/marking-census-b1-20261218) stays stopped until David says otherwise.
- **Gate speed:** check:viaducts takes most of a 60 min check:canal with 243 records; give it per-record verdict
  memory in scripts/gate/derived.ts.
- **Coordinator calls (David can overrule):** LOD 1 budget stays at 0.36 MB and ~15 cm float at 1 km is accepted; the
  two-sheet passage design is P2 under G2c (and now under level-first).
- **Void-end decks, later:** the Noord decks near 4.919, 52.389 sit on a lid over the tracks (DSM ~4.3 NAP, DTM
  void), so the relief under them is invented; frames show no regression (ground-rail-ends 5b2cc19fd7). Candidate for
  a hand record or a cover, not urgent.
- **Covered passages, left:** 24 are on (data/crossings/covered.json plus Overschiestraat). Held: Leeuwendalersweg
  3733/3790 (under a viaduct-tagged way, overlaps a ramp cut), IJdoornlaan at Buikslotermeerplein (45 m service road
  under the square, needs a wider record), Boven Rijkersloot 3815 (0.07 m climb), Bijlmerdreef 3265 (possible garage
  ramp). Ringweg-Noord 1747/1766 (Coentunnel route under 15–18 m decks) wants a deck record. Over a roof, the street's
  lane paint and green medians stop, because BGT maps those roof pieces as plain carriageway. Soffits are estimated at
  DSM − 1 m.
- **Ground v2 frames fix (1fd60d78c1):** baked triangles are not swapped in around decks, cuts and caps (the worker's own
  zone, groundV2Keep.ts) or over the cell edge; `?groundV2=1` alone no longer turns the floor caps on. 12/12 places same
  or better, 36/36 cells byte-identical with the flag off. Next: bake with the neighbours' overhangs so the own-zone
  shrinks; G2c constraints; then the LOD 1 pass; then G2d after David's ride.
- **Still red on main, not Lane 0:** `check:whats-new-images` window-recess before frames, and the shop/buurt/landmark
  units listed in the gate.

## Far rows follow-ups (P2, 2026-12-17) — HISTORY "Far walls keep their storeys"

- Measure the far rows' GPU cost on a real GPU (M-series desktop and an iPhone) at `brederode-25-wsw`: 16 extra
  fetches per far facade pixel. If the phone pays too much, try 4 taps on touch (`FAR_ROWS_TAPS`).
- Far prisms (SHL1, `farShells.ts`) still draw one flat tint per building; giving them a v coordinate (eaves height
  rows) would let them take the same row sample.

## Reported issues, lanes 1–5 and P.C. Hooftstraat: what is left (P1, 2026-12-17) — triage `docs/handoffs/feedback-triage-20261217.md`

Feedback of 2026-12-18 evening (34 notes, build fa3b91d; triage `/mnt/project-files/reported-issues/feedback-20261219-triage.md`,
the shop notes went to the live-retail lane, the bridge and sinking building to the ground lane). Building notes still
open, each checked again on main 32fb98d6e (in-game frames at the note poses, `scripts/feedback/pose-raycast.mjs`):
- **75698eb8** (slot beside L'Origine, house-spec spec-0363100012167804) did not reproduce frontally after the see-through
  fixes; check it at the note's oblique pose.
- **House-spec fronts on Haarlemmerdijk 13-45:** afa819d5 "weird imposing windows" (tall dark glass on no. 41,
  spec-0363100012177663; 2026-12-22: still so, next to Following and Stefs-type fronts: closed shop units beside a live one draw
  storey-high dark panes; same on Nieuwe Spiegelstraat, note e7d76eca, with a heavy white frame round them; the photo has small
  framed shop windows on a sill). The front records do not
  feed `facadeStyle` yet, so the same houses still take postwar facade extras from a grey wall prior (HISTORY 9d56fb6a).
- Etnastraat (random ride 2026-12-22): thin pale lines in the verges, no ground layer at all in a strip about 2 m wide at 52.35650, 4.76719
  (`probe-transect.ts 4.76640 52.35650 4.76790 52.35650 2`, 54 m). For the ground lane.
- Baked buildings more than about 1 km off in the polders wait at z 0 until the facade layer lists them (`liftPending`): 5 m too high on the
  horizon. A rough base from the relief at the cell would do.
- (fc2db7f2 Hendrix diagonal line: done, HISTORY 2026-12-19 "Slivers of a panel are not thin elements".)

All 191 open notes are triaged by screenshot (lane per note, what is visible, lat/lng). Round 1 landed (HISTORY
"Reported issues round 1"); left, by lane:
- **Shop data (publish, integrator).** `node --import tsx scripts/retail-ground/stage-shop-fixes.ts` writes the staged
  `shop-templates.json` and `docs/reports/shop-extract-stage-20261217.md` (staleness maps restored, 23 primary-by-area
  swaps, 276 missing tenants seated, 48 FSQ kinds, 413 joined sign words, 11,469 → 11,743 rows). Review the swaps,
  publish, recompile the world cells. Terraces: the per-polygon layout is in code; a rebuild from today's permits goes
  1,996 → 3,471 sets and already differs on 317 permits before the change — review before publishing.
- **Decisions for David:** a "no shopfront" rule (SWEETS on the Nassauplein sluice house); trademark logo licence policy
  (Wolf, AH on Westerstraat is the legacy `shopfronts.json` chain fascia). Decided 2026-12-17 and landed: one front per
  business (`shopHost` default), walk/carry the bike, P.C. Hooftstraat chunk bytes (~2×).
- **One front per business (landed 2026-12-17).** Left: Johnny at the Spot sits in a block-face chunk (retail-bays
  thread); long blocks with many units read busy (clutter); bad unit rows in `shop-templates.json` show as wrong fronts
  (fix with the shop-data publish). Kinkerstraat frames shot before meshing look blank (HOUSE_FRAMES_SETTLE_MS).
- **Walk/carry the bike (landed 2026-12-17).** The v2 walk-link extract opens 25 bike-free parks (22.4 km of path). After
  rebuilding the links run `scripts/routing/review-walk-access.ts --write`: it takes out ways that are closed to the public today.
- **Storefronts.** Brick still showing at the Dirk van den Broek head (e8e48f37, 0.54 m, ratcheted); fit fixes for
  a9bb728f, df2059f4, 68427cca, dd242781 made but not confirmed by the audit; flat goods on 10 room-less templates per
  tile (famGoods, brownBar, famServices, coffeeBar, beautySalon, supermarket); interior fade is time-based, not by
  distance; per-pand frame tone from panorama reads (ddb99b55 & co. use the measured mix only). Model-drawn fronts
  (029bcfd1, 0f9921f7, dbe03a9d, 3c966152, 26ad24b2, 340ca81f, 56d184b2, 886ea946, 7c6d4726) need their owners. Not
  started: ebb742c7 Foam door. No in-game frames were taken for
  this lane (memory pressure): ride the reported poses before closing those notes.
- **Flicker while riding** (measured again 2026-12-26, HISTORY "Soft leaf edges"): the six notes are calm standing still; 022a833a, 9749f3b9, 06bc9b79
  and 7f9ec75c are calm on the move too. What was left at 244c11dc and aabfa8b4 were leaf edges, fixed with `leafEdges`; close both once it is live. Still open:
  thin overhead wires and cornices draw their fade as dots. `?thinFade=smooth` cost 3 to 4.5 ms a frame (M4 Pro, 2026-12-22) and blends every wall; try it as a
  sample mask without blending, since `solidCanvas` now puts the canvas's alpha back. Trees changing between
  their near and far drawing do so in dots too. f65f4e97, 5be13f74 and 4d29f506 were calm standing still on 22 Dec.
- **Building faces.** 4f960194 is
  real: two pilasters of `rijksmuseum.glb` left of the passage share a plane (2,074 pixels; `facade()` meets `passageFront`). Party walls and
  cornices at roof level still overlap in places (15 m2 at 4.894216,52.365198). Party-wall audit: 5,800 gaps over 5 cm left city-wide (4,025 in
  the data, 1,775 drawn, mostly 2 m porch openings). Blank-wall census over 40366714, a31904f5, 652f792d, e98014f0,
- **Building faces.** 9a61e03a (flicker far off) not reproduced: no faces within 5 mm. Gaps between neighbours: 92 left that show from outside
  (`scripts/feedback/house-slits.known.json`; most are 10 cm, or upper floors of towers mapped in pieces). Blank-wall census over 40366714, a31904f5, 652f792d, e98014f0,
  49e18083 not run; 7c214fe8 (brown block before the Nieuwe Kerk) and adbec659 (pand 0363100012218491 as a box) open.
  Hand-offs: db01db2e slit inside `kinkerstraat-206-242`; c16f5a91 / 3b911726 gap beside `boom-chicago.glb`.
- **Riding.** 48c3a4fe needs the BGT class of a 4 m strip (PDOK); 3364e549 waits on lane 0 (A10 over Heemstedestraat);
  Cmd-K street rows say only "street".
- **Custom models.** David's order is in `poi-work-queue.json` (`order`: 1 signature shopfronts, 2 Hirschgebouw, 3 neighbourhood
  landmarks, 4 institutional, 5 odd areas, 6 violin-case statue). Done 2026-12-17: Dijkman Muziek (new GLB), Condomerie
  front, Stubbe's Haring stall detail. Dr. Falafel done the same day (kiosk kit: clear glass, room, outline
  lettering, abstract mascot stand-in; the real mascot needs David's licence call; glass has no reflection). Left in group 1: Dijkman has no POI/info card yet; Constantijn's gaps (Art-Deco lettering, the patterned roller
  shutter that is always down in photos, crude cartouches); Stubbe's serif ridge lettering not drawn, and its
  orientation is uncertain between the 2023 and 2024 panoramas. Group 3 (2026-12-17): Soundgarden and the Food Center gate done. Soundgarden has no street
  sign in any photo, so the model draws none (the gold SOUNDGARDEN fascia was the template's invention; ask David if he
  wants lettering anyway); the gate's canopy depth and column grid are inferred. Street markets not placed because no photo
  shows a stall (2026-12-22): Stadionplein, Ganzenhoef, Minervaplein, zuiderMRKT. Westerstraat's rows stand back to back facing the street; the 2019 and
  2023 panoramas hint at a middle aisle in places, unsettled. Lindengracht's layout is inferred (no Saturday photo). Left: five buildings with a
  passage that straddle a map-tile edge still have no year on one side (`splitPands.ts`, 2026-12-22), Dominicuskerk NW/NE walls not re-read (Spuistraat side and transept
  done 2026-12-17; brick banding, trefoil heads, clerestory openwork still beyond the kit), Mr. Blou done 2026-12-17 (words stay level on the arch; hand-painted face, mascot eye white and
  chalk menu text not drawn). The Hirschgebouw Apple/AH fit was checked in a game frame: it draws. Group 4: OLVG West entrance
  done 2026-12-17 (courtyard wings and towers inferred, no photo; open bike-parking floor drawn as a dark band); the
  2012 hospital, Jan Swammerdam/Hotel Mosaic and the 1982 Manege building were already modelled 12-12 (7a030ec92c;
  compare the Manege model to its panorama). The church by Museum Van Loon is the Nieuwe Waalse Kerk (Keizersgracht 676),
  done 2026-12-17 (rear and party walls plain shell, no photo). Left in group 4: Centraal IJ side (deferred), LAB111/WG-terrein and the WG school. `geometryAudit.ts` openings audit can pick the inward back
  face of a thick front rotated ~21° (bounding-box corner tie; hit by Dijkman).
- **Queue hygiene.** Close the 24 hitch notes (approved); frame and resolve or reopen the 74 in-progress notes; close
  fixed notes with a frame on the merged build (`queue.mjs status`).

## Gameplay and UI rethink (P1, David said go 2026-12-17)

Design: "Rethinking gameplay, UI and building consistency", https://claude.ai/artifact/7jH8kNA7XKMTeGqZSQhrzz
(memory note design-rethink). The shared polish pieces and delivery round v0 are done (HISTORY "Enamel signs, a
closer camera and the arrival card in the overlay", "Delivery round v0", "Delivery: one continuous shift"). Left, in order:

- **Delivery shift, after David rides it** (`?delivery=1`, HISTORY "Delivery: one continuous shift", "A door opens at every delivery"). It stays behind the switch until he has. Not
  built: streets ridden on the way are not filed as seen; a reload starts a new shift; at a shop
  corner or an open square nobody has a door (they walk up from the pavement); 283 of the 812 streets have no line of their own (a plain thank-you there); no landmark addresses ("Prinsengracht, by the Westerkerk") and no
  boat rounds. Watch whether 15 m/s feels right (`?deliverySpeed=`), and whether
  people read the corner signs in time.
- **Teach first, what is left** (on for everyone since 2026-12-26, HISTORY "Teach first is the normal ride"): bend the route to bring a taught street back before the end; decide whether a right turn
  at a junction call counts towards knowing the street (it files exposure only); see in a ride that a ferry pier's label hides while a call is open. Transit keeps its old questions.
- **Browser specs that failed before teach first too** (listed in that HISTORY entry): repair or retire them.
- **Closer camera, second step**: the rider reads ~30 px at closeness 1 on a 1440x900 window (was ~12 px), short of
  the doc's 40 px. More zoom crowds the corridor at junctions; judge on David's own ride before going further.
  `?chaseClose=0` gives the old framing.
- **Remaining canvas cards into the overlay** (run card, answer results; pause and notices are in, made of `css/ui.css`), one lane each, copying the
  arrival card. `?arrivalCard=canvas` keeps the old arrival card until the canvas path is deleted.
- **Sign wall gaps**: `sign-wall-streets.json` places a street by its way centres in the knowledge-map outline (90
  shapes; Centrum, Noord, Nieuw-West and others are whole stadsdelen there), so a few buurten list hundreds of gaps.
  A finer outline would make the wall's counts meaningful outside the centre.

## Houseboats after 2026-12-17 (P2) — plan https://claude.ai/artifact/7vb53QBZxP4NYnmUVDMRH8, HISTORY "Houseboats: ships on rectangles"

- **Houseboats, what the photos still do not decide:** the wall's make and roof plants. The 25 December reading of roof plants is no use (of 24 boats it said yes
  to, some 5 to 8 have them). 1,060 boats keep made-up windows: 930 without a clear photo from the water, the rest half hidden, seen from an end or without a
  window read. Missed colour: w266604419 on the Prinsengracht (the long glass strip) is white in the photo, grey-brown in the game.
- Measure frame time with the measured cabins (`?boatForms=0` compares) on a real graphics card and a phone.
- One-off 5, floating office complex w844373451 (52.4112, 4.8774): not built, not identified. The 2026 photo shows at
  least three linked pontoons (planted-roof barge, solar/glass pontoon, white walkways); the 2025-09-22 panorama
  (`recording_2025-09-22_07-53-54_02075`) shows a black timber mono-pitch building. Draws as a bare pontoon (G2).
- Generator follow-ups after G3-G8 (2026-12-18): partial upper storeys (many of the 205 two-storey arks have the
  upper floor over 35-80 % of the hull; store `shareAbove` from storeyLevels.ts and draw that share); IJburg harbour
  ships are white multi-deck passenger/hotel ships, still drawn as single-storey hullboxes; barge solar is under-read
  (the roof-class pass calls many Nieuwe Vaart panels grey); rigs go by location only (no square rig, tug or steam
  hull); rafted boats get no lines to their neighbour; gangways rise ~0.9 m above water when the own ground is off;
  AHN is 2020, so boats replaced since carry the old height; near-tier GPU cost on a phone is unmeasured.
- After the stained boards (2026-12-23): about 1,000 drawn boats take their wall colour from the shares, not from a photo; the photos are of 2016-2021, so
  a boat repainted since shows its old colour. Small private boats along the quays are not drawn yet (reading them from the 2026 aerial).
- Synthetic ship hulls moored alongside still hash their bow end (end-on ones read it from the berth since G5).
- 21 long rectangles were unseen (trees, shadow) and stay arks; the remaining 1,192 boats without a photo form rely
  on the shape classifier.
- `houseboat-schoonschip-south` (on w294351816) is a De Ceuvel boat, not Schoonschip: rename or rebuild it with the
  De Ceuvel ensemble.
- Later one-offs: rest of Schoonschip as one ensemble; Pannenkoekenboot (berth unconfirmed: departs Ms. van
  Riemsdijkweg 33 beside the ferry, so not w896817704); Watervilla De Omval and the Museumhaven fleet unverified.
- Window set-in: pollux and bunkerstation-slurink go through set-in-parts (slurink 14 of 42 panes refused by the gate guard,
  baselined at 0.333); de-ceuvel's pass is abandoned by the gate guard (cabin windows on thin boat walls), baselined at 1.
- Pollux: the model follows the 2026 photo berth and her current dark green paint (the 2022 panorama shows ochre).

## Model and shop follow-ups after round 50 (P1, 2026-12-12)

- **Returns and fronts, next gaps.** 16 held return colour reads wait on David's fallback-gain call (HISTORY round
  54) — decided anchor-only 2026-12-17, see "Decisions" above. Unmeasured type palettes draw too light (zaanhof-1-20 front 202 vs 85): palette-tone lane running. 9 FORCE
  faces (dormers through the roof behind; HISTORY round 53). Blank-wall features (anchors, vents, blind panels,
  oculi, bands). A screen-wide 1 px line at eye height at the Evertsen 97 pose (predates r53; not glass).
- **Doorless fronts** (`HAND_BLOCK_DOORLESS_LOG=1`) are all read against photos (HISTORY 2026-12-22). Left: houthavenkade-26 has no usable photo, and
  klapmutsenveem's doors are known to be missing. The log is a list to look at, not a fault count.
- **FSQ adds set aside at second-sources** (P3): 1,559 `addsOnOsmPand` are treated as the same place as the OSM shop;
  apply `otherAddressUnit` there too so a different-address business reaches template-units.
- **Health practices source**: BAG health-care units as the base layer, names from OSM/FSQ by address; check whether
  AGB (Vektis) or LRZa offer an open bulk download. BAG alone misses some (48A is "overige gebruiksfunctie"). David
  said yes 2026-12-17: union with OSM/FSQ (Decisions above).
- **HEMA spec front** at pand 1fcd668d: the June panorama shows dark windows, not a HEMA; check the store's date before
  any picture of it.
- **Source-data**: merge `lane/shop-sources-20261212` into map-recall2-source-data main.

## Depth and row colour for ordinary buildings (P1, David approved 2026-12-11) — issue #408

Plan `docs/handoffs/depth-and-row-colour-plan-20261211.md`; briefs `docs/handoffs/lane-depth-*-20261211.md`;
integration branch `integrate/depth-20261211`. Started from David's first-person frame on
Brederodestraat ("everything looks really flat and staid"; "we change house colors way too often") and his
note be48c8da of the same day ("these windows look really bad and flat, citywide issue"). Changes are built
behind flags; a default flips on David's page for its round, except windows and brick tone, which he
delegated on 2026-12-12 ("use your best judgmeent for tone and windows"). This programme takes
over three older items: "P2 Window depth in the ordinary renderer" (2026-11-13), the contact-shade bake
that was waiting on David under the ring-houses section, and the 2026-10-03 street-ensembles P1.

Pinned poses: `brederode-25-wsw`, `brederode-67-wsw` (`scripts/perf/framePoses.ts` `DEPTH_POSES`,
`tests/e2e/street-depth.spec.ts`), each beside the city panorama taken within about 2 m.

- **Shipped in this round (HISTORY 2026-12-11):** one wall colour per run, `wallRuns` on by default. It needs
  the world recompile that goes with it (`world:compile --no-policy --shell`); until then baked cells show the old
  colours and `?world=live` shows the new ones.
- **Row colour, still open:**
  - Which brick an unmeasured run gets is a weighted draw. 15,280 runs have a pre-1945 member and 25,403 pre-1945
    pands sit in no run; 883 runs have evidence. **A per-run reading from the city panoramas was piloted on Oud-West
    and parked (HISTORY 2026-12-12):** in game frames at ten poses the reading was closer at 6 and today's draw at 3,
    and a veto-only use scored 51–63 % on the judged cases. Not to be resumed as built. If it is resumed: the paint
    path needs the brick-share gate (a red row with white bands read grey at Reyer Anslostraat), the two camera
    generations need the cast (sphere minus TMX, b* +7), and the display must stay on the game's swatches. Branch
    `lane/run-colour-pilot-20261211` @ 4ae6a26a44 (local, not merged); 1.4 GB of crops on the external drive.
  - From the pilot, not done: the dice's dark share (15 %) looks high against the readings; swatches brown3, buff6
    and dark4 drew the judge's "too orange" at three poses (thin evidence, no change made); older spec walls sit
    about 12° yellow where they disagree with the new reader (a re-read is house-line work); survey walls lighter
    than any brick the game draws could take a lightness ceiling (51 runs city-wide, judged 17 of 20, staged only).
  - Cheap spreads worth trying first: street consensus (an unmeasured run takes the median of evidence runs on the same
    street face within two build years), and Ordekaart architect plus year.
  - Post-1945 runs are not made uniform (their walls come from the modern vocabulary; seeding it per run moves about
    174k pands and wants its own pose review).
  - Bespoke models and landmarks are not run evidence (their wall colour lives in the model builders).
- **Shipped in round 2 (HISTORY 2026-12-12):** corrected windows on generic 1860–1914 and post-war fronts
  (`c19Windows`, `modernWindows`) and brick tone at full strength (`brickTone` 1), on by default; zeros restore the
  old draw. The four wall-mesh faults from David's notes 787e77e4, 374b9ece and 4bc14dee (no flag). Needs all four
  bundles (`build:canal-3d` carries the worker flags) and the world recompile.
- **Shipped in round 3 (HISTORY 2026-12-12, "six owner-approved defaults"):** David approved `wallSurface`,
  `runBuff` off, `flatRoofs`, `annexes`, `narrowFacetWindows` and `runDesign=houses` as defaults (dd5fbdec52), and
  the returns now draw the front's window size. `flatRoofs`, `annexes` and `runDesign=houses` are baked: they need
  the world recompile (`world:compile --no-policy --shell`).
- **Shipped in round 4 (HISTORY 2026-12-12, "glass on, seams closed"):** glass with a view on by default
  (per house), party seams closed, H'ART and Burgerweeshuis window panels, returns with a ground storey.
- **Round 4, open:**
  - `?stoneAccents=1` (built, off): goes to the owner's decision page.
  - Dice extras on described houses (rows rule): fix on branch `lane/windows-accents-20261212` (a2d26f8a3c), not
    merged; 4,003 of 4,015 described houses would lose parts. Owner's decision.
  - Custom canal houses whose steps run straight out to the street in the photo while the model has them sideways along the front (found 2 January 2027 while closing the stoops; model and place in its list in `stoop-fronts-data.ts`): prinsengracht-336-350 (2nd, 3rd), keizersgracht-160-172 (1st, 3rd), herengracht-357-361 (1st), prinsengracht-164-168, prinsengracht-558-562, prinsengracht-1049-1053, prinsengracht-672-686 (1st), singel-512-514. `stoopFront` draws that kind. Several landings are also lower than in the photo (keizersgracht-557-565, singel-20-34, herengracht-623-627).
  - Canal stoops behind `?stoops=1`: branch `lane/canal-stoops-20261212` (b3a7262202). Evidence covers about 6.5 % of
    belt pands; the AHN raised-block test (P 0.67, R 0.57) is a ranking aid only. The branch also fixes the geotiff
    reader: Node decoded every row of a multi-row predictor-1 block as its first row, so AHN5 reads in Node were
    wrong. Scripts that use `scripts/lib/ahnFootprint.ts` may need re-running.
  - Hudsonhof (evertsen-91-135): the front's measured brick reads olive (`#473a28`), the photo is red-brown. Needs a
    new wall measurement. Storey heights leave about 1.5 m of brick above the band (photo about 1 m).
  - Rokin skewed windows (note 742e70e9): need an in-browser frame before a fix.
  - Shops that wrap the corner: hooft-111-133 158051 and hooft-29-63 155334 have their side shop glass in `wall-windows.json`; install both once PR 621
    (same models) is in. hooft-29-63 still fails the install audit.
  - Dam notes b9fa4591 and 7c214fe8 are landmark walls, with the landmark owner.
- **Round-3 defaults, harms left open:**
  - `wallSurface`: the brick reads somewhat lighter than the photographs (lightness held by the 2026-10-16
    brighter-palette ruling); two white streets turn brick (below).
  - `flatRoofs` (note 14061b55): on the Overtoom the regained block stands over the low houses beside it (one 3DBAG
    height for the whole pand); six storeys where the photograph has five on the Van Kinsbergenstraat (storey count
    from height, not this rule).
  - `narrowFacetWindows`: at two poses the new window sits beside an existing sliver corner window ("crammed
    pair"). 530 walls stay plain above on two tiles (about 490 under 1.2 m); a clean fix needs a one-light upper
    cell per window family in the atlas.
- **Wall finish, left over:** no yellow or grey post-war brick swatch (16 of 59 audit crops), so the 8,046 fronts
  that leave a grey pool wall take buff, red or dark; concrete cannot carry panel joints (5 of 97 crops); two white
  streets inside brick pools go to brick (40 fronts in Van Tijenbuurt FB05, 67 in Tuindorp Nieuwendam-West: a
  per-street photo read is the only fix); 36 moved fronts stay neutral grey (30 runs' own medians; six keep a stated
  colour by an untraced path: 0362100001060419, w266944042, w1430202039, w1464936589, 0363100012131438,
  0363100012185528); measured post-war walls sit on a darker exposure scale than the swatches, so they cannot become
  weights yet. Census: `scripts/look/wall-finish-census.ts` (in-game counts first; `scripts/look/modelCovered.ts`).
- **Post-war housing, left over** (fronts shipped 2026-12-23, HISTORY; sample and readings in `scripts/postwar-fronts/`): stair
  doors and garages stand above the pavement where the wall's foot shows; the bay beside a stair door keeps its house window; 9,163 flats of three storeys and
  more have their street front from photos, 5,500 not (HISTORY 2026-12-27: no usable photo of their design, or a front in steps); low rows
  have flat roofs where photos show tiles; three-light windows are drawn as two; modern presets 2, 3 and 6 (smooth walls,
  ribbons) are unchanged, so the homes whose photo reads plaster or concrete keep narrow windows (about 5,200 more since the photo wall
  colours): they need a smooth twin of the post-war cells, and the atlas is full. Wall colours belong to the finish item above.
  End walls are read from photos in Amsterdam (HISTORY 2026-12-25); the towns around it keep a draw per block (12,800 walls). Not drawn: brick chimney breasts,
  round windows. Not found by the reader: some small and ribbon windows. The ends of flats that stand alone keep a full front.
  Which flat has balconies is still drawn by share on the flats without a front from photos.
- **Generated houses with plain street walls went up between 23 and 31 December** (`npm run check:blank-walls-houses`, HISTORY 2026-12-31): walls of cause "other" from 27 to 54 and upper storeys from 6 to 19 in the two gate tiles. Find which change did it, then lower the counts.
- **Windowless walls** (`npm run check:blank-walls`, HISTORY 2026-12-22): the plain walls that `blank-walls-allowlist.json` lists are not yet compared with a photo. Six buildings need their builder changed first (HISTORY 2026-12-25). Next: the
  large ordinary buildings left in `held-installs.json` (halls and car parks need their own wall type, not the window grid); polderweg-3's openings
  land out of sight; pand-137174's tower has no intent. pand-094874 (De Boelelaan, 52.3343, 4.8838) looks demolished on the 2025 photos.
  Shop-street blocks that wait for the install gate, all on older faults: utrechtse-48-76 (black brick over roof tile on the gables of 169207 and
  178707), nassau-162289, bilder-233580-162444 (slate over brick at a corner), evertsen-7-41 (thin sides of shop canopies counted outside the wall),
  evertsen-52-66 and evertsen-43-57 (houses overlapping), evertsen-94-142, schuyt-7-15, hooft-114-142, hooft-29-63, hooft-67-99, baerle-56-88.
  bilder-133467-159649 (z-fight between 133467 and 153782 when the bay runs to the party wall) and leidse-2-24 (open edges). All of these, and the seven
  P.C. Hooftstraat blocks of PR 621, still have the 0.3 m piers that cover a stair door.
  Their front windows keep the old size. Windows on a rounded corner are only
  drawn where the wall is flat enough (heije-97-107).
- **Walls that draw no windows** (`lane/blank-walls-20261212`, brief
  `docs/handoffs/lane-depth-blank-walls-20261212.md`). What David's notes of 2026-12-11 turned out to be, and where
  each stands (the notes carry the same text in the feedback queue):
  - **eb79eb08 and 57364199, block-face side walls: shipped in round 48** (9f8b324d15; the 54 faces re-exported in
    lane/face-returns-export 6d5834230b / 4383133b06; HISTORY round 48). The face compiler drew windows on the intent's front only. A flank edge with 3 m or more free, seen
    from a street within 30 m and carrying no glass, now takes the city shader's window grid on its upper storeys
    (`blockFace/returnGrid.ts`; storey lines and bay pitch follow the front; whole windows only; the ground storey
    stays plain). Blank by photograph: `BlockFaceHouse.returns: { blank: "<citation>" }`. Off: `CHUNK_RETURNS=0` at
    compile time (byte-identical), `?chunkReturns=0` at run time. Of 221 installed faces, 54 change: 86 returns, 833
    windows, 785 m, +1,854 triangles, +37 KB gzip. Read, not drawn: the window box is fixed at 0.44 of the bay by
    0.5 of the storey with one frame colour (Xenos side: ten even bays where the wall has 15–17 openings a storey);
    a shop that wraps the corner. Two faces fail to compile with or without it (schuyt-8-16,
    nieuwendammerdijk-135-163-r1). City-wide list by blank metres: `_pruned-sheets/depth-20261211/blank-walls/pass2/`.
  - **Second export of the 54 return faces:** 39 done on 2026-12-22, 5 on the Kinkerstraat replaced by hand-made models. Left: hooft-111-133 (passes, waits
    for PR 621) and nine held by the install audit (list above).
  - **Hudsonhof return drawn as a shop (bug, shop extent):** on evertsen-91-135 a 26 m ground floor of the return is
    drawn as a Dirk glass shopfront; the panorama shows residential doors and windows. The shop's extent runs past
    its own unit onto the return; fix it in the shop extent, not in the return grid. Frame:
    `return-evertsen-085815-hudsonhof.jpg` (pose in `scripts/perf/framePoses.ts`).
  - **14061b55 (Overtoom): flat roofs drawn too low. `flatRoofs` on by default since round 3; harms open above.**
    The building in front of the tower (0363100012062028, 18.2 m) carries OSM `roof:shape` flat;
    `decorateRoof` treated 'flat' as untagged, the dice gave a school roof with a 6.5 m rise, and the wall stopped at
    11.7 m. 3DBAG's own roof type would mislead (it calls 40 of the 65 lowest 'slanted'; its eaves and ridge include
    annexes). 'flat' is never written as a default: it comes from the matched OSM way or the smallest containing
    coloured OSM outline.
  - **426e6067 (bare boxes): `annexes` (ae766dc050) on by default since round 3; what is left is below.** Of 1,128 facade-less boxes on two
    tiles 1,058 are garden sheds; a shed or box sharing 3 m or more of wall with a grounded pand at least 1 m taller
    takes that host's wall colour, tone and plain cell under a flat lid (200 pands change, +611 triangles). A seeded
    read could not judge it: 12 of 12 sampled annexes stand behind the front row and are not seen from a street.
    Frames at the note's own spot and two more (`round16-annexes`): the box takes its house's brick; a blind judge
    picked the flag at 3 of 3 poses, each medium ("disappears into the wall" against "clashes with the red brick";
    at the one pose where the photograph shows the place the real annex is brown brick like its neighbour). Not built: the host's ground cell on the annex's street wall (the mesher has no per-wall layer
    choice); model hosts (a worker cannot tell a face or bespoke host from a generic one; 3 of 142 here; the fix
    would be a one-byte coverage code per pand in the facts tiles). Garage doors are not built: of twelve
    street-facing bare boxes read in the panoramas, five are parts of a house or shop front, three or four stand
    behind a garden wall, one or two are garages, none is a shed.
  - **3589e9d3 (bars below the window): resolved.** Under today's windows the grille and the painted window agree
    (sill 1.24 m, head 3.29 m) and chance-drawn grilles are no longer drawn; frame at the note's pose
    (`round13-notes`). **31ab9a46 (offset grates): fixed in code, frame at its spot owed (pose `grates-swapfiets-31ab9a46`).**
  - **Curved fronts (`?curvedFronts`, on by default since 2026-12-12; `=0` off; ef0b14b6fb, 80138c163c):** three or
    more consecutive narrow facets turning the same way are a curve and keep the run's window grid (whole windows; a
    lone jog still draws plain); a joint turning under 0.5° continues the run. Blind judge: the curve draw at 3 of 3
    poses, each high (`round14-curved`). Two tiles: facets given back 786 in 137 pands (267 in 71 before the
    collinear-joint rule), no triangles. Re-shot with the collinear-joint rule (`round16-curved2`): the Oranje Nassaulaan front (105700 and its two neighbours) is windowed on every storey.
  - **Still blank upstairs: `narrowFacetWindows` (6865ae8388) on by default since round 3.** A facet of 1.2 m or
    more too narrow for the preset's upper window draws one window, squeezed by up to 30 %: 73 street walls (123 m,
    49 pands) on two tiles. Open: the crammed pair and the walls still plain above (round-3 harms above). Two cases
    would need geometry and stay plain (a lowered run's band; a facet cut by a neighbour's box). Poses
    `narrow-facet-146821`, `-156087`, `-107090`.
  - Census of two tiles, walls with no window by street-facing metres: short jogs 3,458 m (blank is right), narrow
    facets 836 m, one-storey walls 495 m, bare annexes 378 m, block-face returns 313 m.
- **Accepted, held for triangle headroom:** front doors as real recesses (`?wallOpenings=doors`, 0.2 m deep, picked
  3 of 3 where a door shows; +7,800 triangles a tile, about 13 % of the walls chunk). Flip when the frame-count
  ceilings have room.
- **Parked:** contact shade (`?contactShade`). Three passes; a blind judge saw it as shade at 1 of 4 poses, then at
  0 of 4 and once as "a patch floating on the wall". The flag stays, off. Depth comes from windows, glass and doors.
- **Wall mesh, left over:** 8 slits in 6 pands, four of them exactly 68 mm and axis-aligned in tile 8412/5382
  (0363100012065053, 0363100012208707 twice, 0363100012143561: one systematic cut, not traced); 149 uv kinks at wall
  tops on plain narrow facets; two after-frames (the 3.1 m drape at 0363100012233307 and the dike house
  0363100012148501) never showed their wall (the depth spec moves an off-street rider). Census:
  `scripts/look/wall-mesh-census.ts`, `scripts/look/eaves-clearance-census.ts`.
- **Windows get depth from the shader, not from geometry:** one tile holds about 24,300 generic windows; cutting
  them in would add 250–400k triangles to a tile whose walls use 58k, and a chunk is built whole, so openings cannot be
  limited to the houses near the rider. Doors (about 545 a tile) are cut for real in the contact-shade lane. The
  window reveal and sill shade stay a shader lane (the plan's B4), after glass, in `look/windowSdf.ts`.
- **Modern fronts, read from the photos and not in the cells yet:** floor and spandrel bands, balcony fronts on
  ordinary cells, the wide-plus-narrow window pair (one window size per preset today), and muntin bars that take the
  frame colour in `look/windowSdf.ts`.
- **Run design: `runDesign=houses` on by default since round 3 (HISTORY 2026-12-12); the fuller modes parked.**
  `houses` keeps every house its own design with its ground and storey scale held within ±6 % and ±3 % of the run's
  value.
  `runDesign=1` (one design per run) and `runDesign=groups` (c43924af56, seeded groups of a photographed length) stay
  parked: a third, independent blind judge picked today's draw at 5 of 7 poses (groups 2, run 0), and all three
  judges said those modes make a row "read as one long building". Parked with them, unfixed: the brown strips at
  group boundaries. Design groups cannot be read from the data (f5ee4107dc, scripts only: groups one design at 7 of
  10, boundaries a real change at 1 of 10; an Ordekaart segment is often a builder's row of varied fronts). The
  'school' roof on 22 long runs is the 1910–1935 style's own table rolled once for the run. Brief
  `docs/handoffs/lane-depth-run-design-20261212.md`.
- **Next:** the shader window reveal (the plan's B4) after glass; kit windows recessed with the kit contact-shade bake
  (pilots helmers-79-97, nassau-145-152, schuyt-18-34, then a batch re-export on David's approval).
- **Cheap depth pass (2026-12-17, plan https://claude.ai/artifact/XqnPtkhPpgpnT9gu36khvy; HISTORY "Door reveal on,
  shadow depth 0.85 on")**, what is left:
  - Roof depth is on by default (2026-12-17). Its fragment cost on real hardware is unmeasured: the derivative maths
    runs on every fragment of a lit facade chunk. Measure on the M4 Pro at a chase pose; `?roofDepth=0` is the off
    switch. From the chase camera roofs sit past the 190 m line fade, so only the faint gain shows there.
  - Roof depth not reached: flat roofs and lids (an inset rim costs +4.6–5.2 % triangles a tile), dormer roofs, hip
    ridges, baked coarse shells (SHEL forces accent.a 255: a format bump), block-face / landmark / kit roofs, which
    now read flatter beside generic roofs. Fragment cost of the derivative maths on real hardware unmeasured.
  - Door reveal not reached: every door drawn as geometry (house-spec, kit, block face: the near doors at all four
    frame poses), shop doors in `puiAt`, and the phone (`facadeDetail: 'touch'` far shells carry no bay cells;
    zero pixels changed at four poses).
  - Lane D (modelled rows: kit windows and doors recessed, the item above) and lane E (a shadow line at each party
    wall, one generic row on Eerste Helmersstraat, blind read first).
  - Side finding: the close chase camera with the rider parked flips between two framings (pitch 67–69° vs 74° at
    Helmers) from one settle tick to the next; may show as a wobble in play.
- **Known misses after round 2:**
  - Door lanterns (3 of 281 on four centre tiles) are dropped where a wide window stands on both sides of the door.
  - The window flags change the storey height on most walls by a little: the eaves band
    (`threeBuildingMesh.ts` 1340–1342, from the wall-mesh lane) is sized from the drawn window's head and sill, and
    the storeys share what is left. Tile 8413/5385: 2,739 of 3,656 pands, median 2.0 cm, 90th percentile 6.1 cm, max
    24.7 cm, 378 over 5 cm. Traced by the run-design lane; an unstated side effect, not a leak, and left as it is.
  - Found by the run-design lane, for the rows work: house-row series members take their layout scale from the
    pand's dice (`sid = b.seed ?? b.id`; `rowSeries` never sets the seed), and one member of the Kinkerstraat 1903
    HouseSpec run draws dice cornice brackets. Both are dice on a described house.
  - The 1981 block on Jacob van Lennepstraat (OSM r3674868) is grey brick with white panel bays and draws dark red
    brick with a window on each 1.7–2 m return, more visible now the windows are larger (read, not drawn: a
    candidate large recipe).
  - Six described houses state a stone block ring with keystone and draw a brick arch with a stone keystone (kit
    limit); one-over-one sash houses draw a light over one light (`schemaLimits` note); glass balconies on modern
    walls keep their old size under the corrected windows; 10 pands lose a door fanlight (not traced).
- **Captures:** every depth capture pins `governor=0` and checks that the road strip of a pair diffs to 0.00 %
  (`map-recall2-worktrees/_integrator-tools/depth-reshoot2.sh`); a flag is shot at its own poses before a Node census about it is quoted.
- **Dropped at these poses, with the measurement:** the shadow-strength strip. Shadows are drawn (tier
  high, 2048 map), and turning them off moves 80 % of road pixels but 0.05–1.6 % of the house rows: the
  street is in uniform shade at this sun angle, so a stronger cast shadow darkens the road and nothing
  else. The street-level shadow box waits until fronts have parts that stick out.
- **Not acceptance figures:** darkest-5 % luma and local luma spread read about the same for the game
  and the panorama (48 against 46; 35 against 31), so they cannot tell a flat front from a real one.
  The bar is the blind comparison plus per-element measures.
- **Known gap in the engine's own report:** `_sharedFrame.stats.shadowCasters` is never written (always
  0); the spec reads the shadow pass's triangle count from the renderer instead.

## Ring houses as block faces, and a ride that feels smooth (P0, David approved 2026-11-29)

Plan `docs/handoffs/faces-and-smoothness-plan-20261129.md`, executor brief `docs/handoffs/faces-and-smoothness-brief-20261129.md`. Executor: the faces-and-smoothness Opus session (worktree `faces-smoothness-20261129-3f82af`, port 4471). Fable only at the plan's five checkpoints. No API-billed model calls (`claude -p` on the subscription, local ollama, Jev within its caps).

- **2026-11-30 evening: the Fable planner is closed (David: "stop eating through my fable credits").** The executor reports to David directly. It no longer spawns Fable for plan checkpoints, decides the face-tier cell format and rankings itself, and asks David before adding a description schema, a renderer or a perf metric the plan does not name. It also checks main's CI after each push.
- **Lanes running, 2026-12-01 morning** (the overnight pose ranking, grey world and road pop-in are merged; see HISTORY):
  - **Ring buurt survey and intake** (`lane/ring-survey-20261130`). It paused for the ranking, with 2 buurten done (Nes e.o. and AD05, 64 faces intaken). It resumed at 07:45 with buurt 3 of 160. Each buurt takes about 13 min and 0.8 GB of panoramas, and the lane stops at 35 GB free.
  - **Systemic browse (merged cc3b8a69e5; report `docs/handoffs/systemic-browse-20261201.md`).** 
    - **Fixed** (merged 2187329565, see HISTORY): the point layers, and trees standing on water.
    - **Queued after it:**
      - fade tree crowns that sit between the camera and the rider (in 2 of 22 frames a crown hid the rider; `cameraClearance.ts` only clears buildings);
      - the leftover exact-Mercator paths (`sharedFrame.ts` fog and shadow focus, `nodeFrame/frame.ts` for house:frames, `sculptureLayer`);
      - frame and fix 60 of 1,580 bridge decks whose ends float;
      - reconcile `height` against 3DBAG ridge and eaves (10 % of drawn tops are more than 2 m high, 8 % more than 2 m low);
      - the four OSM buildings at the 3 m base cap;
  - **Load stretch:** merged 24639a9120, off with `?loadSlice=0`; ground and trees are on by default, bases opt-in with `?loadSlice=all`.
    - **Slices:** ground slices over 8 ms per load window fell from 21–29 to 3–7. Waydecks-chains is now 2.5 ms for 150 pieces, down from 97 ms (the `joinChains` scan was cubic). The tree cell max fell from 6–36 ms to about 3–5 ms.
    - **Frames ≥34 ms a minute in the load window:** 89 off, 85 on. That is inside the noise, and every run was above the 6 ms steal rule, so no frame gain is claimed until David rides it.
    - **Left:**
      - single steps of 10–18 ms (`wayDeckCrossing`, `RoadIndex.paced`, `openUnderFootbridges`, one cuts-plan step);
      - David's 91 ms bases-baked, which the harness never reproduced;
      - a harness mode that rides from first paint.
  - **Next by ms a minute:**
    - `features-set` leftovers after the sliced regroup (see HISTORY): warm slices that overrun at 12–66 ms, rarely, in both arms, inside single small features (likely GC; confirm with a CDP trace); one sliced-diff frame of 5–12 ms after a large resident change (`changedBySegments` could split);
    - staging `__kit` over idle frames;
    - sub-marks in the game frame.
  - **First batch partly installed (David approved nine 2026-12-02; HISTORY "First batch: four faces installed"):** installed helmers-79-97, blasius-74-110, ruysdaelkade-3-13 and nassau-145-152 (its October intent's kit tests now read a fixture copy, `src/canalRecall/blockFace/fixtures/nassau-145-152-oct2026-intent.json`). Left out under current code, never forced:
    - hals-69-79 (plot 159685) and ruysch-307-393 (plot 157939): `footprint-vs-bag` gate just under 0.90 (the lean self-check already held them on it);
    - schuyt-18-34: install audit `opening-outside` (a 0.08 m² frame at the 237370 corner); its installed chunk and kitRetail variant stay;
    - helmers-2-10: install audit `opening-outside` (2 parts, 0.9 m², worst a 0.75 m² glass pane 14.6 m up);
    - lennepkade-1-17: install audit `opening-outside` (a 1.4 m² door) and `zfight`/`zfight-tight` (roof slate on brick, two bricks 2 cm apart); its GLB also differs from the judged draw (stone, frames, glass).
    Next: fix each at its cause in the faces lane, restage, then install. helmers-79-97 draws its walls far darker than its strip (strip/drawn 6.2 linear; the sunny-look gain caps at 2.5): check the colour in game. Curved erkers and dormer aedicules need schema approval. Kit still can't say: cream stone gable stripes, smooth/rusticated stucco, dormer scroll consoles/acroteria, a dentil course within budget, arched door on a painted ground, erker balustrade aprons.
  - **Independent critique of all 46 faces (Fable, 2026-12-02; morning page "Before more rows"):** massing is right, surface is wrong. Ranked:
    1. glass value and frame colour/weight;
    2. ground storey (door leaves, pairs, plinth; `doorPairs`/`doorSurround`/`plinth` exist in the schema but are missing from kit-digest);
    3. window size settle (photos 0.63–0.68 of bay, 0.67–0.74 of storey; the height settle is not landing);
    4. roofline (hidden roof → cornice only; timber verge, dormer spire, cross-plot gable);
    5. arch ring shape and tone (71 of 118 lighter than the wall);
    6. series tint median;
    7. cornice measured in shadow comes out olive (`white.ts`);
    8. comb teeth instead of squat lintel blocks (live on nassau-145-152 and blasius-74-110);
    9. baked shadow bands;
    10. balcony span and consoles;
    11. stucco surrounds and pilasters;
    12. transient states.
    Proposed order: Round A render+settle (1, 8, 5, 7, 6, 2-leaf, 9), then re-render all 46 under one code version; Round B description; Round C kit parts. Round A merged 2026-12-02 (HISTORY). Its leftovers:
    - plinth (needs a dark surface);
    - shadows under balconies and sills;
    - the arch ring's own surface, so its tone can differ from the band (mieris-24-30 draws pale grey for salmon);
    - David's call on the Ruysch cornice reversal;
    - a guard against glassTone equal to the wall (miereveld);
    - lennepkade-19-43 segmental heads have no ring.
  - **Round D merged 2026-12-02 (HISTORY): settle-only on the Round A intents, no re-author.** Of 8 pilots none came out better: 7 equal (5 byte-identical). I first called mieris-24-30 better; David rejected it (the two left plots share one parapet line in the photo but draw as a tower beside a lower block; the twin neck gables lose their scrolled shoulders and ornamented crest; the roof is a mansard with flat brick gables rising through it, not a low slate band), and its record was reverted. The mieris lane then fixed it (merged, record `rooflineLane`): `towerLine.ts` puts no. 30 and 28 on one parapet line; the twin gables are plumb, shouldered and stepped with brick claws and a finial; the mansard face is zinc. **Approved by David 2026-12-02 ("Yes, roll it out"):** the look as the first stepped-crest row, and the two options `gableOrnament.crestFill` and `stepPinnacles: "shoulders"`. Not installed yet; it goes in the install batch after Round E. Still read, not drawn: cornice stopping at gable sides, pale mansard colour, hood over no. 24's gable window, no. 30's glazed roof box. The photo's gables slope more toward the peak than the stepped ones. Sheets kept in `_pruned-sheets/mieris-roofline-20261202/`. The earlier staged Round C mieris stays held. Next:
    - Sweep done (38 faces): 18 draw as Round A, 7 equal, 1 worse (lennepkade-19-43, glass read orange from a sunset strip, not fixed), 12 called better by the lane. I reviewed the roofline sheets and kept no records: the six roofline gains (maes-32-42, obrecht-19-27, hasebroek-105-115, mieris-14-22, honthorst-30-40, hondecoeter-18-30) are measured but don't change the read, and mieris-14-22 has the same misses David rejected on mieris-24-30. Six are glass colour only. Settle guards merged (fc98ad0eb3). Settles on Round A have reached their limit; what's left is roofline vocabulary.
    - **Fable consult 3 (2026-12-02) reshaped Round E.** Key finding: review sheets compare a perspective strip, shot from about 10 m, with an ortho elevation, so set-back roofs read compressed. A true 2.4 m mansard should read 0.7–1.3 m, and mieris-14-22 reads 0.95–1.0 m. `ridgeCap` / `skyRoof` may be lowering real roofs. Running:
      - **E-1 merged (HISTORY):** the ridge cap was fitting the projection. It now compares in projected space (`stripProjection.ts`), which changes baerle-136-146, bree-151-195, honthorst-30-40 and vermeer-35-53 toward taller roofs. `pano-view.ts` is the review view now: photo, model as the strip sees it, and a 50 % overlay. Sheets are in `_pruned-sheets/face-e1-20261202/`.
        - mieris-14-22 transfer is better (raised blocks and twin claw gables in place), but it took 5 hand edits. Automate those with the roofline inventory read before more faces.
        - **Waits on David:** the mieris-24-30 mansard rise 0.38 → 0.72/0.74 (2.4 m plumb, reads 1.36 m, level with the photo), proposed as part of the install batch.
        - Windows read 0.70–0.74 of the storey against 0.52–0.58 drawn. `windowSize.ts` pooled gives 0.81 with heads too high, so it was not applied; a series window-cell settle is next.
        - Detector gap: pale zinc reads as sky on the strip.
      - **Unblock lane:** fix the install audits on the 5 David-approved held faces (hals-69-79, ruysch-307-393, schuyt-18-34, helmers-2-10, lennepkade-1-17). Install is the integrator's, after David approves the batch.
    - **E-2 merged (HISTORY):** roofline inventory read (`rooflineRead.ts`, two `claude -p` sonnet calls, 12–29k tokens a face, over the 5–8k target), roofline claim hold, and series window cell (`seriesWindow.ts`). Better and recorded: hasebroek-90-98, heije-41-53. Not better: heije-40-56 (held, 2 unclaimed bumps), hasebroek-105-115, bellamy-127-141, all because narrow steep gables came out too narrow. mieris-14-22's automatic read drew a tip on every tread, which reads as a sawtooth; E-1's shoulder claws stay. Next (E-3):
      - a gable width rule (keep the stated crownAt when the read's span sits inside it, or widen to the full base);
      - the mapping prefers shoulder claws to tips on every tread;
      - a plain apex tip or knob as a kit piece (7 reads on 3 faces, so it passes the field rule);
      - pale-stone crest tips (`crestFill: stone`);
      - cut the read to one call.
    - **Five approved faces installed 2026-12-02** (ca6199d130): hals-69-79, ruysch-307-393, schuyt-18-34, helmers-2-10, lennepkade-1-17, after the unblock lane fixed their install audits. Nine faces are now installed. Follow-ups:
      - schuyt-18-34's shops were restored the same day (kit-retail restaged on the new chunk; HISTORY).
      - Archive the five strips: ruysch-307-393 has none in `source-archive/block-face-strips`, and hals/schuyt lane strips differ from the archive.
      - 15 older faces have no lod2 rows (hooft ×8, baerle-14-18/32-50/56-88, schuyt-7-15/8-16/17-33, bilder-233580-162444); `build:landmark-lods -- --chunks` would add them.
      - Unreferenced files: `chunk-face-schuyt-18-34.kr.glb` and `chunk-face-ruysch-307-393-r1{,.lod2}.glb`.
    - **Fable consult 4 (2026-12-02), the vibe gap:** rows miss the photo's tonal pattern, not its geometry. In rank order:
      1. inverted part tones (arches, balconies, cornices);
      2. gables drawn as boxes on a cream cornice shelf;
      3. no darks or contact shade;
      4. one flat terracotta, read from the brick face, not the wall as seen;
      5. few big ornaments where the photo has many small;
      6. no downpipes or chimneys;
      7. identical glass in every pane.

      Running: the part-tone settle with a polarity hold (lane face-tone), and E-3's cornice stop, top-window line and traced `crownOutline`, which also fixes the floating finials on mieris-24-30. **Waiting on David:** a city-wide contact-shade bake (under cornices, sills, balconies, erkers, window-recess tops) for every recipe house.
    - Queued from the consult:
      - a roofline inventory read (closed list, modelled on `door-read.ts`, about 5–8k subscription tokens a face) mapped to existing fields, with unclaimed skyline bumps held ("no silent drops at the roofline"); the vocabulary exists but goes unused (`crownStepCap` 0 uses, `finial` 1);
      - one component per family: steep wall gables with no cornice under them (hasebroek-105-115, hasebroek-90-98, heije-40-56, heije-41-53, bellamy-127-141) and bargeboard wall dormers (baerle-136-146);
      - glass consensus per row with a leaf mask;
      - a blind closed-vocabulary diff of photo and render crops for ornament, with David's verbatim rejections kept as a regression set;
      - every merged settle lists all the faces it changes;
      - the next survey faces picked by flat skyline;
      - maes-32-42, honthorst-30-40, vermeer-35-53 and miereveld-1-13 move to large-recipe work.
    - About 15 of the 46 faces need no roofline vocabulary (bast-18-30, beets-42-48, maes-106-114, maes-113-121, ruysdaelkade-15-55/-61-71/-75-85, reij-8-24, ruysdael-41-57, wenslauer-1-35, …); they wait on window size, arch heads, doors and ground run. Shapes the faces need that the descriptions don't use or the kit can't draw:
      - neck gables with scrolled shoulders and an ornamented crest (mieris-24-30, mieris-14-22);
      - mansard sections with flat brick gables/parapet blocks rising flush through them (mieris-24-30, mieris-14-22, obrecht-19-27 centre);
      - a stepped gable with a balustrade crest (maes-32-42);
      - wall-dormer gables with dark projecting bargeboards and finials (baerle-136-146);
      - gables whose bargeboards run down below the cornice (honthorst-30-40 118922, miereveld-1-13 079958);
      - reader limits: a chimney read as a dormer (vermeer-35-53), warm glass from sunset strips (lennepkade-19-43).
    - lean authors leave gable ornament (wings/scrolls, crest, finial) unstated even though the kit draws it: check how many faces lose gable character this way;
    - per-plot roof rise (`placement.roof` has no `rise`, so the cap applies to the whole type);
    - rooftop terraces/pergolas (mieris 109538, ruysdael): read, not drawn;
    - twin peaks off the axis grid stay read, not drawn (crownGroups needs an even grid);
    - step-neck apex read unreliable where the neck window is pale (bellamy); an apex-spread guard holds it at Round A for now;
    - strip measurement for axisSizes and mullionWidth;
    - honthorst's shopfront came from the author, not a settle; the new guard covers only the settle path.
  - Round B as briefed: It pilots on heije-40-56, bast-18-30, mieris-24-30, maes-106-114, ruysdael-59-99, honthorst-42-50, bellamy-113-121 and hooch-8-22. Scope: show door/plinth fields to authors; front-read questions for frame colour, door kind, roof visible, ground run, transient states; tighter window-size settle and per-axis windows. Then reinstall the four installed faces on the new kit (it changes them on purpose; crops first).
  - **The next tile/world recompile carries Round A to every recipe house** (frames, door reveals, cornice shadow band; the pilot golden moved by +12 triangles per Bilderdijkstraat face house). Before that recompile, ride or frame a sample of ordinary recipe houses outside the faces. Pairs and crops are kept in `_pruned-sheets/fable-critique-20261202/`.
  - **Round 20b leftovers (lane face-r4):**
    - run `crownHalves` after the revise;
    - find the 1.2 m² coplanar overlap on hals/reij (door-leaf geometry?);
    - make the ground run robust to author-written ground fronts;
    - door leaves still draw flat (panels in door colour on door colour), and authors don't set `doorLeaf.arch`;
    - maes-113-121 is the only face ready to install.
  - **Colonnade follow-ups:** a POI/card entry with trivia ("mock Latin for 'a wise man does not piss into the wind'"). The pale neighbour, Kleine-Gartmanplantsoen 14–28 (BAG 0363100012174384), is staged generic but the generic route ignores `windowHead: round`.
  - **Face pipeline follow-ups (2026-12-02):** rounds 7–9 fixed big glass, budget, sash frames, casement lights, colour patch. Open:
    - **Glass tint** (no field; waits on David): the main reason rows read darker than photos.
    - **reij-28-42:** the r14 author dropped the cream bays; the r13 draw is kept but holds on colour (drawn too light).
    - **Long faces:** one revise can make structure worse on 14–17 plots (bree-151-195).
    - **Front read on clipped pale brick:** it labels the brick red-brown (bellamy-127 plots 1–2); the colour patch can't correct that.
    - **Kit gaps:** masonry mullions; coloured band courses (drawn grey-white); a raised flat tower or attic on one plot; a stepped top on a neck (bree plots 5, 7); an orange ground storey distinct from the body; two-storey cream bay panels (reij-28-42); gateway arches in a brick row (hasebroek-105-115); roof-terrace setbacks (hofmeyr-2-14); wide gridded school windows (ruysdael-41-57); Amsterdam School horizontal bands and corner bays; red tile roof bands; arched ground-floor heads; arched door surrounds; raised parapets.
    - **Still open:** Haparandaweg glass tags go in the block-kit palette, not `apply-material-slot-tags`. The bilder 236474 storey-3 window read puts the sill below the floor. lennepkade 152612 reads 1 storey where it has 3.
    - **Kit gaps seen (no fields added):** a 4 m segmental carriage arch (`doorArch` is semicircular and ≤ 2.6 m); paired arched doors; stone balustrade balconies; tripartite stone-framed windows; stair-tower piers rising above a parapet; a perforated brick parapet.
  - **Faces staged, not installed (2026-12-02):** about 28 lean faces from rounds 6–11. Sheets are in the face-r4 lane at `artifacts/face-r4/<face>/sheet-r11.png` (or the latest `-r10`/`-r9`/`-r8`).
    - Re-checked under current code on 2026-12-02. Since round 17, all eight stage through `lean/stage-install.ts` with no `--force`: hals-5-19, reij-8-24, mieris-14-22, hasebroek-90-98, maes-113-121, honthorst-42-50, heije-40-56, obrecht-75-81. bast-18-30 (round 16) also stages. Install held (2026-12-02) on David's review flags. The next faces round fixes them in this order, each at its cause, never per face:
      - window arch heads dropped (bast-18-30; suspected widespread, count face by face first);
      - doors (mieris-14-22);
      - ground-run continuity (hals-5-19);
      - window size and rhythm (bilder-52-58);
      - raised gables (mieris-32-50; rerun under current code first).
      - roofs (obrecht-12-20): an overhanging timber gable is drawn as a flush stone triangle; mansard dormers are drawn on a flat roof; a tree-hidden crown copied the neighbour's gable (invention under occlusion).
      Singelkerk strip: steps and speklagen merged 2026-12-02, but it still reads as half a gable, because the other half is Singel 450 (BAG 0363100012176301, rijksmonument 5401), which draws a plain cornice house. 450's spec is staged (copy in `_pruned-sheets/landmark-r6-singel450-20261202/`). The generic route would draw a second full gable, so it needs the recipe route plus a kit gap closed: a gable axis inside a front whose left flank sits on the neighbour. Also undrawn: the chimney and the stucco entresol ground storey. David flagged hals on 2026-12-02: its ground storey lacks continuity. The photo shows one cream run with a single fascia band and teal frames, but it is drawn plot by plot. The fix is row-level ground-storey continuity in the faces lane. David also flagged mieris-14-22: its doors are narrow flat slabs, against wide double panelled, glazed doors under multi-pane fanlights in segmental arches. And bilder-52-58: its windows are too small and evenly spaced, against the photo's tall grouped windows with dark spandrels. Round 18 narrowed the audit change, which had also passed real defects. Round 19 restaged all nine under current code, each identical to its judged draw.
    - Now hold: obrecht-12-20 (plot 5 storey height; the r11 draw is lost) and bellamy-127-141 (interference).
    - Fair-good: honthorst-42-50, baerle-136-146, bree-152-192, hasebroek-90-98, miereveld-1-13, maes-106-114, obrecht-19-27, mieris-32-50.
    - Fair: mieris-14-22, evertsen-145-155, vermeer-35-53, vermeer-16-28, ruysdael-41-57, ruysdael-15-55, obrecht-53-73, bree-151-195. Poor-fair, do not install: ruysdael-59-99.
    - Installing any of them is David's call. The proposed first batch is the good four plus honthorst and hasebroek.
    - bellamy-127-141's lean.json still records `failed`; its restaged verdict is only in `artifacts/lean-faces/bellamy-127-141/judged/`.
    - Retail-template faces on Van Baerlestraat, Ferdinand Bolstraat and Bellamystraat stay held until David rules.
  - **Landmark tone picks left:**
    - **Orange brick:** the sweep is done by eye (HISTORY 2026-12-22, `look/stockBrickRead.ts`). Left: models whose triage photo is useless, which keep the capped brick; begijnhof is one brick mass and should be white houses beside the brown gate.
    - **Hard-coded builder colours:** brand-bij-ca, effectenbeurs, magna-plaza and waag need their own measured tags.
    - **Anne Frank House label:** sits about 26 m west and 22 m south of the house. The label comes from `landmarks.json` `extract_landmarks_614625734` `center`, while the model footprint centre is in `signature-landmarks.json`.
    - **audit:glb FAILs predating this work:** Munttoren (see-through, detached), Canals Museum (detached, opening-floating) and Anne Frank House (far-outside).
  - **Souterrains and stoops** (lane merged, see HISTORY): Koninginneweg 5–13 now draws its souterrains, stoop, street doors, white base and cornices, and flat roof. The judge passes every plot. It is held only on two kit gates: roof-under-crown 0.05 m on 162397, where the attic is squared to the chord; and a 0.04 m overhang at the 3.21 m eaves step between 159961 and 163144. A kit lane should loosen or fix those two gates.
    - **Schema gaps for David** (each needs approval):
      - souterrain light sill and height (fixed at 0.3/0.58);
      - `windowHead.archRing` (rubbed-brick ring with springers and keystone);
      - a tall door off a short stoop;
      - `basementDoor` height cap;
      - an erker over a converted base.
    - `--wall-relative` stays opt-in: it recoloured the 8 goods wrongly.
  - **Still queued:** plan step 3 (the schuyt blind rubric, ruysch instancing) and restaging hals.
  - **Wall colour calls for David** (palette v4 shipped, `?palette=v3` reverts):
    - warm the slate roofs, which are now the main grey from the air?
    - keep v4 as the default for every pre-1945 house?
    - extend the panorama survey to the whole centre, about 6.8k buildings and hours of fetching?

    One light red-brick front on Johannes Vermeerstraat reads pale pink.
  - **Not without David:** the first batch, or any new schema, renderer or metric.
- **Ring coverage, ordered plan (2026-11-30):**
  1. ~~Pilot bug lane~~ merged c5fe04d244 (see HISTORY). Koninginneweg's compile failure moved to step 2.
  2. ~~Recalibrate~~ merged 84e48e7bee: 8 of 9 goods stage, each with a repair list. nassau-139 is held on one cornice drawn 1.3 m high (plot 5, 158752), a real defect. Hartplein, koninginneweg (kit gaps: no stepped party wall between houses of different height), leliedwars and the old ruysch r1 are held. Judge flips fell from 10/39 to 0/39 with two samples. The hals row line is now per house (`isLowerHouse`, 0.8 m), but hals's staged lean.json must be restaged from its reline round before publishing. Lane spend: 1.09 M tokens. Next for David: a look at the current renders of the 8 staged goods before the first batch. Original item: Recalibrate the checks against David's 12 marks. They must stage his nine goods, hold hartplein, and still fail the old ruysch-307-393-r1 render. The rules are in the shared note `recalibration-brief-inputs-20261130.md`.
  3. Close the two remaining plan gates: the schuyt blind-rubric match, and ruysch's identical plots in one instancing group. *Executor: run beside 1–2; neither depends on them.*
  3b. ~~Window size~~ merged (lane/face-windows-20261201, 79eaa7713b + 5f09710f48): `windowShare`/`bayFill`/`windowHeights`/`headLines` measured from the strip, measured front splits for multi-front own designs, a `window-size` check, and band-brick storeys returned to the photo's wall (bilder). All 8 goods stage. The nassau-145 corner belongs to the installed face clercq-236681. The 8 sheets went to David on 2026-12-01. Open: schuyt's tower window, bilder 236474 unsplit, top-storey heights on blasius plots 4 and 6. Lane spend: 0.9 M.
  4. David approves the first batch: one ride-ranked buurt at about 120k tokens a face. Then show him the first faces of each new kind and a sample of about 30.
  5. Roll through the 937 faces that already have a strip record, ride-ranked. Measure the current path's capacity on the way; the plan estimates about 300 faces before the face tier is needed.
  6. Build the face tier before that limit, to the plan's design constraints, proven on the smoothness harness at David's pose.
  7. Survey and intake for the 150 never-surveyed ring buurten (30,006 of 38,025 pands still on dice). This is the long pole. *Executor: start it beside 2–3, not 5, since it is offline and nothing has started. Limit: disk is at 22 GB free and fetches stop under 15 GB, so pano fetches go through a sparse source-data worktree in bounded batches.*
  8. Auto-placed audit: re-author the 54 partial chunks through their parent faces, and give one judge call each to the rest once the judge is calibrated.
  9. A weekly kit lane from recorded gaps, starting with helmers ("I'd still like to get the arches and the brick detail").
  - **Strip gaps to carry:** trees, cars and scaffolding in front of a house; cross-canal panoramas; no designs shared between faces yet.
  - **Open questions for David** (asked one at a time, when each blocks):
    - the first batch and its cost;
    - shops on chunked faces (retail-conflict, 882 pands on 299 faces);
    - the 2 km reach default and order;
    - roads in the far ring from the air.
  - **Answered:** #407 "measure & reweight". On 11-30 David added "way too grey" (Johannes Vermeerstraat 43, built 1912: warm orange-red brick with white bands, drawn as dark brown-grey under grey slate). Lane `lane/wall-colour-20261130` is diagnosing palette vs brick values vs roofs vs light, then reweighting the unmeasured palette per period and area from a panorama sample, and measuring walls on ride-ranked streets. It has an off switch, and the integrator recompiles. No LaunchAgent for the ride watcher ("Not yet"); fix Felix Meritis after the pose ranking ("Yes, after ranking"). The executor now owns that landmark fix and what follows it (bundle, far levels, covers, the card).
- **Retired by this plan:** the design-units Ring route and its gate #399 (David will not be asked block by block); route A spec wiring, shader facades, the D1 describer, the design-units drawing path and belt-review field reads. Their data become seeds for the face pipeline. #402 can be closed unreviewed. `?designUnits=1` stays on main, default off, until the face pipeline replaces it. Perf end-game lanes 3–5 and further triangle or governor work are stopped until the recorder shows GPU-bound frames on a quiet machine.
- **Smoothness P-A (recorder built 2026-11-29, push pending the gate):** Fable checkpoint 1 answer `docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md`. `engine/hitchRecorder.ts` + `hitchClassify.ts` (twelve classes, snapped holds, ms ranking), arrival marks at the install sites (step 0, measurement only, `?hitchRecorder=0`), hitch key `H` (files the last 10 s through `CanalFeedback.saveMany`; signed out it queues to ride end; on localhost also `POST /api/hitch-dump` → `artifacts/perf/hitch-dumps/`), `npm run perf:decode-hitch-dump`, the r25-f harness on the same classifier. Open: the analytics `perf` hitch fields are held (the analytics function rejects unknown fields and CI does not deploy functions; redeploy the function, then restore the `hitch` option in analytics/browser.ts); motion evenness/step error not computed yet; ground-slice timing approximate; GLTFLoader's internal parse not inside landmark-parse; no worker-message marks; a quiet-machine on/off overhead A/B (only the allocation test shows it is free so far; loaded runs were ±30 % noise). Then: the headed gate, and David's three-minute instrumented ride (P-B).
- **Ride hitches, still open** (rides 2 to 7 of 2026-11-30 are in HISTORY; the last one: "much smoother"):
  - trees: the `beforeRender` hook costs about 1 ms every frame (3.4 s a minute), with rare 135-277 ms spikes from `cells-sync-evict` and `hook-cull:wood`.
    Next: cap how far trees reach from the eye and make the scan incremental. A cells reset still re-places up to 1,500 trees in one frame, and a batch never shrinks;
  - the facade base memo is dropped by the global `cutVersion`, and `featureById` is rebuilt on every publish;
  - `landmark-add` (98 ms) and baked-install (136 ms) spikes, and the unmarked game-frame step (up to 295 ms): put marks inside it;
  - ground from the air: `waydecks-survey` takes 20-27 ms;
  - the 1,000 `cells` and 1,000 `cells-idle` marks a minute in David's dumps, which the harness can't reproduce.
- **Night of 2026-11-29 (executor):**
  - **Hitch causes ranked:** Fable checkpoint 3 (`docs/handoffs/fable-cp3-hitch-ranking-answer-20261129.md`) ranks the causes from David's 12 H dumps (89 s, two page loads). 1. Tree rebuilds: 154 a minute, in 75 % of frames ≥ 100 ms. 2. Feature delivery, base slices and single 18–53 MiB chunk uploads. 3. The governor excuse (sharpness only). GPU work is 0.8 % of long-frame ms.
  - **Merged 2026-11-30 (both measured on a loaded machine only):**
    - The governor excuse (`lane/governor-excuse-20261129`, `?governorExcuse=0`): notch 0 / dpr 2 held where the old rule stepped down. The gpuBurn replay is one window later than today. Quiet period: 2 periods after uploads of 16 MiB or more.
    - Trees by cell (`lane/trees-tiles-20261130`, `?treesTiles=0`): street trees compile per tile in idle slices and are kept in 48 m cells; turns and steps never rebuild. Harness: tree rebuild calls 44/min → 0, tree main-thread ms −52 %, instances about −55 %, 0 tree-holding long frames. Totals ≥34 ms rose in 2 of 4 loaded pairs (+2, +8, none holding tree work): **confirm on David's next H dumps**. Earlier partial step (`lane/trees-street-20261129`): rebuilds down 35 %. Reason ids show ground, tile and tile-drop outnumber view rebuilds on the harness ride. The 128 m grid measured worse and is off (`?treesGrid=1`). Next: per-tile add/remove in place of a whole rebuild, and tiles compiled on arrival.
  - **Recorder labels fixed:** interned, never recycled while referenced (dump v2 with `loadWall`); `npm run perf:decode-hitch-dump -- --union` groups dumps by page load.
  - **Grey walls at Brouwersgracht (#407, needs David):** not a regression. The frame is identical back to 11-22. 1,433 of 1,449 walls in the cell use the unmeasured citywide palette, a third of which is low-saturation. Options: re-weight the palette toward brick for pre-1900, or measure the walls (`docs/handoffs/grey-world-20261129.md`).
  - **Feedback triage:** `docs/handoffs/feedback-triage-20261129-night.md`. Double labels and the Sumatrakade strips went to the shops integrator (lane r25-j). Mine: the Park Plaza beige slab (fde8a55a); the Westerdokskade fence (434f9ae2) and the Lamonggracht footbridge (7c2b76a1), both roads.
- **First arrivals item once the recorder lands (planning session's recommendation, 2026-11-29; David's remark "Loading all the buildings 2km out just to draw the skyline basically seems ridiculous?"; he has not ruled on the order or on any default):** at street level, landmarks and chunks load at full detail out to `landmarkReachM` (2000 m desktop, 1000 m touch; `landmarks/landmarkResidency.ts:174`), because `chooseLandmarkLevel` / `initialLandmarkLevel` (`landmarkLod.ts:207`, `:219`) choose the level from the view centre's zoom; lod2 is used only from the air. Plan: pick each model's level, including the first one fetched, from its own projected size (`projectedRadiusPx`) with hysteresis. Give ordinary chunks a tighter rule than large-facade landmarks (the 11-27 frames lost detail on Bijenkorf, de l'Europe and the Stopera at 300 m). First fix what draws in a chunk's place (far prisms omit chunk pands; shells lack the exposure-matched colour). Judge on the recorder (arrivals a minute, main-thread parse bytes a minute, arrival-class long frames) on a ride with turns. Keep it behind a flag until David has seen near/far pairs for those three landmarks and two chunk streets.
- **Buildings Phase 0 (ledger and manifest done 2026-11-29; audit judging left):** `npm run ring:ledger` (report `docs/reports/ring-ledger-20261129.md`). 38,025 ring pands are on dice, 30,006 of them in the 150 buurten that were never surveyed, plus 6,825 with no strip record and 3,786 held by auto-place. 882 pands on 299 faces are `retail-conflict`. Auto-placed audit (`npm run ring:audit-auto`): of 159 auto chunks, 54 cover part of a segment (44 parent faces, to re-author), 11 cover a whole segment and 94 are outside the ring segments (42 of those still draw ring pands). Left: one judge call each on the non-partial chunks once the pipeline's judge is calibrated; 8 of the 11 whole-segment chunks need a re-intake first, because their staging was pruned. The manifest is sharded (`faces/<face>/install.json`, `npm run block-face:shards -- --check` in check:canal:rest); compile.ts and kit-retail install-variant.ts write shards. `row-wall-variant.ts`, `build-landmark-lods.ts --chunks`, `street-chunks/build.ts` and `glb/compress-existing.ts` still write chunks.json directly: run `npm run block-face:shards -- --import` after them until they are converted.
- **Buildings Phase 1 (round 2 done 2026-11-29: no pilot face passes; decision with David):** one author call per face (nassau 81.5k, ruysch 80–96k, bilder and schuyt 133k; round spend 1.27 M). Kit additions (off when absent, fit-golden identical): `balconies.style: stone-console`, measured eaves lower the 3DBAG shell, `shouldered.curve: convex`, roofs built from the street front, crown proportions from the measured crown, plain ground fronts. Judge holds every run face: nassau (plot 4 top), ruysch (gables on 6 and 9, flush balconies, lost shops), bilder (colour, merged houses), schuyt and blasius-74-110. Blind rubric on schuyt-18-34: lean 16/34, lane face 40/10, so **the lane face is better**. Ceintuurbaan with its shops allowed fails to compile (stepped BAG frontage); held keeps its 4 template shops. verhulst, baerle, commelin and blasius-93-175 are retail-conflict; Rustenburger, Van Ostade and Jan Luijken have no strip records. Open gaps: the 3,000-triangle house budget, stepped frontages, wall fit reading red-brown as olive, an author that is unstable on unusual crowns and ignores new kit fields. Page: `node --import tsx scripts/block-face/lean/pilot-review/server.ts --port=4475`.
- **Phase 1 round 3 (David's ruling 2026-11-29, via the planning session):**
  1. Fix the measured inputs first: the wall colour family is picked by eye by a model, with the measured value kept inside the family (never a free hex); the eaves reading that puts walls too high (check the tree-branch skyline suspicion first).
  2. Then a photo-compare loop on judge-held faces only.
  3. Residential rows run first (ruysch, nassau, bilder, blasius-74-110). Rich shopping streets stay on lanes until a scripted face matches a lane face on the blind test.
  4. No Fable post-mortem for this pilot.
  - **Budget change:** cap 250k tokens a face (was 150k), so the ring at 6,000–8,000 faces is roughly 1–2 B subscription tokens (was 0.7–1 B). Keep reporting measured tokens per face.
  - Lane `lane/p1-lean-faces-r3-20261129`.
- **Phase 1 rounds 3–5 (2026-11-29/30 night, residential rows):**
  - **Measured inputs fixed:**
    - A model picks the wall family by eye and the measured colour stays inside it (`frontRead.ts`).
    - Cornice heights read off 0.5 m ruler crops: error 0.84 → 0.17 m on 43 lane rows.
  - **Compare loop** on judge-held faces.
  - **Kit added** (all byte-identical when absent):
    - white transom bands, and the cornice tone measured on the photo;
    - square or arched heads per crown variant;
    - a triangle-budget ladder that never drops a house, plus a `plots-drawn` self-check and a `not-drawn` judge tag;
    - `crownStepCap: point`;
    - `continuity.atticLines` against invented mansards;
    - `barsThatFit`;
    - a white one-axis erker.
  - **Post-author reconciliation** (`reconcile.ts`): one repair call, then the read is applied in code, with receipts.
  - **Column check** accepts the wide-bay range.
  - **Token reserve:** a 25k final-judge reserve inside the 250k cap.
  - **Results:**
    - **nassau-145-152 is staged**: judge pass and self-check pass.
    - ruysch: judge pass, held by the 157939 footprint gate. Blind 65/13 in r4; 38.7/78 mean of 3 in r5, because author runs vary (balconies, cornice).
    - schuyt: lean mean 26.7/50 against the lane face's 31.0, so the milestone is **not met**; held on plot 1, one pand drawn where the photo has 3–4 fronts.
    - bilder: held, walls too light.
    - blasius: held, window count and plot 11.
    - Faces cost 85–240k tokens. The pilot has spent about 9.4 M of its 20 M.
  - **Stopped here for David's look** (superseded by round 6, below).
  - **Open:**
    - multi-front pands (schuyt 1, blasius 11);
    - author run-to-run variance (freeze an accepted design and only patch it?);
    - reconcile runs before the compare loop, so a compare patch can undo a reconciled field;
    - ornate dormers and aedicules;
    - the white voussoir ground arch;
    - bilder wall lightness;
    - an erker without its axes.
  - **Blind rubric noise** is about ±8 on one image, so judge on three or more fresh samples (`blind-pair --fresh --account`).
- **Phase 1 round 6 (2026-11-30): 1 of 12 staged; waiting for David's marks on :4475.**
  - **Fixed in the lean pipeline:** dark fronts drew olive (now neutral painted), white detail drew tan (now kit white through the strip balance), and a post-1850 `frieze` cornice drew over the top window row (now `heavy`).
  - **Judge** counts upper window rows, names the wall class and rates white detail; code decides those holds. It now holds the round-5 nassau render and passes the lane faces nassau, schuyt-18-34 and hooft-13-27. hooft 6–7 is a real brick-tone miss that passes, because only a class change holds.
  - **Results (Sonnet author and judge, Haiku partition):**
    - staged: nassau-145-152;
    - judge-held: bilder, blasius-74-110, nassau-139-144 (pitched roof where the photo has a parapet), leliedwars-18-24 (white painted front drawn as grey brick);
    - self-check-held with a judge pass: ruysch and hals-69-79 (footprint gate), schuyt (plot 1 rows), helmers-79-97 and lennepkade-1-17 (strip rows), hartplein-13-21;
    - compile failure: koninginneweg-5-13 (frontage not a straight surveyed wall).
  - **Cost:** faces 95–240k tokens each; round 2.71 M; about 7.9 M of the 20 M budget left.
  - **Open:**
    - Are the strip-row self-checks wrong where the judge's counts agree (helmers, lennepkade, schuyt)?
    - footprint-gate handling;
    - a white stucco ground storey under brick;
    - projecting two-storey balconies, which are drawn flush;
    - a parapet in place of a roof;
    - multi-front pands.
  - **Strip sight test (2026-11-30, after David saw leliedwars' wrong photos):**
    - Strip planning now drops panoramas whose view of the front is blocked by another building's outline (`sightClear`, at least 4 of 5 rays clear). A plot with no clear view holds the face as `held:strip`.
    - Audit: only leliedwars-18-24 (plots 1, 2 and 4, all from cross streets) and hals-69-79 (one panorama) were affected; both were re-stripped.
    - leliedwars is now judge-held on plot 3 only; hals is still held by its 3DBAG gates.
    - Still missed: trees and cars, heights (a low shed counts as a full block), cameras inside an outline, far-bank panoramas across a canal.
  - **Keep** the seven new strips in `map-recall2-source-data/block-face-strips` on the SSD, uncommitted.
  - **Page:** `cd /Users/blackmad/Code/map-recall2-worktrees/p1-lean-faces-r6-20261130 && node --import tsx scripts/block-face/lean/pilot-review/server.ts --port=4475 --images-root=$PWD`. A batch needs 9 or more of the 12 marked good.
- **Held for David at the pilot:** shop faces (960 pands on 323 un-authored faces carry a retail-template front that a chunk would replace) are held as `retail-conflict`; `ceintuurbaan-157-191` is shown both ways.

## Gate speed follow-ups (P1, 2026-12-11) — HISTORY "Lint, the gate and the machine stop repeating work"

- **Cold-run long poles.** They decide a cold gate (69 min at load 80–106) and CI's `core` job (21 min). Profile on a quiet machine first; the afternoon's load was 60–110. Times from the cold run:
  - `crossingAudit.test.ts`, 1,878 s: `auditCity()` builds every cell twice;
  - `check:ground-spots`, 1,839 s;
  - `check:rail-joins` and `levelsOff.test.ts` (six cells, each built with and without the level model) are what is left of the ground's long poles
    since the checks stopped building cells twice (HISTORY, 2026-12-22). Next is the builder itself, about 15 s a cell.
- **Where the gate is still coarse** (`npm run gate:report -- --replay=400`; a commit repeated 4.1 % of the gate's work on average before the two landmark audits were given a memory). In order of the work real commits repeat:
  - **`audit:landmark-filler`, 11 %.** The other two landmark audits remember each model now (HISTORY, 2026-12-12); this one still checks everything when one landmark is added. Measured at load 90 (101 CPU-s, 627 s wall): half decodes 1,384 models into 9.8 M occupied cells, half scans 350,902 tile features against all of them. Remembering per-model occupancy (`scripts/gate/derived.ts`) would store those cells per code version (an estimate: some 200 MB as JSON, at about 20 bytes a cell) for about 2×; a compact cell encoding would have to come first. The scan half needs the features bucketed by tile, so that only tiles a changed model touches are scanned again.
  - **`ownGround.test.ts`, 8 %** (about half its former 1,054 s since 2026-12-22). It builds houses as well as ground, so it runs again for building-recipe and shop edits (`gate:report -- --why=ownGround.test.ts,src/canalRecall/buildingRecipe/fit.ts` prints the chain). Splitting the ground-only tests into their own file would let the cache keep them.
  - **Ground long poles, 20 %, on 6 of 400 commits** (`engine/loadSlice.ts`, `look/palette.ts`): rare; leave.
  - **World cell tests** (`cellFormat.test.ts` 192 s, `worldStreamer.test.ts` 144 s) run in full for every recompiled cell, 66–68 of 400 commits.
- **Units still refused by the cache** (36, 133 s per gate; `npm run gate:report -- --reasons`):
  - `tileBuildings/golden.test.ts` (31–102 s) reads `~/Code/map-recall2-source-data/models`, outside the checkout;
  - `blockFace/lean/round20.test.ts` and `round11.test.ts` (33–95 s) start `npx`;
  - `check:underground-buildings` and `check:osm-min-level` read `.cache/osm-source/derived/amsterdam-buildings.geojsonseq`;
  - 7 units load the canvas addon (`@napi-rs/canvas`);
  - `test:lod1-semantic-tags` is refused for a probe of `/private/var/tsconfig.json`: the rule that ignores resolution walking up covers the checkout's ancestors, not the scratch directory's.
- **Steps that always run:** `build-storybook` (73 s), `check:signature-bundle` (50 s), `test:canal-answer-path`, the two browser specs.
- **Hooks.** The installed hooks call `npm run lint`, so a worktree gets the memory once it contains this change; lanes cut before the merge keep the old full check until they take main.
- **Other heavy commands take no machine slot:** world compiles, manual landmark rebuilds, capture campaigns.
- **Unrun tests: 179 to 0** (`scripts/check-canal/unrun-tests.txt`; `npm run check:unrun-tests -- --list`). The gate fails on a new test file that no step runs, and the list only shrinks. A first batch of 21 npm scripts (45 files) went into the gate on 2026-12-12 (HISTORY). Four retirements (dead review scripts, city-expansion readers, the district pipeline) took 42 more off, and six of the first batch's scripts went with the pipeline. What is left: 167 pass, 6 are red, 6 were not tried.
  - **Scripts one fix away from the gate.** Add the script to `REST_CHECKS` in `scripts/check-canal/steps.ts` once it is green, then `npm run check:unrun-tests -- --prune`.
    - `test:street-rendering-core` (11 files): `surveyedEnvelopeTransport.test.ts` needs a stub for `capsMergeOn`, which `pyramidal-roofs-source.js` imports since `0856b4a276`.
    - `test:city-startup` (9 files): `scripts/check-building-look-transition.ts` fails with "THREE.DataTexture is not a constructor"; its stub of three.js lacks what `look/windowTable.ts` now builds.
    - `test:expansion-inventory` (3 files): make the two tests remove their folders in `.cache`, and decide whether a gate step may pin a hash of `.cache/city-appearance/areas/da-costa-tranche-400m-v1/runs`.
    - `test:facade-extraction`: give the two cases that start the runner without `--fetch-module` a stub, and keep `openrouter-private.env` out of a test run.
  - **138 passing files are named by no npm script.** They need a script each, or a place in a neighbour's, before they can be steps.
  - **6 are red**, each marked in the list with its reason, all for their owners: the assertions in `analytics/schema`, `designUnits/draw`, `gardenRooms`, `houseSpec/beltHaarlemmer`, `nodeFrame/nodeFrame`, and `surveyedEnvelopeTransport` above.
  - **6 were not tried** (they mention a browser, the network, a server or the emulator). Each needs a decision: gate, or stay listed with the reason.
- **For David:** Spotlight indexes every worktree (`mds_stores` at 17 % CPU). Adding `~/Code/map-recall2-worktrees` to Spotlight's privacy list in System Settings stops that.

## Window set-in pass (P2; batch 1 merged 2026-12-05, 12 models; re-grid of the modern fronts merged 2026-12-06; 23 more 2026-12-22, 105 more 2026-12-25, further batches in ride order)

- **Goal:** set the existing proud "sticker" glass into a reveal on the landmark GLBs that still have it (313 of 1,133 models with 20 % or
  more on 2026-12-23) without re-laying their grids. Lane: "Set landmark windows into their walls".
  - Add the id to `SET_IN_BITS_2` (`set-in-parts.ts`) with 16 bits, or 15 or 14 where the openings gate needs it, and look at a picture: a
    front where only every other window goes in is worse than before.
  - Next: about 155 queued models (De Balie, DeLaMar, Concertgebouw first), then the 82 that PR 619 also changes, once it has landed.
  - Still skipped: surrounds on a stone layer of their own (Muiderpoort, Rembrandt House), models at their size limit (American Hotel,
    Silodam, De Piramides, Kohnstammhuis), glass in door leaves, and curtain glass over 5 m wide.
- **Re-grid leftovers (2026-12-06):**
  - hva-wibautstraat-3's lod1 doubled (9.9k triangles, above p90); give it a flat lod1 source.
  - Kit gaps: arched openings in `holeShellWalls`/hand-block-kit (wiborgeiland's warehouse arches are still slabs), glazing behind piers or louvres, and strips that step a few cm (three wiborgeiland columns stay clipped).
  - Skipped by design: valley, pulitzer-amsterdam, pakhuis-afrika, oranje-nassau-kazerne.
- **Historic or irregular fronts** (wine-guildhall, de-rede, ljg-synagoge, schreierstoren, trippenhuis, beurs-van-berlage): set-in only; do not re-grid.
- **ATD leftovers:**
  - tighten its row in `geometry-audit-baseline.json` (overhang 5 → 3, zfight 488 → 23 m²);
  - serif lettering and curved glazing are kit gaps.
- **Hash debt:** `modelSourceHashes.json` per-model hashes do not match `computeSourceHashes` on main either (630 of 630 differ), so the next full `build-manual-landmarks` rebuilds every model. Scoping the hash of a shared module to the builders that import it would limit this (see manual-source-hash.ts `sharedNames`).

## New landmarks 2026-12-06: leftovers (P2)

- **paleis-van-justitie:** the back-street brick reads lighter than the photo; there are no carved letters for the dedication; the mansard is not curved; the courtyard walls are generic.
- **IJdock:** IJdok 161/185 (45 m mixed block) and the stepped housing at IJdok 51–181 are still generic. The court's box soffit and the entrance screen are missing. ijdock-office lod1 barely simplifies (13.3k vs 14.1k); give it a flat lod1 source.
- **hotel-arena:** a sliver of the scanned ridge still shows beside the turret; the round corner tower's windows and cone are missing; the chapel windows are generic; the modern south-west wing should be light ribbed brick.
- **de-walvis:** the zinc shingle joints are missing. It declares `throughPassages` for the open undercrofts (audit see-through exemption); confirm in a ride that it reads right.
- **burgerziekenhuis:**
  - The complex's east wing (pand 0363100012233614) and pand 0363100012075598 are not modelled.
  - The voussoirs are flat; the north wing's grey courses are drawn cream.
  - audit:glb warns about blank east and south walls that are not tagged as party walls.
- **openbaar-ministerie-ijdok:** the lettering renders brownish; a white jamb shows under the soffit at the east corner; the corner voids read as recesses.
- **parnassusweg-220:** the 2025 blue boarding is not drawn; update the model when the Hartwig Museum opens.
- **strawinskypad-100:** the canopy is 1.55 m deep where the real one is ~4 m (the see-through gate limits it); the glass corners are square where the real ones are rounded.
- **oosterdokseiland-wonen:** no glass balustrades; curved corner facets have no windows; the loggia pattern is approximate.
- **republica:** the north-strip balconies fail the overhang gate; the outside stair and roof railings are missing.
- **Van Vloten, Meeuwenlaan 128:** the room behind the windows is the workshop of the garage trade (tyres, tools); the real one is a car showroom, which the room kit does not have.
- **Bos en Lommerplein shopping centre:** still missing are the stairs under the east bridge (the ground is a slope there) and the lift and small pavilion on the square; the walls round the yards are inferred.
- **Wibautstraat 80:** the unit lettered "rapidd studioo" (Eerste Oosterparkstraat 50, 152 m²) is fixed glass until someone finds out what it is; the walls behind the crown's frame on the yard side are inferred.
- **Elandsgracht 13:** the walls round the yard are plain, no street photo shows them. The hoist beams and the blue stickers on the glazed doors (Prinsengracht) are simplified or left out.
- **bos-en-lommerplein-kantoor:** the tower's metal-panel face is drawn as brick, and the low east part is not separated from the tower.
- **zaandammerplein-blok-a:**
  - The gablets over the chamfered gateway corners are missing.
  - The gateway arch springs low and is only 1 m deep.
  - The plinth bands are simplified.
- **haarlemmerhof-molenwerf:** a 9 m court wall is blank because the 3DBAG doubles it. The bays rise at full height where the real ones step back above the cornice.
- **molenwerf-2-10:**
  - The tall west front starts about 6 m further north than in the photo; the crop and the sheet camera disagree.
  - The pergola is drawn with square members, where the real one has curled tubes.
- **Block complexes in progress:**
  - Cadence (user, 2026-12-07): two new-complex rounds, then a gap-fix round on the follow-ups below and the older block entries. The first gap-fix round is round 28, after Churchill-laan and Rooseveltlaan (round 27).
  - Peters 10203 follow-ups: the Hestiastraat side is partly the generic grid.
  - Leliman Koekoeksplein 14247: w06/w08 window positions not re-measured (2025 panoramas show scaffolding).
  - Next gap-fix round: round 31, after two new-complex rounds (29, 30).
  - **Monument ensembles programme (user 2026-12-09):** work down the uncovered monument ensembles inside the A10 (not Noord) by ride exposure. Baseline: 12,420 monument pands (6,701 rijks, 5,719 gemeentelijk), 15.9 % in a bespoke model; ~940 uncovered clusters of 3+ adjacent monument pands, top 50 = 36 % of their exposure (ranking: _integrator-tools/monuments/rank.ts). Lanes finish about 6–12 pands each: brief ensembles of that size, not 40-pand clusters. Bar: fronts from rectified panoramas per front, register text per house, `houseShells` roofs, in-game frame reviewed before merge. Round 1: Kloveniersburgwal 39–55 (10 pands) and Herengracht 174–184 / Keizersgracht 181–183 / Raadhuisstraat 38–50 (11 pands) and Prins Hendrikkade 162–175 (12 pands) and Brouwersgracht 158–160 / Korte Prinsengracht 97–101 (6 pands) Brouwersgracht 122–134 (7 pands), the old Centrum lane's five ensembles (redrawn; the canal-ring boundary is lifted) and Prins Hendrikkade 159–161 / 176 / Rapenburg 41/51 (6 pands) Singel 184–208 and Oudezijds Achterburgwal 133–149 merged; OZA 151–155 + the Oude Hoogstraat south side merged; Driekoningenstraat 1–17 with Singel 210–214 merged. Next by exposure: Brouwersgracht / Korte Prinsengracht, Driekoningenstraat, Walenpleintje.
  - **Monument round 47 follow-ups (2026-12-12):** Zeeburgerdijk 59–109, Wittenburgergracht 5–71 and Prins Hendrikkade 96–107 merged (HISTORY round 47).
    - **Geldersekade / Prins Hendrikkade ensemble 7, rows 4 and 5:** Binnen Bantammerstraat 3–27, and the Waalsteeg with Geldersekade 75–83. Rows 1–3 (Prins Hendrikkade 96–107, Geldersekade 3–55, Kromme Waal 9–38) merged (HISTORY rounds 47 and 48).
    - **Bergstraat 5 and 11, waiting on David:** no panorama stands within 30 m, so the fronts need an archive photo. The Beeldbank archive search needs the Memorix apiKey from the Beeldbank viewer page; asked of David.
    - **`wallPlanes` audit fix:** `clusterWalls` compares each triangle's own plane offset, so at 16-bit positions a narrow pier's normal error times its distance from the origin puts its plane 0.2–0.9 m off (traced on Zeeburgerdijk panden 14 and 5; three parts allow-listed). The fix (distance to the group plane) fails 137 models and the baseline under the old rule is unknown: run the full landmark audit before and after, then drop the Zeeburgerdijk allow-list entries. Evidence: `artifacts/mon-zbd/audit-after` in the mon-zeeburgerdijk worktree.
  - **Monument round 2 follow-ups (2026-12-11):** westermarkt-1-17 kit gaps: erkers drawn flat (slightly curved), WM1 pui tiles and fascia lettering, capital flutes/studs on 11-15, WM17 frieze inscription, neck-gable window drawn as frame + pane, no neck-on-a-corner part, dormers held in the facade plane by the openings gate. Next fronts: Keizersgracht 202–206 (between KG200 and keizersgracht-208-216), Keizersgracht 218 (1853 pastorie) and 220 (Molkenboer church). Binnenkant (lane "Build the next monument rows", December 2026; PH 120–141 and Binnenkant 18–42 built): PH 153–156, Kalkmarkt, Binnenkant 43–50, Oude Waal 2–43, Rapenburg 1–39 and Brouwersgracht 82–120 done as well; left: Schippersstraat, Buiten Bantammerstraat. The five shop streets of the same lane (Haarlemmerstraat, Haarlemmerdijk, Damstraat, Oude Doelenstraat, Nieuwe Hoogstraat) are done; open there: look in the game beside herengracht-174-184, prins-hendrikkade-162-170, prinsengracht-318-332, gulden-nigellestraat and sportstraat-gratama-noord for a hole (BAG split a building the tiles still hold as one, HISTORY 2026-12-23); go through `check:row-steps` and `check:blank-walls` for these models photo by photo (real steps and party walls against faults). Vijzelgracht (1–63, 2–26), Kloveniersburgwal 77–103, Kattenburgergracht 3–17 and Nieuwe Herengracht 14–20 done too; Nieuwe Spiegelstraat (both sides) too; next Raadhuisstraat 8–20, Nieuwendammerdijk, the rest of the Kloveniersburgwal, Oudeschans. Kit gaps: figure reliefs, tile pictures and rooftop signs are left out; rear walls are inferred.
  - old-lane ensembles (brouwersgracht-48-56, keizersgracht-208-216 / -557-565, oudezijds-achterburgwal-74-82, singel-20-34): the Oudezijds Stoofsteeg returns of 74/76 carry an inferred storey grid (no panorama in the alley; may want plain); back and court walls inferred; Brouwersgracht side streets from oblique views; Binnen Wieringerstraat 25 and Binnen Vissersstraat 26 left on the tiles; 56's front is 1 m narrower in the photo than its BAG lot. Kit: openings only rectangular (no oeils-de-boeuf, arched souterrains); no openings on a front above the eaves (gable-foot windows go on the gable solid); the neck-gable claw is one concave curve (no scrolls, no bell swell); review sheets sit the model ~1–1.5 m low against the photo (camera height in the sheet tool, not geometry).
  - prins-hendrikkade-176 / -159-161, rapenburg-41-51: windkast hoods and the gateway pediment relief simplified; 159's frieze relief and 161's rustication not drawn; 51's portiek round-headed in the photo but segmental in the kit; tableau lettering and the brick fields in 51's arches not drawn; 41's side walls above its neighbours assumed slate-blue; 176's NW and SE walls plain.
  - singel-184-208: the bank 194–198's mansard has two dormers where the photo has a long row; 186's crest and gable-stone picture simplified; awning lettering not drawn; dormers on an oblique side wall clash with an `across` roof (184 uses a street-line mansard).
  - oudezijds-achterburgwal-133-149: neck-gable scrolls and vases approximate (no scroll component); 149A's pediment swags and figure blocked out; 145's iron crest ornament and shop lettering not drawn; the south sheet registers ~1 m off (pano pose); rear and party walls inferred.
  - oudezijds-achterburgwal-151-155: no kit stepped gable with window holes (builder-local `stepGable`; promote for other Centrum lanes); oculi cut as segment-headed rectangles (no elliptical opening); lion, cartouche and keystone reliefs, OH 2's inscription and year anchors not drawn. Left for a later lane: Oude Hoogstraat 3 and 11 (north side, next to 149A), Walenpleintje 157 (court front, no panorama; needs a Beeldbank photo), Bethaniënstraat 2.
  - **Rows still faking their gables with the plain `neckGable`** (22 Dec: the real parts are in `scripts/landmarks/canal-gables.ts`, four rows use them;
    `front-pair.ts` lays the photo beside the model to read them off). In order of gables: brouwersgracht-48-56 (6), oudezijds-achterburgwal-74-82,
    oudezijds-voorburgwal-92-160, groenburgwal-45-73 (4 each), keizersgracht-557-565, kloveniersburgwal-39-45, nieuwezijds-voorburgwal-159-177 (3 each),
    then the pairs and singles (`grep -l "neckGable(" scripts/landmarks/*-builder.ts`). Hips: herengracht-174-184, raadhuisstraat-38-50, Singel 210.
  - driekoningenstraat-1-17: DK 15 and Singel 210 still wait for the bell gable and the hip the kit now has (`canal-gables.ts`, `HouseShell.hip`); no erker component (Herengracht 201's erker is slabs); rustica joints only as colour bands (raised strips z-fight); `stripDormer` faces from a front's `extra` are emitted after buildHandBlock flushes, so builders re-flush (the kit should); DK 7 crest and Singel 212 door carvings not drawn; the Driekoningenstraat front has no aerial in-game frame (narrow street), its likeness rests on the panorama sheets. Left in the cluster: Herengracht 203, 209, 211; Raadhuisstraat 12–18; Singel 238.
  - brouwersgracht-122-134: carving (shell, garlands, frieze, vase) as plain white solids; stoop railings, lamps and lettering not drawn. Kit: `neckGable` claws meeting the neck face to face give coplanar overlap when narrow (126 drawn as builder solids); openings that start exactly at y = 0 are silently dropped (lift to 0.05); no raised-middle-cornice-with-vase component; the canal-boat `--eye` differs per recording (-0.85 for Herengracht's 2021 run, 2.0 for 2023's 002951).
  - brouwersgracht-158-160 / korte-prinsengracht-97-101: no bell-gable component (bell gables drawn with `neckGable` and a segment crown); no cross-gable for the corner's side or hip behind a front gable; the corner ornament's leaf carving and the fanlight ironwork not cut; faded painted lettering skipped. Left in the cluster (38 pands, register texts in _integrator-tools/monuments/kp-register.txt): Binnen Brouwersstraat 42 (Brouwersgracht 82–120 done, December 2026), Haarlemmerstraat odd 99–119 and 131–139, Komter's 1954 block KP 33–93 / Haarlemmerstraat 141–179, Haarlemmerstraat 132/138–140/150, KP 5–23, Haarlemmer Houttuinen 63–199.
  - prins-hendrikkade-162-175: the ship group on 171, 167's neck-gable carving and 166's crest scrollwork as blocks; 172's baluster stoop railing; gable lights above the eaves are proud slabs (cannot be cut into a `houseShells` gable); side, party and courtyard walls inferred (no panorama); a segmental head on a door with a transom bar floats in the openings gate (167 uses a stone ring instead).
  - herengracht-174-184 / keizersgracht-181-183 / raadhuisstraat-38-50: `houseShells` cannot hip, tower or cross-gable (H184 keeps 3DBAG's roof; 38–40's east end gables where the photo hips); H184's Herengracht face behind a tree (bays approximate); H176's dormer balustrade and K181's fanlight ring unconfirmed. Kit bugs to fix with a rebuild of the users: `segmentalArc` flips when the rise is exactly half the width (−0 from atan2); `houseShells` rounds corners to 3 decimals and the 1e-4 m front clip can then nick a front. The openings gate treats `white` walls as openings (painted fronts need another slot).
  - kloveniersburgwal-39-55: Onkelboerensteeg sides of K45/K47 and K55's Zandstraat side inferred (no usable panorama); K41/K43/K51 saddles parallel to the street (3DBAG ridges run back; needs a neck-gable-aware roof); K39's hipped mansard drawn as a vertical slate band on the Nieuwe Hoogstraat; K53 oculus reliefs, K49 crest and neck-gable carving as outlines. Left on the tiles from the cluster: Zanddwarsstraat 6B/6C/10/12, Zandstraat 11/15, Nieuwe Hoogstraat 8 (1895 shopfront). review-sheet.ts wants an option for panoramas >35 m away (canal fronts are seen from across 40 m of water).
  - **Antigravity Centrum waves retired (2026-12-17):** the wave branches are not merged; their pand groupings are in `artifacts/ensembles/antigravity-centrum-groupings.json` (346 ensembles; HISTORY 2026-12-17). Uncovered top-50 clusters with groupings that fit a lane: #13 Leidsegracht / Keizersgracht 439, #16 Nieuwe Spiegelstraat 55, #17 Keizersgracht 503, #20 Keizersgracht 584, #28 Eerste Weteringdwarsstraat, #38 Groenburgwal, #47 Beulingstraat. Deleting the six remote branches waits on David.
  - **Centrum ensembles re-reviewed (user 2026-12-09):** all 11 held ensembles redrawn from rectified panoramas and back in the game (one roof per house via `houseShells`, with `across` for ridges running back). Still not to be merged until reviewed the same way: the 5 on lane/centrum-ensembles-20261208 (cb1288c84d): brouwersgracht-48-56, keizersgracht-208-216, keizersgracht-557-565, oudezijds-achterburgwal-74-82, singel-20-34. Left on the re-reviewed ones: herengracht-411-435's Leidsegracht side and rear inferred (only close-up crops); spiegelgracht shop lettering and the bay railing (solid parapet); groenburgwal #49 gevelsteen relief, #51 claw carving, stoop steps; OZV H1 neck crown above the crop, H4/H5 gable lights not set in; NH 181-235 neck-gable carving outlines only; geldersekade the corner star ornament, the Pancakes terrace, stickered gable lights, the cornice house's front hip as a parallel saddle; NZV neck-gable houses roofed parallel to the street (3DBAG and the orthophoto show ridges running back; needs a neck-gable-aware roof), lions as plain claws, attic reliefs reduced, inscription unlettered, north-lane and Spuistraat walls unverified. nieuwe-herengracht-93-143 rebuilds differently from its committed GLB with the current kit (drift seen by the ens-b lane): check after the next full build.
  - Rounds since 2026-12-08 stay on integrate/20261206 for the periodic integration to main (another session integrates). Rounds 33 (Roodenburgh, Zaanhof), 34 (gap fixes) and 35 (Van der Mey, Gratama) done; 36 (Staal-Kropholler Orteliusstraat, Kramer Gibraltarstraat) done and integrated to main; next the storefronts lane onto main (user 2026-12-09), round 37 (gap fixes) done; rounds 38 (Roodenburgh Vespuccistraat), 39 (Loogman Amstelkade, Eldering Da Costaplein) 40 (Lammers Amsteldijk, Van Looy Frederik Hendrikbuurt; on main at 91348181c1) and 41 (Roodenburgh Surinameplein, De Jong De Lairessestraat) done; the Centrum ensemble re-review running; no Noord complexes (user 2026-12-09); next integration carries them. The periodic integration must run a full build-manual-landmarks (source hashes are stale after round 34's kit change).
  - roodenburgh-surinameplein/-surinamestraat: pavement arches as 1.2 m recesses, not a passage; knee stacks without corbelling; corner bays wrap two floors in the photo (one-floor oriel); the Surinamestraat top-floor setback drawn flush; shop signs; court sides inferred.
  - dejong-lairessestraat-*: curved stair flights and curled railings (straight), quatrefoil fretwork (brick lozenge), brick fans over the tower pilasters, round piers flat, diamond transoms plain; tower roofs are 3DBAG's mansard; the west tower's inner-end oriel may be missing (crop limit); the plinth is broken at each opening (kit drops openings crossing a wall band).
  - lammers-amsteldijk-*: the bay module's wavy parapet (drawn straight), the shield lights' pointed foot, wall lamps, the red corner pands' rounded corner and curved parapets (3DBAG facets), Amstelkade 1's stepped stair front (plain grid), garden side inferred.
  - looy-*: yellow quoins at the jambs, Van Reigersbergenstraat 65's stepped curved neck gable (3DBAG pointed gable with a yellow panel; its centre light and door missing), the society lettering on the gateway cartouche, green bell panels, the gate passage as a 0.6 m recess, kade shopfronts as windows, thin 3DBAG return fins above the roofline, court walls inferred.
  - loogman-*: the canted corner bays run full height (photo: from the first floor over a flush ground storey); soffits read dark under top light; shop lettering; the Slingerbeekstraat bay aprons plain boxes; court walls inferred.
  - eldering-*: quoins, the ornate dormer pediments and round lights, corbels, stoops, ornate railings (plain bars), arch rings; the NE corner's oriel glazing bars and its salmon/cream tints (read a step under sunlit); brick tints from shaded crops; NE back wall inferred.
  - roodenburgh-vespuccistraat-*: the stair towers' rounded top corners; the north end's canted corner (3DBAG facets); the ladder strips' stepped profile (one column of courses); one portiek moved 1.4 m and the porch-block arch 1.7 m wide (2.1 m in the photo) to stay off seams; garden side inferred.
  - staalk-orteliusstraat-*: the railing beside the west head's oriel; roof-light flues upright (lean out in the photo); no. 205's recessed loggia column; court sides inferred. Kit: an opening that crosses a band edge silently disappears in hand-block-kit (kept inside bands).
  - kramer-*: dentil course drawn flat, soldier lintels not drawn, balcony slabs square under the rounded railings (a rounded slab fails the openings gate on livornostraat-west), flat-topped dormers (gablets in the photo), portiek doors as one glazed frame; hip/valley creases on the long roofs where the roof-plan height classes meet (needs a roof-plan rework, not a BAG jog fix) and at the Livornostraat 22 / Solebaystraat 77 cross wing; Solebaystraat north has more shopfronts than drawn.
  - vdmey-hoofdweg-*: brick courses don't step round the lowered stair-bay windows; lozenge attic glazing drawn plain; north-end parapet height from 3DBAG (the crop reads lower); garden sides inferred.
  - gratama-*: mozartkade w04-17 one ground window beside the garage row left out (openings gate 'outside', cause not found); dormer panels, chimneys (3DBAG spikes on the ridges), attic-light glazing bars; two Mozartkade wall pieces plain (PLAIN_AT).
  - roodenburgh-legmeerstraat-*: the canted portiek jambs; the set-back attic loggia (no photo evidence found yet) under the corner wings' eaves; the mansard foot is painted on 3DBAG's vertical wall, not sloped; brick a shade light in game; court sides inferred.
  - kuipers-zaanhof-*: the Spaarndammerdijk gate arch stays 5.0 m (its 3DBAG gate wall is 5.46 m); the house gable lights need a kit cut inside gable triangles; two court window columns on zuid held (3DBAG wall on two planes a few cm apart); the dormer over the Oostzaanstraat head held (hip behind); court sides inferred.
  - merkelbach-*: court fronts inferred (no photo), grilles flat slabs, glazed stair walls without mullion depth.
  - epen-havikslaan/-zwaluwstraat: the round-arched Leeuwerikstraat gateway (hidden by a bush in every 2025 crop); door lozenge lights and hinges; the court-side white overhang, back-houses and balconies; the yellow shop sign; chimneys brown in the photos though the register says ochre.
  - Facade-tile radius: watch `check:canal (rest)` for facadeTiles.test.ts after round 31's `finishTiles` change; a recurrence means the V8 box-sharing guess is wrong (the message now prints every radius).
  - nieuwen-amstel-*: oost w05-8 double dormer 1.4 m against 1.8 m (wider pierces the 3DBAG hip) and Churchill-laan 99 (b03) not drawn: both need a hand hip roof.
  - baanders-roosevelt-maasstraat: the Maas dormers' grey-blue cheek panel (#728b9a) is drawn white (a coloured cheek leaves the white front without a host wall for the openings gate; stripDormer needs a cheek that counts as a host); the court annex is filled to 15.6 m behind the lower Maas roofs.
  - effen-2-12-r1: No. 8's dormers ~0.7 m too high under the type's 1.9 m mansard (photo: shallow slope); needs a per-house dormer-height override on bellamy-1915-green-tile and its roof-golden entry.
  - peters-hesperiden: the other portiek's recess and canted corner (round 34 did the Hesperiden one), and the lower canted-light details.
  - epen-roelof-hartstraat: the two oriels "towards the corner" are still not located (tree or scaffolding in every crop); a bowed bay at the west end beside the older house (w02-13, x ≈ −12.8 to −10.0) is drawn flat. epen-hobbemakade's new cheek lights are not checked against a photo.
  - kuipers-vlietstraat: no photo of a Veerstraat corner oriel; the bell gables read close to stepped at gallery size.
  - hoofdweg-kramer: the round parapets on the corner top storeys need a cut in the 3DBAG shell corner. harmoniehof-staal: the second tower door (pand 112467) is held: the tower axis sits on the 285/281 piece seam and the openings gate rejects a door cut across it (no doubled wall; parked attempt hf-across.wip.ts in the gap-fronts3 lane); the drawn door is ~0.7 m left of the photo's. versteeg-*-noord: the court stair shafts need a court-side photo (pano 00186 shows brick).
  - staal-* follow-ups: rounded corner dormer drawn square; curved corner walls are 3DBAG facets; weatherboard laps.
  - berlage-* follow-ups: top-light panes; toothed eaves course; arched top lights in the hoods; shop awnings; the Sperwerlaan canted shop entrance.
  - versteeg-* follow-ups: the pavilion's striped awning.
  - dunnebier-* follow-ups: eaves stepping round each chimney; gate scrollwork; three-pane top lights; court balconies; court elevations inferred.
  - nieuwen-amstel-* follow-ups: small panes and top lights; six dormers that would pierce 3DBAG's hipped corners; the Waalstraat café awning; mansard storeys as proud panels.
  - baanders-roosevelt-* follow-ups: the tower's half-round balcony and arched door; the Maasstraat-side oriels; café lettering.
  - Next, by ranked list (unmodelled, checked 2026-12-08): large: Boeyinga Vogeldorp 14000 (266 pands), Kramer Haarlemmerweg 14861/14862.
  - More come from the ranked ordekaart list.
- **hoofdweg-kramer:** the shop lettering is missing.
- **hoofdweg-wijdeveld:** better in-game frames of the no. 397 bay and the row ends are still owed (round 31 drew them; its poses missed).
- **harmoniehof:**
  - On Staal the windows have no transoms (budget).
  - The back gardens are inferred.
- **van-hallstraat:**
  - The diaper pattern on the stair gables is missing.
  - The E/W middles and three of the corners use the generic grid.
- **gulden-nigelle-*:** Fresia S dormers are still sparse where the 3DBAG slopes fail the bury test. The court side reads as three storeys under 3DBAG's flush rear dormers.
- **gulden-aurikel-*:** the rear dormers are 3DBAG's flush storey. The module phase is guessed (on Nigellestraat the door order is shifted).
- **hamers-*:** the eave pantile band is drawn flat, the end-link terrace railings are not drawn, and the Granaatstraat recess terrace is flush.
- **walenkamp-*:** attic dormers on the Bontekoestraat and Nova Zemblastraat, the corner erker wrap and the Bontekoe plaque are not drawn.
- **lippits-*:** the oriels and hex lights sit about 1.2 m nearer each portiek's centre than in the photos (shared portiek model). The corner gable fronts split one wide window into two, JI 9 is about 1.4 m taller in the photo, and the Pienemanstraat gable fronts with pointed attic windows are drawn as hips.
- **epen-1926:** on the Bernard Kochstraat side of 0157, the photo has a door and one window where the model has two windows. The Willaertstraat court gate is not drawn.
- **epen-bertelman*:** doors follow pand seams, but some photo fronts recess them beside canopies. The chimneys sit at pand centroids.
- **kuipers-*:**
  - Talmastraat: from above, the slate mansard band reads as a plain slab along most of the front, with attic lights only at the far end. The mansard slope itself is not drawn (3DBAG gives a vertical wall).
  - Lutmastraat has five openings left out at a 10 cm run seam (`GATE_HOLDOUTS`).
- **epen-roelof-hartstraat / -hobbemakade / -gerard-terborgstraat:**
  - Pier corbelling is drawn square, not at 45°, and the outside stairs are one sloped prism.
  - The NE tower is the 3DBAG mass only: no veranda or octagonal roof.
- **Block lod2 bytes:** at 600 triangles the 80 block lod2s still total 1.33 MB (p50 15 KB). Measure what makes up the rest (primitives/materials) before cutting the cap again.
- **noorlander-*:**
  - Upper sashes are drawn with one bar instead of small panes.
  - No window guards, header arches or anchor rods.
  - The kade corner follows 3DBAG's chamfer, not the rounded corner.
  - Gable windows stand 4–10 cm proud.
- **walenkamp-meeuwenlaan/-mezenstraat/-ganzenweg:**
  - The ground window under the bend pair's second oriel (the 3DBAG facet stands 0.39 m proud).
  - Door panels, top lights and small sash panes are not drawn.
- **vorkink-*:**
  - Storage doors and the gateway are drawn square, not round-headed.
  - Railings are solid panels, not open bars.
  - Galleries project instead of sitting recessed under the eaves.
  - One unphotographed 13.6 m diagonal wall at the oost head is plain.
- **Landmark lod2 budget:** 13.86 of 14 KB average after round 25. Decide between fewer far material slots and smooth far normals before the cap blocks a round.
- **check:glb-openings:** lanes report 28 stale allow-list entries (oba-oosterdok, delamar, scheepvaarthuis…). Lower them with `--write` in an integration round.
- **gulden-*:** a row of white trim floats along the court-side mansard of gulden-helst (dormer or gutter not seated). The oriels stand down to the ground as 3DBAG shells, and the portiek reveals are square where the register says canted.
- **diamantbuurt:** the roofs have no dormers, and the corner pavilions sit on the common roof line.
- **stuyt-*:** two plain walls (PLAIN_HOLDOUTS); the zigzag header band is flat; the doors on zuid's narrow risalits are missing.
- **Openings gate:** `clusterWalls` seeds a plane from its first triangle without a distance check, so a tilted 3DBAG stub splits a wall (Stuyt, 2026-12-07).
- **Explorer index:** 362 of 384 KB after shortening ordinary names (2026-12-06). The next ~100 models fill it, so drop `glbUrl`/`lodUrl` when they are `models/<id>.glb` before that.
- **zaandammerplein-blok-c:** the dike wing stands on a grey base, where the real one sits on the dike; the canted bays' cheeks are brick where the real ones are glazed.
- **ijdock-wonen:**
  - The balcony boxes are closed, with no perforation.
  - The doors behind the boxes are not cut.
  - The window layout per column is seeded, not read from the photo.
- **volewijkshof:**
  - The curved shop front is drawn as straight chords.
  - The low NW wing with the roof car park is a separate shell and isn't modelled.
  - The plaza ground meets its plinth in a wavy line.
- **Bos en Lommerplein 281–307** (41 m offices, ride-visibility rank 56) is still unidentified; a brief and inventory were left untracked in the big-zuid-west lane worktree.
- **Upright sign of Arti et Amicitiae:** `verticalLettering` still draws dots; use `uprightLetters` (upright-letters.ts).
- **krasnapolsky:** switched on (2026-12-22, HISTORY); it shows once the world cells at 52.3727,4.8947 are compiled. Still plain shell: the Sint Jansstraat alley, the Pijlsteeg, the courtyards, 34 m of painted 19th-century Damstraat fronts and the buff-brick corner on the Oudezijds Voorburgwal.
- **sint-jacob-plantage:** the corner balconies are drawn straight; there are no mansard dormers or roof terraces.
- **stadhouderskade-105-114:**
  - No lettering (uns, Albert Heijn, Blokker).
  - The office-storey windows are narrower than in the photo, because the 3DBAG joints split them.
- **leonardo-rembrandtpark** sits near the budget (36.6k triangles, 452 KB); the logo is red panels, not the real Leonardo mark.

## Glass leftovers (P2, after city glass 2026-12-02)

- Still dark: crown attic glass `#35464f` (baked, needs a recompile), garden rooms, kit glass `#2a3a42` (fold into Round A), stock GLB slot glass and the builders' hard-coded glass.
- Game walls read lighter than their photos city-wide (L 0.56–0.65 against 0.39–0.43 on ten sampled fronts). This is a deliberate brighter palette, but worth a look with David.
- `contemporaryFamilyOn.test.ts` fails 1 of 8 ("restrained shop kinds sharing a cell paint the same pixels"), also on base 3ccdfb7013. It is not in the check:canal gate.

## Flaky tests (P2)

- **Held-camera specs do not pin the detailed tier** (found 2026-12-12 on `baked-fabric`, HISTORY "baked-fabric pin
  parks the detailed tier").
  - A spec that calls `openRoute`, stubs `vectorMap.sync` and jumps the camera leaves the `near:`/`extras:` block
    wherever the last live sync or a late pending aim put it. Under load that can be inside the frame in one of two
    compared frames; it cost round 48 a gate failure with nothing wrong in the render.
  - `baked-fabric` now parks the block (0d59170086). Not audited: the other specs that compare two held frames
    (the P2 item "Held-camera specs on `settleWorld`" lists 45 that hold the camera). A shared helper in
    `tests/e2e/helpers.ts` (hold, clear the pending aim, park or centre the block) would close it for all of them.
  - Also unexplained: why the last synced subject before the hold was over a kilometre from the route start in two
    of the five idle frames where it was logged ([4.9155, 52.3715], [4.8834, 52.3744]; the other three were the route
    start, [4.886507, 52.360116]).

- **`facadeTiles.test.ts`**, "facade tiles planned in the worker … equal the main-thread cut (real Jordaan chunks)".
  - It failed once on CI for a4cbed7d14 (Node 24): tile 0 radius 463.66 against 503.99 on 8413/5384/3195/2.
  - It passed on the rerun and on the next push, and passes locally on Node 26.
  - A 40 m radius gap is real nondeterminism, not rounding. Suspect order-dependent planning (a sort or Map iteration) in `ownGround/cellTiles.ts` planTiles vs splitIntoTiles.

## Loading the first street (P1, 2026-12-22) — HISTORY "The first street, sooner"
- **Time it on a real desktop and phone.** All numbers so far come from a 4-core cloud machine. Lab: `scripts/perf/load-lab/README.md`.
- **Early loading on desktop is off** (`earlyLoad.ts`): with the patch round the rider (HISTORY "The street under the rider first") it is not needed for the ground,
  which is there before the ride starts either way, and the ride starts 1 to 2 s later with it on the cloud machine. Time `?earlyLoad=1` against `0` on a real desktop
  (`scripts/perf/load-lab` with `--gpu`) before turning it on. Desktop runs need `--qs tier=high`: without a graphics card the page picks the phone's ground and one worker.
- **Ready-painted facade pictures:** `?lookAtlas=extract` (with `signFlush=0`) makes a phone's houses drawable about 7 s sooner in the cloud, for 3 MB more download. Needs
  a rule that rebuilds the file whenever the painter changes, and flush signs in the file.
- **A phone builds a shop's room and its house in separate jobs**, and the far shells of the neighbouring map squares only at about 30 s; the compiled city covers for them.
- **Asking for the world shells earlier gains nothing** (measured 2026-12-22, desktop size, 50 Mbps): all six at the Dam are drawn 4 s before the ride starts.
- **Long steps left on a one-minute ride in the cloud:** taking in new houses (`features-set`, 15 ms typical, 60 to 200 at worst), `label-place` 20 to 58, reading a ground cell's OSM file
  up to 67. The first two already work in slices of a few ms, so part of this is the four busy cores: rank them on a real machine before changing more.
- **One ground cell still costs 13 to 20 s of CPU in the cloud:** garbage collection, seamTears.ts, greenBeds.ts and surveyMarkings.ts lead the profile.

## Engine round 2026-11-27 (P1) — HISTORY round 20261127b; waiting on David's ride
- **David's ride on a quiet machine:** own engine only, 60 fps cap, the landmark dissolve and churn changes. Pause the lanes first. Judge fan, smoothness and pop-in; every change has its `?x=0` off-switch.
- **Questions for David:** the stale flags were retired in round 20261127c. The three retail opt-ins were settled by blind test and deleted (HISTORY 20261127c). The 60 fps cap stays default until his ride. The landmark cool-down stays at 30 s; the byte budget (round 20261128a) took re-arrivals to 0. audit:glb stays out of check:canal (decided 2026-11-29: a full run is 53 min, 453 pass / 162 fail of 615); its 162 failures are a content backlog, not a gate.
- **Distant landmarks at lod1:** `?landmarkFarLod=<m>` is merged off. The frames (2026-11-27) showed a visible loss on De Bijenkorf, Hotel de l'Europe and the Stopera at 300 m, for 4–12 % fewer triangles. David has not ruled. Better lod1s for the large-facade landmarks are needed before any default.
- **Next triangle work:** hidden cell buildings were skipped in round 20261127d, but the GPU saving was only 3–4 %. Before any further cut, cost the remaining ~2.2 M triangles a frame in GPU ms per layer. Batch the hide-only index uploads (about 5 MB/s while riding). swap-zfight now gates at a 150 px ceiling (main 77–98 px; the round-1 bug was 292).
- **Flag leftovers:** a few repeats of the Dam aerial before/after pair, to settle the one hazy frame. Dead code after the retirement: groundShare ShareHost/shareClient, the worker's 'order' handler, pendingWalls.ts, and the unused SPEC_WALL_LIFT fields.
- **iPhone crash (P0):** proven on 25 Dec by the iPhone's own log: iOS closes the page process at 2 GB, and even with every optional part off a ride dies after 14 to 25 s. Aim well under 2 GB. Done: the overview and leftovers, tables as data, idle workers drop their raw data, distant offices with half-size images, the page drops the streets it planned decks from, smaller overview lines (HISTORY, 26 Dec); painted signs and spare radar sheets (HISTORY, 28 Dec); 2D HUD capped at 2× DPR, post-upload CPU geometry freed for street chunks, trees, icons, procedural types and shared models (100.9 to 34.0 MB), flat typed-array clearances, arrival and label slicing, and 62 crash-free rides on David's iPhone 16 Pro including two 5-minute soaks (HISTORY, 29 Dec). Next if headroom tightens again: lists of small objects (road snap segments 27 MB, ferry track 33), regional road-network loading (about 48 MB), off-screen house/boat shapes (~25 MB), and worker peaks.
- **Desktop power left (`docs/perf/desktop-power-20261127.md`):** allocation 33–50 MB/s → under 20 (three's uniform uploads, spread game-frame calls); wrapper objects force world-matrix updates through whole subtrees every frame (~0.4 ms); `onViewChange` costs 15–19 ms/s, throttle to ~10 Hz; the GPU is geometry-bound at dpr 2; a landmark budget of 96 needs a quiet-GPU memory reading; a 10-minute post-GC heap series.
- **Perf end-game: PARKED 2026-11-29 (David's plan, executor session "Ring faces and smooth ride").** Lanes 3–5, triangle counts and governor work are stopped. Smoothness belongs to the executor; no perf lane starts without a cause ranked by its in-game hitch recorder. Earlier notes: **Perf end-game (`docs/handoffs/perf-endgame-plan-20261128.md`):** David's rulings 2026-11-28: the engine may lower distant detail by itself; hard ceilings that fail merges (only David raises one); battery behaves as mains. Lane 1 merged (round 20261129b: fixed ceilings at 13 poses, desktop gates, iPhone reports until repeatable); lanes 2–5 next. Bench: `PORT=<dev port> CANAL_PW_TIMING=1 /tmp/canal-pw.sh npx tsx scripts/perf/bench.mjs --label mains-quiet` (then `battery-quiet`). Benches need two quiet 20-minute windows (mains, battery) and one real-iPhone run. A quiet Mac draws ~6 ms of GPU a frame; the 11-28 choppiness was another Metal job sharing the GPU (`docs/perf/desktop-gpu-20261128.md`).
- **Perf rulings (#404, 2026-11-29):** lanes 2–3 aim at the weighted budget (far layers ×0.2), not 2.4 M raw. Detail drops only through the governor on devices that miss frames, and today's ceilings stay as the no-growth gate. Aerial desktop GPU limit is 800 MB (was 700). Lane 2 (r24-e) is merged: weighted census, four detail notches and the governor, on by default (`?frameBudget=0`). Lane r24-d is merged: all 13 desktop views are under their ceilings on the Mac. Open: lane 3 (count gates per notch); the quiet bench windows on mains and battery; a real iPhone ride; the "always" far-levels step, held after it failed the blind test (Westerkerk nave see-through); sustained outside GPU load (ollama) can hold the governor at its floor, a pixel ratio of 0.75 and notch 4.
- **Frame counts CI (r25-b):** the desktop gate is green on CI (run 46259405131) and still blocking. Thin margins remain: s3-slab-user finished at 2098 s of its 2520 s timeout; aerial-nieuwmarkt reads 510.9 MB on CI against 500.0 on the Mac (ceiling 534). The iPhone profile stays report-only; its aerial-marineterrein reads 0.359 M against 0.331 M, not examined.
- **Player-note leftovers (round 20261129b):** Olympic Stadium relief (7957fe83; its GLB is 480 of 500 KB, so relief needs trimming elsewhere first). Building sunk below the IJtunnel pier deck (25dbf6cc). Lyceum sill lines (57d63baa; a brick read lost its blind to today's grey). Cobra Café pavilion walls draw house cells (db44c078). Souvenir kiosk band over its letters (78e22104, render side). Schiphol terminal facades (ef65d82f, a large-building kit pass). Kit leftovers: flower boxes over glass, the stated-stoop door reads as a black opening, anchor stubs between windows. Retail next: a salon with a light/cream frame (fourth try; dark glass lost 0–4), widen the board read (red chroma gate ~0.05, a third panorama for single reads, the rest of the city), per-pand frame/pui colour, the H&B mark (needs a chain-logo page), glass generally too light.
- **CI allocation test:** the `contactsInto` allocation guard (roadSurfaceScratch.test.ts) needs V8's `total_allocated_bytes`, which CI's Node 24 lacks. It returned NaN and failed main's Canal CI from 9d1e8c28a4 to 33999be021, and it now skips there. Give it a Node 24 measurement (for example `--expose-gc` plus `used_heap_size`) or move CI to Node 26.
- **Render-note leftovers (r23-a):** the till screen (5 mm off its box) and other parallel faces under 2 mm on shopfronts (wall window cells vs boards, the Etos glass layer, boards vs letters). The bigger lever is the aerial near plane (`distance / 50`), engine-wide and unmeasured.
- **Building-note leftovers (r23-b):** one-storey shopfronts of 3+ bays keep a house door bay city-wide (try `layout.storeys === 0` → no door, with a sweep and a blind). Overhanging roof plates for pavilions and shops are missing. Glass draws opaque. The retail templates need a `word: 'name'` option (Museumshop). The Rijksmuseum's fourth passage arch and its remaining audit holes are open.
- **Ordinary models whose doors and windows do not match the photo:** the triage of 2026-12-22 names 58 with a missing door. Thirteen are replaced (Kloveniersburgwal 105-115, 17 and 21, Nieuwmarkt 14, Herengracht 245A and 149, Keizersgracht 248K, Spuistraat 242-250, Louise Wentstraat 230, Van Beuningenstraat 48); most of the others are no longer in the game or lie under a newer model, so look first. The Zeemanlaboratorium was looked at and left as it is. Left to draw: the painted scene on the west end wall of Van Beuningenstraat 48.
- **Landmark leftovers (r22):** Eden Hotel kit gaps (segmental or pointed arches, flush quoins, a curved copper oriel cap, multi-pane glazing). Reguliersdwarsstraat 108–114 (pand 185850) was not started; its brief is parked in the r22-c worktree under `artifacts/r22c/held-reguliersdwarsstraat-108/`. Still missing: a taller Ooievaar spire, a deliberate mass for the lodge's hall roof (kit gap: a large rear hall roof behind a front gable), compare:facades elevations for the four new fronts, and the source archive for r22-c. The rider's heading snaps to the road, so What's New shots cannot face a front across a street.
- **Landmark leftovers (r22):** Eden Hotel: the Amstelstraat wing is rebuilt (2026-12-25); the Rembrandtplein side still has painted windows. Reguliersdwarsstraat 108–114 (pand 185850) was not started; its brief is parked in the r22-c worktree under `artifacts/r22c/held-reguliersdwarsstraat-108/`. Still missing: a taller Ooievaar spire, a deliberate mass for the lodge's hall roof (kit gap: a large rear hall roof behind a front gable), compare:facades elevations for the four new fronts, and the source archive for r22-c. The rider's heading snaps to the road, so What's New shots cannot face a front across a street.
- **Shopfront coverage plan (`docs/handoffs/shopfront-coverage-plan-20261129.md`):** goal ~0 blank fronts; pilot Jan Pieter Heijestraat (10 generic left of 50).
  - Steps 2–3 (looks): rounds 4 and 4b merged. 71 % of the known-trade fronts on the 15 streets are cleared; 257 generic fronts remain there. JPH is at 10: 4 join failures (Arzu, Warung Celebes, Wiel tot Wiel, Night Kitchen) and 6 with no trade in OSM. pipoos was never held: the census skipped the own-front chain bypass the game applies (fixed 2026-11-29).
  - **r25-d merged 2026-11-29** (BAG-unit hosting, spans `?shopSpan`, fill and vacant `?shopFill`): JPH 0 generic of 50; 15 streets 238 → 54 generic. Open:
    - 9 dressed fronts changed template without a photo check: Kinkerstraat 085030 (ONLY → fishmonger), 160226, 236512, 156102; De Clercqstraat 077995; Overtoom 130677, 138646; Nieuwendijk 179077; Van Woustraat 161714 (EkoPlaza → H&B), 236830.
    - 3 moved by address without a photo check: Volendam Vishandel, Jordino, Wouters Naaimachines.
    - My Broodje needs two fronts in one pand.
    - Home doors over shops (`docs/home-doors.md`): on about 5,000 buildings, 3,387 of them as read on a photo. On the other 1,645 the rule guesses the end and is right about half the time, but every shop with a usable 2025 photo has been read (Albert Cuypstraat, Nieuwendijk, Amstelveen's Amsterdamseweg, Prinsenstraat and Ten Katestraat need photos other than 2025's). 143 doors of 5,924 are not drawn: mostly on walls over 30 m or on a wall without the shop (42 shops stand on another wall than in the photo, ten of them because Linnaeusstraat is missing from the street data between 52.3580 and 52.3615; `npm run check:home-doors -- --list`). Houses drawn from a description or a block model (the Zeedijk; 29 with a read door) do not take the doors read for them. A rebuild of shop-templates.json carries the table over; shops new to it need `home-door-census.ts` and `home-doors.ts` again.
    - Span doors (r25-h, merged): 142 of 159 house doors sit at the member's far end, not read from a photo; only 4 spans were checked. Wiel tot Wiel's lettering sits on the left member (the photo has it across the right); its navy valance and AH's service doors are not modelled. 4 members are too short for a door beside 1.4 m of glass. Wiel tot Wiel is the only span board; other spans need board reads.
  - Storefront audit (r25-i, merged): 35 specs unchanged for want of a usable capture (27 oblique/blocked/old, 4 no settled span, 4 no capture; reasons in the lane's verdicts). 20 specs are hidden under installed models (e.g. A-Fusion under haparandaweg-746-786). Storefront kit gaps: segmental-arch transoms, printed picture boards, punched windows at a high sill (`sillM`), a white board above an awning, oval logos, canopy roofs, corten awnings, script lettering.
  - The kit cannot yet express a frame colour per pand, a per-pand no-board front, or board colours beyond the 36 measured.
  - Harness bug: `house:frames` with a scratch `BUNDLES_DIR` draws no buildings, because `useBundlesDir` routes only `*.bundle.js`.
- **Shops by trade leftovers (22 Dec 2026):** the logo pages end at the last layer the texture array can take, so make room before importing more; 17 chains
  have no logo found (HISTORY "Shops by trade"). Signs on hand-made blocks (MultiVlaai, Kinkerstraat) are still plain letters.
- **FSQ leftovers (r25-a):** 19 fresh fills lose to a same-name OSM node on a neighbouring pand; 5 sit outside their pand without an address. FSQ "Retail > Boutique" maps to nothing. There are no templates for cosmetics, sporting goods, textiles or electronics, which FSQ often names. Salon fills draw nothing until a salon look wins. A closing-down shop (Nusselein, Kinkerstraat) passes the freshness rule. Re-pull when FSQ publishes a new release.
- **r24 leftovers:**
  - a walk-link start guard (a route could start on a link);
  - other i18n-embedding bundles refresh on a full build;
  - `build-candidates.mjs` still carries `lookHex`;
  - `check-building-look-transition` and `check-signature-houseboat-suppression` crashed on main before r24-a; one is simplified, the other is still broken;
  - 11 src unit tests fail on main outside the gate (compoundNativeFrontage, regularCanalNative, surveyedEnvelopeNative, contemporaryFamily ×2, gardenRooms, beltHaarlemmer ×2, analytics allow-lists, designUnits);
  - bridge houses: the a965614906 viaduct units and pier material from photos (Diemen concrete).
- **Engine leftovers:** SwiftShader start-hold cap; swap-gate tree failures; remaining MapLibre-era exports and comments; the overview map still holds vertex arrays at boot.

## Stale reference photos (P1, r25-e merged 2026-11-29)

- 1,967 stored panorama picks have a usable capture 2+ years newer (`docs/reports/pano-recency-census-20261129.json`, an upper bound by geometry). Nothing is re-picked yet. David approved re-picking the 16 stale eyeball pins (2026-11-30); the executor owns `scripts/house-line/benchmark/eyeball-poses.json`, so it is handed to the executor (it moves the blind benchmark). David still decides whether to re-measure the block faces and postwar fronts against new photos.
- Free-ride hitches (handed to the executor 2026-11-29) (r25-f merged; 103 → 65/min on `perf:free-ride-hitches`): still left are incremental `setFeatures` grouping (7 ms × 1.5/s), tree rebuild ground lifts, landmark `_add` remap, and `drainStaged` heightRd. Governor question (should it ignore misses that main-thread streaming explains) goes to the Fable perf effort, not David (2026-11-29).
- Kit retail (r25-g merged): logos, goods, awnings and interiors are not yet drawn on kit fronts and need a runtime overlay. Recipe houses have no variant install path. Re-run `kit-retail.ts --stage` and `install-variant.ts` after each shop-templates refresh. Answered 2026-11-29: nameless strip fronts take a fresher live name, except logo-only signs (93 face fronts now lettered live). Recipe houses (49 qualify) need a variant install path. The 52 corner faces inferred from BAG alone (a BAG shop unit on a corner pand whose front is a shop) stay drawn (decided 2026-11-30): a corner shop in these streets almost always wraps the corner. Read from photos 2026-11-30 (r25-l, `data/kit-retail/side-face-reads.json`): 22 shop, 7 partial (clipped), 4 wall (removed), 5 unreadable (kept). Left: Oudezijds Achterburgwal 53-55 and 57, PC Hooftstraat 99/101 plaza faces and Van Baerlestraat 36 need a closer capture. Kit gaps: a shop behind ordinary windows (Hasebroekstraat 1, Cornelis Schuytstraat 33), a business door in a blank wall, glazing on the corner pier only (under 2.6 m is dropped), a shop run then a house door on one face (clipped only), shop fronts on a low annex.

## Archived sections (moved 2026-12-17, unverified)

These older sections were moved verbatim to `TODO-archive-20261217.md`. Check an item against
`HISTORY.md` before reviving it, then bring it back here with a date.

- Paused lanes, 2026-11-16 evening — resumed 2026-11-19 (P0): `docs/handoffs/inflight-20261116.md`
- Street life behind flags (2026-11-14) — ride review before any default
- Landmark follow-ups (venues 2026-11-14)
- House rows first (P0, David approved 2026-11-14) — brief `docs/handoffs/house-rows-plan-20261114.md`
- Belt batch rejection (P0, user 2026-11-13) — rules in `docs/START-HERE-buildings.md` §3a / `docs/house-line.md` §0
- Load and smoothness (P0, David 2026-11-13: "wtf is our load time really this slow", "SUPER jerky", "roads still fuzzy")
- Haarlemmerdijk block, drawn fronts (P0, plan 2026-11-13 evening; goal for 2026-11-14)
- Facade programme (P0, user-directed 2026-11-12) — plan `docs/plans/facade-programme-20261112.md`, public view `whats-new.html#plan`
- Own-look buurten in the canal belt (P0, user 2026-11-10)
- Feedback 2026-11-09 follow-ups (session a1)
- City coverage programme (2026-11-07) — T0 whole city, T1 ride ring, T2 landmarks
- Programme (2026-10-23) — 1000 reviewed buildings, per-buurt looks, switches, roads
- Direction (2026-10-13) — approved plan
- Takeover board (2026-10-09) — active
- P0 — Red, or actively teaching something false
- P1 — The learning model itself
- P2 — Weight and reach
- P3 — Bets worth a spike, on their own branch
- Ongoing reliability work
- **Wall colours still by chance:** offices on sheets 25-40 of each shard (small ones), 160 post-war complexes behind trees, the 1,806 smallest sheds and
  the sheds and works no street shows. Same way: `scripts/industrial/front-photos.ts --class=shed`, then read. Post-1984 buildings still use the pixel
  reader's "painted" walls.
- **Shed doors are still by chance:** number, size and colour of the roller doors do not come from the photo (the blue hall at 52.4058,4.8357 has one yellow door
  and a strip of low windows; the game draws five grey doors).
- **Hand-made models drawn a shade off:** evertsen-139-143, evertsen-146-150, coppelstock and leijnsen draw olive brown where the photo is red-brown.
- **Het Veem's windows** are in threes; the photo has small arched ones in pairs, and double stairs with railings at the doors.
- **Door surrounds** on ordinary houses: 0 of 13 held readings were right, so they need reading by eye (`scripts/look/prewar-fronts.ts` shows how).
- **Het Veem's windows stand 23 cm proud of the wall** (sticker share 0.863): take it along in the window set-in batch.
- **Stickers the check still misses** (P3, 2026-12-25): `attachGlassPanes` compares each side's outermost plane, so trim before a wall can also hide glass that does
  stand proud. Taking the nearest plane instead raises 18 models (spaarbank-singel-548 0.05 to 0.41, huis-fuld 0.43 to 0.77, soundgarden 0.02 to 0.11 first).
  Set those windows in, then change the comparison (HISTORY "Stone blocks on the Prins Hendrikkade").
- **1870-1944 homes nobody read:** 7,501 take their nearest read neighbour's brick (right 2 times in 3); their bays and balconies, and which house of a mixed row has the bay, are still by chance.
- **Read bay windows** are one shape; the photos also show rounded, square and two-storey ones.
