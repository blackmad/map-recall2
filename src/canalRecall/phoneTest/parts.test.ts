import test from 'node:test';
import assert from 'node:assert/strict';
import { type FrameLike, type HostLike, measureParts, partOf, partsText } from './parts.ts';

test('the parts that cost most come first, and what costs nothing is left out', () => {
  const t = new Map([['still', [33, 33]], ['page', [17]], ['all', [30, 31, 90]], ['submit', [9]], ['houses', [20, 22, 21]], ['ground', [25]], ['lines', [31]], ['flat', [19]], ['half', [26]]]);
  assert.equal(partsText(t), 'all 31, submit 9, still 33, page 17 | flat 12, half 5 | houses 10, ground 6');
  assert.equal(partOf('facades'), 'houses'); assert.equal(partOf('something-new'), 'something-new');
});

test('the picture is as it was after the measurement', async () => {
  const shown: string[] = [];
  class Layer { constructor(readonly name: string) {} beforeRender(): boolean { shown.push(this.name); return true; } }
  const layers = ['own-ground', 'facades', 'trees'].map(id => ({ id, participant: { participant: new Layer(id) } }));
  const gl = { bindFramebuffer() {}, readPixels() {} } as unknown as WebGL2RenderingContext;
  let ratio = 1, draws = 0;
  class Host { renderer = { getContext: () => gl }; _render(): void { draws++; for (const l of layers) l.participant.participant.beforeRender(); } getPixelRatio(): number { return ratio; } setPixelRatio(r: number): void { ratio = r; } }
  const host: HostLike = new Host(), scene = { overrideMaterial: null as unknown };
  const frame: FrameLike = { registry: { all: () => layers }, scene, THREE: { MeshBasicMaterial: class { dispose(): void {} } } };
  let clock = 0, off = 0;
  const inset = { get value() { return this.now; }, set value(v: number) { if (!v) off++; this.now = v; }, now: 1 };
  const text = await measureParts(host, frame, async () => clock += 16, { inset });
  assert.match(text, /^all \d+, submit \d+, still 16, page 16 \| flat -?[\d.]+, half -?[\d.]+, inset -?[\d.]+ \|/, 'a switched shading is always told, however little it costs');
  assert.ok(off >= 10); assert.equal(inset.value, 1);
  assert.ok(draws > 100);
  assert.equal(ratio, 1); assert.equal(scene.overrideMaterial, null);
  shown.length = 0; host._render();
  assert.deepEqual(shown, ['own-ground', 'facades', 'trees']);
  assert.ok(!Object.keys(layers[0].participant.participant).includes('beforeRender') && !Object.keys(host).includes('_render'));
});
