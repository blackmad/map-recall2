# Tweede Boerhaavestraat 22, Amsterdam-Oost: long two-storey Amsterdam School school building of brown and blue-grey brick, with a stone bay over the door in the middle and a higher block at each end (BAG pand 0363100012152781)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/tweede-boerhaavestraat-22-frame.ts` gives native ground points. `u` runs along the street front (which faces NORTH) from its EAST end (u = 0, the LEFT end for someone looking at it) to its WEST end (u = 42.5). `v` runs from the street back to the yard (SOUTH, v = 12.75).

Outline from the land register (u,v): (42.54,0.54) (42.36,12.74) (35.74,12.75) (35.74,13.66) (28.27,13.66) (28.27,12.75) (25.46,12.75) (25.46,14.31) (17.92,14.31) (17.91,12.75) (14.84,12.75) (14.84,13.66) (7.61,13.66) (7.61,12.75) (0.02,12.75) (-0,0.54) (7.76,0.53) (7.76,0.75) (19.17,0.76) (19.17,0.54) (19.77,0.54) (20.35,0) (22.34,0.03) (22.97,0.54) (23.56,0.54) (23.56,0.76) (34.94,0.74) (34.94,0.5) (42.54,0.54)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- fronts at low v: `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- walls at high u: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- rear walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- walls at low u: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5
   0   7.2  10.7  10.7  10.5  10.7  10.5  10.5  10.7  10.6  10.4  10.7  10.6  10.3   9.9     .
   2   4.4  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.7   9.3     .
   4   5.1  10.7  10.6  10.6  10.6  10.6  10.6  10.5  10.6  10.5  10.6  10.6  10.6   8.9     .
   6   4.9  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.2     .
   8     .   8.1  10.6  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6   7.2   6.7
  10   6.0   6.6  10.7  10.7  10.6  10.6  10.6  10.6  10.6  10.7  10.6  10.6  10.6  10.8   5.3
  12   1.8   8.1  10.7  10.6  10.6  10.7  10.6  10.6  10.7  10.6  10.7  10.6  10.7  10.8   1.3
  14   2.1   8.1  10.7  10.7  10.7  10.8  10.9  10.7  10.8  10.7  10.8  10.6  10.6     .     .
  16   8.2   8.1  10.7  10.7  10.6  10.8  10.8  10.6  10.8  10.6  10.8  10.6  10.6     .     .
  18   3.4   8.1  10.7  10.6  10.6  10.8  10.8  10.7  10.8  10.6  10.8  10.6  10.8  10.8   4.3
  20   2.3   8.1  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.7     .   1.4
  22   7.0   8.1   8.4  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6     .     .
  24     .   8.1  10.7  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.8     .
  26     .   4.9  10.6  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.7  10.8   1.9
  28     .   5.9   9.3  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.7  10.8   3.9
  30     .   8.1  10.7  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.8   8.3
  32     .   7.9  10.7  10.7  10.6  10.6  10.6  11.0  11.4  11.4  10.6  10.6  10.6  10.8   7.9
  34     .   8.2  10.7  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.8  10.6  10.8   1.7
  36   6.8  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.8   6.0
  38   3.6  10.3  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6   9.8     .
  40     .   5.2  10.7  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.6  10.8   6.3
  42   1.7  10.7  10.7  11.0  10.7  10.7  11.8  10.9  10.6  12.1  11.4  10.7  10.8  10.8     .

In words: END BLOCKS, u 0 to 7.76 and u 34.94 to 42.54, street wall v = 0.54: brick front wall up to y 10.7 (parapet), flat roof about y 10.55 behind it to v 12.75. MIDDLE PART, u 7.76 to 34.94, street wall v = 0.75: the brick wall ends at y about 8.9 (a thin dark edge), and right behind it, from about v 1.0 to v 1.9, a STEEP SLOPING STRIP of pale grey-green glass tiles with a fine square grid climbs from y 8.9 to y 10.6; behind that the flat roof at y 10.6 to v 12.75. Make the strip one sloping slab of the colour `copper` with thin raised lines (one along, and a line across every 0.9 m). ENTRANCE BAY, u 19.2 to 23.5: brick piers left and right (v 0.54) and a stone bay window with three faces that stands out to v = 0.0 (u 20.3 to 22.3 its front face), from y about 2.35 up; its brick top reaches y about 9.7, a little higher than the wall beside it. YARD SIDE v 12.75: three low shallow parts stand out (u 7.6 to 14.8 and u 28.3 to 35.7 to v 13.66, u 17.9 to 25.5 to v 14.31), all up to the roof edge y 10.7.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- front-left-2024.jpg: plane v = 0.75, t = u, u 0 to 14.5. front-middle-2024.jpg: t = u - 14.5, u 14.5 to 29. front-right-2024.jpg: t = u - 29, u 29 to 42.6. THESE give the right heights.
- front-*-2022.jpg: the same planes in other light; heights there read about 9 % TOO HIGH, use them only for detail and colour. The purple streak is a lens flare
- front-whole-from-far-2022.jpg: t = u - 7, the right half seen from the side street
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
YARD side (v 12.75 and more): NO photo. Rows of simple white windows, two storeys, write "no photo". The two end walls (u = 0 and u = 42.54) stand against the neighbours: blank brick.
Typical. The foot is blue-grey brick with thin dark lines up to y about 2.4, above that brown-yellow brick, and at the top a band of blue-grey brick (middle part from y about 7.5 up, with a row of small brick teeth just under the edge; end blocks from y about 7.8 up). MIDDLE PART: on each side of the entrance five windows on the ground floor (tall, white, y about 1.5 to 3.9, about 1.1 m wide, three panes across, a heavy bar at about a third of the height) and exactly above them five small windows on the first floor (y about 5.9 to 7.2, three or four panes across, two rows), each with a dark brick sill and a thin line of upright bricks above. END BLOCKS: three wide tall windows on each storey close together, ground floor y about 1.1 to 4.0, first floor y about 6.0 to 9.0, four panes across; on the first floor the narrow posts between the windows are brown stone with a carved block at the top; the three stand in a shallow recess framed by blue-grey brick, with small square patterned brick fields between the storeys (a frame of 5 cm strips is enough) and three tiny red tiles high up. ENTRANCE: dark red double doors with narrow glass, y 0 to 2.25, set back under the stone bay; on the bay two rows of windows with stone posts (ground and first floor, small panes) and between them smooth stone with a carved shield (a few raised pieces, no picture); left and right brick piers with thin dark stripes, a small carved dark block at the top of each, and two thin white flagpoles above them (0.08 m wide, y 9 to 12.5). White sign board left of the door (u about 19.2 to 20.3, y 1.3 to 2.1) and a flat orange-red sign strip on the right.
Leave out bikes, lamps, cars, bins. Colours: brick (brown-yellow brick), greyBrick (blue-grey brick), white (window frames, sign board, flagpoles), stone (grey-brown stone bay, posts, sills), red (dark red doors), copper (this name is used here for the PALE GREY-GREEN GLASS TILES of the strip along the roof), slate (flat roofs), dark, glass.
