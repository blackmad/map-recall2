# Rode Kruisstraat 8, Amsterdam-Noord: school gym hall of 1978 (BAG pand 0363100012142124)

All sizes in metres. `y` = 0 is the street level at the front; the grass falls away towards the east end wall to about y = -0.5 at its corner and lower beyond: run all walls down to y = -2.0.

## Plan frame
`P(u, v)` in `scripts/landmarks/rode-kruisstraat-8-frame.ts` gives native ground points. `u` runs along the front from the WEST end (u = 0) to the EAST end wall (u = 28.87). `v` runs from the front of the low part (v = 0) back to the rear wall of the hall (v = 18).

Outline from the land register (u,v): (-0.03,10.46) (-0.03,5.29) (-0.03,0.02) (12.13,-0.01) (14.3,-0.01) (14.3,0.16) (14.22,0.16) (14.23,1.34) (16.59,1.34) (23.34,1.32) (23.38,5.41) (28.41,5.36) (28.4,4.99) (28.86,4.99) (28.87,18.39) (28.45,18.39) (28.45,17.97) (7.57,18.02) (7.57,18.44) (7.15,18.44) (7.14,15.66) (-0.03,15.68) (-0.03,10.46)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- front walls (south-west side): `new Front(b, P(uLow, v), P(uHigh, v))`: left end is the LOW u
- east end wall: `new Front(b, P(28.87, 4.99), P(28.87, 18.39))`: t = v - 4.99
- rear wall (north-east side): `new Front(b, P(28.45, 18), P(7.57, 18))`: left end is the HIGH u
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5
   0   2.6   3.2   2.8   3.2   1.7   2.7   2.9   3.0   3.2   2.4     .   5.9   3.2  10.3   8.0   1.3     .  10.4   9.7
   1   3.2   3.2   3.1   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2  10.1   3.1   3.2  14.6   9.2   2.0
   2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.1   3.8   3.1  11.1   6.2   5.4   1.3
   3   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.1   3.1   3.2   5.4   3.4   6.2
   4   3.3   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   5.0   4.6   4.6
   5   3.3   3.2   3.2   3.2   3.2   3.2   3.5   3.2   3.2   3.3   3.2   3.2   3.2   3.3   3.2   3.2     .   4.4   2.3
   6   3.3   3.2   3.3   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.2   3.3   3.1   3.2   5.1   2.1   2.9
   7   4.5   5.0   3.2   3.2   3.2   3.8   3.3   3.2   3.3   3.6   3.2   3.5   3.2   3.2   3.6   3.2   3.0   2.9     .
   8   4.4   4.2   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.4   3.1
   9   4.7   5.4   3.3   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   4.7   3.4
  10   2.9   3.2   3.2   3.2     .   6.4   6.4   6.4   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   1.3
  11   3.7   3.2   3.2   3.2     .   6.4   6.4   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   4.0
  12   2.7   3.2   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   2.5
  13   2.6   3.1   3.3   3.2   7.3   6.4   6.4   6.4   6.4   6.5   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   2.5
  14   2.2   3.2   3.2   3.2     .   6.4   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.6   3.0
  15   1.7   1.9   3.2   3.2   3.1   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.6   3.3
  16     .     .   3.2   3.2   3.2   6.4   6.5   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   5.2
  17     .   1.2   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   4.6
  18     .     .   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   3.9
  19   1.0   2.4   3.2   3.2   3.3   6.4   6.4   6.4   6.4   6.4   6.5   6.5   6.4   6.5   6.5   6.5   6.5   5.5   2.1
  20   1.6   2.7   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   4.9
  21     .   2.9   3.2   3.2   3.2   6.4   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   3.0
  22   1.7   2.7   3.2   3.2   3.2   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   3.2
  23   1.5   2.7   3.2   3.2   3.2   6.4   6.4   6.4   6.5   6.5   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.0
  24     .   2.0   1.7   2.2     .   4.2   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.6   2.5
  25     .     .   1.5   2.4   1.7   6.2   6.5   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.6   4.1
  26     .     .     .   2.0     .   6.2   6.4   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   3.7
  27     .     .     .     .     .   3.6   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   5.5
  28     .     .     .     .     .   3.3   6.4   6.4   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.5   6.4   4.6

In words: a low flat-roofed part, top y 3.15 (u 0 to 14.3 from v 0 to 15.7 west of the hall and in front of it; u 14.3 to 23.3 from v 1.34 to 5.4), and the hall, flat roof y 6.45, u 7.1 to 28.87, v about 5.2 to 18.4. The two end walls of the hall (u 7.15 to 7.57 and u 28.45 to 28.87) are pale brick slabs that stand 0.4 m proud of the long walls. A square red-brick chimney with a metal cap at about u 12.8, v 4.6 (just before the hall wall), top about y 7.5.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- front.jpg, front-2025.jpg: plane v = 0, t = u. The low wall for u 0 to 14.3 is on the plane; the part from u 14.3 on stands 1.34 behind it and the hall 5.2 behind it, so the hall there looks 28 % smaller and shifted
- north.jpg, north-2024.jpg: plane v = 18.4, t = 28.9 - u
- east.jpg: plane u = 28.87, t = v - 5
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
West side: mostly behind a tree; it is a plain low red-brick wall with a recess: no windows were seen, write "no photo".
Typical: a deep dark green panelled roof edge (panels about 2 m long, narrow joints) all along both long sides of the hall, a band of high windows straight under it with pale posts, white panels from ground to window band next to the end walls, pale metal coping on the low part, two white doors in the low front, zinc rainwater pipes. Leave out the graffiti. Colours: brick (red brick), greyBrick (pale end walls), green (dark roof edge), white (posts, panels, doors), stone (pale coping), slate (flat roofs), copper (zinc pipes), dark, glass.
