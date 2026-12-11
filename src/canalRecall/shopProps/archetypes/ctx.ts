// The shared helpers every shop-interior recipe part sees (lane shop-interiors-20261211): the gallery's local
// helpers (M, box, cyl, sph, addPendants, addPlant, addBoard, addDuck) bound to one recorder.

import type { GroupNode, IrThree, Mat, MeshNode } from './ir.js';
import type { BoardRows } from './tex.js';

/** The shop the room belongs to; recipes read its id, display name and kind (chain or independent). */
export type InteriorShop = { id?: string; name?: string; kind?: string } | null | undefined;

export type InteriorCtx = {
  THREE: IrThree;
  g: GroupNode;
  tpl: string;
  vi: number;
  hw: number;
  z0: number;
  z1: number;
  active: InteriorShop;
  M: (hex: number, emissive?: number, ei?: number, rough?: number, metal?: number) => Mat;
  box: (w: number, h: number, d: number, x: number, y: number, z: number, mat: Mat) => MeshNode;
  cyl: (rt: number, rb: number, h: number, x: number, y: number, z: number, mat: Mat, seg?: number) => MeshNode;
  sph: (r: number, x: number, y: number, z: number, mat: Mat) => MeshNode;
  addPendants: (xs: readonly number[], hex?: number, em?: number, shadeHex?: number) => void;
  addPlant: (x: number, y: number, z: number, s?: number) => void;
  addBoard: (w: number, h: number, x: number, y: number, z: number, title: string, rows: BoardRows, bg?: string, fg?: string, acc?: string) => void;
  addDuck: (x: number, y: number, z: number, s: number, bodyHex: number) => void;
};
