# Tweede Boerhaavestraat 47 to 51, Amsterdam-Oost: long red brick school building of 1899 with yellow brick bands and big white windows, three storeys and a set-back glass and metal top storey (BAG pand 0363100012236586)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/tweede-boerhaavestraat-51-frame.ts` gives native ground points. `u` runs along the street front from the WEST end (u = 0) to the EAST end (u = 64.7). `v` runs from the street front (v = 0) back to the garden (v up to 20.8). Houses touch both ends.

Outline from the land register (u,v): (64.66,0.66) (64.67,4.01) (62.29,4.01) (62.31,13.76) (64.68,13.75) (64.69,17.6) (63.6,17.6) (62.32,17.6) (62.32,18.21) (55.21,18.22) (55.2,15.44) (48.47,15.44) (48.47,11.9) (41.78,11.91) (41.8,20.78) (34.62,20.79) (34.61,17.6) (30.25,17.61) (30.26,20.8) (23.07,20.8) (23.05,10.57) (20.48,10.57) (20.48,12.01) (16.54,12.01) (16.55,15.37) (10,15.38) (10.01,18.14) (2.44,18.14) (2.44,17.56) (0.2,17.55) (0.2,17.43) (0.06,17.43) (0.05,13.54) (-0,0.74) (0.09,0.72) (2.47,0.74) (2.47,0.27) (9.3,0.33) (9.31,0.01) (16.51,0.02) (16.52,0.34) (30.21,0.34) (30.21,0.66) (34.59,0.66) (34.57,0.01) (41.75,0.01) (41.76,0.34) (51.85,0.34) (51.85,0.23) (54.65,0.24) (55.13,0) (62.28,0) (62.28,0.66) (64.66,0.66)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5  20.5
   0  13.6  13.5  15.3  15.2  15.3   4.8   4.0   4.4   3.0   1.8   1.7   2.0   4.5  11.3  11.2  11.2  11.1  10.5   1.2   1.9   1.5
   2  13.7  13.7  13.7  14.3   3.4   3.3   3.2   3.2   3.2   3.2   3.2   3.3   3.4   3.2  14.0  13.7  13.6   3.1     .     .     .
   4  15.2  15.3  18.2  18.3  18.5  18.5  18.6  18.7  18.8  19.0  19.1  19.2  19.2  19.4  19.6  19.6  19.7  16.5     .     .     .
   6  15.2  18.1  18.2  18.5  18.4  18.5  18.6  18.7  18.9  18.9  19.1  19.2  19.3  19.4  19.5  19.6  19.7  18.5     .     .     .
   8  15.2  17.9  18.2  18.9  18.5  18.5  18.6  18.7  18.8  18.9  19.0  19.2  19.3  19.4  19.5  19.6  19.7  19.8   5.5     .     .
  10  15.2  17.9  18.2  18.3  18.4  18.5  18.7  18.8  18.8  18.9  19.0  19.2  19.3  19.4  19.4  19.6   8.5  13.4   5.2   1.5     .
  12  15.2  18.0  18.2  18.3  18.4  18.5  18.5  18.4  18.2  18.1  18.0  18.0  17.9  17.7  15.9   3.6   4.1   3.5   4.5     .     .
  14  15.2  18.1  18.2  18.3  18.4  18.5  18.5  18.4  18.3  18.2  13.7  13.7  14.4  13.7  13.8   8.5   1.5     .     .     .     .
  16  15.2  18.1  18.2  18.4  18.5  18.5  18.5  18.4  18.3  18.2  13.9  13.7  13.7  13.7  13.7   1.6     .   1.0     .     .     .
  18  15.4  18.0  18.2  18.3  18.6  18.6  18.5  18.4  18.3  18.2  13.8  12.4     .     .     .     .     .     .     .     .     .
  20  15.7  18.0  18.1  18.3  18.8  18.5  18.5  18.4  18.2  18.2  14.0  13.1     .     .     .     .     .     .     .     .     .
  22  17.5  18.0  18.2  18.3  18.8  18.5  18.5  18.4  18.3  18.2     .     .     .     .     .     .     .     .     .     .     .
  24  17.2  18.1  18.2  18.5  18.8  18.5  18.5  18.4  18.3  18.2  15.3  15.2  15.2  15.2  15.2  15.2  15.2  13.5   5.5   5.5   4.0
  26  16.0  18.1  18.2  18.4  18.5  18.6  18.5  18.4  18.3  18.2  15.4  15.2  15.2  15.2  15.2  15.2  15.2  15.2   5.5   5.5   4.6
  28  15.2  18.1  18.2  18.3  18.5  18.6  18.5  18.4  18.3  18.2  15.5  15.2  15.2  15.2  15.2  15.2  15.2   9.6   5.5   5.5   5.4
  30  15.2  18.0  18.2  18.3  18.4  18.6  18.5  18.4  18.3  21.6  21.7  21.6  15.2  15.2  15.2  15.2  14.9  14.6   5.7   5.2   2.6
  32  15.2  17.8  19.1  19.2  19.2  19.2  18.5  18.4  21.6  21.6  21.6  21.7  10.2  12.4  13.7  13.7  13.7   4.5     .     .     .
  34  15.2  16.9  19.1  19.2  19.2  19.2  18.6  18.4  18.3  18.2  16.7  10.2  10.2  11.3  13.7  13.7  13.7   9.4     .     .     .
  36  15.2  17.7  18.2  18.3  18.4  18.5  18.5  18.4  18.3  18.2  18.1  14.1  14.1  14.1  14.1  14.1  14.1  12.6  10.2   5.5   4.6
  38  15.2  17.3  18.2  18.3  18.4  18.5  18.5  18.4  18.3  18.2  18.0  14.1  14.1  14.1  14.1  14.1  14.0  14.1   5.5   5.5   5.5
  40  15.2  17.2  18.1  18.2  18.7  18.5  18.5  18.4  18.3  18.2  16.3  14.1  14.1  14.1  14.1  14.1  14.1  14.1   5.5   5.5   5.6
  42  15.2  17.9  18.2  18.3  18.6  18.5  18.6  18.4  18.3  18.2  14.9  14.1   8.6   8.6   5.4   9.8  12.1  10.0   5.4   3.5   6.9
  44  15.2  17.9  18.2  18.3  18.8  18.5  18.6  18.5  18.3  18.2  17.0  13.7     .     .     .     .     .     .     .     .   1.8
  46  15.2  17.7  18.2  18.3  18.8  18.5  18.5  18.4  18.3  18.2  18.0  13.7     .     .     .     .     .     .     .     .     .
  48  15.2  17.7  18.1  18.3  18.7  18.5  18.5  18.4  18.3  18.2  14.1  13.7     .     .     .     .     .     .     .     .   2.0
  50  15.2  18.0  18.2  18.3  18.6  18.5  18.5  18.4  18.3  18.2  16.3  13.7  13.7  13.7  13.7   1.9   2.3   2.3     .     .     .
  52  15.2  17.9  18.2  18.3  18.4  18.5  18.6  18.4  18.3  18.2  16.9  13.7  13.7  13.8  13.7   8.1   2.4   2.3     .     .     .
  54  15.2  17.9  18.2  18.3  18.4  18.5  18.5  18.4  18.3  18.2  17.3  13.7  13.7  13.7  13.7   3.0   2.3   2.3     .     .     .
  56  15.2  17.9  18.1  18.2  18.4  18.5  18.5  18.4  18.3  18.2  18.1  14.1  14.1  14.1  14.1  14.1  14.1  14.1     .     .     .
  58  15.2  18.0  18.1  18.2  18.3  18.4  18.5  18.4  18.3  18.2  14.6  14.1  14.1  14.1  14.1  14.0  14.0  14.0     .   7.0     .
  60  15.2  17.2  18.2  18.2  18.3  18.4  18.5  18.4  18.3  18.2  14.9  14.1  14.1  14.1  14.1  14.0  14.0  14.0   5.4  10.9   4.9
  62  15.2  15.8  19.3  19.0  18.5  18.5  18.5  19.3  18.3  18.2  16.4  14.1  14.1  14.1  14.1  14.0  14.0  14.0   2.5   3.0  10.0
  64  13.8  13.7  13.7  13.7   3.3   3.3   3.3   3.3   3.3   3.3   3.4   3.3   3.3   5.6  13.7  13.7  13.7   1.5   7.6   9.9   6.1

In words: the street front ends in a wide white gutter at y 15.2 for u 2.5 to 62.3. About 1.5 m behind it a set-back top storey (new, glass and pale metal, hardly seen from the street) with a nearly flat roof, y 18.1 at the front rising to 18.6 in the middle (v 5 to 6) and falling to 18.2 at v 10. The narrow end parts u 0 to 2.5 and u 62.3 to 64.7 are lower: y 13.7. At the rear wings: u 23 to 30 y 15.2 to v 17.5; u 34.6 to 41.8 y 14.1 to v 17.7; u 10 to 16.5 y 13.7 to v 15.3; u 48.5 to 55 y 13.7 to v 15.4; u 55 to 62.3 y 14.1 to v 18.2; u 0 to 10 y 13.7, v 13.5 to 17.5; the rest of the rear wall is at v about 10.5 to 12. A lift box to y 21.6 at u 29.5 to 32, v 9 to 11.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- front-1.jpg, front-1-2022.jpg: plane v = 0, t = u, u 0 to 17
- front-2.jpg, front-2-2022.jpg: plane v = 0, t = u - 16, u 16 to 35
- front-3.jpg, front-3-2022.jpg: plane v = 0, t = u - 33, u 33 to 50
- front-4.jpg, front-4-2022.jpg: plane v = 0, t = u - 48, u 48 to 64.7
The heights in the 2022 ones read about 4 % too low at the top, in the others about 6 % too high: the gutter is really at y 15.2.
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
Garden side: NO photo, only the aerial. Keep it simple: rows of the same white windows on the three storeys, and write "no photo".
Typical: slightly projecting wide bays with two or four large white windows per storey, each window two tall sashes wide with many small panes under a cross bar; the ground floor and first floor windows stand under shallow brick arches with a yellow filled field, the top ones under flat arches; narrow lines of yellow brick running through at several heights; thin dark sill bands under the first and second floor windows; grey stone foot line at about y 1.4 to 1.6 with purple-brown brick under it; a wide white wooden gutter on top; two recessed plain parts, u 0 to 2.5 and u 30.3 to 34.5, with small paired windows and narrow doors, and the same at the east end; two entrances with dark double doors: at u about 11 under an open grey metal gable canopy, and at u about 53.5 under a pointed white and grey wooden canopy on carved brackets. The building is long: build one window and one bay as functions and place them, so that the whole stays under the triangle limit. Leave out the sunscreens, bikes, cars and trees. Colours: brick (red brick), ochre (yellow brick bands and arch fields), greyBrick (purple-brown foot), white (window frames, gutter), stone (sills and grey foot line), copper (grey metal canopy, pipes and the top storey's metal), green (dark green doors), slate (roofs), dark, glass.
