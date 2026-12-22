# Places where the ground is off, not the building (22 Dec 2026)

Found while lifting buildings that stand in the pavement. The game's ground (PR 601 head 6cc88b691) was compared with the
national height survey (AHN, terrain, 0.5 m grid) at 103 custom models. It agrees at about 93. These are the rest.

"Share" is the part of the points at the building's walls that is more than 0.3 m off. Heights are metres NAP at one bad point.
A low survey reading right at a wall can also be water or a basement ramp: look at a panorama before changing the ground.

| Building | Share | Bad point (lat, lng) | Game | Survey |
|---|---|---|---|---|
| houseboat-nessy (on the water, so probably fine) | 91 % | 52.361757, 4.896451 | 1.82 | 0.22 |
| ceramiquelaan-437 | 72 % | 52.386449, 4.905938 | 1.58 | -0.22 |
| kadijksplein-17-18 | 61 % | 52.370326, 4.912869 | 1.57 | 0.71 |
| sint-jacob-plantage | 52 % | 52.364999, 4.915422 | -1.07 | -2.41 |
| wiborgeiland-76 | 51 % | 52.393814, 4.878113 | 1.06 | -1.05 |
| bercylaan-801-855 | 36 % | 52.385888, 4.90463 | -0.78 | -2.59 |
| mauritskade-61 | 36 % | 52.362125, 4.919891 | -0.95 | -5.19 |
| molenwerf-2-10 | 36 % | 52.385361, 4.848502 | 0.16 | -1.06 |
| rechtbank-amsterdam | 33 % | 52.33974, 4.866572 | -0.91 | 0.52 |
| weesperstraat-284 | 23 % | not noted | | |
| jodenbreestraat-11 | 22 % | not noted | | |

## Raised squares and decks

- the-curve: the ground at its walls is right (about 1.7), but the model's anchor lies in a pit of -5.21, so the model is set far too low.
- bos-en-lommerplein-kantoor: its floor stands at 1.51 while the ground there is 4.6. The square lies on a deck, so its level has to be chosen first.
