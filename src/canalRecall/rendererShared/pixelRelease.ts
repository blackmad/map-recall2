// Textures whose pixels the page lets go once the graphics card has them.
//
// three.js keeps a texture's picture on the CPU for as long as the texture lives, though it reads it only to upload. On a
// phone that is a second copy of every paving, scan and water mask. A lost context needs the picture again, so whoever lets
// one go says how to make it: `restore()` runs before the new renderer draws.

/** The parts of a three.js texture this touches. */
export interface PixelTexture { image: any; needsUpdate: boolean; onUpdate: ((texture: any) => void) | null; dispose?(): void }

/** Lets go of a texture's picture: a canvas shrinks to nothing, plain pixels are dropped. The size of plain pixels stays readable. */
export function dropPixels(texture: PixelTexture): void {
  const image = texture.image;
  if (!image) return;
  if (typeof image.getContext === 'function') { image.width = 0; image.height = 0; return; }
  if (image.data) texture.image = { data: null, width: image.width, height: image.height };
}

export class PixelRelease {
  private readonly made: { texture: PixelTexture; remake: (texture: any) => void }[] = [];
  constructor(private readonly on: boolean) {}

  /** `texture` drops its picture after every upload; `remake` puts it back (and sets `needsUpdate`), at once or later. */
  after<T extends PixelTexture>(texture: T, remake: (texture: T) => void): T {
    if (!this.on) return texture;
    texture.onUpdate = dropPixels;
    this.made.push({ texture, remake });
    return texture;
  }

  /** The same for a texture that is thrown away with a lost context (its owner builds it anew). */
  once<T extends PixelTexture>(texture: T): T {
    if (this.on) texture.onUpdate = dropPixels;
    return texture;
  }

  /** After a lost context: every picture again. A frame may have gone by with none, so the storage made for that goes first. */
  restore(): void { for (const { texture, remake } of this.made) { texture.dispose?.(); remake(texture); } }
}

/** Whether this page lets painted pictures go: touch screens do, `?texturePixels=1` keeps them. */
export function releasesPixels(w: { location?: { search?: string }; matchMedia?: (q: string) => { matches: boolean } } = globalThis as any): boolean {
  if (/[?&]texturePixels=1\b/.test(w.location?.search ?? '')) return false;
  try { return !!w.matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; }
}

/** A texture of a painted canvas that is let go once uploaded and painted again after a lost context. Null: nothing to paint on. */
export function paintedTexture(THREE: any, release: PixelRelease, paint: () => any): any {
  const canvas = paint();
  if (!canvas) return null;
  return release.after(new THREE.CanvasTexture(canvas), (t: any) => { t.image = paint(); t.needsUpdate = true; });
}
