// The wall colour of hand-made models whose author stated none (2026-12-22).
//
// 106 landmark models draw the build script's stock brick, #9a5240 (wallFit.ts STOCK_BRICKS). The triage of all 1,562 models the
// same day found "wrong colour" on 730, and its largest group is this one: red walls on buildings that are brown. The model's
// photo was put beside it for each (building triage sheets) and the brick read by eye. A model that is not listed is red brick
// in its photo, shows no brick there, or has no usable photo; it keeps the fitted stock brick. A model rebuilt with a colour of
// its own no longer carries the stock hex, so its line here does nothing. `?stockBrickRead=0` draws them all red again. Pure.

type FlagGlobals = { __canalRecallStockBrickRead?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function stockBrickReadOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallStockBrickRead === 'boolean') return g.__canalRecallStockBrickRead;
  try { return (new URLSearchParams(g.location?.search ?? '').get('stockBrickRead') ?? g.process?.env?.STOCK_BRICK_READ) !== '0'; } catch { return true; }
}

/** `brick` for the wall, `accent` for the second brick (piers, bands) of the same building. */
export const STOCK_BRICK_TONES = {
  B: { brick: '#7b6050', accent: '#86695a', what: 'brown brick' },
  D: { brick: '#574b46', accent: '#63554f', what: 'dark or purple-brown brick' },
  G: { brick: '#857a6c', accent: '#918677', what: 'grey-brown brick or stone' },
  C: { brick: '#dad7d1', accent: '#dad7d1', what: 'cream plaster; a stronger cream comes out khaki through the city brick range' },
  R: { brick: '#8c5b4d', accent: '#96685a', what: 'red brick, where the model states an enamel red' },
  K: { brick: '#323130', accent: '#323130', what: 'black paint' },
} as const;

const READ: Partial<Record<keyof typeof STOCK_BRICK_TONES, readonly string[]>> = {
  B: [
    'amsta-de-poort amsterdam-tulip-museum artis-library athenaeum begijnhofkapel buiksloterkerk cinecenter de-dolphijn de-hallen de-krakeling',
    'dutch-resistance-museum english-reformed-church foam gashouder groote-museum hart-museum heineken-experience-amsterdam jewish-museum kinkerstraat-1-29',
    'kinkerstraat-112-116 kinkerstraat-120-138 kinkerstraat-140 kinkerstraat-186-202 kinkerstraat-2-30 kinkerstraat-206-242 kinkerstraat-363-371',
    'kinkerstraat-376-380 kinkerstraat-382 kinkerstraat-56-84 kinkerstraat-86-110 midwest montelbaanstoren-amsterdam multatuli national-holocaust-museum',
    'nikolaas-myrakerk olvg-oost orgelpark oude-kerk portuguese-synagogue pulitzer-amsterdam royal-theater-carre scheltema schreierstoren sint-jorishof',
    'studiok the-movies vredeskerk w139',
  ],
  D: [
    'amsterdam-pipe-museum de-piramides kinkerstraat-386-392 moco-museum ot301 petruskerk scheepvaarthuis sint-nicolaas walloon-church',
  ],
  G: [
    'amsterdam-dungeon badhuistheater boomkerk conservatorium huize-lydia koivistokade-24 kriterion micropia-ledenlokalen sint-agneskerk',
  ],
  C: [
    'idfa-pavilion',
  ],
};
/**
 * The same reading for models whose author did state a brick, but from memory: 126 of them still drew an orange or red wall after
 * the cap (wallFit.ts capModelBrick), and these 47 show another wall in their photo. Written as `model:stated hex`, so a model
 * rebuilt with a colour of its own falls out, and the model's other bricks keep theirs.
 */
const READ_STATED: Partial<Record<keyof typeof STOCK_BRICK_TONES, readonly string[]>> = {
  B: [
    'academie-van-bouwkunst:6e4c40 begijnhof:8a5445 blankenstraat-15:80513f chassekerk:684a3c club-panama:80513f cristofori:7a5444',
    'de-burcht:b5806a de-makroon:8d4a38 fatih-moskee:6f4437 fire-station-hendrik:985849 het-nieuwe-huis:6e4c3c hofkerk:9a6654',
    'hoofdbureau-elandsgracht:7d5446 hotel-arena:85604f huis-van-brienen:785345 kinkerstraat-31-49:8d634d magna-plaza:76493e',
    'marinekazerne-kattenburgerstraat:6b4537 nassaukerk:7a4b3c onderstation-westerpark:7b5042 oosterparkkerk:925747 opstandingskerk:b07462',
    'overtoom-197:8f5f49 perdu:6e4c3a red-light-secrets:8a4535 rioolgemaal-zeeburgerdijk:6a4438 van-gendt-hallen:8a5a45',
    'waldorf-astoria-herengracht:6e4a3e willem-de-zwijgerkerk:7f4a3a zonnehuis:846252 zuiderkerk:8a5642',
  ],
  D: [
    'erotic-museum:82503e vrijburg:6b3f33 west-india-house:7a5849 west-indisch-pakhuis:8f4a36 wiborgeiland-76:7a4232',
  ],
  G: [
    'aron-schuster-synagoge:9b7556 cromhouthuizen:7e5b49 de-school:7d3a2e kinkerstraat-227:8d5846 kinkerstraat-32:a87160',
    'sint-olofskapel:7d5d4c voc-kade-600:b88a64',
  ],
  C: [
    'de-kroon-rembrandtplein:b37a52 kleine-trippenhuis:7a4a3c',
  ],
  R: [
    'fire-station-dirk:b75b3e',
  ],
  K: [
    'houseboat-veronica:cc2922',
  ],
};
const STATED_OF = new Map(Object.entries(READ_STATED).flatMap(([tone, lines]) => lines.flatMap(l => l.split(' ')).map(x => {
  const [id, hex] = x.split(':');
  return [id, { stated: `#${hex}`, brick: STOCK_BRICK_TONES[tone as keyof typeof STOCK_BRICK_TONES].brick }] as const;
})));
export const STATED_BRICK_MODELS: ReadonlyMap<string, { stated: string; brick: string }> = STATED_OF;
const TONE_OF = new Map(Object.entries(READ).flatMap(([tone, lines]) => lines.flatMap(l => l.split(' ')).map(id => [id, tone as keyof typeof STOCK_BRICK_TONES] as const)));
/** The models read, for the tests. */
export const STOCK_BRICK_MODELS: ReadonlySet<string> = new Set(TONE_OF.keys());

/** `brick` and `accent` replace the kit's stock bricks; `stated` names one hex of the author's that is replaced as well. */
export type ReadBrick = { brick: string; accent: string; stated?: { hex: string; brick: string } };
const STOCK = { brick: '#9a5240', accent: '#ac624e' };
/** The brick somebody read off a photo of this landmark, or null. */
export function readBrickOf(id: string | null | undefined): ReadBrick | null {
  if (!id || !stockBrickReadOn()) return null;
  const tone = TONE_OF.get(id), own = STATED_OF.get(id);
  if (!tone && !own) return null;
  const { brick, accent } = tone ? STOCK_BRICK_TONES[tone] : STOCK;
  return { brick, accent, ...(own ? { stated: { hex: own.stated, brick: own.brick } } : {}) };
}
