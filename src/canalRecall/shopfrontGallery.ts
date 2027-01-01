// The shopfront gallery's pictures (public/canal-drive/shopfronts.html): shopfrontScene.ts's building with the game's
// textures (galleryGl.ts) and the game's shop rooms (roomKit/layer.ts). `window.ShopfrontGallery` serves the page: the
// cards' stills, the big preview, and the stored pictures of scripts/retail-ground/shopfront-thumbs-3d.ts.
import { GalleryGL, disposeGroup } from './galleryGl.js';
import { orbitPosition, type Orbit } from './galleryOrbit.js';
import { RoomKitLayer } from './roomKit/layer.js';
import { shopfrontScene, SCENE_WIDTH_M, type SceneEntry, type SceneOptions } from './shopfrontScene.js';

const SKY = '#b9cad6', PAVEMENT = '#8d8478';
/** The widest front the card's picture still frames whole, and the camera for it: a rider's eye a little left of the door. */
const CARD_FOV = 42, EYE_M = 1.7, LOOK_M = 1.75;
export const cardOrbit = (widthM = SCENE_WIDTH_M): Orbit => ({ yaw: -19, pitch: 0.4, dist: 3 + widthM * 0.66, target: [0.05, 0, LOOK_M], minDist: 3, maxDist: 24 });

class ShopfrontGallery {
  private readonly gl = new GalleryGL(SKY);
  private readonly THREE = this.gl.THREE;
  private readonly scene = new this.THREE.Scene();
  private readonly group = new this.THREE.Group();
  private readonly rooms: RoomKitLayer;
  private shown = '';

  constructor(roomBase = 'room-kit') {
    // One front at a time: a phone can show the new rooms here, though its rides do not have them yet (roomKitOn.ts).
    (globalThis as { __canalRecallRoomKit?: boolean }).__canalRecallRoomKit ??= true;
    const THREE = this.THREE, ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: PAVEMENT }));
    ground.position.z = -0.02;
    this.rooms = new RoomKitLayer(THREE, { base: roomBase, liftOf: () => 0, repaint: () => {} });
    this.scene.add(this.group, ground, this.rooms.root);
  }

  /** Build an entry's building; the one shown already costs nothing. */
  async show(e: SceneEntry, o: SceneOptions = {}): Promise<void> {
    const key = `${e.kind}:${e.id}:${o.widthM ?? SCENE_WIDTH_M}:${o.seed ?? 0}`;
    const material = await this.gl.material('photo');
    if (key !== this.shown) {
      const built = shopfrontScene(e, o);
      disposeGroup(this.group);
      this.gl.mesh(built.walls, material, this.group); this.gl.mesh(built.extras, material, this.group);
      this.rooms.setChunk('front', built.walls.kitRooms ?? []);
      this.shown = key;
    }
    while (this.rooms.loading) await new Promise(r => setTimeout(r, 20));
  }

  /** Draw what is shown into the page's canvas, at that canvas's size. */
  draw(orbit: Orbit, target: HTMLCanvasElement): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.render(orbit, Math.max(16, Math.round(target.clientWidth * dpr)), Math.max(16, Math.round(target.clientHeight * dpr)));
    const dom = this.gl.renderer.domElement;
    if (target.width !== dom.width || target.height !== dom.height) { target.width = dom.width; target.height = dom.height; }
    target.getContext('2d')!.drawImage(dom, 0, 0);
  }

  /** One card's picture, `w` x `h` px, as an image URL. The turn is one task from `show` to the read, so cards can queue. */
  async still(e: SceneEntry, w: number, h: number, type = 'image/webp', o: SceneOptions = {}): Promise<string> {
    await this.show(e, o);
    this.render(cardOrbit(o.widthM), w, h);
    return this.gl.renderer.domElement.toDataURL(type, 0.86);
  }

  private render(orbit: Orbit, w: number, h: number): void {
    const THREE = this.THREE, camera = new THREE.PerspectiveCamera(CARD_FOV, w / h, 0.1, 400), [x, y, z] = orbitPosition(orbit);
    camera.up.set(0, 0, 1); camera.position.set(x, y, Math.max(0.4, z + EYE_M - LOOK_M)); camera.lookAt(orbit.target[0], orbit.target[1], orbit.target[2]); camera.updateMatrixWorld();
    const clip = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    // The room layer makes a few new meshes a frame: a still waits for all of them.
    for (let i = 0; i < 8; i++) this.rooms.update(camera.position, clip);
    this.gl.renderer.setPixelRatio(1); this.gl.renderer.setSize(w, h, false);
    this.gl.renderer.render(this.scene, camera);
  }
}

(window as unknown as { ShopfrontGallery: unknown }).ShopfrontGallery = { create: () => new ShopfrontGallery(), cardOrbit };
