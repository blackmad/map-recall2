// An animated model frozen at one moment of its animation: its skin is worked out once and baked into plain triangles,
// because the birds in the game are drawn as instances of one still shape.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Document, Node } from '@gltf-transform/core';

/** Each animated node moved to where it is `seconds` into the first animation. */
function poseAt(doc: Document, seconds: number): void {
  for (const channel of doc.getRoot().listAnimations()[0]?.listChannels() ?? []) {
    const node = channel.getTargetNode(), sampler = channel.getSampler(), path = channel.getTargetPath(); if (!node || !sampler || !path || path === 'weights') continue;
    const times = sampler.getInput()!.getArray()!, out = sampler.getOutput()!, cubic = sampler.getInterpolation() === 'CUBICSPLINE';
    let i = 0; while (i + 1 < times.length && times[i + 1] <= seconds) i++;
    const j = Math.min(i + 1, times.length - 1), f = sampler.getInterpolation() === 'STEP' || j === i ? 0 : Math.min(1, Math.max(0, (seconds - times[i]) / (times[j] - times[i])));
    const a = out.getElement(cubic ? i * 3 + 1 : i, []), b = out.getElement(cubic ? j * 3 + 1 : j, []);
    if (path === 'rotation') node.setRotation(new Quaternion(...a as [number, number, number, number]).slerp(new Quaternion(...b as [number, number, number, number]), f).toArray() as [number, number, number, number]);
    else { const v = a.map((x, k) => x + (b[k] - x) * f) as [number, number, number]; if (path === 'translation') node.setTranslation(v); else node.setScale(v); }
  }
}
export function freeze(doc: Document, seconds: number): void {
  poseAt(doc, seconds);
  const root = doc.getRoot(), world = (n: Node) => new Matrix4().fromArray(n.getWorldMatrix()), scene = root.getDefaultScene() ?? root.listScenes()[0];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(), skin = node.getSkin(); if (!mesh || !skin) continue;
    const inverse = skin.getInverseBindMatrices(), joints = skin.listJoints().map((n, i) => { const m = world(n); return inverse ? m.multiply(new Matrix4().fromArray(inverse.getElement(i, []))) : m; });
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')!.clone(), nor = prim.getAttribute('NORMAL')?.clone(), J = prim.getAttribute('JOINTS_0')!, w = prim.getAttribute('WEIGHTS_0')!, p = new Vector3(), n = new Vector3();
      for (let i = 0; i < pos.getCount(); i++) {
        const js = J.getElement(i, []), ws = w.getElement(i, []), sum = ws.reduce((a, b) => a + b, 0) || 1, m = new Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        js.forEach((joint, k) => { if (ws[k]) for (let e = 0; e < 16; e++) m.elements[e] += joints[joint].elements[e] * ws[k] / sum; });
        pos.setElement(i, p.fromArray(pos.getElement(i, [])).applyMatrix4(m).toArray());
        if (nor) nor.setElement(i, n.fromArray(nor.getElement(i, [])).transformDirection(m).toArray());
      }
      prim.setAttribute('POSITION', pos); if (nor) prim.setAttribute('NORMAL', nor);
      for (const s of ['JOINTS_0', 'WEIGHTS_0', 'TANGENT', 'TEXCOORD_1']) prim.setAttribute(s, null);
    }
    node.setSkin(null).setMesh(null); scene.addChild(doc.createNode(node.getName()).setMesh(mesh));
  }
  for (const a of root.listAnimations()) a.dispose();
  for (const s of root.listSkins()) s.dispose();
}
