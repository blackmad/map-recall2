# Nieuwe Uilenburgerstraat 96, Amsterdam-Centrum: brown brick Amsterdam School primary school with a rounded corner on the canal (BAG pand 0363100012165625)

All sizes in metres. `y` = 0 is the street level. The ground is level: run walls down to y = -0.48.

## Plan frame
`P(u, v)` in `scripts/landmarks/nieuwe-uilenburgerstraat-96-frame.ts` gives native ground points. `u` runs along the street front on the Nieuwe Uilenburgerstraat (SOUTH, v = 0) from its WEST end (u = 0.4) to its EAST end (u = 23.5). `v` runs from there back to the canal (NORTH, v = 49.55). The long EAST side (u = 23.6) stands on a small square, and its north end turns with a round corner (radius about 2.4 m) into the canal front.

Outline from the land register (u,v): (8.23,0.25) (8.3,0) (15.68,0.02) (15.72,0.27) (23.48,0.29) (23.6,47.08) (23.59,47.29) (23.57,47.5) (23.52,47.7) (23.46,47.9) (23.39,48.1) (23.29,48.28) (23.18,48.46) (23.06,48.63) (22.92,48.78) (22.77,48.93) (22.61,49.06) (22.43,49.18) (22.25,49.28) (22.06,49.36) (21.86,49.43) (21.65,49.48) (21.45,49.52) (21.24,49.53) (21.18,49.53) (0,49.58) (0.74,38.14) (15.5,38.1) (15.49,34.83) (14.98,34.83) (14.93,13.56) (14.27,13.56) (14.27,13.67) (9.89,13.66) (9.89,13.55) (8.55,12.44) (8.55,12.31) (3.61,12.3) (3.61,12.43) (0.46,12.42) (0.47,0.23) (8.23,0.25)

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE the building; `t` counts from that left end, positive `o` stands out towards the viewer:
- street / canal fronts (south side): `new Front(b, P(uLow, v), P(uHigh, v))`: t = u - uLow
- east walls: `new Front(b, P(u, vLow), P(u, vHigh))`: t = v - vLow
- north (rear) walls: `new Front(b, P(uHigh, v), P(uLow, v))`
- west walls: `new Front(b, P(u, vHigh), P(u, vLow))`: t = vHigh - v

## Heights measured from the air (laser survey, y in this model's zero; '.' = ground or no roof; trees and edges give odd values)
 u\v   0.5   2.5   4.5   6.5   8.5  10.5  12.5  14.5  16.5  18.5  20.5  22.5  24.5  26.5  28.5  30.5  32.5  34.5  36.5  38.5  40.5  42.5  44.5  46.5  48.5
   0     .     .     .     .     .     .     .     .     .   1.3     .  18.0  17.9  17.7  17.6  17.4  16.5  16.5  16.3  16.1  16.2  15.7  15.6  15.0  15.5
   1   3.4   3.0   2.6  10.4   4.1   6.2   1.1     .     .     .     .  16.2  16.6  15.9  15.6  15.8  14.9  14.8  14.8  15.1  15.2  15.1  17.4  15.0  15.2
   2  14.8  14.9  14.9  15.2  13.4  13.4     .   2.0   2.0     .     .  15.0  14.8  14.8  14.8  14.8     .     .     .  14.9  14.9  14.8  14.9  15.1  15.0
   3  14.9  14.9  14.9  15.9  13.4  13.8     .   2.0   2.0     .   2.7     .     .     .     .     .     .     .     .  14.9  14.9  14.8  15.2  15.2  15.1
   4  14.9  14.9  14.9  15.2  13.4  13.4     .     .     .     .   2.5   2.3     .     .     .     .   1.2     .     .  14.9  14.9  14.9  14.8  13.2  13.3
   5  14.9  14.9  14.9  15.2  13.4  13.4     .     .     .     .     .     .     .     .     .     .     .     .     .  14.9  14.9  14.9  13.5  13.3  13.3
   6  15.0  14.9  14.9  15.9  13.4  13.4     .     .     .     .     .     .     .     .     .     .     .     .     .  14.9  14.9  14.9  15.2  13.3  12.9
   7  14.9  14.9  14.9  15.6  13.4  13.4     .     .     .     .     .     .     .     .     .     .     .     .     .  14.9  14.9  14.9  15.9  13.3  13.5
   8  14.9  14.9  14.9  14.4  13.4  13.4     .   1.0     .     .     .     .     .   1.3     .     .     .     .     .  14.9  14.9  14.9  14.4  13.2  13.5
   9  14.9  14.9  14.9  15.7  13.4  13.4     .     .     .     .     .     .     .   1.3     .     .     .     .     .  14.9  14.9  14.9  16.2  13.2  13.0
  10  14.9  14.9  15.2  15.1  13.4  13.4   9.9     .     .     .     .     .     .   2.0     .     .     .     .     .  14.9  14.9  14.9  13.3  13.3  13.4
  11  14.9  14.9  14.9  13.4  13.4  13.4  13.6     .     .     .     .     .     .   1.1     .     .     .     .     .  14.9  14.9  14.9  13.3  13.3  13.3
  12  14.9  15.0  15.1  13.5  13.4  13.4  13.4     .     .     .     .     .     .     .     .     .     .     .     .  14.9  14.9  14.9  13.6  13.2  13.5
  13  15.0  14.9  15.5  13.4  13.4  13.4  13.5     .     .     .     .     .     .     .   2.2     .     .     .     .  14.9  14.9  14.9  13.4  13.2  13.1
  14  14.9  15.0  15.2  13.5  13.4  13.4  13.5     .     .     .     .     .     .   1.6   2.0     .     .     .     .  14.9  14.9  14.9  14.6  13.2  13.5
  15  14.9  15.0  15.4  13.4  13.4  13.4  13.5   1.4     .     .     .     .     .   2.5   2.0   2.7     .     .     .  14.9  14.8  14.9  14.8  13.2  13.5
  16  14.9  14.9  14.9  14.1  13.4  13.4   5.0   4.6   4.5   5.3   5.2   5.2   5.2   5.1   5.1   5.2   5.2  15.9  13.9  14.9  15.1  14.9  15.0  14.9  14.9
  17  14.9  14.9  14.9  15.2  13.4  13.4   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.4  14.9  14.9  14.9  14.9  14.9  14.9  14.9  13.8
  18  14.9  14.9  14.9  15.9  13.4  13.4   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.5  14.9  14.9  14.8  14.9  14.9  14.9  14.9  15.1
  19  14.9  14.9  14.9  15.1  13.4  13.4   5.1   5.2   6.8   5.3   5.2   5.1   5.1   5.1   5.1   5.2   5.1  15.0  14.9  14.9  14.9  15.0  15.2  15.2  15.2
  20  14.9  14.9  14.9  15.2  13.4  13.4   5.1   5.4   5.4   5.4   5.2   5.1   5.1   5.3   5.1   5.1   5.1  15.1  14.9  14.9  14.9  14.9  13.8  13.3  13.5
  21  14.9  14.9  14.9  15.2  13.4  13.4   5.2   5.1   5.4   5.7   5.7   5.5   5.3   5.1   5.1   5.2   5.4  15.0  14.9  14.9  14.9  14.9  14.8  13.3  12.9
  22  14.9  14.9  14.9  14.0  13.5  13.4   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1  15.1  14.9  14.9  14.9  14.9  14.0  13.3  13.6
  23  14.9  14.9  14.9  14.7  13.4  13.5   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1   5.1  15.0  14.9  14.9  15.0  15.0  15.1  13.4  13.6

In words: SOUTH BLOCK, u 0.4 to 23.6: y 14.9 for v 0 to 5.6 (parapet; its middle part u 7.6 to 15.8 is a little higher, about y 15.4, and stands 0.27 m forward), y 13.4 behind it to v 12.4 (v 13.6 for u above 9.9). A skylight on it. LOW LINK, u 14.9 to 23.6, v 13.6 to 34.8: one storey, flat roof y 5.1. NORTH BLOCK, v 34.8 (38.1 for u below 15.5) to 49.55, u 0 to 23.6: y 14.9 for v up to about 44.5 and for u 16 to 19.5 up to the canal wall; y 13.3 for the strip on the canal, u 4 to 16, v 44.5 to 49.5; y 13.35 for the round corner, u 19.5 to 23.6, v 46 to 49.5; y 14.9 for u 0 to 4. The yard side of the north block (v 38) has large classroom windows on the first and second floor (see the rear in rect/east-south-half photos, where it shows over the low link).

## Photos
`rect/*.jpg` are photos laid flat on ONE wall plane, with a scale: yellow numbers along the bottom are metres `t` from the left end of that plane, numbers up the left side are `y`. A wall that stands BEHIND that plane looks smaller and lower than it is, one in front of it bigger: use the outline and the laser heights for its place and size and read only its proportions and panes from the photo.
- south-2021.jpg, south-2020.jpg, south-2025.jpg: plane v = 0, t = u - 0.4. The best photos; the 2025 one shows the sunscreens closed
- east-south-half.jpg, east-south-half-2023.jpg: plane u = 23.6, t = v, v 0 to 24
- east-north-half.jpg, east-north-half-2025.jpg: plane u = 23.6, t = v - 24, v 24 to 47. What lies left of the north block (t under 11) and higher than y 5.1 is the yard wall far behind
- canal.jpg, canal-2023.jpg, canal-from-water.jpg: plane v = 49.55, t = 21.2 - u. The first two are taken from close by and squeeze the top: the parapet of the canal strip is really at y 13.3; the one from the water shows the right spacing of the windows but reads about 1.5 m too high (stands lower)
`photos/*.jpg` are plain street views from known spots. `aerial-north-up.jpg` is the view from above.
West side of the south block and the yard sides: NO good photo, only a corner in photos/south-west.jpg (blank brick wall). Keep them simple and write "no photo".
Typical. SOUTH: three storeys; left and right a tall white grid window on each storey (about 4.3 m wide, 4 lights across, each light with a thin middle bar, three rows); in the middle, on the first floor, one large white grid window, above it a row of five small white windows, and above those a wide shallow brick panel with a patterned brick field (use a raised frame of brick strips with small square blocks in a grid, not a picture) and one small three-light window; on the ground floor a wide low white window strip between two white concrete slabs that stand out (lower one at about y 2.2, upper one at about y 4.1), with the recessed blue double doors under it; a grey steel ribbon sculpture of a loop with a hanging tail, fixed to the wall above the door at u about 11 to 13.5, y 2.5 to 6: model it as a bent flat band 0.35 m wide with 8 to 14 pieces, plus the small dark blue twisted piece left of it. EAST side of the south block: almost blank brick, with stepped brick pilaster strips, a patterned brick field in a shallow panel at the top, two narrow white windows one above the other at t about 8.2, one small one below at t about 11. LOW LINK: a row of tall white windows, two in a pair and one apart, brick parapet with a thin stone cap. NORTH BLOCK east side: one big white grid window on the first floor, two small low windows, a round-topped (pointed) deep doorway with blue doors at t about 20, narrow windows in the stair strip above it, a small stone animal block. ROUND CORNER: a band of three low white windows at y 1.5 to 2.6, above it a tall white window (y about 4.6 to 8.6, with two lights across and four rows, standing out a little), a smaller one above it, and at the top a grid of small square white windows, three rows, each row shorter than the one above. Build the curve from at least 8 straight pieces. CANAL side: a nearly blank brown wall with three long rows of small white windows (ground floor, first floor, top), a stair strip at each end with three white windows one above the other, a small carved stone in the middle.
Leave out bikes, trees, lamps, sunscreens, graffiti, flags. Colours: brick (dark brown brick), greyBrick (slightly darker brick for the patterned fields and strips), white (window frames), stone (white-grey concrete slabs, caps, sills), blue (dark blue doors), copper (grey steel of the sculpture and rainwater pipes), slate (flat roofs), dark, glass.
