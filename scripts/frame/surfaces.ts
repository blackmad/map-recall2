/** In the page: the surfaces within 3 cm behind the first one drawn at each point (fractions of the view). */
export function surfacesAt(points: [number, number][]): { at: number[]; hits: string[] }[] {
  const vm = (window as any).canalRecallGame.vectorMap, T = vm.host.THREE, f = vm._sharedFrame, tb = vm._threeBuildings;
  const inv = new T.Matrix4().fromArray(f.camera.projectionMatrix.elements).invert(), drawn = new Set(f.lastDrawn?.main ?? []), chunks = new Map<any, any>();
  for (const [key, e] of tb?.chunks ?? []) if (e.mesh) chunks.set(e.mesh, { key, e });
  for (const e of tb?.bakedEntries?.values() ?? []) if (e.mesh) chunks.set(e.mesh, { key: `baked:${e.key}`, e });
  const name = (h: any): string => {
    const c = chunks.get(h.object) ?? chunks.get(h.object.parent), g = h.object.geometry, vi = g?.index ? g.index.getX(h.faceIndex * 3) : h.faceIndex * 3;
    let who = '';
    if (c) { for (const [id, r] of c.e.ranges ?? []) if (vi >= r.start && vi < r.start + r.count) { who = id.slice(-12); break; } if (g.getAttribute('hidden')?.array && g.getAttribute('hidden').getX(vi)) who += ' HIDDEN'; }
    const live = (k: string) => { const a = g.getAttribute(k); return a?.array ? a : null; }, tint = live('tint'), names: string[] = [];
    for (let n = h.object; n && names.length < 3; n = n.parent) if (n.name) names.unshift(n.name);
    return `${h.distance.toFixed(4)} ${c ? `${c.key} ${who} layer ${live('layer')?.getX(vi)} tint ${tint ? [0, 1, 2, 3].map(k => +tint.getComponent(vi, k).toFixed(2)) : ''}` : names.join('/')} at ${h.point.toArray().map((v: number) => +v.toFixed(3))} n ${h.face?.normal?.toArray().map((v: number) => +v.toFixed(2))}`;
  };
  return points.map(([x, y]) => {
    const at = (z: number) => { const v = new T.Vector4(x * 2 - 1, 1 - y * 2, z, 1).applyMatrix4(inv); return new T.Vector3(v.x / v.w, v.y / v.w, v.z / v.w); };
    const o = at(-1), e = at(1), rc = new T.Raycaster(o, e.clone().sub(o).normalize(), 0, o.distanceTo(e)), hits: any[] = [];
    const visit = (obj: any): void => {
      if (/^shared-frame\//.test(obj.name)) { if (/player-/.test(obj.name) || !drawn.has(obj.name.slice(13))) return; } else if (!obj.visible) return;
      if (obj.isMesh) try { obj.raycast(rc, hits); } catch { /* a mesh without CPU geometry */ }
      for (const c of obj.children) visit(c);
    };
    visit(f.scene);
    hits.sort((a, b) => a.distance - b.distance);
    const names = hits.map(h => ({ d: h.distance, t: name(h) })), shown = names.filter(h => !h.t.includes('HIDDEN'));
    return { at: [x, y], hits: shown.filter(h => h.d < shown[0].d + 0.6).slice(0, 5).map(h => h.t) };
  });
}
