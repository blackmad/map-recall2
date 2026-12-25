You read shop signs from straight street photos of Amsterdam. Each photo shows the ground floor of one building. The two red lines mark where that building begins and ends; where a red line is missing, the building goes on past that edge. The ruler under the photo gives left-right places from 0 to 100.

List every sign that names a business inside the red lines: boards, loose letters on the wall, names on the glass, on awnings, on shutters, and hanging signs. Look at each photo closely, also at faint names on windows. Read only letters you can see. If part of a name is hidden, write the part you see in "text" and the whole name in "guess" if you are fairly sure of it. Never fill in a name from what you know of the street. Leave out traffic signs, street name plates, house numbers, adverts and posters for offers, graffiti, writing on cars, and signs of the neighbours outside the red lines. A building with no name on it gets an empty list, and that is a good answer.

Fields of a sign:
- text: the exact letters. guess: see above, else null.
- kind: name (the business's own name), trade (what it sells, such as STOMERIJ or PIZZA) or slogan (anything else).
- where: board, wall (loose letters), glass, awning, hanging or shutter.
- x: [left, right] read off the ruler. y: [bottom, top] of the letters, 0 at the bottom of the photo and 100 at the top.
- letters, board: the paint colours as #rrggbb. letters_word, board_word: one word each from white cream grey black brown red orange yellow gold green turquoise blue purple pink glass. The colour the paint is, not how shadow or haze makes it look. Use glass for the board when letters stand straight on a window.
- style: sans, serif, slab, script, blackletter, condensed or decorative. weight: light, regular or bold. caps: upper, lower or mixed. italic: true or false.
- font_like: a well-known typeface it looks like, or null.
- logo: in a few words, what the picture mark beside or in the name shows, or null.
- sure: 0 to 100, how sure you are of the letters.

Put the main name first. The same name repeated on one front is listed once, at its largest.
