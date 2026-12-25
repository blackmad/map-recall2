# Wognumerplantsoen 2, Amsterdam-Noord: red-brick school of 1927 in the Amsterdam School manner, now gym hall and school "Kairos" (BAG pand 0363100012145699)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.5.

## Plan frame
`P(u, v)` in `scripts/landmarks/wognumerplantsoen-2-frame.ts` gives native ground points. `u` runs along the long street side from the WEST end (u = 0) to the EAST end (u = 57.3). `v` runs from the street side (NORTH, v = 0) back to the gardens (south, v up to 19.2).

Outline from the land register (u,v): (55.97,17.11) (56.63,17.11) (56.65,14.77) (56.51,14.76) (56.55,10.43) (57.29,10.44) (57.31,8.33) (55.15,8.32) (55.17,5.02) (51.87,5) (51.87,5.64) (38.34,5.6) (38.34,3.25) (7.95,3.15) (7.95,2.95) (7.29,2.95) (7.3,2.29) (6.75,2.29) (4.53,2.28) (3.96,2.27) (3.97,0) (-0.01,-0.01) (-0.02,1.6) (-0.03,5.55) (-0.5,5.55) (-0.51,8.15) (-0.04,8.15) (-0.07,14.96) (29.59,14.96) (29.57,19.17) (38.36,19.22) (38.37,17.36) (53.16,17.41) (53.16,16.21) (55.97,16.22) (55.97,17.11)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- north walls (street): `new Front(b, P(uHigh, v), P(uLow, v))`: left end is the HIGH u
- east walls: `new Front(b, P(u, vHigh), P(u, vLow))`: left end is the HIGH v
- west walls: `new Front(b, P(u, vLow), P(u, vHigh))`
- south walls: `new Front(b, P(uLow, v), P(uHigh, v))`

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5
   0     .     .     .     .     .   3.6   3.4   2.9     .     .     .   1.0     .     .     .     .     .   2.0   2.1   2.1
   2   8.3   8.2   8.2   8.2   8.2  11.8  11.6  11.8   9.9   9.8   9.8   9.8   9.8   9.8  10.4     .     .     .     .     .
   4   8.3   8.4   8.2   8.5   8.7  10.6  11.7  14.8  16.4   9.9   9.9   9.8   9.9   9.8  10.1     .     .     .   1.7     .
   6   1.8   2.8  10.1  10.0  10.0   9.9   9.9  10.5   9.9   9.9   9.9   9.9   9.9   9.9  10.4     .     .     .     .     .
   8     .   2.5   3.5   8.1   9.3   8.4   8.2   9.5  10.0   9.9   9.9   9.9   9.8   9.8  10.5     .     .     .     .   1.0
  10     .     .     .   8.0   8.0   8.0   8.0   8.1  10.0   9.9   9.9   9.9   9.9   9.8  10.3     .     .     .     .     .
  12     .     .     .   5.7   7.9   7.9   8.0   8.4   9.9   9.9   9.9   9.9   9.8   9.9  10.1     .     .     .     .     .
  14     .     .     .   8.1   8.0   7.9   8.0   8.5  10.4   9.9   9.9   9.9   9.9   9.9  10.5     .     .     .     .     .
  16     .     .   1.1   8.0   7.9   8.0   8.0   8.0  10.4   9.9   9.9   9.9   9.9   9.9   9.9     .     .     .     .     .
  18     .     .     .   8.1   8.0   8.0   8.0   8.1  10.0  10.0   9.9   9.9   9.9   9.9  10.2     .     .     .     .     .
  20     .     .     .   8.1   8.0   8.0   8.0   8.4  10.5   9.9   9.9   9.9   9.9   9.9  10.2     .     .     .     .     .
  22     .     .     .   8.0   8.2   8.1   8.0   8.0  10.2   9.9   9.9   9.9   9.8   9.8   9.8     .     .   1.1   1.4   1.4
  24     .     .     .   7.1   8.0   8.0   8.0   8.0  10.0   9.9   9.9   9.9   9.9   9.8  10.0     .     .     .     .   1.3
  26     .     .     .   3.9   4.8   8.3   8.0   8.6  10.4   9.9   9.9   9.9   9.9   9.9  10.4     .     .     .     .     .
  28     .     .     .   4.9   4.8   8.2   8.0   8.0  10.1   9.9   9.9   9.9   9.9   9.9   9.9  10.5     .     .     .     .
  30     .     .     .   5.0   4.8   6.6   8.0   8.5  10.4   9.9   9.9   9.9   9.9   9.9   9.9  10.5  10.5   6.5   2.6     .
  32     .     .     .   4.0   4.8   7.0   8.0   8.4   9.9   9.9   9.9   9.9   9.9   9.9   9.9   9.9   9.9  10.5   4.3   4.7
  34     .     .     .   4.2   4.8   8.3   7.9   7.9  10.0   9.9   9.9   9.9   9.9   9.9   9.8   9.9   9.9  10.5   4.3   3.2
  36     .     .     .   3.0   4.8   7.5   7.9   8.0   9.9   9.9   9.9   9.9   9.9   9.9   9.8   9.9   9.8  10.5   4.3   2.7
  38     .     .     .   5.1   4.9   8.1   7.9   8.4   9.9   9.9   9.9   9.9   9.9   9.9   9.8   9.8   9.8  10.5   4.2   4.7
  40     .     .     .     .     .   6.4   7.9   7.9  10.1   9.9  10.0   9.9   9.9   9.9   9.8   9.9   9.8  10.5     .     .
  42     .     .   1.4   1.7     .   2.7   7.9   8.0  10.0   9.9   9.9   9.9   9.9   9.9   9.9   9.9   9.9  10.5     .     .
  44     .     .     .     .     .   3.7   7.9   8.1   9.9   9.9   9.9   9.9   9.9   9.9   9.8   9.9   9.9  10.5     .     .
  46     .     .   1.4     .     .   2.6   7.9   8.0  10.0   9.9   9.9   9.9   9.9   9.8   9.8   9.9   9.9  10.5     .     .
  48     .     .     .     .     .     .   8.1   8.0  10.2   9.9   9.9   9.9   9.9   9.8   9.8   9.9   9.8  10.4     .     .
  50     .     .     .     .     .   4.3   8.0   8.2  10.0   9.9   9.9   9.9   9.8   9.8   9.8   9.8   9.8  10.5     .     .
  52     .     .     .     .     .   3.6   8.0   8.0  10.0   9.9  10.4  16.4   9.8   9.9   9.8   9.8   9.8  10.4   8.0   2.2
  54     .     .     .     .   2.0   3.6   8.0   8.0   8.0   8.0  14.1  14.9  15.2  12.2  12.2  12.2  12.6   9.8     .   4.3
  56     .     .     .     .     .     .     .     .   6.2   6.8   9.7  12.3  12.2  12.3  12.2  12.1  10.3     .   2.9   2.5

In words: main hall block with a flat roof at y 9.9 from about v 8 to 15 (to 16.5 for u 30 to 53), brick parapets up to about y 10.4. In front of it a lower flat-roofed strip at y 8.0 (v 5.6 to 8 for u 40 to 55; v 3.2 to 8 for u 8 to 26). For u 26 to 38 a one-storey part at y 4.8 stands in front (v 3.2 to 5.6) with the y 8.0 strip behind it. West block: y 8.2 for v 0 to 5, a tower at y 11.6 to 11.8 for u 0 to 4, v 5 to 8, a chimney to y 16.4 at about u 4, v 8.5; y 10 for u 5 to 7. East tower: y 12.2 for u 53 to 56.6, v 11 to 16.2, chimney to y 16.4 at u 52 to 54, v 10 to 11; the entrance steps down to y 6.8 and 4.9 at its foot (u 55 to 57.3, v 8.3 to 10.4). South bay: y 9.9 to v 17.4, then a one-storey part at y 4.3 to v 19.2 (u 29.6 to 38.4).

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- north-east.jpg, north-east-2024.jpg, north-east-near.jpg: plane v = 5.6, t = 57 - u, u 57 to 38.3
- north-middle.jpg: plane v = 3.2, t = 38.3 - u, u 38.3 to 22
- north-west.jpg, north-west-near.jpg: plane v = 3.2, t = 24 - u, u 24 to 0 (the west block with the tall stair window stands in front of the plane, the tower and chimney behind it)
- east.jpg, east-2025.jpg: plane u = 56.5, t = 18 - v
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
South and west sides: NO usable photo (gardens and trees). The aerial photo shows orange awnings along the south side. Keep both sides simple and plausible: rows of white windows like the street side, and write "no photo".
Typical of this building: long horizontal bands (ribbed brick courses under the coping, weathered concrete bands and canopies), small white windows between short brick piers with dark caps at the ground floor, the continuous white strip of small windows upstairs that turns the corner at the east entrance, tall white slit windows, stepped towers with chimneys. The boards, posts and play equipment in front are not part of it. Colours: brick (red), stone (weathered concrete bands, canopies and copings), white (all window frames and the white strip), dark (doors, inside of openings), slate (flat roofs), copper (zinc pipes).
