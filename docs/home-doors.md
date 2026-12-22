# Street doors of the homes over shops

David, 2026-12-22, on the What's New picture of Wax Bar (Van Baerlestraat): "isn't it more likely that the shop runs to
the edge of the bay? (or, something I think we miss a lot, is that if there's residential above, there are small doors to
access stairs up to them)". PR 582 had drawn the leftover beside the front as plain brick.

Code: `src/canalRecall/homeDoors.ts` (`?homeDoors=0` off). Data: `scripts/retail-ground/home-doors.ts`.

## What the photos show

34 random shops with homes above them in BAG, plus Wax Bar, each on its newest usable panorama. 29 can be read.

| Beside or in the shopfront | Fronts |
|---|---|
| one home door | 17 |
| two leaves, or a door at both ends | 6 |
| no home door seen | 6 (two are blocks of 24 and 28 homes) |

- The door stands at an end of the front on 22 of the 23. Wax Bar's building has two house numbers: 55's door in the front
  left of the glass, 57's pair of doors in an arched porch between its two shops.
- The shop's board or painted front usually runs on over the door. A minority have brick or stone round it.
- Leaves: about 0.75-1.25 m with the frame; near-black on about half, then wood, white or grey, red, green. A fanlight above most.
- Then 802 shops on nine streets (Haarlemmerdijk, Utrechtsestraat, Van Woustraat, Overtoom, Ceintuurbaan, Javastraat,
  Ferdinand Bolstraat, Rijnstraat, Haarlemmerstraat), 2025 panoramas: 691 show a home door (326 left, 307 right, the rest
  at both ends or in the middle), 111 show none. Two touching shops mirror each other twice as often as not (156 to 82).
  The shop's own door is as often beside the home's as away from it.
- SISSY-BOY (Ceintuurbaan 105-109): the shopfront fills all 16.8 m, with home doors in it at 5 % and 39 %.

## The register

7,660 of 11,469 shop buildings have homes with an address on the shop's street. The register says that there is a door
(86 % of 802 read shops), not where. Which end is a coin flip: over the reads, the side the homes' address points lean to
is right 65 % where they differ from the shop's by a tenth of the front (103 shops), and house numbers, their direction
and even or odd say nothing (51-52 %). An early count of 8 in 12 was luck. So a photo read always wins
(`data/retail-ground/home-door-reads.json`), and reading is the only way to the right end.

A read holds `run`, the wall in the photo, and `t` along it. Without it a corner shop's door went on its side street
(152 of 802 fronts did not match the wall the game's longest front stands on).

## The rule

1. One door per house number of the homes on the shop's street; none above 12 homes or 3 numbers (shared stairs).
2. Several numbers: the first and last at the building's own ends. One number: the end its address points lean to, else away
   from the shop's own point.
3. A leftover of 2.4 m or less beside the front goes to the shop. A wider one keeps its house windows.
4. A door past the front stands in the wall in a pale surround. Every front keeps 1.6 m of glass.

## Porches

`porch` on a read, drawn by `homePorch` in `retailFront.ts` (`porchForm`): `ps` the open stairs up to the first floor
(Overtoom, Rijnstraat, Ceintuurbaan), `s` a raised door behind four steps, `p` a door at the back of a porch, `a` an
arched head on any of them. The wall is cut to the porch's own depth. Only from a photo, never by rule.

Span members keep `spanDoors.ts`; custom models keep their own doors.

## Run it

```
node --import tsx scripts/retail-ground/home-door-census.ts --tiles=8414/5385,... --out=lines.json   # ~35 s a tile
node --import tsx scripts/retail-ground/home-doors.ts --lines=lines.json [--only=<pand>,...] [--publish]
npm run world:compile   # the default game reads the compiled cells
```
