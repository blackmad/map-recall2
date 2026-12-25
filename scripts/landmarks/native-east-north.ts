/** Where a hand-made model's own (x, z) metres lie: apart from the kits, so that typed code can use it. */
type P2 = [number, number];

export type SurveyedSpec = {
  id: string;
  surveyed?: {anchor: [number, number]; northOffsetDegrees?: number; horizontalBasis?: {x: number[]; y: number[]}};
  mirror?: boolean;
};

/** (east, north) metres of a native (x, z) point under the model's surveyed placement. */
export function nativeToEastNorth(spec: SurveyedSpec, p: P2): [number, number] {
  const sv = spec.surveyed;
  if (!sv) throw new Error(`${spec.id}: retail bays need a surveyed placement`);
  const X = spec.mirror ? -p[0] : p[0], Z = p[1];
  if (sv.horizontalBasis) {
    // modelMatrix: mx = u (x0 X - y0 Z), my = u (x1 X - y1 Z); north = -my
    const {x, y} = sv.horizontalBasis;
    return [x[0] * X - y[0] * Z, -(x[1] * X - y[1] * Z)];
  }
  // modelMatrix: phi = 90 - (90 + northOffset); east = X cos + Z sin, north = X sin - Z cos
  const phi = -(sv.northOffsetDegrees ?? 0) * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi);
  return [X * c + Z * s, X * s - Z * c];
}
