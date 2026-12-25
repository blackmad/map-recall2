// Free models borrowed from others (David's pick, 2026-12-25): what each is, who made it, its licence and what we changed.
// The one list: the layer loads from it, the credits page is written from it (scripts/city-life/credits.ts) and a test
// fails when a file has no entry, an entry no file, or the page misses a maker. Only CC0 and CC BY, because the files
// are shared again in this public repository.
export type Licence = 'CC0 1.0' | 'CC BY 4.0';
export type LifeKind = 'clutter' | 'bird';
export interface BorrowedModel {
  id: string; title: string; maker: string; source: string; licence: Licence;
  /** What was done to the maker's file. */
  changes: string;
  kind: LifeKind;
  /** Metres the drawn model stands high; absent: the maker's own size is right. */
  height?: number;
  /** Turns the model about its upright so that its face looks along +x, degrees. */
  turn?: number;
}
export const LICENCE_URL: Record<Licence, string> = { 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/' };
const SLIMMED = 'fewer triangles, one small colour picture, no surface maps';
/** `turn`: Poly Haven's things face +z of their file, which is -y here. */
const haven = (id: string, title: string, maker: string): BorrowedModel => ({ id, title, maker, source: `https://polyhaven.com/a/${id}`, licence: 'CC0 1.0', changes: SLIMMED, kind: 'clutter', turn: 90 });

export const BORROWED_DIR = 'models/borrowed';
export const BORROWED: readonly BorrowedModel[] = [
  haven('lifebuoy', 'Lifebuoy', 'Hank Kaamura'),
  haven('garden_gnome', 'Garden gnome', 'Bhargav Kubal'),
  haven('concrete_cat_statue', 'Concrete cat', 'Riley Queen, Rico Cilliers'),
  haven('watering_can_metal_01', 'Watering can', 'Charles Nderitu'),
  haven('planter_box_01', 'Planter box', 'James Ray Cock'),
  haven('standing_chalkboard_01', 'Standing chalkboard', 'ParzivalCG'),
  haven('wooden_picnic_table', 'Picnic table', 'Ulan Cabanilla'),
];
