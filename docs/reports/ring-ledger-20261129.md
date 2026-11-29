# Ring ledger, 2026-11-29

59564 pands in 198 buurten of the seven ride-priority gebieden; 42656 non-minor pands on the generic mesher (house-spec + dice), 38025 of them on dice alone.

## Routes

| route | Centrum-Oost | Centrum-West | De Pijp, Rivierenbuurt | Oud-Oost | Oud-West, De Baarsjes | Oud-Zuid | Westerpark | total |
|---|---|---|---|---|---|---|---|---|
| landmark | 176 | 187 | 40 | 25 | 61 | 69 | 110 | 668 |
| bespoke | 14 | 23 | 0 | 1 | 2 | 0 | 9 | 49 |
| chunk-lane | 10 | 25 | 0 | 11 | 240 | 159 | 0 | 445 |
| chunk-auto | 27 | 3 | 171 | 84 | 103 | 30 | 54 | 472 |
| recipe | 46 | 122 | 3 | 9 | 10 | 9 | 37 | 236 |
| kit-house | 0 | 0 | 2492 | 0 | 719 | 1700 | 0 | 4911 |
| house-spec | 1536 | 2573 | 121 | 47 | 191 | 102 | 61 | 4631 |
| dice | 4631 | 5695 | 5706 | 3440 | 7749 | 6973 | 3831 | 38025 |
| minor | 593 | 491 | 2797 | 784 | 2009 | 2496 | 957 | 10127 |
| **pands** | 7033 | 9119 | 11330 | 4401 | 11084 | 11538 | 5059 | 59564 |

## Why still generic (house-spec, dice, minor)

| reason | Centrum-Oost | Centrum-West | De Pijp, Rivierenbuurt | Oud-Oost | Oud-West, De Baarsjes | Oud-Zuid | Westerpark | total |
|---|---|---|---|---|---|---|---|---|
| minor | 593 | 491 | 2797 | 784 | 2009 | 2496 | 957 | 10127 |
| held-chunk | 0 | 6 | 0 | 0 | 0 | 0 | 0 | 6 |
| retail-conflict | 33 | 224 | 241 | 98 | 198 | 80 | 8 | 882 |
| auto-place-held | 85 | 495 | 507 | 769 | 541 | 1344 | 45 | 3786 |
| strip-quality | 0 | 0 | 3 | 13 | 0 | 0 | 9 | 25 |
| batch-failed | 5 | 47 | 114 | 3 | 44 | 0 | 19 | 232 |
| placed-not-installed | 4 | 9 | 16 | 31 | 2 | 4 | 8 | 74 |
| authored-not-installed | 0 | 0 | 0 | 0 | 14 | 0 | 0 | 14 |
| face-not-run | 267 | 137 | 3 | 142 | 21 | 0 | 49 | 619 |
| no-strip-record | 1520 | 1997 | 1081 | 440 | 631 | 419 | 737 | 6825 |
| no-face | 29 | 72 | 8 | 16 | 18 | 38 | 6 | 187 |
| buurt-not-surveyed | 4224 | 5281 | 3854 | 1975 | 6471 | 5190 | 3011 | 30006 |

Retail conflict: 882 pands on 299 faces with no chunk carry a retail template the census draws.

Auto-place holds by stage: match 2365, likeness 616, evidence 298, run 286, review 221

## Notes

- 277981 BAG pands of the base tiles lie outside the ring; synthetic coverage units (osm:/model:/kit:) are not rows.
- Chunks drawing ring pands: 162 of 215 (107 auto-placed). Held by default: chunk-face-wallen-ozv-115-125 (6 ring pands).
- Faces with a strip record holding generic ring pands: 786.
- Retail: census rows with a drawn template 6920 (all streets), of them in the ring 6176; ring pands with a shopfront baked into their chunk 248.
- Retail templates on generic ring pands: 5693; on faces with a strip record and no chunk (retail-conflict; minor pands take the minor reason first): 882 pands on 299 faces.

