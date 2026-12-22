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
  /** Ride unfilmed until the game asks something, and start there. */
  untilQuestion?: boolean;
  /** Press "No idea" instead of the right answer. */
  noIdea?: boolean;
}

const UTRECHTSESTRAAT: Pick<Shot, 'cam' | 'quiet' | 'ride' | 'untilQuestion'> = { cam: 'fps', quiet: true, untilQuestion: true, ride: [[52.36020, 4.89830], [52.36630, 4.89660]] };

export const SHOTS: Record<string, Shot> = {
  start: { what: 'along the Reguliersgracht', seconds: 5, cam: 'fps', runUpSeconds: 3, hud: false, path: [[52.363212, 4.895801], [52.361768, 4.895895]] },
  westerkerk: { what: 'along the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', hud: false, path: [[52.371500, 4.883092], [52.372406, 4.883179], [52.373916, 4.883327]] },
  shops: { what: 'down the Haarlemmerdijk, past the shops', seconds: 5, cam: 'fps', hud: false, path: [[52.38384, 4.88510], [52.38331, 4.88602], [52.38289, 4.88680], [52.38243, 4.88764], [52.38203, 4.88837]] },
  question: { what: 'a question on the Utrechtsestraat, and "No idea"', seconds: 7, noIdea: true, ...UTRECHTSESTRAAT },
  again: { what: 'the same corner, answered at once', seconds: 5, readSeconds: 0.8, ...UTRECHTSESTRAAT },
  rijksmuseum: { what: 'towards the Rijksmuseum', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.36125, 4.88679], [52.36065, 4.88600]] },
  mill: { what: 'over the bridge towards De Gooyer', seconds: 2, cam: 'fps', runUpSeconds: 0.5, speedKmh: 12, hud: false, path: [[52.367099, 4.925053], [52.367051, 4.925219], [52.366960, 4.925560]] },
  munt: { what: 'down the Reguliersbreestraat to the Munttoren', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.366609, 4.894519], [52.366877, 4.893619]] },
  centraal: { what: 'off the Damrak towards Centraal', seconds: 2, cam: 'fps', runUpSeconds: 2, hud: false, path: [[52.376700, 4.897790], [52.377026, 4.898224], [52.377500, 4.898900]] },
  boat: { what: 'by boat up the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', runUpSeconds: 3, boat: true, hud: false, ride: [[52.37060, 4.88276], [52.37950, 4.88700]] },
  phone: { what: 'the Prinsengracht on a phone', seconds: 4, cam: 'fps', phone: true, quiet: true, runUpSeconds: 3, ride: [[52.37200, 4.88510], [52.36500, 4.88800]] },
};
