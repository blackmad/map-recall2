# Which story should a place tell first?

You ride a bike through Amsterdam in a game. As you pass a place, a card tells one story about it. Most places are passed once or twice, so the first story has to be the best one.

Input `NN.in.txt`: `#k name (kind)`, then its numbered stories. A line `N` is the explanation of the street's name.

For every place put ALL its lines in order, best first. Ask: which one would a visitor retell to a friend that evening? What is this place really known for?

Best first:
1. What the place is famous for, or a big event or a famous person that belongs to THIS place (someone is buried here, lived here, was hidden here, was shot here).
2. A real surprise, a small drama, a funny or strange story with people in it.
3. Something you can look for and see right now that is odd.
4. How the place changed: what stood here before, what was planned and never came.
5. A name explanation that tells a story of its own. `N` goes high when the name is odd and explained by a story, and low when it is flat ("The carnation is a flower", "river in Germany", "Dutch poet, 1800-1860").
Low, always: yearly events, concerts, opening hours, prizes, who designed it, building dates, sizes, materials, renovations, artworks nobody knows.

A story about something else that merely touches the place (its organ, a bridge nearby, a similar building elsewhere) goes below one about the place itself.

Output: write `NN.out.txt`, one line per place, nothing else:
`k: 3 1 N 2`
Every place, every line of it, once. If a place is world famous for something that NO line tells, add at the end ` | missing: <what, in a few words>`; only when you are sure (a tower, a painting, a person's grave, a disaster), so for few places.

Judge each place yourself by reading it. Do not use a script or word rules to decide the order. Write the file in parts if needed, and check at the end that no k is missing. Reply with counts only.
