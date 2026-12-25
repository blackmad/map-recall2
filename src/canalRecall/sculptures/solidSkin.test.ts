import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {meshVolume, sealFigure, solidSkin, type Mesh} from './solidSkin.js';

/** A sphere drawn as two layers 1 cm apart with a hole punched through both, as TRELLIS.2 leaves a statue. */
function hollowSphere(radius: number, hole: number): Mesh {
  const positions: number[] = [];
  for (const [r, flip] of [[radius, false], [radius - 0.01, true]] as const) {
    const g = new T.IcosahedronGeometry(r, 6).getAttribute('position');
    for (let i = 0; i < g.count; i += 3) {
      const tri = [0, 1, 2].map(k => [g.getX(i + k), g.getY(i + k), g.getZ(i + k)]);
      if (tri.every(v => v[0] > 0 && Math.hypot(v[1], v[2]) < hole)) continue;
      for (const v of flip ? tri.reverse() : tri) positions.push(...v);
    }
  }
  return {positions: Float32Array.from(positions), indices: Uint32Array.from({length: positions.length / 3}, (_, i) => i)};
}

function openEdges({indices}: Mesh): number {
  const seen = new Map<string, number>();
  for (let i = 0; i < indices.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = indices[i + k], b = indices[i + (k + 1) % 3], key = a < b ? `${a}_${b}` : `${b}_${a}`;
    seen.set(key, (seen.get(key) ?? 0) + (a < b ? 1 : -1));
  }
  return [...seen.values()].filter(v => v !== 0).length;
}

test('a holed double shell becomes one closed solid, within a cell of the original outer surface', () => {
  const shell = hollowSphere(0.5, 0.08), full = 4 / 3 * Math.PI * 0.5 ** 3;
  assert.ok(meshVolume(shell) < full * 0.1, 'the shell itself is hollow');
  const skin = solidSkin(shell, {cell: 0.03, close: 0.1});
  assert.equal(openEdges(skin), 0);
  assert.ok(skin.volume > full && skin.volume < full * 1.16, `volume ${(skin.volume / full).toFixed(3)} of the solid sphere`);
  // Not at its foot, where the closing rounds the crease between the figure and what it stands on.
  for (let i = 0; i < skin.positions.length; i += 3) if (skin.positions[i + 1] > -0.35) assert.ok(Math.hypot(skin.positions[i], skin.positions[i + 1], skin.positions[i + 2]) < 0.53);
});

test('a gap wider than the closing leaves the shell hollow, and sealFigure picks the narrowest radius that shuts it', () => {
  const shell = hollowSphere(0.5, 0.2);
  assert.ok(solidSkin(shell, {cell: 0.04, close: 0.05}).volume < 0.2);
  const sealed = sealFigure(shell, 0.04, [0.05, 0.2]);
  assert.ok(sealed.close === 0.2, `closed at ${sealed.close}`);
});
