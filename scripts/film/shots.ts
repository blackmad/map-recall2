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
}

export const SHOTS: Record<string, Shot> = {
  westerkerk: { what: 'along the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', hud: false, path: [[52.37120, 4.88295], [52.37180, 4.88304], [52.37245, 4.88318], [52.37330, 4.88345], [52.37400, 4.88372]] },
  shops: { what: 'down the Haarlemmerdijk, past the shops', seconds: 5, cam: 'fps', hud: false, path: [[52.38384, 4.88510], [52.38331, 4.88602], [52.38289, 4.88680], [52.38243, 4.88764], [52.38203, 4.88837]] },
  question: { what: 'a question on the way over the Utrechtsestraat, and its answer', seconds: 9, cam: 'fps', quiet: true, ride: [[52.36020, 4.89830], [52.36630, 4.89660]] },
  boat: { what: 'by boat up the Prinsengracht towards the Westerkerk', seconds: 5, cam: 'fps', runUpSeconds: 3, boat: true, hud: false, ride: [[52.37060, 4.88276], [52.37950, 4.88700]] },
  phoneQuestion: { what: 'a question on a phone', seconds: 8, cam: 'chase', phone: true, quiet: true, ride: [[52.37200, 4.88510], [52.36500, 4.88800]] },
};
