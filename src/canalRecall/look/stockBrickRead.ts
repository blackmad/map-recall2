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
  C: { brick: '#d9ceb4', accent: '#d9ceb4', what: 'cream plaster' },
} as const;

const READ: Record<keyof typeof STOCK_BRICK_TONES, readonly string[]> = {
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
const TONE_OF = new Map(Object.entries(READ).flatMap(([tone, lines]) => lines.flatMap(l => l.split(' ')).map(id => [id, tone as keyof typeof STOCK_BRICK_TONES] as const)));
/** The models read, for the tests. */
export const STOCK_BRICK_MODELS: ReadonlySet<string> = new Set(TONE_OF.keys());

export type ReadBrick = { brick: string; accent: string };
/** The brick somebody read off a photo of this landmark, or null. */
export function readBrickOf(id: string | null | undefined): ReadBrick | null {
  const tone = id ? TONE_OF.get(id) : undefined;
  return tone && stockBrickReadOn() ? STOCK_BRICK_TONES[tone] : null;
}
