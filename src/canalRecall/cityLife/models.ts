// Free models borrowed from others (David's pick, 2026-12-25): what each is, who made it, its licence and what we changed.
// The one list: the layer loads from it, the credits page is written from it (scripts/city-life/credits.ts) and a test
// fails when a file has no entry, an entry no file, or the page misses a maker. Only CC0 and CC BY, because the files
// are shared again in this public repository.
export type Licence = 'CC0 1.0' | 'CC BY 4.0';
export type LifeKind = 'clutter' | 'bird' | 'statue';
export interface BorrowedModel {
  id: string; title: string; maker: string; source: string; licence: Licence;
  /** What was done to the maker's file. */
  changes: string;
  kind: LifeKind;
  /** Metres the drawn model stands high, from its lowest point; absent: the maker's own size is right. */
  height?: number;
  /** Turns the model about its upright so that its face looks along +x, degrees. */
  turn?: number;
  /** Its lowest point hangs this far under what it stands on, metres: legs under water. Absent: the maker's own height. */
  sink?: number;
}
export const LICENCE_URL: Record<Licence, string> = { 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/' };
const SLIMMED = 'fewer triangles, repainted in a few flat colours, no surface maps';
/** `turn`: Poly Haven's things face +z of their file, which is -y here. */
const haven = (id: string, title: string, maker: string): BorrowedModel => ({ id, title, maker, source: `https://polyhaven.com/a/${id}`, licence: 'CC0 1.0', changes: SLIMMED, kind: 'clutter', turn: 90 });
/** Birds stand on their feet, or swim with the legs under water. */
const bird = (id: string, uid: string, title: string, maker: string, height: number, turn: number, sink?: number, still = false): BorrowedModel => ({ id, title, maker, source: `https://sketchfab.com/3d-models/${uid}`, licence: 'CC BY 4.0', changes: `${SLIMMED}${still ? ', one still pose of the animation' : ''}, made life-size`, kind: 'bird', height, turn, sink });

export const BORROWED_DIR = 'models/borrowed';
export const BORROWED: readonly BorrowedModel[] = [
  haven('garden_gnome', 'Garden gnome', 'Bhargav Kubal'),
  haven('concrete_cat_statue', 'Concrete cat', 'Riley Queen, Rico Cilliers'),
  haven('watering_can_metal_01', 'Watering can', 'Charles Nderitu'),
  haven('planter_box_01', 'Planter box', 'James Ray Cock'),
  haven('standing_chalkboard_01', 'Standing chalkboard', 'ParzivalCG'),
  haven('wooden_picnic_table', 'Picnic table', 'Ulan Cabanilla'),
  bird('mallard', '16c14682b3414f34b26bf4d558d40a0f', 'Mallard Duck (Male)', 'ucdavisterc', 0.44, 90, 0.15, true),
  bird('coot', '379ec153fe2a427881ddf8be093253b5', 'Animated Coot (Water Bird)', 'saltoc in training', 0.21, 90, 0.035, true),
  bird('pigeon', '640af0b61ea9454da08d4b75cb6bb6ae', 'Pigeon #1', '₦₥₵ ฿₵ (nmcbc)', 0.27, 32, 0),
  bird('gull', 'dd79fddb754f47caa3145e7d184e3e58', 'Seagull', 'Bwinji Shamutete (MangyMedusa)', 0.45, 90, 0),
  bird('gull_flying', 'dc42ffc81c86480e9e7f7752fa134174', 'Seagull, flying', 'Dayvable', 0.165, 180, undefined, true),
  { id: 'krop_hands', title: 'Handen van de schepper / Hands of the creator', maker: 'Kusjekusje (photo scan; sculpture by Hildo Krop, 1940)', source: 'https://sketchfab.com/3d-models/c53918c8cf5e4055ab673d51ccd44e00', licence: 'CC BY 4.0', changes: 'stood upright, daylight evened out, the brick base carried down to the pavement, fewer triangles, smaller colour pictures', kind: 'statue', height: 2.377, sink: 0.098 },
];
/** Things of our own among them: built in code (cityLife/lifebuoy.ts), so no file and no credit. */
export const OWN_LIFE: readonly { id: string; kind: LifeKind }[] = [{ id: 'lifebuoy', kind: 'clutter' }];
/** Every id the places may name. */
export const LIFE_KINDS: ReadonlyMap<string, LifeKind> = new Map([...OWN_LIFE, ...BORROWED].map(m => [m.id, m.kind]));
/** Real statues at their real places, always drawn. `yaw` turns the scan, radians ccw. */
export const STATUES: readonly { model: string; lng: number; lat: number; yaw: number }[] = [
  // Joep Langebrug, north-west corner: nine panoramas of 2017-2024 meet within 0.2 m, 2.7 m west of OSM node 4370482884;
  // the seam and the number plates on its slab give the way it faces from three sides, within 5 degrees.
  { model: 'krop_hands', lng: 4.8762877, lat: 52.3447891, yaw: 184 * Math.PI / 180 },
];
