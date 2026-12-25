# Citywide ground count on main 34701f8a8e (25 Dec 2026)

Counted on e9ee886571, same ground as main. 258 readings over their limit (308 in the nightly on 625a471c6). 179 of them are over by at most 60 or 3 %.
Whole city against the limits: steep +11,743 m2, cut +10,679, mismatch +3,063; the rest near zero.
Files: cells.json (all counts), spots.json (places), over.json (over the limit, largest first), survey.log.
Lower the limits that improved without a new count: `npm run check:ground-counters -- --all --update --from=<this folder>/cells.json`.

## The sixteen largest

8_-2 cut 3015 (limit 1351): 52.356225,5.022663 136 m2 bare over gravel; 52.35416,5.03013 129 m2 sand over garden; 52.353965,5.030296 125 m2 sand over garden
8_-5 steep 3487 (limit 2128): 52.331066,5.017833 376 m2 asphalt; 52.331989,5.021508 274 m2 asphalt; 52.331586,5.023111 176 m2 asphalt
7_-6 cut 1693 (limit 456): 52.324381,5.013842 95 m2 bare over garden; 52.324799,5.012738 89 m2 bare over garden; 52.324562,5.008322 84 m2 bare over garden
-5_3 mismatch 1859 (limit 852): 52.405245,4.83878 98 m2 footway drawn as ballast; 52.404303,4.840963 91 m2 footway drawn as ballast; 52.404761,4.839859 91 m2 footway drawn as ballast
6_-10 cut 1035 (limit 35): 52.288148,4.995439 106 m2 bare over garden; 52.288068,4.997665 77 m2 bare over garden; 52.288111,4.995821 76 m2 bare over garden
-5_3 cut 2675 (limit 1744): 52.404984,4.839495 177 m2 ballast over paving; 52.404521,4.840589 173 m2 ballast over paving; 52.404325,4.840985 157 m2 ballast over paving
-8_3 steep 8478 (limit 7677): 52.403621,4.796821 580 m2 asphalt; 52.403622,4.796444 561 m2 asphalt; 52.403619,4.794995 523 m2 asphalt
7_-3 cut 2023 (limit 1251): 52.348796,5.003875 222 m2 sand over garden; 52.348583,5.004255 185 m2 sand over garden; 52.351452,5.005817 89 m2 garden over asphalt
8_2 steep 2412 (limit 1729): 52.395973,5.028308 103 m2 asphalt; 52.395308,5.027729 102 m2 asphalt; 52.395795,5.028256 102 m2 asphalt
4_-5 cut 2709 (limit 2154): 52.330852,4.962646 76 m2 ballast over paving; 52.325633,4.962258 72 m2 lawn over deckTop; 52.326802,4.961303 63 m2 bare over garden
10_-5 steep 3720 (limit 3179): 52.33249,5.056884 234 m2 klinker; 52.333097,5.056877 186 m2 klinker; 52.333339,5.056834 184 m2 paving
6_-5 mismatch 1525 (limit 986): 52.326552,4.990632 102 m2 cycle drawn as asphalt; 52.327233,4.989989 99 m2 cycle drawn as asphalt; 52.325435,4.991306 97 m2 cycle drawn as asphalt
-3_4 steep 1175 (limit 694): 52.414633,4.865951 295 m2 asphalt; 52.410792,4.861262 148 m2 paving; 52.414805,4.866029 114 m2 asphalt
-4_-2 mismatch 2166 (limit 1733): 52.358038,4.844155 150 m2 road drawn as paving; 52.359839,4.847211 124 m2 water drawn as land; 52.358027,4.844013 121 m2 road drawn as paving
-3_1 cut 880 (limit 457): 52.381735,4.862998 48 m2 bare over garden; 52.3868,4.866712 44 m2 sand over garden; 52.381884,4.863355 40 m2 bare over garden
10_-6 steep 750 (limit 338): 52.324098,5.061698 214 m2 asphalt; 52.324634,5.061755 105 m2 asphalt; 52.324178,5.061296 82 m2 asphalt
