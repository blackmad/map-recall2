# St. Antoniusschool, Lastageweg 50, Amsterdam-Centrum: primary school of 1988: a light concrete frame filled with tall windows, on the corner of a canal and a square (BAG pand 0363100012171760)

All sizes in metres. `y` = 0 is the street level on the canal side; the square on the east side lies about 0.7 higher (y 0.6 to 0.7 for v above 5), so walls there meet the ground at y 0.65. Run all walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/lastageweg-50-frame.ts` gives native ground points. `u` runs along the canal front (Rechtboomssloot) from its WEST end (u = 0) to the corner (u = 27.2). `v` runs from the canal front (v = 0) back; the front on the square is the wall u = 29.36, from v = 2.3 to v = 29.4. The two fronts are joined by a short slanted wall from (27.17, 0.09) to (29.36, 2.29). The building is nearly the same mirrored about the diagonal u - v = 0 turned round that corner: canal wing and square wing are twins.

Outline from the land register (u,v): (16.05,15.88) (13.57,13.39) (13.57,11.2) (11.22,11.2) (11.22,11.45) (10.18,12.49) (10.08,12.49) (6.87,12.49) (5.97,11.59) (5.98,8.25) (0.94,8.25) (0.05,7.35) (0.06,0.38) (-0,0.38) (0,0.13) (0.11,0.13) (0.11,0.08) (0.11,0) (0.37,0) (0.37,0.09) (27.17,0.09) (29.36,2.29) (29.36,2.38) (29.36,3.52) (29.32,25.04) (29.31,29.1) (29.38,29.1) (29.38,29.37) (29.26,29.37) (29.26,29.46) (22.09,29.46) (21.19,28.56) (21.2,23.49) (17.82,23.49) (16.92,22.59) (16.93,19.39) (16.93,19.29) (17.99,18.23) (18.28,18.23) (18.29,15.88) (16.05,15.88)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v
- slanted corner wall: `new Front(b, P(27.17, 0.09), P(29.36, 2.29))`, 3.1 m wide

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5  20.5  21.5  22.5  23.5  24.5  25.5  26.5  27.5  28.5  29.5
   0   2.5   2.8   2.5   7.9     .   3.3   6.1   7.2   6.2   3.0   6.4   5.3   2.6     .     .     .     .     .     .   1.3   5.3   5.9   3.3   7.0   7.4   7.1   6.1   6.1     .   4.6
   1  10.7  12.2  12.5  12.2  12.2  12.3  12.3   6.5   5.5   4.8   3.0   5.7   3.6     .     .     .     .     .   2.1   4.4   5.8   7.7   5.6   7.2   3.7   3.3     .     .     .   4.7
   2   4.1  12.8  12.8  12.8  12.9  12.9  12.8  12.8   8.9   1.5   5.3   1.6   2.8   6.0   2.2     .     .   1.3   3.4   3.8   4.4   4.9   5.1   6.2   4.3   3.4   5.1     .     .   4.6
   3   8.2  12.1  12.9  12.8  12.9  12.9  12.8  12.8     .   1.6   3.0     .   3.7     .     .     .     .   1.0   2.7   2.1   2.5   5.4   2.0   2.0   3.9   3.4     .     .     .     .
   4   2.2  12.9  12.9  12.9  12.9  12.9  12.9  12.3   8.1     .     .     .     .     .     .     .     .     .   5.7   6.0   2.5   1.5     .   1.9   3.3   2.9     .     .     .   4.0
   5   9.4  12.9  12.8  12.9  12.9  12.8  12.9  12.8     .     .     .     .     .     .     .     .     .   3.3   5.1   6.4   5.3   6.8   3.1   2.7   3.5   2.5     .     .     .   3.2
   6   6.7  12.8  12.8  12.8  12.9  12.9  12.8   8.0   1.7     .     .     .     .     .     .     .     .   2.5   5.0   2.1   2.1     .   3.0   2.5   4.5   2.6     .     .     .   5.1
   7   5.7  12.8  12.3  12.9  12.7  12.7  12.6  11.8  10.8   9.8   6.5   5.6   3.4     .     .     .   2.9   1.8   2.3   4.3   4.8   3.2   3.0   6.0   3.7   1.0     .     .     .   4.4
   8   8.3  12.1  12.1  12.1  12.2  12.7  12.8  11.7  13.4  13.5  11.3  10.1   5.4     .     .     .   1.6   3.4   7.5   5.6   2.4   8.6   1.7   4.8   2.3   2.7   1.0     .     .   4.0
   9  10.7  12.1  12.1  12.1  12.1  12.7  12.7  12.7  13.3  13.4  13.4  12.9   3.0     .     .     .   6.6   4.8   3.5   3.2   6.3   3.4   3.4   1.4   3.0     .   2.6   2.0     .   5.2
  10   5.3  12.1  12.1  12.1  12.2  12.7  12.3  12.8  13.3  13.3  13.2  12.4   6.5     .     .     .   1.1   1.4   5.7   2.6   5.6   1.5   3.5   5.2   1.1     .     .     .   2.5   4.1
  11   3.3  10.2  12.3  12.7  12.3  12.7  12.3  12.3  12.3  11.8  13.0  10.9   3.6     .     .     .     .   3.3   2.9   3.9   3.1   3.7   8.8   1.1   3.5     .     .     .     .   6.1
  12   3.8  11.9  12.8  12.9  12.9  12.8  12.8  12.6  11.9  11.5  11.2  10.1     .     .     .     .     .   6.1   2.9   2.6   5.6   1.6   2.8   1.2     .     .     .     .     .   4.8
  13   7.0  12.6  12.8  12.8  12.9  12.8  12.8  12.6  11.9  11.5  11.5   4.1     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .   5.7
  14   5.3   6.4  12.8  12.9  12.9  12.9  12.9  12.6  11.6  11.5   7.0   5.7   1.6   8.4     .     .     .     .     .     .     .     .     .     .     .     .     .     .     .   2.2
  15   7.1  11.4  12.8  12.9  12.9  12.9  12.8  12.7  12.0  11.5  11.5   9.6  10.3   5.0   9.6     .     .     .     .     .     .     .     .     .     .     .     .     .     .   1.7
  16   6.4   9.7  12.8  12.9  12.8  12.8  12.8  12.8  11.6  11.5  11.5  11.5  11.5  11.5  11.0   9.7     .     .     .     .     .     .     .     .     .     .     .     .     .   2.8
  17   6.5   9.4  12.9  12.9  12.9  12.8  12.8  12.3  11.5  11.5  11.5  11.5  11.5  11.5  11.5   9.1  10.0   1.5     .     .   7.6   1.7     .     .     .     .     .     .     .     .
  18   4.3  11.3  11.4  11.7  11.9  12.0  11.9  12.1  11.5  11.5  11.5  11.5  11.5  11.5  11.5  10.5   1.7   2.8   1.9  12.0  11.4  11.7  12.0   3.6     .     .     .     .     .     .
  19   4.9   8.4   8.4   8.4  10.7  11.1  10.9  11.0  11.6  11.5  11.5  11.5  11.5  11.5  11.5  11.6   6.3   6.6  11.0  12.2  13.0  12.8  12.6   4.8     .     .     .     .     .     .
  20   7.2   6.3   8.4   8.5  10.6  11.0  10.9  10.9  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  13.3  13.3  13.4  13.1   6.6     .     .     .     .     .     .
  21   5.2   7.4   9.2   8.9  10.7  10.9  10.6  10.9  11.3  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  11.5  12.2  13.4  13.5  13.4   7.5     .     .     .     .     .     .
  22   4.8   8.5   9.8   9.8   9.8   9.8   9.8   9.8   9.4  10.7  11.5  11.5  11.5  12.5  12.3  12.4  12.4  12.4  12.5  12.0  12.7  13.2  11.7  11.3   9.8   8.3  11.5  11.2  12.4   7.9
  23   3.3   9.5   9.8   9.8   9.8   9.8   9.8   9.8   9.9  10.8  12.1  11.8  12.1  12.8  12.8  12.8  12.9  12.8  12.9  12.1  12.1  12.6  12.1  12.9  12.8  12.8  12.8  12.8  12.8  10.7
  24   5.3   9.8   9.8   9.8   9.8   9.8   9.8   9.8   9.8  12.0  12.1  12.1  12.2  12.1  12.8  12.8  12.9  12.9  12.8  12.1  12.6  12.7  12.3  12.7  12.8  12.9  12.8  12.9  12.9   9.8
  25   8.3   9.6   9.8   9.8   9.8   9.8   9.8   9.8   9.8   9.8  12.1  12.1  12.1  12.3  12.9  12.9  12.9  12.8  12.9  12.7  12.8  12.7  12.8  12.8  12.9  12.9  12.8  12.8  12.8   3.0
  26   5.0   8.3   9.8   9.8   9.8   9.8   9.8   9.8   9.8  10.1  12.1  12.1  12.3  12.3  12.8  12.9  12.9  12.8  12.8  12.1  12.1  12.1  12.2  12.7  12.8  12.9  12.8  12.9  12.8  11.8
  27   6.8   9.8   9.8   9.8   9.8   9.8   9.8   9.8   9.8   9.8  12.1  12.1  12.1  12.2  12.8  12.9  12.9  12.8  12.8  12.3  12.1  12.1  12.1  12.6  12.9  12.8  12.8  12.8  12.8   5.8
  28   4.5   4.6   8.5   9.8   9.8   9.8   9.8   9.8   9.8  10.0  12.1  12.1  12.1  12.3  12.8  12.8  12.8  12.8  12.8  12.2  12.1  12.1  12.1  12.8  12.8  12.9  12.8  12.8  12.8  12.3
  29     .     .   4.2   7.9   8.9   9.8   9.8   9.8   9.8   9.8  12.0  12.1  12.1  12.6  12.8  12.6  12.8  12.8  12.7  11.8  12.1  11.7  12.1  12.4  12.4  12.4  12.8  12.2  12.8   8.1
  30     .     .     .   4.8   3.7   7.1   3.9   2.5   6.1   3.4   9.9     .  11.2   9.3   4.6   5.4   8.3   6.0   7.9   8.6   1.9   1.3   1.0   1.1     .   1.2     .  10.3     .   7.1

In words, along the canal: three storeys for u 0 to 17.2, roof edge at y about 12.0, flat roof at y 12.1, with two raised shallow glass and metal roof blocks up to y 12.85 (u 1 to 7 and u 11.5 to 17, v 1 to 7). Then a lower link u 17.2 to 20, roof edge y 8.4 with a small roof hut to about y 9.6 set back. Then the two-storey corner part, u 20 to 29.36, v 0 to 8.4, roof edge y 9.0 with a raised glass and metal roof up to y 9.8 that follows the slanted corner. Along the square: the two-storey corner part to v 8.4, then three storeys for v 8.4 to 29.4, roof edge about y 12.1 and the same raised roof blocks to y 12.85. The inner corner between the wings (u 11 to 21, v 7 to 18) is y 11.5. Two white boxes on the roof in the angles, about (9.5, 9.5) and (20.5, 20.5), up to y 13.4.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- canal-2023.jpg, canal-2019.jpg, canal-sun.jpg: plane v = 0, t = u, the whole canal front from across the water (trees and a lamp stand in front; use the three together)
- canal-left-near.jpg: t = u, u 0 to 14; canal-right-near.jpg: t = u - 14. Taken close by: good for details, the top of the picture is stretched
- south-east.jpg, south-east-far.jpg: plane u = 29.36, t = v - 2.3, the front on the square; heights read about 5 to 8 % too low towards the top there, so take heights from the canal front, which has the same storeys (0.65 higher ground line)
- corner.jpg: the slanted corner wall, t from (27.17, 0.09)
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
Inner side towards the garden (north): NO photo, only the aerial. Repeat the frame with windows in a simple way there and write "no photo". The west end wall (u = 0) is plain brown-grey brick without windows (photo west-end.jpg).
Typical: grey concrete posts about every 2.3 m that stand proud of the wall over the full height, in slightly stepped lengths with small brackets at each floor; plain concrete bands between the storeys (about y 4.1 to 5.0 and 7.9 to 8.8); between the posts, tall white-grey window frames split into narrow upright panes, with one cross bar low and one high, some opening parts with dark red inner frames; thin metal rails before the upper windows; a low brick and concrete foot on the canal side (y 0 to 0.9); a thin projecting roof edge; grey sunscreens pulled down over the upper part of the top storey on the square side for v 11 to 29 (do them as plain slabs, 5 cm thick); the entrance on the square at v 9.0 to 11.0: a concrete frame with cut-off corners around a dark red door. The name ST. ANTONIUS SCHOOL in small blue letters stands on the band above the ground floor near u 23 and on the slanted corner (leave it out if the kit has no letters). Leave out posts, bikes, play equipment and lamps. Colours: concrete (light grey posts and bands), brick (brown-grey end wall and foot), white (window frames), red (door and red inner frames), copper (grey metal: roof edge, rails, sunscreens), slate (roofs), dark, glass.
