# Corantijnstraat 2, Amsterdam-West: yellow brick primary school of 1924 in the Amsterdam School manner, almost the same mirrored left to right, with two sculpted end fronts (BAG pand 0363100012080308)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/corantijnstraat-2-frame.ts` gives native ground points. `u` runs along the long side that faces the playground (SOUTH) from its WEST end (u = 0) to its EAST end (u = 52.4). `v` runs from that side (v = 0) back to the north side (v = 15.1). The two short ends are the famous fronts: the east one on the tram street, the west one on the Corantijnstraat.

Outline from the land register (u,v): (52.43,15.13) (51.19,15.19) (48.98,15.1) (48.98,11.73) (34.33,11.73) (34.33,15.1) (31.15,15.1) (19.18,15.1) (18.14,15.1) (18.14,11.73) (3.49,11.73) (3.49,15.14) (0,15.14) (0.04,9.75) (0.12,0) (21.42,0) (23.61,0) (28.9,0) (31.06,0) (52.15,0) (52.34,0) (52.43,15.13)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5
   0     .     .     .     .     .     .     .     .     .     .   1.7     .     .     .     .  15.1
   2   4.5   4.8   7.6  13.5  13.6  15.5  14.6  12.4  12.4  13.2  15.4  13.2  13.2  13.2  15.2  15.7
   4  13.6  13.6  13.5  13.5  13.5  13.5  13.9  12.3  12.3  12.7  13.0  13.1  12.7   9.4   3.9  15.2
   6  13.6  13.5  13.5  13.5  13.5  13.5  13.5  12.2  12.2  12.2  12.2  12.0     .     .   1.1  15.2
   8  11.3  13.5  13.5  13.5  13.5  13.5  13.5  12.2  12.2  12.2  12.2  12.2     .     .     .  15.0
  10  11.2  13.5  13.5  13.5  13.5  13.5  14.4  12.2  12.2  12.2  12.2  12.2     .     .     .   2.8
  12  13.6  13.5  13.5  13.5  13.5  13.5  14.4  12.2  12.2  12.2  12.2  12.2     .     .     .     .
  14  13.6  13.5  13.5  13.5  13.5  13.5  14.3  12.2  12.2  12.2  12.2  12.2     .     .     .     .
  16  13.5  13.5  13.5  13.5  13.5  13.5  13.5  12.2  12.2  12.2  12.2  12.1     .   4.6   3.0   2.1
  18  11.4  13.5  13.5  13.5  13.5  13.5  13.5  12.3  12.2  12.2  12.1  12.1     .     .     .   4.7
  20  13.9  15.2  15.1  15.1  13.5  13.5  13.4  12.3  12.2  12.2  12.2  12.2  12.2  12.2  12.2   2.7
  22  12.0  15.2  15.1  15.3  13.6  13.9  13.5  12.3  12.2  12.2  12.2  12.2  12.2  12.2  12.2   2.7
  24   8.9   9.3   8.9  13.5  13.5  13.5  13.5  13.5  13.5  13.5   6.6   4.9   4.9   4.9   4.9   2.7
  26   8.9   8.9  10.0  13.5  13.5  13.5  13.5  13.5  13.5  13.5   4.9   4.9   4.9   4.9   4.9   2.7
  28   6.6   8.9   8.9  13.8  13.5  13.5  13.5  13.5  13.5  13.5  12.8   4.9   4.9   4.9   4.9   5.1
  30   9.0   9.1   9.0  13.5  13.5  13.5  13.5  13.5  13.5  13.5   6.1   4.9   4.9   4.9   4.9   3.3
  32   7.3  13.8  15.2  15.3  13.5  13.5  13.5  12.2  12.2  12.2  12.2  12.2  12.2  12.2  12.2     .
  34  15.1  15.2  15.2  15.3  13.6  13.9  13.4  12.3  12.2  12.2  12.2  12.2  12.2  12.2  12.2   7.6
  36  13.6  13.5  13.5  13.5  13.6  13.5  13.5  12.4  12.2  12.2  12.2  12.2   2.6     .     .     .
  38   8.0  13.5  13.5  13.5  13.5  13.5  13.5  12.6  12.2  12.2  12.2  12.2   5.0     .     .     .
  40  12.7  13.5  13.5  13.5  13.5  13.5  13.5  12.5  12.2  12.2  12.2  12.2   6.2     .     .   4.3
  42  13.6  13.5  13.5  13.5  13.5  14.7  14.2  13.3  12.2  12.2  12.2  12.2  11.0     .  12.5  11.6
  44  13.4  13.5  13.5  13.5  13.5  13.5  14.0  13.5  12.2  12.2  12.2  12.2  12.2     .   9.9   9.2
  46  11.3  13.6  13.5  13.5  13.5  13.5  13.5  12.8  12.2  12.2  12.2  12.2  11.2     .   8.8   9.3
  48   9.2  13.6  13.5  13.5  13.5  13.5  13.5  12.8  12.2  12.2  12.2  12.1  11.4     .  12.8  12.8
  50  13.4  13.6  13.5  13.5  13.5  13.5  13.5  12.7  12.4  12.4  13.3  13.2  13.2  13.2  13.2  12.9
  52   5.2   6.3  11.8  13.5  13.5  14.4  14.7  12.4  11.2  11.9  15.4  15.5  13.2  13.2  13.6  12.7

In words: three storeys. The classroom part on the playground side, v 0 to about 7.5, has its roof at y 13.5. The strip behind it, v 7.5 to 11.7, has its roof at y 12.2 (parapet about 12.6). The middle, u 24 to 31, steps back on the playground side: y 8.9 for v 0 to 3 and y 13.5 behind it to v 10; at the rear of the middle, u 23.5 to 31, a lower part at y 4.9, v 10.5 to 15.1; the two stair wings beside it, u 18.1 to 23.6 and u 31 to 34.3, are y 12.2 to v 15.1. Two square wall towers beside the middle rise to y 15.2: u 19.5 to 23.4 and u 31.5 to 35, v 0.5 to 3.5. At both ends the end front is higher and more sculpted than the roof behind it (depth about 3.5 m, u 0 to 3.5 and u 49 to 52.4): it runs the full width v 0 to 15.1, with parapets at y 13.3 to 14 beside two narrow brick fins that rise to about y 15.4 at v about 5.3 and v about 9.8.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- east.jpg, east-2021.jpg, east-2024.jpg: plane u = 52.4, t = v (the 2024 one is overexposed but shows the relief)
- west.jpg, west-2021-12.jpg, west-2024.jpg: plane u = 0, t = 15.2 - v
- south-right.jpg, south-right-2.jpg: plane v = 0, t = u - 26, taken from the side
- south-left.jpg: plane v = 0, t = u, taken from the side, sharp for t 0 to 12 only. The south side is the same mirrored about u = 26.2
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
North side: NO photo, only the aerial. Keep it simple: rows of small white windows, three storeys, and write "no photo".
Typical, on both end fronts: a brown brick foot (y 0 to about 1.9) and yellow brick above; low in the middle a wide white window with five horizontal bars; a heavy band of brick at y 3.8 to 5.3 that stands out about 0.5 m and has a dark cap, with two rounded brick boxes under it left and right of the middle window; above it the front steps back; in the middle a tall white stair window with a rounded sill in a deep slot between the two fins, going up to about y 12; left and right white box windows that stand out of the wall near the top (about y 9.6 to 11.2) and small white windows lower down (about y 5.6 to 6.6); small dark stone blocks where the bands end. On the playground side: per storey two very wide white windows left and two right (each about 5 m wide, three groups of panes), sills about y 1.6, 5.8 and 10, plain yellow brick between them. Leave out the graffiti, bikes, trees, fence and sunscreens. Colours: brick (yellow brick), greyBrick (the brown foot), white (window frames), stone (dark grey caps and blocks), red (brown-red doors), copper (grey pipes), slate (flat roofs), dark, glass.
