# Geolocated fact pipeline

## Goal

Compile a small, attributable, offline-first catalog of facts around each supported city. The game should never wait for a third-party fact API while the player is moving.

## Source policy

### Preferred open sources

- OpenStreetMap: geometry, names, feature classification, and stable links such as `wikidata`, `wikipedia`, and heritage identifiers.
- Wikidata: entity resolution, coordinates, dates, architects, named-after relationships, heritage status, and Commons categories.
- Wikipedia: short contextual extracts and page links, discovered through linked Wikidata items or geographic search.
- Wikimedia Commons: attributable images associated with Wikidata items and categories.
- Gemeente Amsterdam monuments API: municipal and national monument geometry within Amsterdam.
- Adamlink: historical Amsterdam streets, addresses, buildings, names, and linked-data identifiers.
- Rijksdienst voor het Cultureel Erfgoed: national monument metadata and dates.
- Wikivoyage: CC BY-SA itinerary structure and explicitly attributed tour context where useful.

### Conditional sources

- izi.TRAVEL can supply structured tours and audio-guide stops, but requires an API agreement/key, usage reporting and attribution, and currently limits caching to three days. Treat it as an optional runtime/licensed connector, not part of the permanent bundled extract.

### Do not ingest without a separate agreement

- Atlas Obscura pages and commercial walking-tour sites. Store an outbound link only when useful; do not copy their descriptions, images, or tour sequences.

## Canonical record

```json
{
  "id": "amsterdam:Q12345",
  "cityId": "amsterdam",
  "name": "Example landmark",
  "aliases": ["Historic name"],
  "location": [52.37, 4.90],
  "geometry": null,
  "osm": [{ "type": "way", "id": 123 }],
  "wikidata": "Q12345",
  "category": "architecture",
  "neighborhoodId": "...",
  "facts": [
    {
      "text": "One self-contained, display-length fact.",
      "kind": "history",
      "sourceUrl": "https://...",
      "sourceName": "...",
      "license": "CC BY-SA 4.0",
      "retrievedAt": "2026-08-29",
      "confidence": 0.95
    }
  ],
  "media": [],
  "prominence": 0.8,
  "triggerRadiusMeters": 75
}
```

Every displayed statement must retain statement-level provenance. Do not merge claims from differently licensed sources into unattributed prose.

## Build stages

### Implemented first slice

The current pipeline deliberately starts from features already resolved by the
city extract instead of attempting a second entity-resolution system:

1. `npm run facts:articles` caches complete English or Dutch Wikipedia articles
   for landmarks, bridges, squares, parks, streets and waterways. The cache is
   local and ignored.
2. `npm run facts:build` selects useful article sections and asks local Ollama
   to write short English summaries. Each staged feature also records an
   `opening` — the first sentence of the article lede (translated when the
   source is Dutch) — so the runtime can show who/what context beside a later
   trivia beat from the same article. Dutch source sentences are first
   translated one-to-one by local `trn --quality high`, with place names held
   out of the translator and the exact Dutch/English pair cached. The writer
   cites numbered English source sentences; code retrieves the aligned exact
   Wikipedia sentences, and a separate
   temperature-zero local pass must confirm that the evidence entails every
   claim. Deterministic gates separately reject altered numbers, stale claims,
   lede restatements, fragments, markup and near-duplicates. It writes only to the ignored
   `public/data/extracts/<city>/staging/` directory. Dutch facts retain the
   exact Dutch evidence, the local `trn` translation, and translator version
   alongside writer and verifier provenance before human review.
3. A person reviews `facts-review.md` and records feature-level approval and
   struck sentences in `scripts/facts-review.json`. Reviews are tied to the
   generator version and therefore fail closed after prompt or gate changes.
4. `npm run facts:publish -- --dry-run` reports exactly what is eligible.
   Running it without `--dry-run` is the only path that writes the shipped
   `facts.json`.
5. The runtime loads that optional file, rotates unseen facts before repeats,
   varies their kinds, and persists the rotation locally. A missing, malformed,
   or wholly unreviewed catalog leaves the existing Wikipedia lede unchanged.

Regenerate the four Randstad staging catalogs after caching their articles:

```sh
for city in amsterdam rotterdam den-haag utrecht; do
  npm run facts:articles -- --directory=public/data/extracts/$city
  npm run facts:build -- --directory=public/data/extracts/$city --city=$city
done
```

The writer, translator and verifier caches are content-addressed, shared across
reruns, and ignored by Git. Publication remains a separate per-city review
operation: Amsterdam uses `scripts/facts-review.json`; the other cities use
`scripts/facts-review-<city>.json` by default.

Every build also writes `staging/fact-rejections.json` and
`staging/fact-rejections.md`. They retain the complete rejected proposal,
rejection code, verifier explanation, feature identity, section, source URL,
original evidence and local translation. Console samples are only a summary;
the staging logs are the audit record used to improve prompts and gates.

Open `/canal-drive/trivia-review.html` while the development server is running
for the visual Trivia Lab. It keeps automatically grounded candidates,
rejections, and human-published facts in separate views, and exposes original
evidence, local Dutch translations, verifier explanations, provenance, search,
and filters. During a build, the generator checkpoints the accepted and
rejected JSON plus `staging/fact-progress.json` every ten attempted features;
use the lab's Refresh button to load a newer checkpoint without interrupting
reading. “Passed gates” always means awaiting human review—not published.

Ollama remains the offline default. For faster bulk regeneration, the same
prompts and fail-closed gates can use OpenRouter without changing catalog
semantics:

```sh
FACT_ENV_FILE=/absolute/path/to/private/.env.local \
  npm run facts:build -- --provider=openrouter \
  --model=qwen/qwen3.5-flash-02-23 \
  --directory=public/data/extracts/amsterdam --city=amsterdam
```

The environment file must define `OPENROUTER_API_KEY`; it is read at runtime
and is never copied into the cache or generated facts. Facts record the exact
provider/model used, so switching providers invalidates review and cache keys.

Every published sentence retains its supporting exact source quotation,
article URL, section, retrieval date, licence, writer and verifier model.
`npm run test:facts` pins the editorial, review and runtime selection rules.
The older first reviewed catalog contains 19 quotations for 9 Amsterdam
features; regenerated summaries remain staged until they receive fresh review.

Names remain native map identities. When Wikipedia explicitly explains a
name, the writer may add its English meaning only as a gloss alongside the
native form—`Magere Brug (“Skinny Bridge”)`—never as a replacement heading.

### The editor's pass (`facts:edit`)

The writer is a small model and its verifier let one fact in eight through that
said something its own quote did not (2026-12-26, all 2,351 Amsterdam facts read
against their quotes: 296). So a stronger model reads every sentence beside its
source, and the answer is kept in `scripts/data/fact-edits-amsterdam.json`,
keyed by feature and sentence:

- `text`: how the fact should read (one to three short sentences, at most 250 characters, own words, nothing the quote does not say), and `textNl`, the same in written Dutch;
- `sourceQuote`: the passage it rests on, when it needs another than the generator chose;
- `more`, `moreNl`, `moreQuote`: two or three sentences of background, where there is some worth reading on for;
- `interest`: 3 worth repeating to someone, 2 good, 1 a plain record. The game tells 3 before 2 before 1, and opens a card by itself only for 2 and 3. A fact without a grade counts as 2;
- `drop`: why the sentence does not ship.

`openings` holds one short line per place saying what it is, for a card that
already carries the name; `''` means none is needed, and stops the fall-back to
the encyclopedia's first sentence. Run `npm run facts:edit` after
`facts:publish`: a sentence nobody has read is left out and listed. It also
takes away articles about a namesake (`scripts/data/wrong-articles-amsterdam.json`).
`npm run test:facts-edit` fails when the published files differ from what the
edits make of them. The other three cities have not had this pass.

**Would a visitor understand it without the article?** That is the test for every
fact (David, 2026-12-27, about "This corner acts as a bookend"). The main point
stands in the first sentence. Say who a person was, explain a technical word or
avoid it, name what "it" is, and leave out an image that needs explaining.
Clear comes before short. A bare detail nobody would retell (a tender, tonnes of
iron, one more designer's name) is dropped, not explained. A cheap model marks
the unclear ones, a stronger one rewrites with the article beside it, and
another reader compares the result with the passage.

**Facts from whole articles.** `scripts/data/added-facts-amsterdam.json` holds
facts written straight from the full current article, graded, each with the
exact sentences it rests on and the article version (`sourceRevision`).
`facts:edit` puts them in after the edits. To add a place: read its article, copy
the quote word for word, write the sentence in your own words, let someone else
compare the two.

**Facts about the person a street is named after** are in the same file. The
feature's `id` is the id of the street's card: its extract id, else
`street-knowledge:<normalised name>` (`routeCardId`). Match the person by birth
and death year, not by name alone. Such a feature has no `opening`: the card
already has the name line. `namesake: true` lets the story go before that line.

**Facts for buildings.** Features of collection `buildings` in the same file
(`building_<language>_<title>`) belong to an article, not to one building: a
tapped building finds them by the article on its card (`articleFacts.ts`).
`alsoFor` lists the hand-made landmarks that are the same building. An article
that is not about the building goes into `wrong-building-articles.json`;
`npm run drop:wrong-building-articles` takes it off the tiles.

**What the ride loads.** Not `facts.json` or `street-name-origins.json`: those are
the record, with quotes, versions and both languages. `npm run build:ride-text`
makes `ride-facts.<language>.json` and `ride-names.<language>.json` from them
(`rideText.ts`), with only what a card shows. The longer stories are in
`ride-more.<language>.json` (`rideMore.ts`), fetched on the first tap of "more". Run it after `facts:edit` or
`add:street-name-lines`; `test:facts-edit` fails when they are old.

**Street names.** `street-name-origins.json` has `line` and `lineNl` (one
sentence, at most 90 characters, for under the street sign) and `interest`,
from `scripts/data/street-name-lines-amsterdam.json` by
`npm run add:street-name-lines`, which runs after `publish:street-name-origins`
and `add:dutch-street-origins`. The same file replaces 655 English texts that
belonged to another name: the translations are cached by their Dutch text, so
every street the register calls just "De heester." shared one shrub.

### Longer-term catalog

1. **Seed:** load the city boundary plus OSM landmarks, monuments, bridges, squares, museums, historic objects, and buildings with knowledge identifiers.
2. **Authority ingest:** add Amsterdam monument records, Adamlink entities, and national heritage records.
3. **Entity resolution:** merge first by Wikidata/RCE/Amsterdam identifiers, then OSM identity, then conservative name-and-distance matching. Keep ambiguous candidates separate for review.
4. **Knowledge enrichment:** batch Wikidata claims; obtain Wikipedia extracts and Commons media only for surviving canonical entities.
5. **Tour enrichment:** extract open Wikivoyage itinerary stops and ordering. Never let tour sequence override geographic identity.
6. **Fact generation:** transform structured claims into short templates; optionally summarize open extracts, while preserving the source and license of every resulting statement.
7. **Quality scoring:** combine source authority, identifier certainty, fact novelty, geographic precision, route visibility, and city significance.
8. **Deduplication:** detect repeated dates, people, and near-identical facts across nearby entities. Prefer the most authoritative source.
9. **Editorial checks:** reject unsafe, promotional, temporally fragile, overly long, or location-ambiguous facts. Maintain a small curation override file.
10. **Export:** write versioned, deterministic city JSON plus a manifest containing source versions, licenses, timestamps, and attribution text.

## Dutch display

The interface has an English and a Dutch mode. A fact carries `text` (the
written English sentence) and `textNl`. In Amsterdam that is Dutch written for
the card since 2026-12-27, for every fact. In the other cities it exists where the evidence is
Dutch and is the source article's own sentence, cut like any card text
(`npm run add:dutch-facts`, checked by `npm run test:dutch-facts`). There a feature whose article is Dutch also gets `openingNl` from that
article's lede. Cards pick at render time (`factText`), so switching language
re-reads a card that is already open; a Dutch fact without a Dutch opening is
shown without the framing line rather than in two languages.

## Runtime behavior

- Build a spatial index over fact locations and geometries.
- Trigger only while the vehicle is moving slowly enough to read, or queue the fact until after a turn/quiz.
- Prefer landmarks visible on the current side of travel and within roughly 40–100 metres.
- Apply a cooldown and never show two facts simultaneously.
- Show a landmark at most once per route; allow a “repeat learned facts” preference later.
- Prioritize unseen entities, then facts relevant to the current neighborhood or destination.
- Pair each rotated trivia sentence with an **opening** from the same Wikipedia
  article (the published encyclopedia lede’s first sentence, or `FeatureFacts.opening`
  from `facts:build` / `facts:attach-openings`). The card therefore reads as
  “who / what this is” and then a second beat — a namesake’s fate, a rebuild
  year — rather than an orphaned punchline. Skip the opening when it duplicates
  the chosen fact. Put further facts, images, source, and attribution in the
  expanded postcard/detail view.
- Suppress all fact popups independently from the master game-y toggle: facts are a learning layer, not an arcade mechanic.

After publishing or refreshing extracts, attach openings without regenerating facts:

```sh
npm run facts:attach-openings -- --directory=public/data/extracts/amsterdam
```

Openings are not review-gated (they are the already English-gated encyclopedia
lede). Trivia sentences still require the normal review + publish path.

## Longer-term scripts

- `scripts/facts/seed-city.ts`
- `scripts/facts/ingest-amsterdam-heritage.ts`
- `scripts/facts/enrich-wikimedia.ts`
- `scripts/facts/resolve-entities.ts`
- `scripts/facts/build-facts.ts`
- `scripts/facts/audit-licenses.ts`
- `scripts/facts/validate-facts.ts`

The implemented first slice uses `public/data/extracts/amsterdam/landmarks.json`
and its sibling collections as the seed. The broader multi-source catalog above
remains future work; it should extend the same staged, reviewed publication
boundary rather than bypass it.

## Which story comes first

The stories of a place are compared with each other (`scripts/data/fact-order-amsterdam.json`, `src/canalRecall/facts/factOrder.ts`).
After adding stories and running `facts:edit`:

1. `npx tsx scripts/rank-facts.ts --sheets=<dir>` writes the places with a story nobody has compared.
2. A small model orders each sheet by `scripts/data/fact-order-brief.md`. Read a sample; look at every `missing:` note.
3. `npx tsx scripts/rank-facts.ts --take=<dir>`, then `npm run facts:edit` and `npm run build:ride-text`.
