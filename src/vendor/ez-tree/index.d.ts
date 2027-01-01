import type { BufferGeometry, Group } from 'three';
export interface LodDetail { sectionStride?: number; segmentFactor?: number; leafStride?: number; leafScale?: number; billboard?: 'single' | 'double' }
/** What the game uses of EZ-Tree. */
export class Tree extends Group {
  options: { seed: number; branch: { radius: Record<number, number> }; copy(preset: object): void };
  skeleton: { branches: { baseRadius: number }[] };
  /** Grows the skeleton, and one mesh a level. */
  generateLODs(levels: object[]): void;
  createGeometry(detail?: LodDetail): { branches: BufferGeometry; leaves: BufferGeometry };
}
export function loadPreset(name: string): object;
