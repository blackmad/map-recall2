# Floraweg 170, Amsterdam-Noord: low flat-roofed secondary school of brown brick piers with painted wall panels between them, big flowers in pale blue and green (BAG pand 0363100012117753)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/floraweg-170-frame.ts` gives native ground points. `u` runs along the south front on the Floraweg from its WEST end (u = 21.2) to its EAST end (u = 65). `v` runs from there back to the north (v up to 65). The west side of the main block is u = 9.3.

Outline from the land register (u,v): (64.97,31.4) (64.98,46.12) (54.96,46.12) (54.96,43.79) (49,43.79) (36.55,43.8) (29.2,43.81) (29.2,48.41) (33.51,48.41) (33.51,60.2) (29.21,60.2) (29.22,65.25) (4.29,65.24) (4.29,65.19) (4.29,60.2) (0,60.2) (0.01,48.5) (4.3,48.5) (4.3,43.58) (9.27,43.59) (9.27,35.99) (10.21,35.99) (10.21,31.77) (9.27,31.77) (9.27,31.38) (9.28,29.85) (9.28,25.81) (9.28,12.01) (22.54,12.02) (22.54,7.82) (21.25,7.82) (21.19,0.04) (21.38,0.02) (24.15,0.02) (52.89,0) (53,0) (53,1.29) (57.19,1.3) (57.19,0.01) (64.97,0) (64.97,31.4)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   3.5   6.5   9.5  12.5  15.5  18.5  21.5  24.5  27.5  30.5  33.5  36.5  39.5  42.5  45.5  48.5  51.5  54.5  57.5  60.5  63.5
   0     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .
   3     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .   5.2   5.1   5.1   5.1     .     .
   6     .   2.7   4.5     .     .     .     .     .     .     .     .     .     .     .     .   9.3   9.3   9.3   9.3   9.2   9.2   9.2
   9   2.4   8.7   5.2     .     .     .     .     .     .     .     .     .     .     .     .   9.3   9.3   9.3   9.2   9.2   9.2   9.2
  12   7.1     .     .     .   7.2   7.5   7.5   7.5   7.5   7.5   7.5   5.1   5.1   5.1   5.2   9.3   9.3   9.3   9.2   9.2   9.2   9.2
  15     .     .     .     .   6.1   7.5   7.5   7.5   7.5   7.5   7.5   5.1   5.0   5.0   6.3   9.3   9.3   9.2   9.2   9.2   9.2   9.2
  18     .     .     .     .   1.8   7.5   7.5   7.6   7.5   7.5   7.5   5.1   5.0   5.0   5.4   9.3   9.3   9.3   9.3   9.2   9.2   9.1
  21   2.1   2.1   2.0     .   6.4   7.5   7.5   8.5   7.5   7.5   7.6   5.1   5.1   5.9   5.2   9.3   9.3   9.3   9.2   9.2   9.2   9.1
  24   3.7   7.5   7.5   7.5   7.5   7.5   7.5   8.6   7.5   7.5   7.6   5.2   5.1   5.4   5.1   9.3   9.3   9.3   9.2   9.2   9.2   9.2
  27   6.2   7.5   7.5   7.5   7.6   7.5   7.6   7.7   7.6   7.8   7.7   8.2     .   5.1   5.3   9.3   9.3   9.3   9.2   9.2   9.2   9.2
  30   7.5   7.5   7.5   7.5   7.6   9.2   9.3   8.7   7.7   7.6   7.8   8.2   8.6   5.2   5.1   2.1   5.4   5.2   6.7   5.5     .   1.4
  33   4.7   7.5   7.5   7.6   7.6   9.9   8.7   8.0   8.7   7.5   8.0   8.6   8.5   5.2   5.5     .   5.1   5.1   5.1   5.1     .     .
  36   1.9   7.5   7.5   9.9   7.7   9.9   7.6   7.6   8.5   7.5   7.5   7.5   7.5   7.5   7.5     .     .     .     .     .     .     .
  39   7.5   7.5   7.5   8.9   7.5  10.0   7.6   7.6   8.1   7.6   7.5   7.5   7.5   7.5   7.5     .     .     .     .     .     .     .
  42   7.5   7.5   7.5   8.8   7.6  11.3   7.7   7.6   7.7   7.5   7.6   7.6   7.5   7.5   7.5     .     .     .     .     .     .     .
  45  10.1   7.5   7.5   7.7   7.6  11.3   7.6   7.7   8.8   7.6   7.6   7.5   7.5   7.5   7.5     .     .     .     .     .     .   1.4
  48   7.7   7.5   7.5   7.6   7.6   8.1   7.6   7.6   7.6   7.6   7.6   7.5   7.5   7.5   7.5     .     .     .     .     .     .   4.8
  51   7.5   7.5   7.5   7.6   7.6   7.6   7.6   7.6   7.6   7.6   7.5   7.5   7.5   7.5   7.4     .     .     .     .     .     .     .
  54   4.4   7.5   7.5   7.6   7.6   7.6   7.6   7.6   7.6   7.5   7.5   3.9   3.9   3.9   3.9     .     .     .     .     .     .   3.1
  57     .   7.5   7.5   7.6   7.5   7.6   7.6   7.6   7.5   7.5   7.5   3.8   3.9   3.8   3.8   3.8     .     .     .     .     .   2.9
  60   7.5   7.5   7.5   7.5   7.6   7.5   7.5   7.5   7.5   7.5   7.5   3.9   3.8   3.9   3.8   3.8     .     .     .     .     .   2.5
  63   7.5   7.5   7.5   7.5   7.5   7.5   7.5   7.5   7.5   7.5   7.5   3.8   3.8   3.8   3.8   3.8     .     .     .     .   4.9   8.2

In words: MAIN BLOCK, two storeys, flat roof y 7.5: v 0 to 32 for u 21.2 to 65 (starts at v 12 for u 9.3 to 21.2, a step back), and on to v 43.8 for u 36.5 to 49. NORTH-EAST corner, u 54 to 65, v 32 to 46: one storey, y 3.9. NORTH-WEST part, u 10 to 34, v 32 to 43.8: one storey, y 5.1. SPORTS HALL, u 4.3 to 29.2, v 43.8 to 65.2: y 9.3, with one-storey wings y 5.2 on its west side (u 0 to 4.3, v 48.5 to 60.2) and its east side (u 29.2 to 33.5, v 48.4 to 60.2). On the main roof: a plant room about u 29 to 47, v 14.5 to 17, up to y 10 to 11 (grey metal box), and white air ducts about 0.8 m high: only two or three simple boxes.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- south-left.jpg, south-left-2.jpg, south-left-2021.jpg, south-left-2020.jpg: plane v = 0, t = u - 21.2, u 21.2 to 43. A road sign hides a bit in each, at another place
- south-right.jpg, south-right-2020.jpg: plane v = 0, t = u - 43, u 43 to 65
- east.jpg, east-2020.jpg, east-2021.jpg: plane u = 65, t = v, v 0 to 30, taken from the south: sharp up to t about 20, after that repeat the rhythm to v 46
The step in the south front between u 53 and 57.2 lies 1.3 m back (panel wall with the double doors).
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
WEST side: photos/west.jpg, west-far.jpg, south-west-far.jpg, behind a fence and trees: the same rhythm as the south front: brick piers with panels and window strips between them. There a white sign board with a blue P-like mark on the brick pier at the step (photos/south-west.jpg): a white board with a simple blue shape. NORTH side of the sports hall: pale grey-green metal panels above a dark brick base (photos/north.jpg). Other north walls: NO photo, plain brick with a few windows, write "no photo".
Typical: brown brick piers, 1.5 to 4.5 m wide, standing about 0.3 m in front of the panels; between them, floor to roof, a dark blue-framed window strip with white outer frame on each storey, some lights divided in two at the bottom, and painted flat panels between and above the windows. The panels carry the building: read off which are mostly pale blue, which mostly green, which white with blue. Give every panel its main colour (blue = pale blue, green = fresh light green, white = off-white) and lay a few LARGE flowers and leaves on them as flat shapes 5 cm thick (petals of 0.5 to 1.5 m, blue or white on blue, green on green; at the places the photos show), about 25 flowers in all, each under 60 triangles. The cut-out flowers that stick out over the edge of the panel onto the pier (photos south-1, south-west) are important. Dark blue double doors at u about 54.5 to 56 and u about 61.5 to 63.3 and dark blue single doors on the east side. White rainwater pipes on some piers, a white roof edge line about 0.12 m high.
Leave out fences, trees, signs in the street. Colours: brick (dark brown brick), white (window outer frames, roof edge, white panels), blue (pale blue panels), green (fresh green panels and leaves), red (this name is used here for DARK BLUE: doors, window inner frames), stone (grey sill and foot), copper (pale grey-green metal of the sports hall, pipes, ducts), slate (flat roofs), dark, glass.
