/** The kit without the game (scripts/room-kit/sheet.mjs): rooms from `window.__rooms`, one still per camera. */
import * as THREE from 'three';
import { RoomKitLayer } from '../../src/canalRecall/roomKit/layer.js';
import type { KitRoom } from '../../src/canalRecall/roomKit/slots.js';

/** Where the packs are served: sheet.mjs's /kit unless a bundle says otherwise (scripts/home-rooms/build.ts). */
declare const __KIT_BASE__: string | undefined;
const w = window as unknown as { shoot: (rooms: KitRoom[], cam: { eye: number[]; at: number[]; fov: number }, size: [number, number]) => Promise<string>; picture: (room: KitRoom, cam: { eye: number[]; at: number[]; fov: number }, size: [number, number], px: [number, number]) => Promise<string>; stats: () => unknown };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8d6f5c');
const layer = new RoomKitLayer(THREE, { base: typeof __KIT_BASE__ === 'string' ? __KIT_BASE__ : '/kit', liftOf: () => 0, repaint: () => {} });
scene.add(layer.root);
w.shoot = async (rooms, cam, size) => {
  layer.setChunk('a', rooms);
  while (layer.loading) await new Promise(r => setTimeout(r, 20));
  const c = new THREE.PerspectiveCamera(cam.fov, size[0] / size[1], 0.05, 300); c.up.set(0, 0, 1); c.position.set(cam.eye[0], cam.eye[1], cam.eye[2]); c.lookAt(cam.at[0], cam.at[1], cam.at[2]); c.updateMatrixWorld(); c.updateProjectionMatrix();
  // The layer makes a few new meshes a frame: a still waits for all of them.
  for (let i = 0; i < 8; i++) layer.update(c.position, new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
  while (layer.loading) await new Promise(r => setTimeout(r, 20)); // the covers and posters, asked for by the first mesh that has them
  renderer.setSize(size[0], size[1], false); renderer.render(scene, c);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
/**
 * The far-view test: the room photographed once from the street into a small picture, then drawn as the bare room box with
 * that picture projected onto its five faces from where it was taken, so walls and floor keep their true parallax.
 */
w.picture = async (room, cam, size, px) => {
  layer.setChunk('a', [room]); while (layer.loading) await new Promise(r => setTimeout(r, 20));
  const from = new THREE.Vector3(room.at[0], room.D + 7, 1.6), k = 0.1, x = room.W / 2 / 7 * k, top = (room.H - 1.6) / 7 * k, bottom = -1.6 / 7 * k;
  const c = new THREE.Camera(); c.projectionMatrix.makePerspective(-x, x, top, bottom, k, 60); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.up.set(0, 0, 1); c.position.copy(from); c.matrixAutoUpdate = true; c.lookAt(from.x, from.y - 1, from.z);
  c.updateMatrixWorld();
  const clip = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), target = new THREE.WebGLRenderTarget(px[0], px[1], { samples: 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  layer.update(from, clip); renderer.setRenderTarget(target); renderer.render(scene, c); renderer.setRenderTarget(null); layer.setChunk('a', []);
  const box = new THREE.Mesh(new THREE.BoxGeometry(room.W, room.D, room.H), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { map: { value: target.texture }, from: { value: clip } }, vertexShader: 'uniform mat4 from; varying vec4 q; void main() { q = from * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec4 q; void main() { gl_FragColor = texture2D(map, q.xy / q.w * 0.5 + 0.5);\n#include <colorspace_fragment>\n}' }));
  box.position.set(room.at[0], room.D / 2, room.H / 2); scene.add(box);
  const url = await w.shoot([], cam, size); scene.remove(box); target.dispose(); return url;
};
w.stats = () => ({ ...layer.stats });
