# Hogeweg 61, Amsterdam-Oost (Watergraafsmeer): primary school Frankendael, a dark red-brown brick school of 1921 with white stone details (BAG pand 0363100012113669)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/hogeweg-61-frame.ts` gives native ground points. `u` runs along the street front (Hogeweg) from its WEST end (u = 0) to its EAST end (u = 52.1), where the neighbouring houses touch it. `v` runs from the street front (v = 0) back to the playground (v up to 24.3).

Outline from the land register (u,v): (52.04,0.39) (52.11,14.1) (52.16,23.15) (52.17,24.25) (42.71,24.29) (42.71,13.55) (29.67,13.59) (29.53,16.86) (23.45,16.86) (23.46,13.61) (12.11,13.59) (12.07,23.6) (0.02,23.53) (0,0.37) (20.27,0.32) (20.27,0.01) (29.6,-0) (29.6,0.34) (52.04,0.39)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5  18.5  19.5  20.5  21.5  22.5  23.5  24.5
   0   7.0   5.6   4.5   7.6   6.9   6.3   4.0   6.7   4.0     .   6.4     .   7.7   5.8   7.7  10.3  10.1   7.7   2.8   1.6   2.3   3.2     .     .     .
   2   8.4  10.0  10.0  10.0  10.1   9.9  10.3  10.0   9.3  10.0   9.9   9.6   9.9   9.8   9.8   9.9   9.9   9.5   9.8   9.4   9.4   9.1   9.9   5.7     .
   4   9.9   9.9  10.0  10.0   9.9  10.0  10.3  10.0  10.0  10.0   9.9  10.0  10.0   9.9  10.0   9.9  10.0   9.9   9.9   9.9   9.9   9.9   9.9   5.0     .
   6   9.9  10.0   9.9  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0   9.9  10.0   3.9     .
   8   9.9   9.9   9.9  10.0   9.9  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0   8.7   8.6   8.8   9.1     .     .
  10  10.0   9.9   9.9   9.9   9.9  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.1  10.0  10.0  10.0  10.0  10.0  10.0   8.6   8.6   8.6   8.6     .     .
  12   9.9   9.9   9.9   9.9  10.0  10.0  10.0  10.0  10.0  10.0   8.6   8.6   8.6   7.3   7.1   7.9   8.3   5.4   8.6   5.5   7.2   7.7   8.1     .     .
  14  10.0   9.9  10.0  10.0  10.0  10.0  10.0  10.0  10.0   9.2   8.6   8.6   8.6   2.1   2.0     .     .     .     .     .     .     .     .     .     .
  16   7.6   9.9   9.9   9.9  10.0  10.0  10.0  10.0  10.1   8.7   8.6   8.6   5.1   3.2   1.4     .     .     .     .     .     .     .     .     .     .
  18   7.0   9.9   9.9   9.9  10.0  10.0  10.1  10.0  10.1   9.9   8.6   8.6   8.5   2.2   1.5   1.8     .     .     .     .     .     .     .     .     .
  20   7.4  10.0   9.9  10.0  10.1  10.0  10.0  10.1  10.1   9.4   8.6   8.6   8.6   2.3   2.0   1.9     .     .     .     .     .     .     .     .     .
  22  13.5  13.5  13.5  13.5  13.5  13.5  12.8  10.0  10.0   9.2   8.6   8.6   8.6   2.0   1.7     .     .     .     .     .     .     .     .     .     .
  24  13.5  13.5  13.5  13.5  13.9  13.5  13.3  10.0  10.0  10.1  10.1  10.1  10.1   8.4  10.1   9.6   4.8     .     .     .     .     .     .     .     .
  26  13.5  13.5  13.5  13.5  13.5  13.5  13.3  10.0  10.0  10.0  10.1  10.0  10.1  10.1   9.7   9.2   4.3     .     .     .     .     .     .     .     .
  28  10.0  13.5  13.5  13.5  13.5  13.5  13.4  10.0  10.0  10.0  10.1  10.0  10.1  10.1  10.1  10.1   7.1     .     .     .     .     .     .     .     .
  30  12.1  12.9  13.5  12.0  12.0  13.3  11.3  10.0  10.0  10.1   9.4   8.8   9.3   5.6   6.5   3.3   1.6     .     .     .     .     .     .     .     .
  32   9.9  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.1   8.6   8.6   8.4   6.8   3.0   2.9   2.8     .     .     .   1.3   4.1   6.3     .   2.8
  34   4.2  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.1  10.1   8.6   8.6   8.6   6.0   3.0   3.0   2.3     .     .   2.7     .   4.0     .   3.0   7.3
  36  10.2  10.0  10.0  10.0  10.0  10.0  10.0  10.1  10.0  10.1   8.7   8.7   8.6   6.9   3.0   3.0   2.9     .     .   2.3     .   3.9   3.8   1.6   5.1
  38   8.0  10.0  10.0  10.0  10.0  10.0  10.0  10.0  10.1  10.1   8.8   8.7   8.6   7.1   3.0   3.0   2.6   2.0   1.9   7.8     .   2.2   4.9   5.4   1.2
  40   8.2  10.0  10.0  10.0  10.0  10.0  10.0  10.1  10.1  10.1   8.7   8.6   8.6   6.1   3.0   3.0   2.7   2.0   1.6     .     .     .     .     .   4.0
  42   9.1  10.0  10.0  10.0  10.0  10.0  10.1  10.1  10.1  10.1   8.7   8.6   8.5   5.0   3.0   3.0   2.8   2.4   5.4     .     .     .     .     .     .
  44  10.5  10.0  10.0  10.0  10.0  10.0  10.1  10.1  10.0  10.1   5.9   5.9   6.1   5.9   5.9   6.1   5.9   6.0   5.8   6.0   6.0   5.9   5.9   5.6   4.1
  46  10.5  10.0  10.0  10.0  10.0  10.1  10.1  10.1  10.1  10.1   7.0   7.2   7.1   7.1   7.1   7.1   7.1   7.3   7.0   7.0   7.2   6.9   6.3   3.9   1.4
  48   8.0  10.0  10.0  10.0  10.0  10.0  10.1  10.1  10.1  10.1   8.0   7.8   8.0   7.8   7.8   8.1   7.9   7.9   8.0   8.0   7.3   6.9   6.3   5.7   5.1
  50   8.9  10.0  10.0  10.0  10.0  10.0  10.1  10.1  10.1   9.6   6.7   6.7   6.8   6.8   6.6   6.8   6.6   6.9   6.7   6.7   6.9   6.8   6.5   5.7   3.9
  52   5.8  10.6  10.4  12.1  10.0  12.4  11.3  10.1  12.3  10.1  11.4   9.1   7.1   6.8   5.6   5.6   5.7   5.7   5.7   5.2   5.8   5.5   5.8   5.6   2.9

In words: two storeys with a flat roof at y 10.0 along the whole street for v 0 to about 9.5 (parapet and white coping to about y 10.2). The middle block with the entrance, u 20.3 to 29.6, is three storeys: flat roof at y 13.5 for v 0 to about 6.3, parapet about y 13.9; behind it the y 10.0 roof runs on to v 13.6 to 16.9 (u 23.5 to 29.5). The west wing, u 0 to 12.1, is y 10.0 all the way to v 23.5. A corridor strip at y 8.6 runs along the rear, v about 9.5 to 13.6, for u 12 to 23 and u 30 to 43. At the rear on the east side a one-storey gym, u 42.7 to 52.2, v 13.6 to 24.3, with a hipped roof of red tiles: eaves about y 5.9, highest line about y 8.0 at u 48, v 14 to 20.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- front-left.jpg, front-left-2.jpg: plane v = 0, t = u, u 0 to 21
- front-middle.jpg: plane v = 0, t = u - 19, u 19 to 31 (the entrance block)
- front-right.jpg, front-right-2.jpg: plane v = 0, t = u - 29, u 29 to 52.1 (the smeared strip at the right edge of front-right-2 is not real)
- west.jpg, west-2.jpg: plane u = 0, t = 23.6 - v (the side wall towards the lawn)
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
Rear and playground side: NO photo, only the aerial. Keep them simple: groups of the same tall white windows, two storeys, and write "no photo". The east end wall is hidden by the neighbour.
Typical: groups of three tall white windows per classroom, each window with a wide upper light and below it a pair of narrow casements over a low bottom light; brick posts between them with small white stone blocks at the top corners; panels of patterned brick between ground floor and first floor, each with a small square; flat piers with stepped white stone caps that break through the roof edge; a cream white line along the roof edge; grey rainwater pipes with white boxes at the top beside the piers; a darker brick foot under a stone line at about y 0.95; the entrance block with paired windows over three storeys, stepped white blocks at the roof edge, a white name board (blank or with the letters FRANKENDAEL in red if the kit allows it) at about y 4.7, a dark red double door under a four-pane light with a narrow window on each side; a second dark red door at u about 43.5. A flagpole stands slanted on the entrance block. Leave out the green blinds, bikes, trees and street lamps. Colours: brick (dark red-brown), greyBrick (the foot and the patterned panels), white (window frames, roof edge), stone (white stone blocks and caps), red (doors and letters), copper (grey rainwater pipes), ochre (the red roof tiles of the gym; the name is only a slot), slate (flat roofs), dark, glass.
