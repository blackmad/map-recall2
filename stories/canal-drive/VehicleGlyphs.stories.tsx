import type { Meta, StoryObj } from '@storybook/react-vite';
import { drawVehicleGlyph, glyphLengthPx, glyphTransform, type VehicleGlyphKind } from '../../src/canalRecall/game/vehicleGlyph';

// The flat vehicles at the size a ride draws them: the map view, and tilted as on a ride until the 3D model is there.
const KINDS: VehicleGlyphKind[] = ['bike', 'boat', 'ferry', 'transit'];
const meta = { title: 'Canal Recall/Vehicles from above', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function draw(canvas: HTMLCanvasElement | null, ground: string) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 390, 440);
  KINDS.forEach((kind, row) => [0, -0.9, -Math.PI / 2].forEach((angle, column) => [1, 0.5].forEach((tilt, pitched) => {
    const at = { x: 40 + column * 62 + pitched * 190, y: 55 + row * 110 }, cos = Math.cos(angle), sin = Math.sin(angle);
    drawVehicleGlyph(ctx, kind, glyphTransform(at, { x: at.x + cos, y: at.y + sin * tilt }, { x: at.x - sin, y: at.y + cos * tilt }, Math.min(62, glyphLengthPx(kind, 0.65, pitched === 1))));
  })));
}
const on = (ground: string): Story => ({ render: () => <canvas width={1170} height={1320} style={{ width: 390, height: 440 }} ref={canvas => draw(canvas, ground)} /> });

export const OnClinkers: Story = on('#a08c82');
export const OnWater: Story = on('#46718f');
