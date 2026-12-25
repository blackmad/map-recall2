# De Kleine Nicolaas, Cornelis Krusemanstraat 10, Amsterdam-Zuid: yellow-brown brick school of 1922 in the Amsterdam School manner: stacked blocks with an arched entrance in a tower-like middle part (BAG pand 0363100012102419)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/cornelis-krusemanstraat-10-frame.ts` gives native ground points. `u` runs along the street front (Cornelis Krusemanstraat) from the WEST (u = 0) to the EAST end (u = 28), where a house touches it. `v` runs from the street front (v = 0) back to the garden; the west side faces a small square and is seen as well as the street front.

Outline from the land register (u,v): (28.02,13.71) (12.9,13.65) (12.89,15.9) (8.97,16) (9.01,23.73) (1.52,23.72) (1.52,23.62) (1.42,23.61) (1.4,22.52) (1.3,22.51) (1.31,15.99) (0,15.98) (0.02,7.66) (6.72,7.67) (6.73,2) (6.73,1.5) (8.37,1.5) (9.59,1.5) (12.55,1.51) (12.55,0) (28.01,0.01) (28.02,13.71)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5  20.5  21.5  22.5  23.5  24.5
   0     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .
   1     .     .     .     .     .     .     .  15.8  15.4   6.9  10.9   6.0   8.7   9.4  14.9  15.9     .     .     .     .     .     .     .     .     .
   2     .     .   2.0   3.1   1.5     .     .  12.4  15.4  15.4  15.4  15.4  15.4  15.4  15.3  16.4  10.3  16.1  12.2  12.4   8.8   7.0  16.2  18.2  16.3
   3     .     .   3.4     .   4.4     .     .  11.7  15.4  15.4  15.4  15.4  15.4  15.4  15.3  16.4  16.1  16.1  16.2  16.2  16.2  16.2  16.2  16.7  19.0
   4     .     .   6.1   8.4   2.3     .     .  13.0  15.4  15.5  15.4  15.4  15.4  15.4  15.3  16.3  16.1  16.1  16.2  16.2  16.2  16.2  16.2  16.4  16.6
   5     .     .   5.3   7.1   5.8   5.0     .  16.1  15.4  15.4  15.4  15.4  15.4  15.4  15.3  16.2  16.0  16.1  16.2  16.2  16.2  16.2  16.2  16.7  16.6
   6     .   3.4     .   6.3   2.5     .     .  15.8  15.5  15.5  15.4  15.4  15.4  15.4  15.5  15.7  16.1  16.1  16.1  16.2  16.2  16.2  16.2  16.7  16.6
   7     .   4.1   1.1   1.3     .   2.0     .   7.3  15.5  15.5  15.9  16.8  14.7  16.0  17.1  17.0  16.1  16.1  16.2  16.2  16.1  16.2  16.2  16.7  16.5
   8     .  13.0  14.0  13.4  13.2  14.4  14.6  14.1  13.2  13.9  13.8  13.3  13.1  13.1  13.5  16.1  16.1  16.1  16.2  16.2  16.2  16.2  16.2  16.6  16.6
   9     .  13.3  13.2  13.2  13.2  13.3  13.2  13.2  13.2  13.7  13.6  13.2  13.8  13.1  13.6  17.3  16.8  16.1  16.1  16.2  16.2  16.2  16.3  17.4  16.5
  10   6.7  13.7  13.3  13.2  13.2  12.8  13.0  13.2  13.2  13.9  13.1  13.1  13.1  13.1  13.8  13.2  17.4  16.5  16.5     .     .     .  16.5  16.5  16.5
  11     .  13.5  13.8  13.2  13.5  13.0  13.0  13.2  13.2  13.5  13.1  13.2  13.1  13.1  13.3  13.4     .     .     .   1.5   3.1   3.1   3.2  16.5  16.5
  12     .   1.6  13.8  13.2  13.3  13.2  13.9  13.5  14.1  13.2  13.1  13.1  13.1  13.1  13.1  13.7     .     .     .   1.5   3.1   3.1   3.1  16.5  16.5
  13     .   6.2  13.3  13.8  13.3  14.1  14.1  14.8  14.6  13.8  13.5  13.7  13.7  13.5  13.3  12.6     .     .     .     .   3.2   3.2   3.2  17.8  16.9
  14  10.7  11.1  13.7  11.4  14.0  14.2  14.0  14.0  13.8  13.7  13.5  13.4  13.4  11.5   8.7     .     .     .     .     .   2.4   2.4   2.4  10.4  16.5
  15  10.4  10.0  10.0  10.1  12.4  14.1  14.0  13.8  13.7  13.7  13.6  13.5  13.3  11.2   8.0   1.3     .     .     .     .   2.2   2.3   2.3  15.0  16.4
  16  10.0  10.0  10.1  10.1  13.7  14.1  14.0  13.8  13.8  13.7  13.6  13.5  13.4  11.7  10.1     .     .     .     .     .     .   2.2   2.5   3.8     .
  17  10.4  10.0  10.0  10.1  14.2  14.1  14.1  13.9  13.7  13.7  13.6  13.5  13.4  13.1  10.2     .     .     .     .     .     .   2.1   2.7   3.6     .
  18  10.5  10.1  10.0  10.0  14.1  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .     .     .     .     .   2.0   2.6   1.5     .
  19  10.2  10.1  10.1  10.1  14.0  14.1  14.0  13.9  13.8  13.6  13.6  13.5  13.4  13.1     .     .     .     .     .     .     .     .   2.0   3.6     .
  20  10.1  10.0  10.0  10.0  14.1  14.1  13.9  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .     .     .     .     .     .     .   3.4     .
  21  10.1  10.1  10.0  10.1  14.0  14.1  13.9  13.9  13.8  13.7  13.6  13.5  13.4  12.2     .     .     .     .     .     .     .     .     .     .     .
  22  10.8  10.0  10.0  10.0  14.2  14.0  14.0  13.9  13.7  13.7  13.6  13.5  13.4  13.1     .     .     .     .     .     .     .     .     .   1.3   2.3
  23  10.5  10.1  10.0  10.1  14.1  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .     .     .     .     .     .     .   1.2   2.3
  24  10.0  10.1  10.0  10.0  14.0  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .     .   1.2     .     .     .     .   2.1   1.9
  25  10.0  10.1  10.1  10.1  14.2  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .   1.4   2.7   1.1     .     .     .     .     .
  26  10.1  10.0  10.0  10.1  14.2  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.2     .     .     .     .   2.4   2.5     .     .     .     .   1.6
  27  10.4  10.1  10.1  10.0  14.2  14.1  14.0  13.9  13.8  13.7  13.6  13.5  13.4  13.1     .     .     .     .     .   2.5     .     .     .   1.6   1.7
  28  10.4  10.0  10.0  10.0  13.9  14.1  14.0  14.3  13.8  13.7  13.6  13.5  13.4  13.1   1.7   1.4   1.1     .     .     .     .     .   1.6   2.0   2.8

In words: four parts. (1) West block, u 0 to 6.7, v 7.7 to 16: three storeys, flat roof with a raised edge at y 15.4. (2) North-west block, u 1.3 to 9, v 16 to 23.7: roof edge y 16.2, chimney at its north-west corner (about u 3, v 23.5) to y 19.0, and one at about u 8.7, v 15.8 to y 17.4. (3) Entrance block, u 6.7 to 12.9, v 1.5 to 16: roof y 13.2, raised edge to about y 13.9, small raised corners. (4) School wing, u 12.6 to 28, v 0 to 13.7: its street wall is a two-storey wall up to y 11.4; behind that wall lies a roof terrace at y 10.0 from v 0.4 to about 4.4, and from v 4.4 back a higher hall with its wall top at y 14.1, its roof falling to y 13.4 at the rear (v 13.7).

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- south.jpg, south-2022.jpg: plane v = 0, t = u - 12.55, the school wing
- entrance.jpg, entrance-2022.jpg: plane v = 1.5, t = u - 6, the entrance block (2022 is overexposed by the sun)
- west.jpg, west-2022.jpg: plane u = 0, t = 24 - v. The part t 0 to 8 (v 16 to 24) stands 1.3 m BEHIND this plane, so it looks 14 % smaller and lower than it is
- west-block-south.jpg: plane v = 7.66, t = u, the side of the west block
- entrance-block-west.jpg: plane u = 6.73, t = 7.7 - v, the short side of the entrance block (behind a tree)
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
Rear and garden side: NO photo, only the aerial. Keep it simple: a few of the same white windows, and write "no photo". An orange awning hangs over the roof terrace: a sloping slab at v 3 to 4.5, u 13.5 to 27.5, y about 12.5 to 13.3, colour name red.
Typical: large areas of plain yellow-brown brick; large white windows with many small panes, set in one white frame (3 groups wide, panes about 4 by 3 per group); on the street wing nine narrow upright windows in a row at the ground floor and two wide windows above; the entrance block with an arched wooden double door in a pale arch, a white name board over it, two small windows on both sides of a brick bulge, and a round brick balcony with a white door high up; a row of upright brick ribs and notches at the top edge of the north-west block; small dark holes in rows; stepped corners; dark grey stone foot about y 0 to 0.9; thin dark coping. Leave out the fence, bikes, trees, signs and lamps. Colours: brick (yellow-brown), greyBrick (the foot), white (window frames, name board), stone (pale arch and sills), bronze (brown wooden door; the name is only a slot), red (the orange awning; the name is only a slot), slate (flat roofs), copper (grey pipes and coping), dark, glass.
