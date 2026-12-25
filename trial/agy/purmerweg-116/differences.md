# Differences between photos and first-draft model (`purmerweg-116`)

Ordered biggest / most visible and structurally critical first, judged across `REVIEW.md`, `check.txt`, `FACTS.md`, all 14 `pairs/*.jpg`, all 8 `rect/*.jpg`, all 8 `photos/*.jpg`, and `aerial-north-up.jpg`:

1. **Removed `PURMERCOLLEGE` banner still modelled; 2025 white sign panel left of the downpipe missing** (`photos/door-2025.jpg`, `rect/front-left-2025.jpg`, `photos/front-2025.jpg` vs `pairs/rect-front-left.jpg`, `pairs/street-front-2025.jpg`):
   - The long white `PURMERCOLLEGE` banner (`t = 8.93..12.20, y = 3.12..3.64`) above the entrance canopy is gone in 2025 and must be removed.
   - Instead, a small white panel (`t = 7.65..8.55`, `0.90 m` wide × `0.95 m` high, `y = 1.05..2.00`) is mounted on the gable brickwork just left of the rainwater pipe (`t = 8.76`) at the height of the door's top half, carrying a green mark in its upper half and a blue mark on its lower left (no letters).

2. **Upper white window strip has narrow 3-column windows, overly wide white posts, and non-existent dark frieze slots** (`rect/front-left-2025.jpg`, `rect/front-right-2025.jpg`, `photos/door-2025.jpg` vs `pairs/rect-front-left.jpg`, `pairs/rect-front-right.jpg`):
   - In the photos, the 19 strip windows are wide (`~0.84–0.85 m` of glass and thin bars) with **2 panes across × 3 panes up** (`2×5` on dropped stairwell window #2 over the door, whose top 3 rows align with the adjacent windows, sitting on a white sill ledge supported by two end corbel blocks), separated by narrow white posts (`~0.20–0.21 m` total white between glass openings, a slightly wider post at the middle downpipe `t ≈ 19.49`, a wide projecting white corner pilaster `t = 8.50..8.96` on the left, and a `~0.26 m` white corner pier on the right).
   - The model drew narrow windows (`0.68 m` glass) in 3×3 / 3×5 grids with `0.37 m` wide white posts, plus 19 small dark slots under the cornice that do not exist in the photos.

3. **Ground-floor classroom windows on the long wing are drawn as one flat 6-row grid instead of three separate 2×4 casements with thick frames** (`rect/front-left-2025.jpg`, `rect/front-right-2025.jpg`, `photos/front-2025.jpg` vs `pairs/rect-front-left.jpg`, `pairs/rect-front-right.jpg`):
   - Each of the three classroom windows (`class1, class2, class3`) consists of **three separate casements side by side**, divided by bold white posts (`~0.13 m` wide) and a thick horizontal transom/rail (`y ≈ 1.88..2.00`), each casement having its own thick white frame around **2 panes across × 4 panes up in total** (`2×3` below the transom and `2×1` above it, with thin muntin bars; top-right of `class1` is a white blind panel with a small dark vent).
   - The model drew 6 rows of tiny panes (`2×4` below + `2×2` above) in a single flat grid. The two smaller 2-casement windows (`smallMid`, `smallWest`) likewise need bold central posts and distinct per-casement white frames around their 2×3 panes, and `highWest` needs a thicker white sash frame.

4. **Large 3×3 north-gable windows have thin mullions/transoms, missing ground-floor safety bars, and safety bars passing in front of the white mullions** (`photos/door-2025.jpg`, `rect/front-gable.jpg` vs `pairs/rect-front-gable.jpg`):
   - Both 3×3 gable windows (`gableLo`, `gableHi`) have thick white posts between the three lights and thick white rails between the three rows (`~0.12–0.13 m` wide) with recessed inner sash frames.
   - In `photos/door-2025.jpg`, **both** the lower (`gableLo`) and upper (`gableHi`) gable windows carry two dark horizontal safety bars across each bottom pane, fitted **between** the thick white mullions inside each bay (whereas the model omitted them on `gableLo` and ran continuous black bars in front of the white mullions on `gableHi`).

5. **Two white-painted ground-floor doors on the west gable are missing** (`photos/west-end.jpg` vs `pairs/street-west-end.jpg`):
   - At the ground floor of the west gable (`t = v`), two recessed white-painted doors are missing: a `~1.00 m` wide × `2.20 m` high white door on the left (`t ≈ 1.70..2.70`) and a `~1.20 m` wide × `2.25 m` high white door with top transom panel directly under the mid-level square window (`t ≈ 3.85..5.05`).

6. **Window in the short white west side wall of the upper window strip is missing** (`photos/west-end.jpg`, `photos/west-far.jpg` vs `pairs/street-west-end.jpg`, `pairs/street-west-far.jpg`):
   - The white-boarded west cheek wall of the upper strip (`u = 8.20`) contains one 2×3 small-paned casement window (`v ≈ 0.26..1.08, y ≈ 5.06..6.38`) in its short vertical side wall above the front roof slope; the model left that side wall blank.

7. **Wrong `copper` grey used on cornice whites, eaves gutters, and flat roof decks instead of `white`/`pink` and `dark`** (`photos/corner-east-sun.jpg`, `photos/front-2025.jpg`, `photos/east-2025.jpg`, `aerial-north-up.jpg` vs `pairs/orbit-front.jpg`, `pairs/orbit-back.jpg`, `pairs/rect-front-left.jpg`, `pairs/rect-east.jpg`):
   - A grey `copper` gutter wrapped in front of and above the white window strip's cornice (`y = 6.68..6.78`); in the photos the entire strip cornice is bright white (`pink`) to its top edge.
   - Under the east eave (and low-west / rear eaves), the model drew a wide silver-grey `copper` bar instead of a **brown-black gutter line** (`dark`) along the tile edge above a **pale white board** (`pink`) (`photos/corner-east-sun.jpg`, `photos/east-2025.jpg`).
   - Both flat roof decks (over the front strip and back dormer) were coloured silver-grey `copper` instead of dark bitumen (`dark`) framed by white (`pink`) cornices (`aerial-north-up.jpg`).

8. **Coplanar face overlaps (18.7 m² `zfight` + 44.7 m² `zfight-near`), 61 open boundary holes (up to 22.46 m), 1 detached skylight inside the attic (2.2 m², gap 0.18 m), 1 `opening-outside` pipe-collar pierce, and 24 degenerate triangles** (`check.txt`):
   - Upward-facing 0.35 m `brick` and `pink` wall-top rims on `slabWall` and `prism` sat 2–8 cm below the `slate` roof planes and flat decks (worst 4.6 m² `brick/slate` on the cross-wing west slope and 7.5 m² on the dormer top), while gable rake slabs sat within 3–8 cm of the tile overhang. Wall tops tucked under closed roofs must omit upward-facing coplanar caps, rake soffits must keep ≥ 10 cm perpendicular clearance below the tiles, and outer rake boards must stand outside the tile edge.
   - Open-backed `Front.slab` gable rakes (22.46 m open loop), `Front.box` calls with `o0 < 0` (window bars and copings), and 2D `deck` sheets left 61 open boundary loops; overhanging slabs, recessed bars, and flat roof slabs must be closed 3D solids (`prism` / `solid`).
   - On the cross-wing south-west slope, the skylight at `u = 30.25..31.15, vc = 9.35` lay west of the south valley line (`u_valley ≈ 31.8`), floating inside the attic 0.18 m below the long-wing roof (`orbit-back.jpg`); in `aerial-north-up.jpg` there are two staggered skylights strictly east of the south valley (`u = 31.55..32.25, v = 10.25..11.15` and `u = 30.30..31.10, v = 12.00..12.90`).
   - At `(32.78, 1.94, 16.36)` on the north-east gable corner, the `dark` street-name plaque (`t = 0.18..0.66`) crossed the `copper` downpipe collar (`t = 0.125..0.195`), triggering `opening-outside` ("pierces a roof"); moving the corner downpipe to `t = 0.11` and placing the blue street-name plaque clear to its right (`t = 0.24..0.72`) matches `photos/corner-east-sun.jpg` and eliminates the intersection.
   - Micro-curved strokes in `letters()` collapsed into 24 degenerate triangles at 14-bit quantization; removing `PURMERCOLLEGE` and drawing clean block digits for `116` leaves zero degenerate triangles.

9. **Gable rakes lack horizontal level returns at their eave feet** (`photos/corner-east-sun.jpg`, `photos/corner-north.jpg`, `photos/west-end.jpg` vs `pairs/street-corner-east-sun.jpg`, `pairs/street-corner-north.jpg`, `pairs/street-west-end.jpg`):
   - All white gable bargeboards (`pink`) end at their feet in short level horizontal white return blocks (`oortjes`) wrapping back to the brick corners — very clear at both lower corners of the north gable (`t = -0.32..0.20` and `t = 8.16..8.50` over the strip) and at the front and back feet of the west gable.

10. **East ground-floor bay shows brown brick stripes inside its white casing, uses pale `stone` instead of `dark` for its belt cap and balcony coping, and lacks lower guard bars** (`rect/east.jpg`, `rect/east-sun.jpg`, `photos/corner-east-sun.jpg` vs `pairs/rect-east.jpg`, `pairs/street-east.jpg`):
    - Cutting the ground-floor bay openings through a `brick` `slabWall` exposed brown brick reveals as two vertical brown stripes inside the white bay in `pairs/rect-east.jpg`; the ground-floor bay (`y ≤ 2.46`) is all white-painted timber (`pink`/`white`), with brickwork starting only above the belt cap (`y = 2.60..4.84`).
    - Both the belt cap over the white bay (`y = 2.46..2.60`) and the balcony parapet coping (`y = 4.84..4.94`) are dark brown-black (`dark`) in the photos, not pale `stone`, and each lower pane of the bay has two thin dark horizontal safety bars.

11. **East first-floor balcony doorway and dark lintel are shifted ~0.35 m too far north behind the balcony** (`rect/east.jpg`, `photos/east.jpg`, `photos/east-2025.jpg` vs `pairs/street-east.jpg`, `pairs/street-east-2025.jpg`):
    - On the `u = 37.15` plane of `rect/east.jpg`, the white two-leaf balcony door spans `t = 4.42..6.08` with its overhanging dark lintel at `t = 4.10..6.40, y = 6.15..6.30`, whereas the model placed them at `t = 4.65..6.56` (lintel `4.25..6.96`) so they stuck out past the north end of the balcony in the street views.

12. **Four skylights on the cross-wing east roof slope sit too high up the slope, are too tall/narrow, and poke past the north gable rake** (`photos/east.jpg`, `photos/east-2025.jpg`, `rect/front-gable.jpg` vs `pairs/street-east.jpg`, `pairs/rect-front-gable.jpg`):
    - Moving the four skylights lower down the east slope (`u = 35.42..36.26`), widening them along `v` (`1.26 m` wide at centres `v = 11.75, 9.55, 4.95, 2.05`), lowering their curb profile to `0.07 m` so nothing pokes above the north gable rake, and adding pale inner sash frames matches `photos/east.jpg`.

13. **Twin boiler flues on the west front roof slope sit too high and 0.65 m too far east, and lack dark caps** (`rect/front-right.jpg`, `rect/west-gable.jpg`, `photos/west-end.jpg` vs `pairs/rect-front-right.jpg`, `pairs/street-west-end.jpg`):
    - On `rect/front-right.jpg` and `rect/west-gable.jpg`, the zinc flashing plate sits lower and closer to the west gable (`u ≈ 2.15, v ≈ 2.65, y ≈ 6.59` rather than `u = 2.80, v = 3.15, y = 7.27`), with two short dark-capped pipes side-by-side along `u`.

14. **Four ridge chimneys carry non-existent cylindrical pots on top instead of flat caps** (`rect/front-right.jpg`, `photos/front-2025.jpg`, `photos/west-end.jpg` vs `pairs/orbit-front.jpg`, `pairs/street-front-2025.jpg`):
    - All photos show flat-capped corbelled brick stacks with stepped zinc base flashings and no cylindrical flue pots protruding above the cap.

15. **Entrance doorway details in `photos/door-2025.jpg`: low black kickplate, missing stone-capped stoop block on the right and plinth pier on the left, and unnecessary grey zinc hopper at `t = 8.76`**:
    - The black kickplates on the brown double doors rise to `y ≈ 0.44` (just under the 2×4 glazed lights); a low stone-capped brick stoop cheek block (`t ≈ 11.48..12.05, y ≤ 0.40`) projects beside the right jamb with a dark-base brick pier on the left; and the pipe at `t = 8.76` rises straight into the white bottom corbel cap of the strip's left corner pilaster (`t = 8.50..8.96`) without a grey zinc hopper.

16. **Minor wall, trim, and pipe details** (`rect/west-gable.jpg`, `rect/front-right.jpg`, `rect/east.jpg`, `photos/east-2025.jpg`):
    - On the west gable, the mid-level square blind window (`sqWin`) needs deeper reveal separation between its bold white outer frame and recessed panel, and the 7 attic slit windows need thicker white frames (`~0.08 m`).
    - On the low-eave west front, the right corner downpipe sits closer to the corner (`t ≈ 36.88` rather than `36.67`).
    - Eaves downpipes need short swan-neck top bends into the eaves gutters, and the east wall has a subtle row of brick header dentils right under its pale eaves board (`photos/east-2025.jpg`).
