# Map Recall — design

Product identity for Canal Recall and the Map Quest quiz surface. Audience:
new Amsterdam residents learning the city by navigating and recalling names.

## Thesis

Both surfaces (2026-09-26): **daylight paper, one copper accent, one enamel
plaque.** The earlier all-cobalt chrome over a mostly-water map read as heavy
blue-on-blue, so the owner retired it. Surfaces are warm paper with near-black
ink; copper marks action and selection and nothing else; blue enamel stays
only where it is literal — the title plaque, echoing Amsterdam's real street
signs, and place names.

Map Quest followed the same day (TODO #28): paper dialogs, header and tiles,
enamel kept for the Map Recall title plaque and the street plaques the map
draws for revealed answers.

## Daylight (both surfaces)

| Token | Value | Role |
| --- | --- | --- |
| `--day-paper` | `#F4EFE5` | Ground: setup rail, knowledge screen, loading |
| `--day-paper-raised` | `#FBF8F2` | Cards, tiles, panels, quiz card |
| `--day-ink` | `#1F1C17` | Primary text (14.8:1 on paper) |
| `--day-ink-muted` | `#5F584D` | Secondary text (6.1:1) |
| `--day-line` / `-strong` | ink at 14% / 26% | Hairlines, tile borders |
| `--day-fill` / `-hover` | ink at 4.5% / 8.5% | Sunk fields, quiet buttons |
| `--day-accent` | `#B4682C` | Selected tile border, stick knob, progress, finish arrow |
| `--day-accent-ink` | `#8A4A18` | Copper text on paper (6.0:1) |
| `--day-accent-soft` | copper at 13% | Selected tile fill, focus halo |

Values live in `daylightTheme` (`src/canalRecall/hudTheme.ts`) and publish as
`--day-*`. The shared semantic tokens (`--ink`, `--muted`, `--line`,
`--night`, `--accent`) now publish as daylight values; the cobalt-era aliases
(`--paper`, `--moss`, `--terracotta`, `--ochre`, `--primary`) are retired.
Canal's `index.html` `:root` adds its own `--surface*` / `--accent*`.
Map Quest's components were written dark-on-blue in Tailwind utilities, so
`src/index.css` remaps Tailwind's `--color-*` palette on `#root` instead of
rewriting ~400 classes: `text-white` is ink, `text-white/60` ink at 60%, the
slate ramp runs paper-to-ink. Enamel plaques and Leaflet markers get the stock
values back. `hudSurface` (canvas HUD) uses the same values: paper
plates at 90% over the map so the corridor stays legible.

## Cobalt enamel (title plaques, map plaques)

| Token | Value | Role |
| --- | --- | --- |
| Enamel | `#1D2877` | Primary plaque fill |
| Enamel bright | `#2A378F` | Selected / raised plaque |
| Enamel deep | `#151D59` | Shadowed plaque / shell |
| Ink | `#FFFFFF` | Caps on enamel |
| Muted ink | `rgba(255,255,255,0.72)` | Secondary copy |
| Rivet | `#C4A35A` | Accents; tiny rivets on hero/Start only |
| Copper | `#B87333` | Start route / primary CTA stamp |
| Sign type | Cabin, `condensed`, 420 to 500, capitals, .04em | Place names on enamel, the title plaque |
| Type | Barlow Condensed | Other titles |
| UI type | system / JetBrains Mono | Body and readouts |

**Source of truth:** hex values live in `src/canalRecall/hudTheme.ts`
(`enamelTheme` + `hudSurface`). Run `npm run publish:enamel-css` to emit
`src/theme/enamel-tokens.css` and `public/canal-drive/css/enamel.css`. Shared
plaque/tile rules live in `src/theme/enamel-chrome.css`. Map Quest imports
those via `src/index.css`; Canal links `css/enamel.css`. Product-local chrome
(setup rail, quiz chips, dialogs) stays in each surface’s own sheet.

**Hierarchy:** title plaque + place names carry enamel: a plain plate, no rim
line, no rivets. Choice options are paper `enamel-tile`s with a copper
selected state, no rivet costume. Setup vista uses the CC0 canal photo; the legacy
neon canvas attract screen stays hidden while setup is open.

Plaque chrome is HTML/CSS/SVG. No AI-generated shipping text or AI raster
plaque frames. Photographic backdrops are real CC0 (or the live map): see
`public/canal-drive/assets/media/ATTRIBUTION.md`.

## One language (rules, 2026-12-22)

1. Blue enamel is a place name, and only that. Written as on the real signs (David's two photographs, 2026-12-24): open capitals at a regular weight on a plain deep-blue plate, no white line round it, the neighbourhood small at the lower right, a long name on two lines from the left.
2. Copper is the one next thing to do (one stamp per screen) and the needle. Every other action is a quiet paper button.
3. Barlow Condensed for names and stamps, the system sans for sentences, monospace only for numbers that tick.
4. Text is 15 px (12 px only on a keycap); signs 22 and 28 px. Corners: 6 px controls and signs, 10 px cards. One shadow.
5. One card, one message. A second message replaces the first.
6. Nothing shouts: labels, buttons and tags are sentence case. No capitals, no letter-spacing, no emoji as an icon.

The pieces are `.ui-card`, `.ui-title`, `.ui-label`, `.ui-button` (`.primary` for the copper one), `.ui-numbers` and `.street-sign` in
`css/ui.css`, and Storybook's "UI kit" shows them together. A tag on the map (dock, start) is `game/mapMarker.ts`. Use these before writing a style.

## The riding screen (rules, 2026-12-27)

David on the riding screen: "still looks a little too claude-y and amateur". Cream rounded cards with copper could belong to any app. What stands
on a ride is now taken from the street itself, and these rules replace rules 2 to 4 above wherever a ride is on screen (signs, cards, question, pause, arrival, help).

1. Everything is a flat plate with 4 px corners: blue for a place name, white for the rest, yellow (`#ffe27a`) for a fact and only a fact.
2. Where you ride to is red on white with a bicycle, as on the Dutch cycle signs (`overlay/GoalPlate.tsx`), and the map's mark for it is the same red.
   The red is brick, `#b23a3a`: the signs' own `#c8102e` was "too stark" (David). It is as readable on white, 5.9:1.
3. One typeface, Cabin, the one of the street signs. No copper, no cream. The next step is a blue plate with white text; other steps are white plates.
4. Signs that stand under each other are exactly as wide as each other. The map has a thin white edge and nothing else round it.
5. No text without a plate under it: the street behind it is never the same twice.
6. A fact stands whole or not at all, never cut off with "…". What does not fit is behind More, and the card opens upwards and scrolls.
7. The picture on a card is the place itself, drawn from the game's own city (`scripts/place-pictures/`): a building or monument alone, a bridge,
   canal, street, square or park as a square piece of the city. A place that cannot be drawn gets no picture, never a stand-in.
8. Which way the bike goes is shown on the road, not on a plate: a white painted arrow before the crossing, as real lane arrows are (`roadArrow.ts`). It never names a street.
9. A phone shows what the rider needs now, and the rest is one tap away (David, 2026-12-31: "this UI is chaos"). Before setting off: the sign, the map,
   the pause button, two arrows and one line (and where the ride goes). While riding, the turn-round button and one text at a time join them. One place is named at a time.
   Settings, help, the report and the version are on the pause card (`game/pauseCard.ts` `more`). Something new for a phone goes there first, not on the ride.
   A computer keeps its corner buttons, which come with the mouse.

The colours are the `--plate-*` variables in `css/ui.css`. The paper look still holds for the setup screen, the knowledge screens and the site's pages.

## Surfaces

- **Canal Recall route setup** — map-led asymmetric: left paper rail (phones:
  full-screen rail, no vista; a fade + More cue when it scrolls), right CC0
  Reguliersgracht vista on desktop (Storybook and live setup). Primary controls stay
  dense: City is a native enamel select; Travel / Route are one-word icon
  strips; View is an icon-only strip on the rail (name + hint via tooltip /
  aria). Harder difficulties and assists stay in More options.
- **Map Quest start** — same grammar: riveted Map Recall plaque rail over the
  CC0 vista; Canals & Streets elevated; other layers demoted; mode gloss on
  the rail. Phone keeps a bottom vista strip. The rail is paper.
  During an active round the header collapses to brand + modes + score
  (filters live in the overflow menu); phone play uses a shorter header,
  icon-only modes, and capped quiz cards so the map stays the hero.
- **In-drive HUD** — two pieces, drawn by the overlay (`overlay/RideHud.tsx`, `css/ride-hud.css`): the street sign you are on, top left, and one
  goal plate, top right (under the sign and as wide as it on a portrait phone, with the map beside the two). The minimap is the third thing on screen, and it carries north. A readout appears when
  it has something to say: no score before the first answer, no odometer, no compass beside the radar, no key strip. A help answer replaces the
  card's sentence; it never adds a plate.
- **Map Quest** — paper header, dialogs and tiles; map reveal labels stay
  enamel street plaques. Map Quest–only classes live in `src/index.css`: `app-dialog`,
  `enamel-chip`, `enamel-segment`, `enamel-float`, `button-primary` /
  `button-secondary`. Prefer these and `--day-*` over new Tailwind colour
  utilities (they go through the palette remap); do not give a component class a `display` value (it would defeat
  Tailwind `hidden`). Canvas values come from `hudTheme.ts` (`enamelTheme`;
  `paperTheme` / `paperCssVariables` are historical aliases).

- **Tool pages** (listed under Tools on What's New): `css/tool-page.css` after the page's own styles and `js/tool-page.bundle.js` first in the body. Heading
  in sentence case, one or two plain sentences under it (`tool-lede`), then the thing itself. The choice that is on is copper.

## Constraints that stay true

- Never reveal the street/canal under question in the HUD before the answer.
- Trivia and neighborhood cards stay compact and along the bottom edge until the rider asks for more.
- Geographic learning outranks arcade spectacle.
