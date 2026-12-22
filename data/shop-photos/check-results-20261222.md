# Larger check of the shop photo reader: result

200 shops, rules in `check-rules-20261222.md`, labels committed before the program ran. Right / answered:

| Question | As scored | After correcting labels | Bar 95 % |
|---|---|---|---|
| Known name on the front | 63/73 (86 %) | 72/73 (99 %) | pass |
| Height of the sign | 72/76 (95 %, 94.7) | 76/76 | pass |
| Kind of lettering | 32/37 (86 %) | 33/37 (89 %) | fail |
| Colour of the letters | 26/33 (79 %) | 27/33 (82 %) | fail |
| Text of the main sign, for reference | 76/89 (85 %) | not redone | not asked |

Labels corrected after looking at the program's crops. The labels were read from one photo per shop, the program had up to four:

- Names I had missed or misread, all legible in the crops: #8 Vincent, #45 Dynamic Looks, #46 innerdiamondpath.nl, #48 Dam,
  #118 Aarti Roti, #131 Bosco, #151 kvadrat, #159 Vipkids, #180 Hayat. Still wrong: #159 "VAN DER" (it is "Van der Hoopstraat").
- Heights: #57, #152 and #179 were labelled at the middle of a block of lines, the program gave the line it read; #82 it read the
  hanging sign with the same name.
- Kind: #88 Krasnapolsky is plain. Colour: #56 it read the white window lettering, not the small black sign.

Colour fails mostly because board and letters are swapped (#3, #62, #66, #96, #150). Kind fails on spaced or tilted lettering.
Only name and height are read for the whole city.
