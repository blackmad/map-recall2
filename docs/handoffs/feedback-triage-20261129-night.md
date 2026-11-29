# Feedback triage, 2026-11-29 night

Read-only pass over the open queue (`feedback:queue pull --status open --limit 400`,
pulled 2026-11-29 21:43 UTC). 28 open notes, `atLimit: false`. 14 are "Hitch key:"
notes and are skipped here (handled separately). No statuses were changed.

Live build tonight: 5335bac300 (r25-i storefront audit recompile). Afternoon notes
are on 78cb35a, two older ones on eb7e2b0 and one on 93440cb.

## Notes

Format: id | date (build) | owner | what David says | what the shot shows | likely cause / area | grey-walls?

1. `ee750a08` | 11-29 21:41 (5335bac) | ordinary houses / colour (plus roads/ground for the water) | "what's happening with the two blue colors here?" | Brouwersgracht from above, Pastoorsbrug. Anchor is on the canal: a lighter blue band in the water. The bigger visible problem: most belt houses on both banks draw flat mid-grey walls with white windows, no brick, where Brouwersgracht is brick warehouses and houses. | Water: two water tones (ground water polygon vs. a second water layer/bridge-under fill). Walls: wall-family default resolving to grey. | **Yes, strongest evidence** (whole street grey, belt area).
2. `a06617a3` | 11-29 21:34 (5335bac) | shops/landmarks (labels) | "double 'the movies' label" | Haarlemmerdijk, one visible "The Movies" POI pill; duplicate presumably overlapping/stacked. Street is also dominated by grey walls and grey roofs on many houses. | POI label dedupe: same business from two sources (landmark POI + shop-templates storefront name after r25-d/r25-i). | **Yes, secondary** (left half of the shot is grey-walled rows).
3. `3d41abb5` | 11-29 21:33 (5335bac) | shops/landmarks (labels) | "double text - sexmuseum label twice" | Prins Hendrikkade by Park Plaza; one "Sexmuseum" pill visible at the anchor, the second presumably overlapping or the storefront sign text. | Same POI dedupe as `a06617a3`; likely new since shop hosting/storefront audit put names on fronts. | No.
4. `fde8a55a` | 11-29 21:33 (5335bac) | ordinary houses / block faces | "blank wall" | Prins Hendrikkade: a windowless beige slab between the brick row and Park Plaza Victoria (the hotel's flank or a neighbour drawn as a bare extrusion). | Pand with no face/kit (plain extrusion), or a face dropped in tonight's recompile. | Maybe (bare-face variant of the same regression; beige, not grey).
5. `434f9ae2` | 11-29 21:34 (5335bac) | roads/ground (furniture) | "what's with the flying fence" | Korte Prinsengracht / Westerdokskade, near Han Lammersbrug; a fence/railing segment floating above the canal edge or footbridge. | Street furniture fence heights not sampled from ground/bridge deck (furniture placement). | No.
6. `cdf3ec11` | 11-29 16:04 (78cb35a) | ordinary houses / block faces | "lots of random lines in buildings - green, yellow" | Sumatrakade (Java-eiland) modern brick blocks: thin yellow horizontal lines and a green vertical bar on the facades at street level. | Kit retail / shopfront fascia or sign strips drawn on non-shop modern blocks (kit retail variants, r25-g), or furniture (a green pole). | No (pre-dates tonight).
7. `7c2b76a1` | 11-29 16:04 (78cb35a) | roads/ground | "disconnected bridge" | Lamonggracht, Java-eiland: the rider is on a footbridge stub that ends in the water; bridge deck does not meet the far quay. | Bridge deck geometry / OSM bridge way clipped at the canal; ground bridge mesh. Needs a named regression location. | No.
8. `51232ee6` | 11-29 16:04 (78cb35a) | shops/landmarks | "I thought we made these bridge buildings look better" | Kadijksplein toward the Maritime Museum: a free-standing brick cylinder with windows in the water (bridge-keeper house / Kattenburgerbrug building) as a raw extrusion. | Bridge-house pand drawn as a generic round extrusion; the bridge-building recipe not applied here. | No.
9. `7a59211a` | 11-29 16:05 (78cb35a) | other (map labels) | "these labels look bad/crowded/chaotic" | Same pose; right edge: Kattenburgerstraat, Kattenburgerplein, Prins Hendrikkade street labels stacked vertically and overlapping. | Street label placement/collision in the own engine (label layer). | No.
10. `5debbca6` | 11-29 16:06 (78cb35a) | smoothness/perf (detail notch) | "lots of texture fighting - not sure if it's a consequence of the rez dropping" | Prins Hendrikkade toward Centraal Station; anchor on the station roofs/towers in the distance, z-fighting there. Brick colours are normal in this afternoon shot. | Coplanar far/near LOD or roof layers at reduced resolution (governor notch / far shells overlapping near GLB). | No (and useful as a before: walls are brick at 78cb35a).
11. `57d63baa` | 11-28 23:14 (eb7e2b0) | shops/landmarks | "these lines look inconsistent (not on all windows), also the latin phrases being different sizes is weird" | Valeriusplein, Amsterdams Lyceum: window sill/lintel lines present on some windows only; the four inscription words above the arches at different sizes. | Bespoke landmark builder for the Lyceum (inscription text scaling per word; trim per window). | No.
12. `7957fe83` | 11-28 23:17 (eb7e2b0) | shops/landmarks | "why does this look so bad/flat from here?" | Olympic Stadium at street level: flat brick extrusion with blue window patches and pilasters, no depth. | Olympic Stadium landmark model too flat (no reveals/relief). | No.
13. `25dbf6cc` | 11-28 22:51 (eb7e2b0) | shops/landmarks | "building looks wrong, sinking into ground" | Plantage / Oosterdok: ARCAM card; the long pink 4-storey block in front of NEMO sits below the quay level with a dark hatch where it meets the ground. | Building base elevation vs. quay ground height (pand ground sampled from water level). Could be ground. | No.
14. `ef65d82f` | 11-10 20:27 (93440cb) | shops/landmarks (large non-belt) | "should have better building textures for schiphol, c'mon" | Schiphol terminal and piers in plain kit textures, old MapLibre-era frame. | Schiphol has no recipe; old note (19 days), low priority. | No.

## Counts per owner

- shops/landmarks: 7 (`a06617a3`, `3d41abb5`, `51232ee6`, `57d63baa`, `7957fe83`, `25dbf6cc`, `ef65d82f`)
- ordinary houses / block faces / colour: 3 (`ee750a08`, `fde8a55a`, `cdf3ec11`)
- roads/ground: 2 (`434f9ae2`, `7c2b76a1`)
- smoothness/perf: 1 (`5debbca6`)
- other: 1 (`7a59211a`)

## Grey-walls regression

None of tonight's notes names grey walls, but two 5335bac shots show it clearly:
`ee750a08` (Brouwersgracht, both banks grey) and `a06617a3` (Haarlemmerdijk rows).
`fde8a55a` (bare beige wall on Prins Hendrikkade) may be the same failure in another
form. Afternoon shots on 78cb35a (`5debbca6`, `51232ee6`) show normal brick, so the
regression probably lands between 78cb35a and 5335bac. Three world recompiles sit in
that range: f638eebd92 (r25-d shop hosting / BAG fill), 9452e774c3 (span doors) and
5335bac300 (r25-i storefront audit). A first check is to compare one Brouwersgracht
pand's resolved wall family in explorer-recipe-pands across those three commits.

## Top 5 to fix tonight

1. Grey walls: `ee750a08` / `a06617a3` (bisect the three recompiles above).
2. Double POI labels: `3d41abb5`, `a06617a3` (new since shop names went on fronts; one dedupe fix covers both).
3. Blank wall at Prins Hendrikkade: `fde8a55a`.
4. Flying fence: `434f9ae2` (furniture height on the quay/bridge).
5. Coloured lines on Java-eiland facades: `cdf3ec11` (likely kit retail strips on non-shop blocks).
