# Street colour: one number for "does the wall look like the photo"

David, 2026-12-22: "it's pretty surprising how much we're missing the vibe, textures, colors, window shapes". Wall colour had
been tuned by eye twice (1 December "way too grey", then lifted), each time without a target on the finished picture.

## Run it

```
npm run house:frames -- --list scripts/look/street-colour/candidates.json --out artifacts/street-colour/<label>
node --import tsx scripts/look/street-colour/compare.ts artifacts/street-colour/<label> [--vs artifacts/street-colour/<earlier label>]
```

`candidates.json` is 51 ordinary houses, none with a model of its own, spread over the city and the building periods
(`sample.ts` draws the list again, seeded). Each is shot from where a city panorama stood. One frame takes 45-80 s in a cloud
container; run at most two browsers beside each other there (three ran out of memory). The first house of a run can be shot before
the city has loaded: look at it, or put a throwaway house first.

## Read it

- **paint distance** is the number to fit on: each wall against the white woodwork in its own picture, so an overcast photo and a
  sunny game compare fairly. A change of the light alone should hardly move it. OKLab x 100; about 2 is a just visible difference.
- **chroma x** is how much stronger the game's colour is than the photo's (1 = equal), **lightness** and **hue** the other two parts.
- **seen distance** compares the pictures as they are, light and weather included. It moves with the light.
- **family agrees** is the share of houses in the same colour family (red, brown, dark, buff brick, light paint...).

What it cannot do: dirt, reflections and trees still get into single houses, so read the medians and not one row. Photos are mostly
overcast. The aim is the right family per house on the bright, cheerful side of the photo (David, 2026-12-22), so a fit may keep
lightness a little above zero; hue and family should agree.

## Measured so far

| date | game | houses | paint | seen | family | lightness | chroma | hue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | main 79ab7f89f | 40 | 9.0 | 10.2 | 30 % | -4.1 | x1.45 | -6 deg |
| 2026-12-22 | Bright light, scanned brick, old colours | 4 | 7.8 | 10.6 | 0 % | -4.9 | x4.52 | -7 deg |
| 2026-12-22 | the same with `look/wallFit.ts` | 5 | 6.2 | 5.4 | 20 % | -5.7 | x1.77 | +5 deg |

The last two rows are five streets, too few for family or chroma: judge them by the pictures, and shoot the full list after the recompile.

The first version of this table said x2.59. That was the reader's fault: it matched only the brightness of the white woodwork, so
fronts in blue open shade read as grey walls. The woodwork now sets all three channels, and eight houses whose photo shows a tree,
scaffolding or the neighbour are left out (`hidden` in `candidates.json`).
