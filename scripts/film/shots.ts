/** What the homepage video is cut from. Coordinates are [lat, lng], on the street or the water itself. */
export interface Shot {
  what: string;
  seconds: number;
  cam: 'fps' | 'chase' | 'close';
  /** Ride along these points... */
  path?: [number, number][];
  /** ...or let the game plan a route between two and ask its questions on the way. */
  ride?: [[number, number], [number, number]];
  heading?: number;
  speedKmh?: number;
  boat?: boolean;
  phone?: boolean;
  /** Seconds of riding before the film starts. */
  runUpSeconds?: number;
  /** The game's own cards and buttons; false films the city alone. */
  hud?: boolean;
  /** No landmark or neighbourhood cards: the question is the only card on screen. */
  quiet?: boolean;
  /** How long a question stands before it is answered. */
  readSeconds?: number;
  query?: string;
  /** Ride unfilmed until this many metres before the route's first turn, and start there. */
  filmFromTurnM?: number;
  /** A rider who met every street on the way on an earlier ride, so the game calls the turn (game/junctionCall.ts). */
  met?: boolean;
}

/** From the Prinsengracht into the Reestraat. The same corner twice: first its sign, a ride later the rider steers in from memory. */
const CORNER: Pick<Shot, 'cam' | 'quiet' | 'ride' | 'filmFromTurnM' | 'speedKmh'> = { cam: 'fps', quiet: true, filmFromTurnM: 17, speedKmh: 15, ride: [[52.371750, 4.882612], [52.374207, 4.894668]] };

export const SHOTS: Record<string, Shot> = {
  start: { what: 'along the Reguliersgracht', seconds: 5, cam: 'fps', runUpSeconds: 3, hud: false, path: [[52.363212, 4.895801], [52.361768, 4.895895]] },
  westerkerk: { what: 'along the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', hud: false, path: [[52.371500, 4.883092], [52.372406, 4.883179], [52.373916, 4.883327]] },
  shops: { what: 'down the Haarlemmerdijk, past the shops', seconds: 5, cam: 'fps', hud: false, path: [[52.38384, 4.88510], [52.38331, 4.88602], [52.38289, 4.88680], [52.38243, 4.88764], [52.38203, 4.88837]] },
  question: { what: 'into a street for the first time: its sign goes up', seconds: 7, ...CORNER },
  again: { what: 'the same corner on a later ride: "Next: Reestraat", and the rider steers in', seconds: 7, met: true, ...CORNER },
  rijksmuseum: { what: 'towards the Rijksmuseum', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.36125, 4.88679], [52.36065, 4.88600]] },
  mill: { what: 'over the bridge towards De Gooyer', seconds: 2, cam: 'fps', runUpSeconds: 0.5, speedKmh: 12, hud: false, path: [[52.367099, 4.925053], [52.367051, 4.925219], [52.366960, 4.925560]] },
  munt: { what: 'down the Reguliersbreestraat to the Munttoren', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.366609, 4.894519], [52.366877, 4.893619]] },
  centraal: { what: 'off the Damrak towards Centraal', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.376700, 4.897790], [52.377026, 4.898224], [52.377500, 4.898900]] },
  boat: { what: 'by boat up the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', runUpSeconds: 3, boat: true, hud: false, ride: [[52.37060, 4.88276], [52.37950, 4.88700]] },
  phone: { what: 'the Keizersgracht on a phone', seconds: 4, cam: 'fps', phone: true, quiet: true, runUpSeconds: 3, ride: [[52.37200, 4.88510], [52.36130, 4.88570]] },
  // The What's New trailer (scripts/teaser/whats-new.ts).
  golden: { what: 'the Reguliersgracht at golden hour', seconds: 5, cam: 'fps', runUpSeconds: 3, hud: false, query: 'time=golden', path: [[52.363212, 4.895801], [52.361768, 4.895895]] },
  night: { what: 'the Reguliersgracht at night', seconds: 5, cam: 'fps', runUpSeconds: 3, hud: false, query: 'time=night', path: [[52.363212, 4.895801], [52.361768, 4.895895]] },
  market: { what: 'through the Albert Cuyp market', seconds: 4, cam: 'fps', runUpSeconds: 2, speedKmh: 14, hud: false, path: [[52.35572, 4.894329], [52.355939, 4.895293], [52.356116, 4.895995], [52.356515, 4.897376]] },
  poort: { what: 'over the Haarlemmerplein to the Haarlemmerpoort', seconds: 2, cam: 'fps', runUpSeconds: 1, speedKmh: 14, hud: false, path: [[52.384430, 4.884010], [52.384800, 4.883330]] },
  scheltema: { what: 'up the Rokin past Scheltema', seconds: 2, cam: 'fps', runUpSeconds: 1, hud: false, path: [[52.371478, 4.89273], [52.371917, 4.892786], [52.372342, 4.892809]] },
  stopera: { what: 'over the Blauwbrug to City Hall and the Opera', seconds: 2, cam: 'fps', runUpSeconds: 1, hud: false, path: [[52.366280, 4.900620], [52.366476, 4.901193], [52.366607, 4.901473]] },
};
