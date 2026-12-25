# Purmerweg 116, Amsterdam-Noord: former school of 1931 (BAG pand 0363100012086684)

All sizes in metres. `y` = 0 is the street level; the wall foot of the street side is about y = -0.1, the yard behind lies at y = -0.9: run every wall down to y = -1.0.

## Plan frame
`u` runs along the street front (from the WEST gable, u = 0, to the EAST wall, u = 37.15). `v` runs from the street front (v = 0) back into the yard.
`P(u, v)` in `scripts/landmarks/purmerweg-116-frame.ts` gives native ground points.

Outline (BAG, u,v): long wing (0,0) (28.97,0) ... (28.97,13.02)... (0,13.02); cross wing (28.97,0) (37.15,0) (37.15,13.62) (28.81,13.62).
The back wall of the long wing is v = 13.02. A bay on the east wall: u 37.15 to 38.32, v 6.73 to 9.30.
A low flat modern annex behind the long wing (u 17 to 27, v 13 to 19, top y = 3.1) and a shed at the west gable are OTHER buildings. Do not model them.

Fronts, always `new Front(b, leftEnd, rightEnd)` with the left end as seen by someone standing OUTSIDE:
- street front (north): `new Front(b, P(37.15, 0), P(0, 0))`: t = 37.15 - u
- west gable: `new Front(b, P(0, 0), P(0, 13.02))`: t = v
- back: `new Front(b, P(0, 13.02), P(28.81, 13.02))`: t = u
- east wall: `new Front(b, P(37.15, 13.62), P(37.15, 0))`: t = 13.62 - v
- south gable of the cross wing: `new Front(b, P(28.81, 13.62), P(37.15, 13.62))`

## Roof heights measured from the air (laser survey, y in this model's zero)
Long wing (u 0 to 28.97), across the wing, no overhang included:
- Street side west of the white window strip (u 0 to 8.2): roof plane from y 3.0 at v = 0 to y 13.85 at v = 8 (the ridge). Straight slope, 1.4 up per metre.
- u 8.2 to 28.97: the brick wall goes up full height on v = 0 and carries a white window strip with a FLAT top at y 6.6, that reaches back to v = 2.6 where it meets the same roof plane (which goes on to the ridge).
- Ridge at v = 8, y 13.85, straight and level from u = 0 to the cross wing.
- Back slope: from the ridge down to y 9.0 at v = 12, 7.6 at v = 13.02 (u 25 to 29).
- u 1.5 to 24.5: a long flat-roofed dormer on the back slope, flat top at y 10.8 from v = 10.6 to 12.6, in front of it the back wall goes on up. (No photo of the back exists: keep it simple.)
Cross wing (u 28.97 to 37.15), ridge runs along v:
- Ridge at u = 33.1, y 14.0, level from the north gable (v = 0) to the south gable (v = 13.62).
- Falls to both sides, 1.45 down per metre: y 8.1 at the west eave (u = 28.97), y 8.1 at the east eave (u = 37.15).
- The two roofs meet in valleys.
Four brick chimneys stand on the ridge of the long wing: see the aerial photo and the street photos (about u 3.6, 11.8, 20, 28; tops about y 15.2).

## Photos
`rect/*.jpg` are photos laid flat on a wall, with a scale: yellow numbers along the bottom are metres from the LEFT end of that picture's wall, numbers up the left side are `y` in this model.
Things in front of the wall plane look slightly too big, things behind it (roofs) slightly too low: use the laser heights for roofs.
- front-gable.jpg: street front t 0 to 8.18 (add 0)
- front-left.jpg, front-left-2025.jpg: street front t 8.18 to 23.15 (add 8.18)
- front-right.jpg: street front t 21.15 to 37.15 (add 21.15)
- front-right-2025.jpg: street front t 13.15 to 31.15 (add 13.15)
- west-gable.jpg: west gable, t = v (the pale shopfront and terrace in front are a neighbour)
- east.jpg, east-sun.jpg: east wall
`photos/*.jpg` are plain street views. `aerial-north-up.jpg`: from above.
`corner-east-sun.jpg` shows the true colours in sunlight.
