// The city's wind turbines (random rides 2026-12-22, Hornweg: a turbine fills the panorama and the game drew nothing):
// which OSM turbines to draw, how big, and the two meshes they share. Drawn by engine/turbineLayer.ts; the extract is
// built by scripts/turbines/build-wind-turbines.ts.

export const TURBINES_EXTRACT = 'wind-turbines-v1.json';
/** [lng, lat, hub height m, rotor diameter m, OSM id]. */
export type TurbineRow = [number, number, number, number, number];
export interface TurbinesExtract { version: 1; source: string; built: string; turbines: TurbineRow[] }

/** A turbine whose tags give no size: the usual 2 to 3 MW machine of the harbour. */
export const DEFAULT_HUB_M = 78, DEFAULT_ROTOR_M = 80;
/** Rotor diameters by model, where OSM names the model and not the size. */
const MODEL_ROTOR_M: Record<string, number> = { E70: 71, 'V90/3000': 90 };
/** Two mapped turbines closer than this cannot both be large ones: a pair of small roof or yard turbines, left out. */
export const MIN_SPACING_M = 100;

const metres = (v: string | undefined): number | null => {
  const n = Number.parseFloat(v ?? '');
  return Number.isFinite(n) && n > 0 ? n : null;
};
/** Hub height and rotor for a turbine's tags. OSM's `height` here is the tower's (82 and 83 m on the Hornweg row). */
export function turbineSize(tags: Record<string, string>): { hub: number; rotor: number } {
  const rotor = metres(tags['rotor:diameter']) ?? MODEL_ROTOR_M[tags.model ?? ''] ?? DEFAULT_ROTOR_M;
  return { hub: metres(tags['height:hub']) ?? metres(tags.height) ?? DEFAULT_HUB_M, rotor };
}

export interface OsmTurbine { id: number; lng: number; lat: number; tags: Record<string, string> }
/** The large turbines of an Overpass answer, sorted by id. */
export function turbineRows(found: readonly OsmTurbine[]): TurbineRow[] {
  const near = (a: OsmTurbine, b: OsmTurbine) => Math.hypot((a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180), (a.lat - b.lat) * 111320) < MIN_SPACING_M;
  return found.filter(a => !found.some(b => b.id !== a.id && near(a, b)))
    .map((t): TurbineRow => { const { hub, rotor } = turbineSize(t.tags); return [+t.lng.toFixed(6), +t.lat.toFixed(6), hub, rotor, t.id]; })
    .sort((a, b) => a[4] - b[4]);
}

export interface TurbineArrays { positions: Float32Array; normals: Float32Array }
type P = [number, number, number];
function arrays(tris: readonly P[][]): TurbineArrays {
  const positions: number[] = [], normals: number[] = [];
  for (const [a, b, c] of tris) {
    const u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) { positions.push(...p); normals.push(n[0] / l, n[1] / l, n[2] / l); }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals) };
}
/** A tapered tube between two rings, each ring a centre, a radius and the two axes of its plane. */
function tube(from: (a: number) => P, to: (a: number) => P, sides: number): P[][] {
  const out: P[][] = [];
  for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2;
    out.push([from(a), from(b), to(b)], [from(a), to(b), to(a)]);
  }
  return out;
}

/** The tower, 1 m high (scaled to the hub height), z up; radii in metres. */
export function towerArrays(): TurbineArrays {
  const ring = (r: number, z: number) => (a: number): P => [Math.cos(a) * r, Math.sin(a) * r, z];
  return arrays(tube(ring(2.1, -0.03), ring(1.25, 1), 14));
}
/** The nacelle in metres about the hub, its nose toward +x (into the wind). */
export function nacelleArrays(): TurbineArrays {
  const ring = (r: number, x: number) => (a: number): P => [x, Math.cos(a) * r, Math.sin(a) * r];
  return arrays([...tube(ring(0.02, -6.5), ring(1.7, -5), 10), ...tube(ring(1.7, -5), ring(1.9, 2.2), 10), ...tube(ring(1.9, 2.2), ring(0.02, 2.4), 10)]);
}
/** Three blades and the spinner, turning about x; blades 1 m long (scaled to half the rotor in y and z). */
export function rotorArrays(): TurbineArrays {
  const ring = (r: number, x: number) => (a: number): P => [x, Math.cos(a) * r, Math.sin(a) * r];
  const tris: P[][] = [...tube(ring(0.045, 2.4), ring(0.03, 3.8), 9), ...tube(ring(0.03, 3.8), ring(0.0005, 4.6), 9)];
  // A blade's sections: how far out, half its chord (of the blade's length), half its thickness in metres, and its twist.
  const sections = [[0.02, 0.018, 0.55], [0.18, 0.045, 0.35], [0.55, 0.027, 0.18], [1, 0.007, 0.05]];
  for (let k = 0; k < 3; k++) {
    const t = k / 3 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const at = (i: number) => (a: number): P => { const [out, chord, thick] = sections[i], y = Math.cos(a) * chord; return [3.1 - Math.sin(a) * thick, y * c - out * s, y * s + out * c]; };
    for (let i = 0; i < sections.length - 1; i++) tris.push(...tube(at(i), at(i + 1), 6));
  }
  return arrays(tris);
}

/** Turns of the rotor, radians a second (about 13 a minute), and the shader that turns it about its x axis. */
export const ROTOR_SPEED = 1.35;
export const ROTOR_GLSL = `
vec3 rotorTurn(vec3 p, float t, vec3 at) {
  float a = t * ${ROTOR_SPEED.toFixed(2)} + fract(sin(dot(at.xy, vec2(0.0129, 0.0782))) * 437.5) * 6.2831853;
  float c = cos(a), s = sin(a);
  return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}`;
