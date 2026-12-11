// Shop interiors from one recipe (lane shop-interiors-20261211): the Shopfronts gallery and the game build the same
// per-archetype rooms. recipes.ts records a room (ir.ts); toThree.ts renders it lit for the gallery; toTris.ts flattens
// it into the game's low-poly sign-layer triangles.

export { archetypeFor, roomThemeFor, buildInterior, buildInteriorRecord } from './recipes.js';
export type { RoomTheme, InteriorShop } from './recipes.js';
export { Recorder, IR_THREE, meshCount } from './ir.js';
export type { Mat, TexRef, TexFn, SceneNode, GroupNode, MeshNode } from './ir.js';
export { interiorTris, recordToTris } from './toTris.js';
export { interiorToThree } from './toThree.js';
export type { ThreeLike, TexFor } from './toThree.js';
