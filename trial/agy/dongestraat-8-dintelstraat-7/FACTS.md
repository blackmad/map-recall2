# Dongestraat 8 and Dintelstraat 5 to 11, Amsterdam-Zuid: large brick Amsterdam School school building of the 1920s: three long wings round a playground, orange tiled roofs, a long white window band under the eaves and two brick towers at the corners (BAG pand 0363100012120896)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/dongestraat-8-dintelstraat-7-frame.ts` gives native ground points. The building is a U that is open to the WEST (Dintelstraat) with the playground in the middle. It has THREE frames, all in this file:
- `P(u, v)` = the SOUTH WING (its long street front faces SOUTH). u from its WEST end (0) to its EAST end (61.6), v from the street wall (v = 1.95; a low part stands forward to v = 0 for u 22.5 to 39.2) to the playground wall (v = 12.95; three small boxes stand forward to v 15.26 at u 21.4 to 27.9 and u 33.9 to 40.4).
- `PN(u, v)` = the NORTH WING. u from its WEST end (0) to its EAST end (61), v from the PLAYGROUND wall (v = 0; a low part stands forward to v = -1.93 for u 22.4 to 39.2) to the garden wall (v = 11.03; low parts to v 16.5 for u 22.4 to 39.2).
- `E(t, d)` = the EAST WING on the Dongestraat, which is CURVED: t = metres along the curved street wall from SOUTH to NORTH (t 8 to 54), d = metres behind that wall, towards the playground (WEST). Negative d is in front of it, in the street garden. The curve is hollow as seen from the street (radius 134 m). Build it from straight pieces of 4.6 m (10 pieces, t 8 to 54): `new Front(b, E(t0, 0), E(t1, 0))`.

Outline from the land register (u,v): south wing P: (0,1.95) (22.48,1.94) (22.48,0) (39.22,0) (39.22,1.9) (61.6,1.9) (61.6,4.86) (63.3,6.1) (67.6,7.2) (67.6,10.6) (71,13.6) (79.1,13.6) (79.1,18.6) (71,18.6) | the rest of the outline follows the three frames as described below

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- south wing, street: `new Front(b, P(uLow, v), P(uHigh, v))`; playground side: `new Front(b, P(uHigh, 12.95), P(uLow, 12.95))`; west end: `new Front(b, P(0, 12.95), P(0, 1.95))`
- north wing, playground side: `new Front(b, PN(uLow, 0), PN(uHigh, 0))`; garden side: `new Front(b, PN(uHigh, 11.03), PN(uLow, 11.03))`; west end: `new Front(b, PN(0, 11.03), PN(0, 0))`
- east wing, street: `new Front(b, E(tLow, 0), E(tHigh, 0))`; playground side: `new Front(b, E(tHigh, d), E(tLow, d))`

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
SOUTH WING, P(u, v)
 u\v   0.0   1.0   2.0   3.0   4.0   5.0   6.0   7.0   8.0   9.0  10.0  11.0  12.0  13.0  14.0  15.0  16.0
   0     .     .     .   6.9     .   1.8     .  12.7     .     .     .     .     .     .     .     .     .
   4     .     .   3.6  12.2  13.0  13.9  14.8  15.6  15.8  15.0  14.1  13.3  12.4  11.6     .     .     .
   8     .     .   7.3  12.3  13.1  14.0  14.8  15.7  15.7  14.8  14.0  13.1  12.2  11.5     .     .     .
  12     .     .   6.8  12.3  13.3  14.1  14.9  15.9  15.6  14.7  13.9  13.0  12.1  11.7     .     .     .
  16     .     .   8.7  12.4  13.3  14.2  15.1  16.0  15.5  15.1  14.2  13.3  12.4  11.6     .     .     .
  20     .     .   7.4  12.7  13.5  13.9  14.8  15.6  15.7  14.9  14.0  13.2  12.2  11.5     .     .     .
  24   3.9   4.6   7.6  12.3  13.1  14.1  14.9  15.8  15.7  14.8  13.9  13.0  12.1  11.4     .     .     .
  28   2.1   4.6   9.5  12.4  13.2  14.1  15.0  15.9  15.6  14.6  13.8  12.9  12.0  11.4     .     .     .
  32   3.8   4.6   9.8  12.5  13.4  14.3  15.1  16.1  15.5  14.5  13.8  12.7  12.4  11.5     .     .   5.1
  36     .   4.6   9.4  12.2  13.1  14.0  14.9  15.8  15.7  14.9  14.1  13.1  12.3  11.4     .     .     .
  40     .   3.2   5.8  12.4  12.8  13.6  14.5  15.4  16.1  15.1  14.3  13.4  12.5  11.7     .     .   9.9
  44     .     .   2.1  12.1  12.9  13.8  14.6  15.6  16.0  14.9  14.2  13.3  12.5  11.7     .     .   5.3
  48     .     .   4.1  12.2  13.0  13.9  14.7  15.6  15.9  14.9  14.0  13.2  12.3  11.6     .     .     .
  52     .     .   6.3  11.5  13.2  14.0  14.9  15.8  15.8  14.8  13.9  13.1  12.8  11.7     .     .     .
  56     .     .   4.9  11.5  13.3  14.1  15.0  15.9  16.0  15.1  14.3  13.4  12.5  11.8     .     .     .
  60     .     .   5.7  12.5  13.0  13.8  14.7  15.5  15.9  15.1  14.1  13.2  12.5   4.7     .     .     .
  64     .     .     .     .     .     .   4.5  19.7  17.2  21.7  23.2  23.5  22.3  20.9  14.2  13.4  13.1
  68     .     .     .   1.1   1.7     .   1.3   1.2  15.3  22.0  21.3  22.2  21.7  17.8  15.1  14.9  15.3
  72     .     .     .   3.5   3.5   2.3   3.5   3.1   2.5   3.5   2.7   4.1   5.8   6.0   4.3  10.3   9.4
  76     .     .     .     .     .     .     .     .     .     .     .     .     .     .   3.2   4.4   5.2

NORTH WING, PN(u, v)
 u\v  -3.0  -2.0  -1.0   0.0   1.0   2.0   3.0   4.0   5.0   6.0   7.0   8.0   9.0  10.0  11.0  12.0  13.0  14.0  15.0  16.0
   0   3.2   1.5     .     .     .     .     .   4.3  13.6  12.0     .     .     .     .     .     .     .     .     .     .
   4   2.9   1.3     .   9.6  10.5  13.1  14.0  14.8  15.6  15.9  15.0  14.2  13.2  11.5   6.1     .     .     .   1.3   1.3
   8     .     .     .   6.4  12.1  13.0  13.8  14.7  15.6  15.9  15.1  14.2  13.3  12.5   2.4     .     .     .     .     .
  12     .     .     .   1.8  11.8  12.8  13.7  14.6  15.4  16.1  15.2  14.3  13.5  12.6   9.7     .     .     .     .     .
  16     .     .     .   5.6  12.3  13.2  14.0  14.9  15.7  15.7  14.9  14.0  13.2  12.3   5.3     .     .     .     .     .
  20     .     .   1.0   4.7  11.3  13.1  13.9  14.8  15.7  15.8  15.0  14.1  13.2  12.4   7.6     .     .     .     .     .
  24     .     .   4.6   6.9  12.0  12.9  13.8  14.7  15.5  16.0  15.0  14.2  13.5  12.6  11.7   8.4   8.4   3.2   2.6   2.6
  28     .   4.1   4.5   7.8  12.4  13.2  14.1  15.0  15.9  15.6  14.8  13.9  13.1  12.2  11.3   4.7   4.6   4.6   3.9     .
  32     .   2.1   4.5   8.4  12.3  13.1  14.0  14.9  15.7  15.7  14.9  14.0  13.2  12.4   7.6   4.6   4.7   4.6   3.1     .
  36     .     .   3.1   9.1  12.2  13.0  13.9  14.7  15.6  15.9  15.0  14.2  13.3  12.5  11.0   8.5   8.5   6.6  10.3   4.9
  40     .   2.6   1.2   7.0  12.5  13.3  14.2  15.0  15.9  15.6  14.7  13.9  13.0  12.2  11.2   8.7   7.5   2.9   3.5   1.7
  44     .   1.2   1.7   1.2  11.2  12.8  13.6  14.5  15.4  16.2  15.2  14.4  13.5  12.7  10.0     .     .     .     .     .
  48     .   1.0   2.3     .  10.6  12.7  13.5  14.4  15.2  16.1  15.3  14.6  13.6  12.9  11.4   3.1     .     .     .     .
  52     .     .     .   7.3   9.5  13.0  13.8  14.7  15.5  15.9  15.0  14.2  13.4  12.6   7.7     .     .     .     .     .
  56     .     .     .   5.4  11.9  12.9  13.7  14.5  15.4  16.0  15.1  14.3  13.5  12.7   9.8     .     .     .     .     .
  60     .     .     .   3.1   9.9  12.8  13.6  14.5  15.3  16.1  15.3  14.4  13.6  12.7  11.0     .     .     .     .     .
  64  13.5  13.4  14.1  18.9  22.1  23.4  23.5  22.1  16.9  11.9  10.1  10.8  11.5  11.3  11.2   8.9   8.9   8.9   8.9   8.9
  68  14.9  15.0  15.1  16.1  20.1  20.8  20.8  21.5  19.1  11.3  10.0  10.7  11.4  11.4  10.6  10.0  10.0  10.1  10.1  10.2

EAST WING, E(t, d): rows t, columns d
 u\v  -8.0  -7.0  -6.0  -5.0  -4.0  -3.0  -2.0  -1.0   0.0   1.0   2.0   3.0   4.0   5.0   6.0   7.0   8.0   9.0  10.0  11.0  12.0  13.0  14.0  15.0
   2     .     .     .     .     .     .     .     .  12.1  13.0  13.9  20.7  21.7  22.1  21.7  22.3  21.9  20.3  12.2  12.5  12.3  12.5  12.8  12.5
   6   4.0   5.0   4.9   5.0   4.9   5.2   5.0   8.7  12.1  13.2  14.1  15.2  16.1  15.2  14.2  13.6  12.7  11.6     .     .     .     .     .     .
  10     .     .     .     .     .     .     .   9.0  12.3  13.3  14.2  15.3  16.1  15.0  14.1  13.6  12.6  11.7     .     .     .   4.0   1.1   5.3
  14   1.6     .     .     .     .     .   1.9   5.3  12.0  13.1  14.0  15.0  16.0  15.5  14.4  13.5  12.5  10.6     .     .     .   4.5   5.9   3.1
  18   2.2   1.1     .     .   2.9   1.4     .   9.7  12.5  13.4  14.4  15.4  16.1  15.4  14.4  13.5  12.5  11.3   8.7   1.5     .     .     .     .
  22     .     .     .     .     .     .   2.9   6.5  12.4  13.3  14.3  15.2  16.1  15.8  14.9  14.2  14.3  14.4  14.3  13.3  12.4   3.1     .     .
  26   2.1   1.8     .     .     .     .   1.2   6.7  12.5  13.3  14.3  15.2  16.0  16.0  15.9  16.0  16.1  15.0  14.1  13.2  12.1   8.2     .     .
  30   1.9   1.6     .     .     .     .     .   2.1  12.0  13.0  14.0  14.9  15.9  16.0  16.0  16.0  16.1  15.3  14.3  13.4  12.4  10.3     .     .
  34     .     .     .     .     .     .     .   1.5  11.1  12.8  13.8  14.7  15.7  16.0  16.0  16.0  16.0  15.5  14.6  13.6  12.6  11.7     .     .
  38   2.5   2.0     .     .     .     .     .     .   9.1  12.7  13.7  14.6  15.6  16.0  15.9  15.9  15.9  15.8  14.8  13.9  12.9  12.0     .     .
  42   1.1     .     .     .     .   1.5     .   1.2   9.5  12.6  13.6  14.5  15.5  16.0  15.3  14.4  13.4  12.9  12.4  12.3  12.2  12.3   7.1     .
  46     .     .     .     .     .     .     .   2.6   9.9  12.8  13.7  14.7  15.6  15.8  14.9  14.0  13.0  12.0   8.7   5.3     .     .     .     .
  50   2.0   1.2     .     .     .     .     .   1.5  11.8  12.9  13.9  14.9  15.8  15.5  14.5  13.6  12.7   8.4     .     .     .     .     .     .
  54   4.1   2.7     .   2.4   1.9   6.0   6.7   7.1  11.3  12.7  13.8  14.6  15.7  15.6  14.7  13.7  12.8  11.7     .     .     .     .     .     .
  58   3.6   4.6   4.2   4.3   4.4   4.4   4.1   4.3  10.6  12.6  13.6  14.5  15.5  15.8  14.8  13.9  12.9  11.9     .     .     .     .     .     .

In words: all wings have two brick storeys and a white window band under the eaves, eaves (gutter) at y 11.2, and a tiled pitched roof of about 42 degrees. SOUTH WING: ridge y 15.95 at v 7.45, u 0 to 61. NORTH WING: ridge y 16.0 at v 5.6 (PN), u 0 to 61. At the two WEST ends the wing ends in a brick gable wall that follows the roof, a bit higher than the tiles. EAST WING: ridge y 16.0 at d about 5.2; the playground wall is at d 10.2 (t 2.9) to 11.2 (t 15.6), at d 14.1 for the wide middle block t 19.4 to 41.9 (its roof is flat at y 16.0 between d 5 and d 9 and slopes down to the eaves at d 14.1, with a sloping (hipped) end left and right), and at d 11.4 (t 42.7) to 10.2 (t 57.2). TOWERS: south tower, native square of about 6.5 m at the corner of the south and the east wing: P(u, v) for u 61.6 to 67.6, v 7.2 to 13.5; north tower at the corner of the north and the east wing: PN(u, v) for u 61.1 to 67.5, v -1.0 to 5.7; brick to y about 20.8, a low tiled hipped roof to y 23.5. Between tower and east wing everything is closed by the wings running into the tower. TWO SMALL PORCH BUILDINGS in front of the east wing with hipped tile roofs: in E(t, d): south one t 2.6 to 7.9, d -8 to 0, north one t 54 to 59.4, d -7.8 to 0: eaves y 3.1, ridge y 5.2. LOW PARTS: south wing street side u 22.5 to 39.2, v 0 to 1.95, flat roof y 4.6; north wing playground side u 22.4 to 39.2, v -1.93 to 0, flat roof y 4.6; north wing garden side u 22.4 to 39.2, flat roof y 4.6 (and y 8.5 for u 22.4 to 26 and u 34.8 to 39.2 up to v 13); south tower foot, u 67.6 to 79.1, v 7.2 to 13.6: one storey, flat roof y 3.4.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- south-left-2022.jpg, south-left-2023.jpg: south wing street wall, plane v = 1.95, t = u; south-right-2023.jpg, south-right-2022.jpg: the same plane, t = u - 30.8
- east-south-half.jpg, east-south-half-2024.jpg: chord of the curved street wall, t(photo) = t - 8 (t 8 to 30); east-north-half.jpg, east-north-half-2025.jpg: t(photo) = t - 30 (t 30 to 54). Garden plants hide the ground floor in places: repeat what shows
- yard-east.jpg, yard-east-2022-01.jpg: playground side of the east wing, plane d about 10.3, t(photo) = 57.2 - t, from 70 m away over the fence; the middle block stands nearer, so it looks a little big
- yard-north.jpg, yard-north-2022-01.jpg: playground side of the north wing, plane v = 0 (PN), t = u, taken from the side, black below because the photo ends there
- yard-south.jpg: playground side of the south wing, plane v = 12.95, t = 61 - u, taken from the side
- end-south-wing.jpg: plane u = 0 of P, t = 12.95 - v; end-north-wing.jpg: plane u = 0 of PN, t = 11.03 - v. Taken from 7 m: the heights near the top read about 5 % too high (shoulders really at y 11.4, top of the gable y 16.3)
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
Garden side of the north wing: NO photo. Repeat the south wing's street side in a simple way and write "no photo".
Typical: dark brown-red brick with a grey-painted band at the foot; on every wing one long white wooden window band directly under the white gutter (y about 8.4 to 10.6): posts, small windows of 2 by 3 panes one beside the other, all the same: build one piece as a function and repeat it. Below it a brick storey with large white windows: on the south street side groups of 4.6 m wide with 3 lights of 4 by 3 panes, four left and four right on two storeys with the low part between them; on the east street side groups of three or four small windows, two tall stair windows with a white panel under them, and the entrance with red-brown doors and a thin canopy at t about 44. A thin projecting brick band under the white window band. Grey rainwater pipes with a box at the top. WEST ENDS: blank brick, with a group of five upright brick ribs in the middle that rest on a white stone block with teeth at y about 4.2 and run up to the gable, two square white windows beside them at y about 9.8 to 10.8, two thin upright strips with stone ends left and right, stone caps on the shoulders at y about 8.8. TOWERS: plain brick shafts, small pairs of white windows at the top just under the roof and lower down, thin white gutter. Orange-red roof tiles: build slopes as plain planes of the colour `pink`.
It is large: stay under 45,000 triangles (this replaces the 25,000 below). Use few panes per window (only the bars the photo shows), and reuse functions for the window band and the windows.
Leave out the garden, fence, gate posts, bikes, trees and cars. Colours: brick (dark brown-red brick), greyBrick (grey-painted foot), white (window frames, band, gutters), stone (stone blocks, caps, sills), pink (this name is used here for the ORANGE-RED ROOF TILES), red (red-brown doors), copper (grey pipes), slate (flat roofs), dark, glass.
