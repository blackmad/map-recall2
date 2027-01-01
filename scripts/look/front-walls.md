# Reading wall colours off street photos

Each picture is a sheet of up to 20 numbered street photos, 4 across. In each photo one building is outlined in magenta.
Say what the walls of the OUTLINED building are, on its upper floors. Not the shopfront, not the windows, not the roof, not
the neighbours, not the car at the foot of the photo.

One code per photo:

- `B` brown brick, ordinary mid to dark brown
- `R` red or orange brick
- `Y` yellow, sand or buff brick
- `D` very dark brick: purple-brown to nearly black, still brick
- `g` grey-brown brick
- `P` white or off-white: paint, plaster, panels, white stone
- `C` cream, beige or sand: plaster, natural stone, pale concrete
- `S` mid grey: cement plaster, grey stone, grey concrete, bare metal panels
- `K` black or anthracite: paint, slate, dark panels, near-black brick
- `G` green paint or boards
- `T` bare timber boards
- `L` nearly all glass: a curtain wall with hardly any solid wall
- `X` some other strong colour (blue, pink, bright yellow panels)
- `-` cannot tell: hidden behind trees or scaffolding, the outline is on sky or on another building, or it is half one and half another

Most of old Amsterdam is brown brick. Brick in open shade photographs bluish and greyer than it is: brown brick in shade is
still `B`, not `S` or `g`. Brick in full sun looks more yellow than it is: call it `Y` only when it is clearly pale. When two
codes seem equally right, take the one covering more of the outlined wall. When a wall is mostly hidden, use `-`; a wrong
code is worse than none.

Write one line per sheet: the sheet's name, then the codes in order, separated by spaces, exactly as many as there are photos.

    0/003 B B R - P K Y B B D B B C S B B R B L B

## Second look

Every wall that is not plain brown, red or yellow brick is read twice, by a reader who does not know the first answer: a white or
black house in a brown row is what a rider notices first. On 27 December 2026, of 919 walls 613 got the same code and 167 the shade
next to it (the first reading stays, plain brown wins over dark or grey-brown). The other 139 were set to `-`.

## Whole rows (2027-01-01)

`scripts/look/row-photos.ts` shows up to ten old houses on one winter photo from across the water, each outlined and numbered. Judge a front
against its neighbours: `K` is clearly blacker than the brown houses beside it, `D` is between. White under the first floor is a shopfront,
not the wall. Write `rows/<name>/<photo>` and a code per number. These readings replace older ones made from a photo of one house.

On a canal add `--near=18` (from across the water only), and `--offline` when the city's search does not answer. Every photo with a front that is not plain brown is read a second time, blind.
