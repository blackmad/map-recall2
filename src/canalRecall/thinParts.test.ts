// Which facade parts are too thin to be drawn across a street (random ride 8, 2026-12-22). thinFade.ts drops an extra
// narrower than a pixel; the 2 cm balcony bars it dropped stood on some 50,000 buildings and nobody had counted them.
// Every wall component is drawn on plain walls of its own styles; the narrowest standing part of each is measured.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, WALL_COMPONENTS, type ExtraContext } from './facadeExtras.js';
import { FPS_FOV_DEG } from './engine/fpsCamera.js';
import { THIN_CLASS, panelThinCm, thinFadeCoverage } from './look/thinFade.js';

/** A street's width, metres: from the far pavement's bike lane to the front. */
const ACROSS_M = 20;
/** Centimetres that stay whole ACROSS_M away on a 900 px high screen. */
const focal = 450 / Math.tan(FPS_FOV_DEG / 2 * Math.PI / 180);
const whole = (cm: number) => thinFadeCoverage(focal * cm / 100 / ACROSS_M, THIN_CLASS.extrasOther) === 1;

/** Parts with a thinner face, cm: the 2 cm edges of a plate or a pane that lies on a wall. Nothing is lost with them. May only go. */
const KNOWN: Record<string, number> = { 'bay-window': 2, 'door-lantern': 2, 'gable-stone': 2, 'warehouse-shutters': 2 };

const wall = (style: string, over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'thin', style, period: style, wallKey: 'front',
  f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 9 }, base: 0, top: 13,
  layout: { bays: 3, bayWidthM: 3, groundM: 3.4, storeys: 3, storeyM: 3, doorBays: [0] },
  wallHex: '#a46c56', accentHex: '#33403c', groundLevel: true, streetSide: true,
  openings: {
    upper: { axes: [.5], width: .4, sill: .25, head: .85 }, ground: { axes: [.5], width: .4, sill: .2, head: .85 }, doorWindow: null,
    door: { axis: .5, width: .33, bottom: 0, top: .75, fanlight: false },
  },
  ...over,
} as ExtraContext);

test('no facade part is too thin to be drawn across a street, but for the known ones', () => {
  const found: Record<string, number> = {};
  let drawn = 0;
  for (const part of WALL_COMPONENTS) {
    for (const style of part.styles) {
      const sink = new ExtraSink(2000);
      part.build(wall(style), sink, .5);
      if (sink.tris.length) drawn++;
      // Faces that stand upright: the top of a strip is a sliver nobody looks for.
      const up = sink.tris.filter(t => Math.abs(t.n[2]) < .5), thin = panelThinCm(up, i => up[i].hex).filter(cm => cm > 0 && !whole(cm));
      if (thin.length) found[part.id] = Math.min(found[part.id] ?? Infinity, ...thin);
    }
  }
  assert.ok(drawn > 30, `only ${drawn} parts were drawn: the plain wall no longer suits them`);
  assert.deepEqual(found, KNOWN, 'a thinner part is new, or a known one is gone and can leave the list');
});
