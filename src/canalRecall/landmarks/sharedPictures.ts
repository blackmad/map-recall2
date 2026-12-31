// The sign lettering's picture, once for all models (31 Dec 2026).
//
// 169 buildings carry the same letters picture in their file, 512 x 512, in a few versions. Each building decoded its own copy and
// sent it to the graphics chip when it came into view: seven times in a 25 s ride, 1.4 MB each with its smaller sizes.

/** Marks a texture several models draw with: a model that goes leaves it alone. */
export const SHARED_PICTURE = 'sharedPicture';
export const SHARED_PICTURES: ReadonlySet<string> = new Set(['sign-font-atlas']);

/** A file's size and two 32-bit sums over its bytes: enough to tell a handful of pictures apart. */
export function bytesKey(bytes: Uint8Array): string {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (const v of bytes) { a = Math.imul(a ^ v, 0x01000193); b = Math.imul(b ^ (v + (b >>> 13)), 0x85ebca6b); }
  return `${bytes.length}:${(a >>> 0).toString(36)}:${(b >>> 0).toString(36)}`;
}

/** What this needs of GLTFLoader's parser. */
export interface PictureParser {
  json: { images?: { name?: string; bufferView?: number }[]; textures?: { sampler?: number }[]; samplers?: unknown[] };
  getDependency(type: string, index: number): Promise<any>;
  loadTextureImage(textureIndex: number, sourceIndex: number, loader: any): Promise<any>;
}

/** A GLTFLoader plugin: `loader.register(sharedPictures())`. One per loader set-up, so a new graphics context starts afresh. */
export function sharedPictures(names: ReadonlySet<string> = SHARED_PICTURES): (parser: PictureParser) => { name: string } {
  const held = new Map<string, Promise<any>>();
  return parser => {
    const own = parser.loadTextureImage.bind(parser);
    parser.loadTextureImage = async (textureIndex, sourceIndex, loader) => {
      const source = parser.json.images?.[sourceIndex];
      if (source?.bufferView === undefined || !names.has(source.name ?? '')) return own(textureIndex, sourceIndex, loader);
      const bytes = new Uint8Array(await parser.getDependency('bufferView', source.bufferView));
      const key = `${bytesKey(bytes)}|${JSON.stringify(parser.json.samplers?.[parser.json.textures?.[textureIndex]?.sampler ?? -1] ?? null)}`;
      let texture = held.get(key);
      if (!texture) {
        held.set(key, texture = own(textureIndex, sourceIndex, loader).then(t => { if (t) t.userData[SHARED_PICTURE] = true; else held.delete(key); return t; }));
        texture.catch(() => held.delete(key));
      }
      return texture;
    };
    return { name: 'shared-pictures' };
  };
}
