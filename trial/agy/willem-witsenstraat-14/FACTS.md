# De Amsterdamse Montessori School, Willem Witsenstraat 14, Amsterdam-Zuid: primary school of 1983 by Herman Hertzberger, one of the two Apollo schools: bare pale concrete blocks (BAG pand 0363100012083302)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.5.

## Plan frame
`P(u, v)` in `scripts/landmarks/willem-witsenstraat-14-frame.ts` gives native ground points. `u` runs along the street front from WEST (u = 0) to EAST (u = 24.3). `v` runs from the street front (SOUTH, v = 0) back to the playground (north, v = 19).

Outline from the land register (u,v): (9.24,0.22) (15.08,0.21) (15.08,-0.01) (15.97,-0.02) (16.47,-0.02) (23.36,-0.02) (24.31,-0.03) (24.33,6.9) (24.33,7.47) (23.38,7.47) (23.4,11.53) (24.37,11.54) (24.34,19.02) (23.44,19.02) (23.2,19.02) (23.2,18.79) (22.88,18.78) (21.57,18.79) (18.46,18.81) (16.96,18.81) (16.6,19.05) (16.29,19.07) (16.28,19.03) (12.09,19.03) (9.26,19.02) (9.21,19.03) (0.06,19.05) (0.05,19.03) (0.04,17.9) (0.03,15.22) (0.03,11.78) (0.89,11.78) (0.89,11.57) (3.21,11.56) (3.21,10.47) (2.74,10.47) (2.74,8.7) (1.11,8.7) (1.11,7.72) (0.02,7.72) (0.02,7.51) (0.01,0.21) (0.01,0.03) (9.24,0.01) (9.24,0.22)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- south front (street): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east side: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north side: `new Front(b, P(uHigh, v), P(uLow, v))`
- west side: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5
   0     .   5.3     .     .   2.3   2.3   2.1   1.0   3.8   1.7     .     .     .   2.8   2.2   3.6   3.1     .     .
   1  12.0  11.8  11.0  11.1  11.1  11.3  11.0   6.4  10.5   4.0   3.8  10.7  11.1  11.1  11.3  11.4  11.6  10.4   2.0
   2  11.3  11.2  12.1  11.7  12.1  12.1  11.3  12.2  11.4  12.0  11.9  11.7  12.1  11.3  12.2  12.1  12.2  11.7   8.3
   3  11.3  11.2  12.3  11.4  12.3  12.1  11.6  12.2  11.3  12.3  12.0  11.7  12.2  11.2  12.3  12.1  11.7  12.2   9.4
   4  11.2  11.2  12.3  11.4  12.2  12.1  11.5  12.2  11.3  12.3  12.1  11.8  12.2  11.2  12.3  12.0  11.7  12.2   8.2
   5  11.3  11.3  12.2  11.4  12.2  11.9  12.0  12.2  11.3  12.3  11.8  12.1  12.2  12.0  12.3  11.7  12.2  12.2  11.2
   6  11.3  11.3  12.2  11.2  12.3  11.9  12.0  12.2  11.4  12.3  11.4  12.2  12.2  11.4  12.2  11.5  12.3  12.2  12.3
   7  11.3  11.2  12.2  11.4  12.3  11.3  12.1  12.1  11.4  12.2  11.5  12.3  12.2  11.7  12.2  11.4  11.8  12.2  12.2
   8  11.6  11.7  12.3  11.8  11.7  12.2  12.3  12.1  11.3  12.2  11.3  12.2  12.1  11.8  12.2  11.2  11.3  11.5  10.5
   9  11.0  12.2  11.3  11.4  11.4  11.2  11.3  11.3  11.5  11.6  11.3  11.3  11.3  11.3  11.3  11.3  11.1  12.1   3.2
  10   7.5   9.9  12.2  12.2  12.3  12.1  12.3  12.6  13.0  13.1  12.7  12.2  12.2  12.2  12.3  12.2   8.5  10.7     .
  11   5.0   7.8  12.2  12.2  12.3  12.2  12.3  12.6  13.0  13.1  13.0  12.5  12.2  12.4  12.2  12.4  12.2   7.9   7.0
  12  10.9   7.8  12.2  12.2  12.3  12.2  12.3  12.6  13.0  13.1  13.0  12.6  12.2  12.3  12.2  12.2  12.2   7.8   6.0
  13  11.3   7.9  12.2  12.2  12.3  12.2  12.3  12.5  13.0  13.1  13.0  12.6  12.2  12.3  12.2  12.2  12.2   7.9   6.8
  14   8.5   9.2  12.3  12.3  12.3  12.2  12.3  12.5  12.9  13.1  13.0  12.6  12.2  12.3  12.2  12.4  12.2   7.8   7.3
  15   9.6   8.3  12.3  12.4  12.2  12.2  12.3  12.4  13.0  13.1  13.0  12.7  12.2  12.3  12.2  12.3  12.2   7.8   6.4
  16  11.0   9.2  12.2  12.2  12.2  12.2  12.3  12.7  13.1  13.2  13.0  12.7  12.2  12.3  12.2  12.2  12.2   9.2   9.2
  17   9.6  10.2  10.2   9.6  11.8  12.2  12.3  12.7  13.1  13.2  13.0  12.5  12.2  12.3  11.8  12.4  12.1  12.2  10.5
  18  10.1   9.9  10.0   9.7  11.7  12.2  12.3  12.2  12.3  13.1  13.0  12.4  12.2  12.3  12.3  12.2  12.1  12.1  12.2
  19   9.4   9.4   9.4   9.4  11.3  12.2  12.2  12.2  12.2  12.2  12.2  12.2  12.1  12.1  12.0  12.1  12.1  12.3  12.2
  20   9.4   9.4   9.4   9.4  11.9  12.2  12.2  12.2  12.3  12.1  12.3  12.2  12.0  12.2  12.1  12.3  12.1  12.3  12.2
  21   9.5   9.4  10.1  10.1  10.4  12.2  12.3  12.2  12.3  12.1  12.2  12.2  12.1  12.2  12.1  12.3  12.1  12.3  12.2
  22  10.3   9.4  10.1   9.9  11.0  12.2  12.2  12.2  12.3  12.1  12.1  12.1  12.0  12.2  12.1  12.3  12.1  12.3  12.2
  23  10.6   9.4   9.4   9.4  10.2  12.2  12.1  12.1  12.1  12.1  12.3  12.1  12.1  12.1  12.2  12.2  12.1  12.3  12.2
  24   9.2  10.5   9.4   9.4   9.9   9.4   9.2     .     .  12.2  12.3  10.3   9.6   9.8  10.4   9.6  12.2  12.3  12.1

In words: a square block cut into four quarters by a cross-shaped middle. The flat roof is at y 11.3 to 12.3 (solar panels on it), a raised glass and metal skylight at y 13.1 over the hall in the middle (u 13 to 17, v 8 to 13), the south-east quarter is a roof terrace at y 9.4 (u 17 to 23.4, v 0 to 4) behind a parapet at about y 10.7. The street front is set back and stepped between u 9 and u 16. The west side has a notch at v 7.7 to 11.8 with stairs and balconies. The block walls of the ground floor stand back about 1 m from the outline at the four classroom corners: the outline there is the edge of the white classroom window bays that hang out on the upper floors (east and west side, u 0 to 1 and 23.4 to 24.3).

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- south.jpg, south-2019.jpg: plane v = 0, t = u
- east.jpg, east-2019.jpg: plane u = 24.3, t = v
- west.jpg, west-2022.jpg: plane u = 0, t = 19 - v
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
North side: NO photo. Keep it like the east and west side, simple, and write "no photo".
Do not model the free-standing garden wall with the school's name, fences, bikes, trees or the twin school next door.
Typical: sandy pale concrete blocks above, the same blocks painted off-white at the foot (up to y about 3.1), long white window bays hanging out on thick concrete floors and short consoles, each with a concrete lintel, a white ventilation strip, two groups of panes split by thin bars, red sloping awnings pulled out above the windows; the stair front in the middle with white frames of different lengths that step down with the stairs, over a sloping concrete underside and the sheltered entrance below; metal fences and glass screens on the roof edge. Do the awnings as solid sloping slabs 5 cm thick with a short front flap. Colours: brick (bare sandy blocks), stone (off-white painted blocks), concrete (lintels, bay floors, copings), white (frames and strips), red (awnings), green (grey-green balcony panels), copper (grey steel), slate (roofs), dark, glass.
