# The panorama archive on the external drive

A copy of the city's street panoramas in `/Volumes/Extreme SSD/amsterdam-panoramas`, so scripts can come back to them
without downloading them again. It holds the city's own JPEGs, byte for byte, with an index of where and when each was
taken. Code: `scripts/panoramas/archive/`.

## Using it

Nothing to do: `cachedBytes` (`scripts/pand-reference/core.ts`) looks for a panorama image in the archive, then in the
shared cache, then on the web. The archive keeps the 8000 px file only; a script that asks for 4000 or 2000 px gets it
resized on the fly (the pilot area also has the city's own 4000 px files). With the drive unplugged the first two miss and images come from the web.
`PANO_ARCHIVE=off` skips the archive; `PANO_ARCHIVE=<folder>` uses another one. Scripts with their own downloader call
`fetchPanorama` instead of `fetch` for the same effect. The few Python and `.mjs` ones still go to the web.

Which captures exist near a place is still asked of the city's API (cached as before), so a newer capture that is not
in the archive is never hidden.

To find a stored panorama by hand:

    npm run pano:find -- 0363100012153203
    npm run pano:find -- "De Clercqstraat 34" --year=2025 --out=front.jpg
    npm run pano:find -- 4.8697,52.3697 --top=3

A building or address gets the captures ranked for its street front by the repo's usual rule (newest year, then the
squarest view). A coordinate gets the newest year, then the nearest. `aimDeg` is the compass direction from the camera.

## Adding to it

    npm run pano:archive -- list --from=2025-01-01 --to=2025-12-31
    npm run pano:archive -- plan --years=2025 --gap=8 --sizes=8000                 # counts only; --write queues
    npm run pano:archive -- copy                                                   # Ctrl-C is safe; run again to go on
    npm run pano:archive -- verify --sample=2000
    npm run pano:archive -- status

- `copy` makes at most 3 requests a second, 2 at a time. It waits on 429 and 5xx, stops after five 429s or 20 failures in a row, and
  stops with less than 50 GB free on the drive. Just before each download it looks
  in the shared cache and takes the image from there if it is whole (`<sha1 of the image URL>.jpg` in `PAND_REFERENCE_CACHE`).
  That is where `cachedBytes` and `fetchPanorama` leave what they fetch. Loose files put in the archive folder are not seen.
- `year` is the city's mission year: captures of January 2025 belong to mission 2024.
- Queued sets are copied one after the other, each outward from the Dam. Run one `copy` at a time.
- The JPEGs lie end to end in 1 GB pack files because the drive's 1 MB allocation blocks would double the size of loose
  files. `index.sqlite` says where each one is, with its SHA-256.

## What is on it

- Pilot (2026-12-22): De Clercqstraat and Kinkerstraat, `--bbox=4.8600,52.3650,4.8775,52.3725 --years=2025 --gap=8`, 1,847
  captures at 4000 and 8000 px, 8.8 GB, 23 minutes at 2.5 images a second.
- The index lists every capture from August 2024 on, so `plan` can size any area of those years at once.
- `--gap=8` keeps about 45 % of the captures. On 398 fronts in the pilot area a view within 40 degrees of square existed for
  344 with every 2025 capture, 341 with the gap, and 359 with 2024 and 2025 both at the gap. Views within 20 degrees
  fell from 280 to 219 with the gap (229 with both years).

## What the city offers (checked 2026-12-22)

- 8.1 million captures from 2016 to 2025, each as a 2000, 4000 and 8000 px equirectangular JPEG. Licence CC BY 4.0
  ([data.overheid.nl](https://data.overheid.nl/dataset/jtwywakh0dstkg)): credit "Gemeente Amsterdam".
- The API states no rate limit for panoramas. The image host's `robots.txt` asks all crawlers to stay out
  (`User-agent: *`, `Disallow: /`), so a copy of more than a neighbourhood needs David's decision first.
- Captures of April to June 2023 (about 280,000) are listed, but every image sampled from those months returned 404.

## Cloud threads

A cloud thread cannot read the drive. Give it the images it needs: a thread on this Mac rectifies one street's fronts from
the archive and commits those crops to the shared source-data repository, one folder per street, with the panorama id and
date of each. Full panoramas stay on the drive.
