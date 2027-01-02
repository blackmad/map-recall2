# Small moored boats, read off the 2026 aerial photograph (paused 2026-12-23, unfinished)

Order: `shores.mts`, `get.py`, `city.py` (candidates + first classifier), `merge.py .5`, `refine.py`, `two.py run .5` (second classifier), `publish.py <out.json>`.
Paths are still scratch paths (`/tmp/b`). Saved inputs and results: `/mnt/project-files/houseboats/moored-boats-20261223/`.

State: 2,190 boats in `moored-boats.json`, drawn by `engine/mooredBoatLayer.ts` (`?mooredBoats=0` off). Unit tests pass.
Not done: lint, phone, frame cost, a precision sample of the final list, comparison with street photos, What's New, TODO/HISTORY,
the test's entry in package.json. Wells, covers and rims have photographed colours; hull sides are partly invented (not visible from above).
