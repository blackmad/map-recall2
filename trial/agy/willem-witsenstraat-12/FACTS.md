# Willemspark school, Willem Witsenstraat 12, Amsterdam-Zuid: primary school of 1983 by Herman Hertzberger, the other one of the two Apollo schools: bare pale concrete blocks (BAG pand 0363100012112226)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/willem-witsenstraat-12-frame.ts` gives native ground points. `u` runs along the south side from the street (WEST, u = 0) to the EAST (u = 19.0, 20.0 for the north-east part). `v` runs from the south side (v = 0) to the north (v = 23.5). The side you see most is the WEST front on the Willem Witsenstraat, u = 0.

Outline from the land register (u,v): (7.33,0.01) (11.78,0.01) (19.03,-0) (19.03,9.3) (19.03,9.32) (18.78,9.32) (18.81,13.92) (19.03,13.91) (19,16.03) (19.99,16.05) (19.94,23.53) (12.29,23.5) (12.28,23.44) (0.24,23.45) (0.03,23.45) (0,23.45) (0.01,16.08) (0.03,9.25) (0.06,0.01) (7.33,0.01)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5  20.5  21.5  22.5  23.5
   0     .     .   4.2   6.8   7.1   3.1   6.7   4.8   2.2     .     .     .     .     .     .     .   9.0  10.6  10.6  11.1     .   6.0   6.2   3.5
   1   3.1  11.8  11.5  12.1  11.9  12.1  12.1  12.1   7.9   5.9   5.4   5.5   6.1   7.1   9.1  11.6  11.7  11.7  11.7  11.8  11.6  11.6  11.6   5.9
   2   7.4  11.4  11.3  11.3  11.3  11.3  11.3  11.2  11.2   8.1   7.5   7.2   7.2   8.0   8.7  12.7  12.8  12.8  12.9  13.0  12.5  12.6  12.6  10.1
   3   7.4  11.5  11.3  11.2  11.3  11.2  11.4  11.2  11.4  12.0  12.3  12.2  12.2  12.2  12.2  13.5  13.6  13.6  13.6  13.7  13.4  13.5  13.5  11.9
   4   7.4  11.4  11.3  11.2  11.3  11.2  11.4  11.2  11.4  12.2  12.2  12.2  12.2  12.2  12.2  14.0  14.0  14.0  14.1  14.1  13.9  13.9  14.0  13.3
   5   7.4  11.5  11.2  11.2  11.3  11.2  11.4  11.2  11.4  12.1  12.3  12.2  12.3  12.2  12.4  14.2  14.2  14.2  14.2  14.2  14.2  14.2  14.2  14.2
   6   8.2  11.2  11.2  11.2  11.4  11.2  11.3  11.3  11.2  12.2  12.4  12.2  12.2  12.3  12.6  14.2  14.2  14.2  14.2  14.2  14.2  14.2  14.2   2.0
   7   8.3  11.4  11.2  11.2  11.4  11.2  11.3  11.3  11.5  12.2  12.2  12.2  12.2  12.2  12.2  14.0  14.0  14.0  13.9  13.9  14.1  14.1  14.1   1.9
   8   7.5  11.2  11.2  11.2  11.2  11.2  11.4  11.3  11.2  12.5  12.5  12.8  12.6  12.6  12.6  12.6  12.7  12.4  12.2  12.2  12.3  12.3  12.3   1.8
   9   4.8  11.2  11.3  11.2  11.2  11.2  11.3  11.3  11.2  13.0  13.0  13.1  13.0  13.1  13.0  13.0  13.1  12.9  12.2  12.3  12.3  12.2  12.2   3.4
  10   3.8  10.9  11.3  11.2  11.2  11.3  11.3  11.2  11.4  11.7  13.1  13.1  13.1  13.1  13.2  13.1  13.1  13.1  12.2  12.3  12.2  12.2  12.2   3.8
  11   3.8   9.8  11.2  11.2  11.2  11.3  11.3  11.2  11.3  11.5  13.0  13.0  13.0  13.0  13.0  12.9  12.9  12.9  12.2  12.2  12.2  12.3  12.2  12.2
  12   3.3  10.1  11.2  11.2  11.2  11.3  11.3  11.2  11.4  11.2  12.6  12.9  12.5  12.5  12.5  12.4  12.4  12.4  12.2  12.3  12.2  12.2  12.2  12.2
  13     .   8.0  11.5  11.2  11.2  11.4  11.3  11.3  11.4  11.3  12.2  12.3  12.2  12.2  12.2  12.2  12.2  12.3  12.2  12.2  12.1  12.1  12.3  11.4
  14   7.4  11.9  11.3  11.2  11.3  11.2  11.4  11.2  11.4  12.2  12.3  12.2  12.4  12.3  12.2  12.2  12.2  12.2  12.2  12.2  12.2  12.2  12.3  12.2
  15   7.3  11.4  11.3  11.3  11.3  11.2  11.4  11.2  11.4  11.9  12.3  12.2  12.3  12.2  12.3  12.3  12.2  12.2  12.2  12.2  12.2  12.2  10.4  10.8
  16   6.5  11.5  11.3  11.3  11.3  11.2  11.3  11.2  11.4  12.0  12.2  12.2  12.2  12.2  12.2  12.3  12.2  12.2  12.2  12.2  12.2  12.2   9.3  10.4
  17   6.3  12.0  11.3  11.2  11.3  11.2  11.4  11.2  11.4  11.4  12.2  12.2  12.2  12.2  12.2  12.3  12.3  12.2  12.3  12.1  12.2  12.3   9.5  10.3
  18   5.3  11.9  11.3  11.3  11.2  11.2  11.2  11.2  11.2  12.2   7.8   7.8   7.8   7.9   7.9  10.5   9.5   9.4   9.6   9.4   9.4   9.4   9.4  11.2
  19   6.9  11.5  11.3  11.3  11.2  11.2  11.2  11.3  11.3  11.9   6.3   7.9   7.9   7.3   7.1  10.9  10.1  10.6  10.6  10.7   9.5   9.5   9.7   9.8
  20   3.1  10.6  11.0  11.7  11.9  11.4  11.2  11.1  11.1   4.8     .     .     .   3.2   4.1   4.4   6.3   9.1   9.1   9.1   9.2   9.2   9.2   9.2

In words: a block cut into four quarters by a cross-shaped middle, like its twin next door at number 14. South part, v 0 to 9: roof y 11.3, with raised edges to y 12.2 at the south-west corner (u 0 to 2, v 1 to 8). Middle and most of the rest: flat roof y 12.2 (u 2 to 17, v 9 to 23). Over the north-west quarter stands an extra glazed storey with a round (barrel) metal roof: walls from y 9.7 to 11.7, crown of the roof y 14.2 around u 5 to 7, for u 0 to 8, v 15 to 23. A glass skylight over the hall in the middle to y 13.1 (u 8 to 11.5, v 9 to 17). North-east corner lower: y 9.3 (u 17.5 to 20, v 15 to 23.5), and y 7.7 at u 17.5 to 19, v 9 to 15.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- west-middle.jpg, west-north.jpg, west-south.jpg: plane u = 0, t = 23.5 - v (three standpoints; use for each part the one that looks at it squarely)
- south-far.jpg, south-far-2.jpg, south.jpg: plane v = 0, t = u; a hedge or a wall hides the lowest 1.8 m
- north.jpg: plane v = 23.5, t = 20 - u, taken from the side and smeared: only good for the outline: a nearly blank block wall with the glazed top storey at the right
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
East side: NO good photo (photos/south-east.jpg shows a little). Keep it like the west side, simple, and write "no photo".
Do not model the garden wall, hedge, fences, bikes or trees.
Read also trial notes in the finished twin, scripts/landmarks/willem-witsenstraat-14-builder.ts: the same architect, blocks, bays, awnings and stair windows. Reuse its small functions by copying them into your file (do not import from it), but take all places and sizes from THIS building's photos.
Typical: sandy grey concrete blocks above, the same blocks painted off-white grey at the foot (up to y about 3.3); long white window bays hanging out on thick concrete floors; on the street a stair in the middle, v about 9 to 15: outside steps behind a painted stepped wall below, a sloping concrete underside, and tall white stair windows that step down; two storeys of wide classroom windows on both sides; on the south side a blank block wall above and two window bays with red sloping awnings at y about 5 to 7, a small balcony between them, and a recessed entrance under it. Do the awnings as solid sloping slabs 5 cm thick with a short front flap. Colours: brick (bare sandy blocks), stone (off-white painted blocks), concrete (lintels, bay floors, copings), white (frames and strips), red (awnings), green (grey-green balcony), copper (grey steel and the round metal roof), slate (flat roofs), dark, glass.
