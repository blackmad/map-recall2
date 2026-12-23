# Overtoom rows, unfinished (stopped 23 December 2026)

Overtoom 5 to 519 (odd) and 10 to 198 (even): one line per house in `scripts/landmarks/overtoom-{10,5,109,219,337,391,429,471}-builder.ts`,
every front measured from photos. This branch starts from an older state of PR 644 and must take `main` in after PR 644 has landed.

- Compared with the photos and good: 5 to 387 and 10 to 198.
- 391 to 519: built once and compared. The faults seen then (stripes through the windows of 393, solid black balcony rails, hidden glass in the
  bays of 471 to 489, orange tiles) are changed in the source but NOT rebuilt or looked at again.
- Also changed in the source and not rebuilt: 89-91, 207-217, 219-227, 237-261.

Left to do, in order: merge main (it brings `liveBay`, the shop height fix); rebuild all rows; openings gate; look at the side walls of the
corner houses 409, 411, 427, 457, 459, 497 and 499 (the sheets hid them); inventories and ground for the odd side; lod2 caps of 320; blank walls;
shop tenants; live shops are approved for the Overtoom; What's New pair; game pictures. Tools: `/mnt/project-files/admiraal/tools/`.
