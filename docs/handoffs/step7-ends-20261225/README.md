# Deck ends that do not meet the ground: baseline, 25 December 2026

The ground validator's `join` rule on main 2a06880123 (group 13), measured on the triangles that are drawn. A line across a deck's end is off when the way over it jumps more than 0.24 m within 25 cm, or when nothing is drawn within 3 m of the end.

**139 of the 264 squares with deck ends were counted**, those with the most ends first: about 81 % of all ends. The other 125 are listed at the bottom.

## The count

- The validator's own rows: **7,017 rows, 7,026 m of width**, at 2,274 of the 4,743 ends in these squares.
- **1,003 m of that is set apart here.** The validator follows an end up to 12 m sideways over pavement. Beside a canal bridge those lines run along the quay and reach the water 3 m back, which it reads as "nothing there". Checked at one bridge, the Snoekjesbrug (BRU0289): the bridge itself is fine there. Some real gaps may be among them.
- What is left: **2,118 ends, 6,023 m**.

| What is off at the end | Ends | Metres of width | Of that: street | pavement or cycle path | deck's edge |
|---|---|---|---|---|---|
| **The street itself** (often with more) | 518 | 2,912 | 1,689 | 410 | 813 |
| **Only the side strips** (pavement or cycle path; the street is fine) | 86 | 98 | - | 98 | - |
| Side strips and deck's edge, or the edge alone; the street is fine | 776 | 1,458 | - | 234 | 1,224 |
| A foot or cycle bridge: no street at this end, its path is off | 147 | 440 | - | 230 | 210 |
| No street and no path in what is off: only the deck's edge | 591 | 1,116 | - | - | 1,116 |
| **All** | **2,118** | **6,023** | **1,689** | **972** | **3,363** |

"Deck's edge" is what is drawn just inside the line: the deck's bare top or side, a kerb, a quay stone, land or water.

- At 421 ends the street itself steps by more than 0.30 m, at 231 by more than 1 m.
- 618 of the 891 ends of 689's measured decks are off, 629 of the 1,708 ends of surveyed bridges, and 871 of the 2,144 others. A long measured deck is cut into pieces of about 95 m, so some of its "ends" are joints between two pieces.

## The 20 largest

Metres of width that are off; the last column is the largest step on it.

| | Bridge | Where | Off, m | Street | Strips | Edge | Step |
|---|---|---|---|---|---|---|---|
| 1 | OSM7375020 Buitenveldertselaan | 52.32923,4.868902 | 35.4 | 1.0 | 10.0 | 24.4 | 1.07 m |
| 2 | BRU0336 Hans Lipperheybrug | 52.354781,4.940968 | 31.7 | 8.0 | 14.1 | 9.6 | nothing there |
| 3 | BRU0656 Charley Tooropbrug | 52.364097,4.834396 | 28.8 | 5.0 | 13.9 | 9.9 | nothing there |
| 4 | BRU0656 Charley Tooropbrug | 52.364099,4.834514 | 26.4 | - | 7.0 | 19.4 | 0.37 m |
| 5 | OSM821959204  | 52.298876,4.943836 | 26.2 | 8.0 | 2.0 | 16.1 | 3.31 m |
| 6 | OSM7379504-0 Ringweg-West | 52.379485,4.84453 | 24.0 | 15.0 | 0.5 | 8.5 | 3.16 m |
| 7 | OSM1154089962  | 52.37196,4.876065 | 22.5 | - | 3.5 | 19.0 | 1.13 m |
| 8 | OSM813702627-0 Molenaarsweg | 52.421212,4.885236 | 22.0 | 4.5 | - | 17.5 | 2.23 m |
| 9 | BRU0607 Conny van Rietschotenbrug | 52.369852,4.830361 | 21.5 | - | 20.5 | 1.0 | 0.25 m |
| 10 | OSM38245929 Heemstedestraat | 52.351582,4.845733 | 21.0 | 2.0 | 4.0 | 15.0 | 1.07 m |
| 11 | OSM221205615 Ringweg-West | 52.405831,4.85561 | 21.0 | - | - | 21.0 | 0.99 m |
| 12 | OSM7374867 Ringweg-Zuid | 52.33924,4.869148 | 20.9 | 4.5 | - | 16.4 | 3.19 m |
| 13 | OSM474659925-r0 Ringweg-Noord | 52.417742,4.914407 | 20.5 | - | - | 20.5 | nothing there |
| 14 | OSM35949854-0 Nieuwe Haagseweg | 52.338294,4.821684 | 20.0 | 19.0 | - | 1.0 | 4.99 m |
| 15 | OSM324836075-0 IJdoornlaan | 52.399943,4.938469 | 20.0 | 4.5 | 1.0 | 14.5 | 4.46 m |
| 16 | BRU2391 Bridge 2391 | 52.38462,4.803131 | 19.6 | 10.5 | 1.5 | 7.5 | 0.28 m |
| 17 | OSM35949850-0 Nieuwe Haagseweg | 52.338778,4.821691 | 19.5 | 18.5 | - | 1.0 | 5.22 m |
| 18 | OSM1302354774-0 Gooiseweg | 52.348609,4.923785 | 19.5 | 6.5 | 9.0 | 4.0 | 5.08 m |
| 19 | OSM1217522737  | 52.389392,4.91919 | 19.5 | 1.5 | 7.0 | 11.0 | 1.10 m |
| 20 | OSM436150699-0 Daalwijkdreef | 52.32705,4.966494 | 19.5 | 13.5 | 4.0 | 2.0 | 2.20 m |

Nobody has looked at these in the game yet.

## Files

- `ends.json.gz`: the 2,118 ends, largest first, with the split, the largest step and `besideNothing` (the metres set apart).
- `join-rows.json.gz`: the validator's 7,017 rows as `[cell, metres, step, lat, lng, bridge]`, nothing set apart.

## How it was run

The validator's two files from `claude/ground-validator` (4e8caaaebb), put on main without the rest of that branch, which also changes the ground. Only the `join` rule was run, to save time; on -1_-1 its rows were the same as with all rules. The split comes from a note of the drawn layer 1 m inside each line, which changes no count.

## Not counted

-8_1, 9_-7, -8_-2, -8_0, 11_-7, 12_-8, 1_5, 5_-11, 5_-7, 6_-9, 8_4, -1_6, 2_-1, -11_3, -3_-1, -5_-2, -6_-2, 11_-6, 1_-4, 3_-4, 3_2, -10_0, -1_4, -3_6, 1_0, -10_-1, -10_-2, -2_1, -4_-6, -5_4, -6_-5, -7_-2, 3_-11, 7_5, 8_-6, 9_-5, -7_-1, -1_-3, -3_0, 0_-4, 0_2, 10_-10, 10_-8, 12_-10, 12_-9, 3_4, 5_-1, 6_-10, 8_-3, 2_0, -10_2, -13_6, -6_1, -9_2, 2_-7, 5_-2, 7_2, -7_-5, 10_4, -12_3, -12_5, -3_-3, -4_4, -7_0, -8_-4, 11_5, 13_-7, 1_-7, 2_-9, 3_1, 4_6, 5_3, 6_-3, 8_-10, -11_6, -3_-2, -3_-7, -6_-6, 10_-7, -11_4, -6_-1, -8_2, -9_3, -9_6, 0_-3, 11_-8, 11_-9, 13_-11, 1_1, 3_5, 7_-8, 7_1, 8_-7, 8_3, -2_4, 7_-2, -12_6, -1_3, -5_5, 0_-2, 11_-10, 11_-11, 13_-10, 1_-2, 2_-6, 3_0, 5_2, 5_4, 3_-9, 5_1, -10_3, -12_4, -2_-2, -2_3, -3_4, -3_5, -5_3, -6_5, 2_1, 5_5, 6_3, 7_-9, 7_3, 7_4, -10_6
