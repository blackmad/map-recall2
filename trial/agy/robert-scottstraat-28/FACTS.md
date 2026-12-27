# Robert Scottstraat 28, Amsterdam-West: long three-storey school of 1957: a concrete frame with pale turquoise posts, bright yellow window frames and dark brown brick bands, on slanting turquoise legs (BAG pand 0363100012097934 and 0363100012183900, one building)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/robert-scottstraat-28-frame.ts` gives native ground points. `u` runs along the street front (which faces WEST) from its NORTH end (u = -30.7, the LEFT end for someone looking at it) to its SOUTH end (u = 61.74). `v` runs from the street back to the yard (EAST).

Outline from the land register (u,v): (61.74,11.05) (61.74,12.45) (38.72,12.45) (38.72,17.19) (30.7,17.19) (30.7,16.41) (0.32,16.41) (-0,16.41) (0.01,1.4) (0.01,0) (61.74,0) (61.74,1.4) (61.74,11.05) ; second register part, north of u = 0: (0,0) (0,1.4) (0,16.4) (0.4,17.2) (-7.7,17.2) (-7.7,12.4) (-30.7,12.4) (-30.7,0)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- fronts at low v: `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- walls at high u: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- rear walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- walls at low u: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   1.5   2.5   3.5   4.5   5.5   6.5   7.5   8.5   9.5  10.5  11.5  12.5  13.5  14.5  15.5  16.5  17.5
 (rows -30 to -18 fall outside the survey picture: that part is the same as u 0 to 60, y 10.7)
 -14   2.2  10.7  10.7  11.2  10.7  10.7  10.8  12.0  12.0  10.8  10.9     .     .     .     .     .     .     .
 -10   8.1  10.7  10.7  11.2  11.3  11.3  11.4  11.5  11.4  10.8  11.0  10.9   9.0     .     .     .     .     .
  -6   4.6  10.3  10.7  11.2  11.1  11.9  10.8  12.0  12.0  10.8  11.0  10.9  10.9   9.5   9.5   9.5   7.1   7.1
  -2   7.8  10.7  10.8  11.2  10.7  10.7  11.0  12.1  12.1  10.8  10.9  10.9  10.7   9.5   9.6   9.5   9.5   8.8
   2   8.2  10.7  10.9  11.2  10.7  10.8  11.3  12.0  12.0  10.8  11.0  10.9  10.9   9.3   9.2   9.1   9.1   6.9
   6   9.5  10.7  10.8  11.6  10.7  11.4  11.5  10.8  11.4  10.8  10.9  10.9  11.2  11.1  11.4  10.8  10.4   5.4
  10   7.6  10.7  10.8  11.1  11.6  10.9  11.5  12.0  12.0  10.8  10.9  10.9  10.9  11.2  11.3  10.8  10.8   7.9
  14   3.6  10.8  10.7  11.2  10.8  10.8  11.0  12.1  12.1  10.9  11.3  10.9  11.0  11.2  11.3  10.8  10.9   8.2
  18   5.8  10.7  10.7  11.1  11.3  11.0  12.0  11.0  11.8  10.9  10.9  10.9  11.3  11.0  10.9  10.9  10.8  10.6
  22   8.1  10.7  11.2  10.8  10.9  11.5  10.8  11.6  11.7  10.9  11.1  10.9  11.1  11.1  11.2  10.9  10.8   4.0
  26   7.2  10.7  10.8  11.2  10.8  10.8  11.2  12.1  12.1  10.8  10.9  10.9  11.3  11.1  11.3  11.6  10.9     .
  30   4.9  10.6  11.0  10.9  10.8  10.8  11.5  12.1  12.1  10.8  11.2  10.9  10.9     .  12.1  12.0   8.9   4.3
  34     .   8.8  10.7  11.2  10.7  10.7  10.7  10.8  10.8  10.9  10.8  10.9  10.9  10.1   9.5   9.4   9.5   8.8
  38   3.6  10.5  10.7  11.5  10.7  11.9  11.5  11.4  11.7  10.8  11.0  10.9  10.9   9.4   9.4   9.4   9.4   8.8
  42   6.6  10.7  10.7  11.2  10.7  10.7  10.7  12.0  12.1  11.1  10.9  10.9  10.9     .     .     .     .     .
  46   3.6   9.7  10.7  11.2  10.7  10.7  10.8  12.0  12.1  10.8  11.1  10.9   9.7     .     .     .     .     .
  50   7.8  10.2  10.7  11.2  10.8  11.0  10.9  11.6  11.9  10.8  10.8  10.9  10.6   3.4     .     .     .     .
  54   1.3   9.8  10.7  11.7  11.9  11.9  10.9  12.1  12.0  10.8  10.9  10.9  10.5     .     .     .     .     .
  58   6.8  10.7  10.7  11.7  11.9  12.0  12.0  12.0  12.0  10.8  11.1  10.9  10.2     .   3.2   2.4   2.1   3.0

In words: ONE LONG BLOCK, u -30.7 to 61.74, v 0 to 12.45: concrete roof edge top at y 10.75, flat roof at y 10.7. REAR ADDITIONS on the yard side: u 0.3 to 30.7, v 12.45 to 16.4, y 10.7; u 30.7 to 38.7, v 12.45 to 17.2, y 9.4; u -8.3 to 0.3, v 12.45 to 16.4 (a little more at the north end), y 9.5. On the roof, seen only from afar: a low long raised strip at v 3 to 3.6, y 11.3 (a parapet of a sunken gully: one thin box) and grey metal air boxes about 1.2 m high at v 7 to 8.5, one per 13 m: seven simple boxes.

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- front-1-2024.jpg to front-6-2024.jpg: plane v = 0, seen from the street, each 15.3 to 15.5 m long: 1 = u -30.7 to -15.3, 2 = u -15.3 to 0, 3 = u 0 to 15.4, 4 = u 15.4 to 30.8, 5 = u 30.8 to 46.3, 6 = u 46.3 to 61.7; t = u minus the first number. Heights read about 4 % too LOW there. In each a seam runs down the middle, where two photos meet: what stands there shows twice or half
- front-1, 3, 4, 6-2022.jpg: the same in summer light; heights about 3 % too high
- south-end-2022.jpg, south-end-2024.jpg: plane u = 61.74, t = v; the 2022 one is best
- north-end-2024.jpg is useless apart from the top of the wall; build the north end like the south end, without the white picture board, and write "no photo"
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
YARD side: NO photo. Repeat the rhythm of the street side in a simple way (the same posts, brick bands and yellow windows on the long wall, plain brick with few windows on the additions), write "no photo".
Typical STREET side: twelve equal bays of 7.7 m. Upper two storeys: a white concrete frame round the whole front (roof edge about 0.45 m high, a floor beam at y about 2.75 to 3.25 that stands out, white end posts), pale turquoise posts 0.3 m wide between the bays, standing out; in each bay on both storeys one wide window band with bright yellow frames: about 10 lights across in two halves with a stronger post in the middle, and three rows (low, high, low); below each window band a band of dark brown brick about 0.55 to 0.6 m high, a yellow-white strip above the lower window. GROUND FLOOR set back about 0.5 m under the floor beam: yellow windows of 8 to 10 lights across and two or three rows on a very low brick foot, and between the bays the slanting turquoise legs: flat posts, wider at the top than at the foot (about 1.0 m at the top, 0.55 m at the foot), standing in front of the glass. TWO ENTRANCES with yellow double doors and yellow panels: in bay u about -7.7 to 0 (front-2, right half: doors at t about 12.5 to 14.5) and bay u about 30.8 to 38.5 (front-5, left half: doors at t about 1.8 to 4). Above each entrance, in place of the brick band, a WHITE SIGN BOARD over the full bay with green and yellow letters: "Bredeschool El Kadisia 2" on the south one, "El Kadisia" with a round red mark at the right on the north one. Make the letters from flat raised strokes 5 cm thick, at most 1,500 triangles together, with a small green flower mark at the left. SOUTH END: white concrete posts left and right (1.6 to 2 m wide), between them dark brown brick from y 3.2 to 10.5 with a square white picture board (t about 2.6 to 5.4, y about 7 to 9.7) in a thin dark frame; ground floor one wide yellow window band between two turquoise legs. A white flagpole at the street corner of the roof.
It is long: write ONE function for a bay and repeat it. Stay under 38,000 triangles (this replaces the 25,000 below): window bars only as thin front faces with two sides.
Leave out sunscreens (show windows), bikes, plants, lamps. Colours: brick (dark brown brick), white (concrete frame, sign boards), blue (this name is used for the PALE TURQUOISE posts and legs), gold (YELLOW window frames and doors), green (letters), red (round mark), copper (grey roof boxes), slate (flat roofs), dark, glass.
