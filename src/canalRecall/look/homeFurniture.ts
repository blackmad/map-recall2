/**
 * The furniture of the made-up rooms (look/homeRooms.ts) that stands in one place: boxes, legs, sofas, chairs and vases, as
 * a list per kind of room. The shader walks the list of the room it draws. Written out as calls instead, the graphics card
 * took 0.98 s to prepare the shader instead of 0.69 s; gathered in arrays while drawing, it drew seven times slower (Mac, 2026-12-26).
 * So a new piece that needs no drawing of its own belongs here.
 *
 * Metres: x along the wall, y up, z into the room; a negative z counts from the back wall.
 */
/** Colours that are the same in every room. */
const FIXED = {
  dark: [0.11, 0.1, 0.095], stone: [0.88, 0.86, 0.82], black: [0.045, 0.043, 0.045], gold: [0.78, 0.55, 0.2], blue: [0.18, 0.32, 0.58],
  cream: [0.78, 0.74, 0.66], cane: [0.72, 0.52, 0.28], leather: [0.46, 0.19, 0.08], wine: [0.42, 0.05, 0.09], red: [0.78, 0.2, 0.12],
} as const;
/** The colours that a room chooses itself; `second` is the cushions', `extra` the cupboard doors' or another one of the room's. */
const CHOSEN = ['white', 'wood', 'cloth', 'second', 'extra'] as const;
type Colour = (typeof CHOSEN)[number] | keyof typeof FIXED;
const COLOURS: readonly string[] = [...CHOSEN, ...Object.keys(FIXED)];
/** Two times four numbers: place and sort; size, then colour times 4 plus the factor on it. */
export type Piece = readonly number[];
/** Sorts of piece, in the order of the shader's numbers. */
export const PIECES = ['box', 'legs', 'sofa', 'chair', 'fauteuil', 'fauteuilIfFree', 'vase'] as const;

const row = (sort: (typeof PIECES)[number], x: number, y: number, z: number, a: number, b: number, c: number, colour: Colour, k = 1): Piece =>
  [x, y, z, PIECES.indexOf(sort), a, b, c, COLOURS.indexOf(colour) * 4 + k];
const chosen = (colour: Colour): number => COLOURS.indexOf(colour);
/** Middle and half sizes. */
const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, colour: Colour, k?: number): Piece => row('box', x, y, z, sx, sy, sz, colour, k);
/** Two legs, `w` to either side of x and `h` high. */
const legs = (x: number, z: number, w: number, h: number, colour: Colour, k?: number): Piece => row('legs', x, h, z, w, 0, 0, colour, k);
const sofa = (x: number, z: number, w: number, colour: Colour, cushion: Colour, k?: number): Piece => row('sofa', x, 1, z, w, chosen(cushion), 0, colour, k);
/** With its back to the street. */
const sofaBack = (x: number, z: number, w: number, colour: Colour, cushion: Colour, k?: number): Piece => row('sofa', x, -1, z, w, chosen(cushion), 0, colour, k);
const chair = (x: number, z: number, colour: Colour, k?: number): Piece => row('chair', x, 1, z, 0, 0, 0, colour, k);
const chairBack = (x: number, z: number, colour: Colour, k?: number): Piece => row('chair', x, -1, z, 0, 0, 0, colour, k);
const fauteuil = (x: number, z: number, colour: Colour, k?: number): Piece => row('fauteuil', x, 0, z, 0, 0, 0, colour, k);
/** Only when nothing stands in the right-hand corner. */
const fauteuilIfFree = (x: number, z: number, colour: Colour, k?: number): Piece => row('fauteuilIfFree', x, 0, z, 0, 0, 0, colour, k);
const vase = (x: number, y: number, z: number, size: number, colour: Colour, flowers: Colour, k?: number): Piece => row('vase', x, y, z, size, chosen(flowers), 0, colour, k);

/** In the order of HOME_TASTE.kind. */
export const HOME_FURNITURE: readonly (readonly Piece[])[] = [
  // Couch by the window
  [
    sofa(1.7, -0.75, 1, 'cloth', 'second'), box(1.7, 0.36, -1.85, 0.55, 0.03, 0.3, 'wood', 1.35),
    legs(1.7, -2.08, 0.48, 0.34, 'dark'), box(1.5, 0.41, -1.85, 0.14, 0.02, 0.1, 'second'),
    sofa(3.65, -1.5, 0.3, 'second', 'cloth', 0.9),
  ],
  // Television
  [
    box(1.7, 0.26, -0.24, 1.05, 0.22, 0.22, 'wood', 1.2), sofaBack(1.7, 1.55, 1, 'cloth', 'second'),
    box(3.75, 0.42, -1, 0.24, 0.02, 0.24, 'wood', 1.3), legs(3.75, -1.1, 0.18, 0.4, 'dark'),
  ],
  // Dining table
  [
    box(1.75, 0.42, -0.24, 0.95, 0.38, 0.22, 'wood', 1.1), box(1.15, 0.94, -0.24, 0.09, 0.14, 0.09, 'second'),
    box(2.2, 0.74, 1.75, 1.15, 0.03, 0.45, 'wood', 1.4), legs(2.2, 1.4, 1.05, 0.72, 'wood', 0.85),
    legs(2.2, 2.1, 1.05, 0.72, 'wood', 0.75), box(2.05, 0.85, 1.75, 0.07, 0.09, 0.07, 'cloth'),
    box(2.55, 0.8, 1.7, 0.15, 0.035, 0.12, 'cream'), chair(1.45, 2.4, 'extra'),
    chairBack(1.49, 1.08, 'extra'), chair(2.2, 2.4, 'extra'), chairBack(2.24, 1.08, 'extra'), chair(2.95, 2.4, 'extra'),
    chairBack(2.99, 1.08, 'extra'),
  ],
  // Kitchen
  [
    box(2.3, 0.9, -0.32, 2.12, 0.02, 0.33, 'wood', 1.4), box(1.35, 1.02, -0.32, 0.11, 0.09, 0.11, 'dark'),
    box(3.9, 1.05, -0.28, 0.06, 0.13, 0.06, 'second'), box(2.2, 0.44, 1.85, 0.95, 0.44, 0.32, 'extra', 0.92),
    box(2.2, 0.9, 1.8, 1.05, 0.025, 0.42, 'wood', 1.45), box(1.75, 0.97, 1.8, 0.17, 0.045, 0.13, 'second'),
    box(1.5, 0.66, 1.18, 0.17, 0.025, 0.17, 'wood', 1.1), legs(1.5, 1.06, 0.13, 0.64, 'dark'),
    box(2.2, 0.66, 1.18, 0.17, 0.025, 0.17, 'wood', 1.1), legs(2.2, 1.06, 0.13, 0.64, 'dark'),
    box(2.9, 0.66, 1.18, 0.17, 0.025, 0.17, 'wood', 1.1), legs(2.9, 1.06, 0.13, 0.64, 'dark'),
  ],
  // Desk
  [
    box(1.6, 0.73, -0.95, 0.85, 0.025, 0.36, 'wood', 1.4), legs(1.6, -1.25, 0.78, 0.71, 'dark'),
    box(1.45, 0.8, -0.83, 0.04, 0.06, 0.04, 'dark'), box(2.15, 0.8, -0.95, 0.13, 0.05, 0.1, 'second'),
    chairBack(1.5, -1.55, 'dark'), sofa(3.6, -1.3, 0.32, 'cloth', 'second'),
  ],
  // Couch and table
  [
    sofa(1.7, -0.75, 1, 'cloth', 'second'), box(3.35, 0.74, 1.35, 0.72, 0.03, 0.42, 'wood', 1.35),
    legs(3.35, 1, 0.62, 0.72, 'wood', 0.8), chair(3.02, 1.95, 'dark'), chair(3.68, 1.95, 'dark'),
  ],
  // Playroom
  [
    box(3.75, 0.46, -1.7, 0.42, 0.02, 0.3, 'wood', 1.5), legs(3.75, -1.9, 0.36, 0.45, 'wood', 1.2),
    box(3.45, 0.24, -2.2, 0.14, 0.03, 0.14, 'cloth', 1.2), box(4.05, 0.24, -2.2, 0.14, 0.03, 0.14, 'second'),
    legs(3.45, -2.32, 0.11, 0.22, 'wood'), legs(4.05, -2.32, 0.11, 0.22, 'wood'),
  ],
  // Painter
  [
    box(2.15, 0.74, -0.36, 0.62, 0.03, 0.28, 'wood', 1.3), legs(2.15, -0.6, 0.55, 0.72, 'wood'),
    box(2.15, 0.56, -1.75, 0.17, 0.025, 0.17, 'wood', 1.2), legs(2.15, -1.88, 0.14, 0.54, 'wood', 0.8),
  ],
  // Plants
  [
    box(1.3, 0.62, -0.26, 0.62, 0.02, 0.2, 'wood', 1.4), box(1.3, 1.22, -0.26, 0.62, 0.02, 0.2, 'wood', 1.4),
    legs(1.3, -0.44, 0.6, 1.22, 'wood'), sofa(1.95, -1.5, 0.28, 'cane', 'cloth'),
  ],
  // Bike workshop
  [
    box(2.55, 0.86, -0.32, 0.62, 0.035, 0.28, 'wood', 1.4), legs(2.55, -0.56, 0.55, 0.84, 'wood', 0.9),
    box(2.55, 0.35, -0.3, 0.55, 0.02, 0.22, 'wood'), box(2.3, 0.96, -0.34, 0.17, 0.065, 0.1, 'red'),
    box(2.75, 0.45, -0.32, 0.18, 0.08, 0.13, 'cloth'),
  ],
];
/** In the order of GRAND_TASTE.kind. */
export const GRAND_FURNITURE: readonly (readonly Piece[])[] = [
  // Salon
  [
    vase(1.25, 1.18, -0.2, 0.55, 'blue', 'second'),
    vase(2.55, 1.18, -0.2, 0.55, 'blue', 'second'), fauteuil(0.45, -1.35, 'cloth'),
    fauteuil(3.35, -1.35, 'cloth'), box(1.9, 0.4, -1.9, 0.55, 0.025, 0.32, 'stone'),
    legs(1.9, -2.15, 0.5, 0.38, 'gold'), vase(1.75, 0.42, -1.9, 0.8, 'gold', 'extra'),
  ],
  // Music room
  [
    legs(1.95, -2.2, 0.8, 0.7, 'black'), legs(1.95, -2.17, 0.77, 0.7, 'black'), legs(2.4, -1.35, 0.05, 0.7, 'black'),
    box(0.42, 0.5, -1.75, 0.2, 0.06, 0.34, 'cloth'), legs(0.42, -2.05, 0.16, 0.45, 'gold', 0.8),
    fauteuil(3.85, -2.3, 'cloth'),
  ],
  // Dining room
  [
    box(1.75, 0.45, -0.24, 1.05, 0.45, 0.22, 'wood', 0.9), vase(0.95, 0.9, -0.24, 0.7, 'blue', 'second'),
    box(2.2, 0.75, 1.95, 1.55, 0.03, 0.5, 'wood', 1.15), legs(2.2, 1.7, 0.95, 0.72, 'wood', 0.7),
    legs(2.2, 1.7, 0.9, 0.72, 'wood', 0.6), box(1, 0.785, 1.62, 0.13, 0.006, 0.12, 'white', 0.92),
    box(1, 0.785, 2.26, 0.13, 0.006, 0.12, 'white', 0.92),
    box(1.8, 0.785, 1.62, 0.13, 0.006, 0.12, 'white', 0.92),
    box(1.8, 0.785, 2.26, 0.13, 0.006, 0.12, 'white', 0.92),
    box(2.6, 0.785, 1.62, 0.13, 0.006, 0.12, 'white', 0.92),
    box(2.6, 0.785, 2.26, 0.13, 0.006, 0.12, 'white', 0.92),
    box(3.4, 0.785, 1.62, 0.13, 0.006, 0.12, 'white', 0.92),
    box(3.4, 0.785, 2.26, 0.13, 0.006, 0.12, 'white', 0.92), box(1, 0.84, 2.68, 0.22, 0.32, 0.04, 'cloth'),
    box(1, 0.46, 2.52, 0.22, 0.05, 0.2, 'cloth'), box(1.8, 0.84, 2.68, 0.22, 0.32, 0.04, 'cloth'),
    box(1.8, 0.46, 2.52, 0.22, 0.05, 0.2, 'cloth'), box(2.6, 0.84, 2.68, 0.22, 0.32, 0.04, 'cloth'),
    box(2.6, 0.46, 2.52, 0.22, 0.05, 0.2, 'cloth'), box(3.4, 0.84, 2.68, 0.22, 0.32, 0.04, 'cloth'),
    box(3.4, 0.46, 2.52, 0.22, 0.05, 0.2, 'cloth'), box(1, 0.72, 1.12, 0.22, 0.24, 0.04, 'cloth', 0.85),
    box(1, 0.46, 1.28, 0.22, 0.05, 0.2, 'cloth'), legs(1, 1.1, 0.19, 0.46, 'dark'),
    box(1.8, 0.72, 1.12, 0.22, 0.24, 0.04, 'cloth', 0.85), box(1.8, 0.46, 1.28, 0.22, 0.05, 0.2, 'cloth'),
    legs(1.8, 1.1, 0.19, 0.46, 'dark'), box(2.6, 0.72, 1.12, 0.22, 0.24, 0.04, 'cloth', 0.85),
    box(2.6, 0.46, 1.28, 0.22, 0.05, 0.2, 'cloth'), legs(2.6, 1.1, 0.19, 0.46, 'dark'),
    box(3.4, 0.72, 1.12, 0.22, 0.24, 0.04, 'cloth', 0.85), box(3.4, 0.46, 1.28, 0.22, 0.05, 0.2, 'cloth'),
    legs(3.4, 1.1, 0.19, 0.46, 'dark'), vase(2.2, 0.78, 1.95, 0.75, 'gold', 'second'),
  ],
  // Marble kitchen
  [
    box(1.45, 0.9, -0.33, 1.67, 0.02, 0.33, 'stone'), box(0.45, 2, -0.18, 0.45, 0.42, 0.17, 'extra'),
    box(2.55, 2, -0.18, 0.45, 0.42, 0.17, 'extra'), box(1.5, 1.8, -0.25, 0.5, 0.12, 0.24, 'gold'),
    box(1.5, 2.35, -0.2, 0.22, 0.45, 0.18, 'gold', 0.9), vase(2.9, 0.95, 2, 0.8, 'second', 'white'),
    box(1.45, 1, 2, 0.18, 0.05, 0.14, 'gold'), box(1.4, 0.68, 1.3, 0.19, 0.04, 0.18, 'cloth', 1.1),
    box(1.4, 0.86, 1.14, 0.19, 0.1, 0.025, 'cloth'), legs(1.4, 1.14, 0.15, 0.66, 'gold'),
    box(2.2, 0.68, 1.3, 0.19, 0.04, 0.18, 'cloth', 1.1), box(2.2, 0.86, 1.14, 0.19, 0.1, 0.025, 'cloth'),
    legs(2.2, 1.14, 0.15, 0.66, 'gold'), box(3, 0.68, 1.3, 0.19, 0.04, 0.18, 'cloth', 1.1),
    box(3, 0.86, 1.14, 0.19, 0.1, 0.025, 'cloth'), legs(3, 1.14, 0.15, 0.66, 'gold'),
  ],
  // Library
  [
    box(2.35, 0.82, -1.75, 0.16, 0.03, 0.12, 'second'), box(2.37, 0.87, -1.75, 0.14, 0.02, 0.1, 'wine'),
    fauteuil(4.35, -2, 'leather'),
  ],
  // Lounge
  [
    sofa(1.85, -0.85, 1.45, 'cloth', 'second'), box(2.35, 0.16, -2.3, 0.3, 0.14, 0.28, 'gold'),
    vase(1.6, 0.42, -2.1, 0.75, 'dark', 'second'), box(5, 0.45, -0.6, 0.2, 0.45, 0.2, 'white', 0.88),
    fauteuil(4, -1.9, 'second'),
  ],
  // Winter garden
  [
    box(3.95, 0.72, -2.2, 0.36, 0.015, 0.3, 'white', 0.88), legs(3.95, -2.2, 0.03, 0.71, 'white', 0.82),
    chair(3.42, -2.1, 'white', 0.8), chair(4.48, -2.1, 'white', 0.8),
    vase(3.95, 0.735, -2.2, 0.5, 'blue', 'second'),
  ],
  // Billiards
  [
    fauteuilIfFree(4.15, -1.4, 'cloth'),
  ],
  // Sculptures
  [
    box(3.85, 0.42, -2.1, 0.62, 0.05, 0.24, 'cloth'), legs(3.85, -2.3, 0.54, 0.38, 'gold'),
  ],
  // Bar
  [
    box(1.55, 0.2, -1.58, 1.3, 0.016, 0.016, 'gold', 1.2), vase(2.55, 1.1, -1.3, 0.62, 'gold', 'second'),
    box(0.75, 0.74, -1.95, 0.19, 0.045, 0.18, 'second'), box(0.75, 0.92, -2.11, 0.19, 0.09, 0.02, 'second', 0.92),
    legs(0.75, -2.08, 0.15, 0.7, 'gold'), box(1.55, 0.74, -1.95, 0.19, 0.045, 0.18, 'second'),
    box(1.55, 0.92, -2.11, 0.19, 0.09, 0.02, 'second', 0.92), legs(1.55, -2.08, 0.15, 0.7, 'gold'),
    box(2.35, 0.74, -1.95, 0.19, 0.045, 0.18, 'second'), box(2.35, 0.92, -2.11, 0.19, 0.09, 0.02, 'second', 0.92),
    legs(2.35, -2.08, 0.15, 0.7, 'gold'), fauteuilIfFree(4.2, -1.5, 'cloth'),
  ],
];

const all = [...HOME_FURNITURE, ...GRAND_FURNITURE], pieces = all.flat();
const starts = all.reduce<number[]>((a, rows) => [...a, a.at(-1)! + rows.length], [0]);
const fixed = Object.values(FIXED).map(c => `vec3(${c.join(', ')})`);

/** The value of the shader's `homePieces`, for every material that draws rooms. */
export const HOME_PIECES = new Float32Array(pieces.flat());

/**
 * `homeFurnish`: the pieces of the room `kind` (grand rooms from ${HOME_FURNITURE.length} on), after the parts they are made of. The list is a uniform:
 * desktops have room for it (touch devices draw no rooms), and other cards than Apple's are slow with long constant arrays.
 */
export const HOME_FURNITURE_GLSL = /* glsl */ `
uniform vec4 homePieces[${HOME_PIECES.length / 4}];
const int HOME_ROWS[${starts.length}] = int[${starts.length}](${starts.join(', ')});
vec3 homeTint(float i, vec3 wood, vec3 cloth, vec3 second, vec3 extra) {
  return i < 0.5 ? vec3(1.0) : i < 1.5 ? wood : i < 2.5 ? cloth : i < 3.5 ? second : i < 4.5 ? extra${fixed.map((c, i) => i < fixed.length - 1 ? ` : i < ${i + 5}.5 ? ${c}` : ` : ${c}`).join('')};
}
void homeFurnish(vec3 o, vec3 rd, float D, int kind, bool free, vec3 wood, vec3 cloth, vec3 second, vec3 extra, inout float t, inout vec3 c) {
  int end = HOME_ROWS[kind + 1];
  for (int i = HOME_ROWS[kind]; i < end; i++) {
    vec4 a = homePieces[2 * i], b = homePieces[2 * i + 1];
    float z = a.z < 0.0 ? D + a.z : a.z, n = floor(b.w * 0.25); vec3 k = homeTint(n, wood, cloth, second, extra) * (b.w - 4.0 * n);
    if (a.w < 0.5) homeBox(o, rd, vec3(a.xy, z), b.xyz, k, t, c);
    else if (a.w < 1.5) homeLegs(o, rd, a.x, z, b.x, a.y, k, t, c);
    else if (a.w < 2.5) homeSofa(o, rd, a.x, z, b.x, a.y, k, homeTint(b.y, wood, cloth, second, extra), t, c);
    else if (a.w < 3.5) homeChair(o, rd, a.x, z, a.y, k, t, c);
    else if (a.w < 5.5) { if (free || a.w < 4.5) homeFauteuil(o, rd, a.x, z, k, t, c); }
    else homeBouquet(o, rd, vec3(a.xy, z), k, homeTint(b.y, wood, cloth, second, extra), b.x, t, c);
  }
}`;
