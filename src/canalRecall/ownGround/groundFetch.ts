// Fetching and unpacking for the small ground reader (groundReaderWorker.ts), word for word as groundStore.ts has them: that
// module brings 0.9 MB of ground tables along, so scripts/build-3d-bundles.mjs puts this one in its place in that bundle. It can't be
// the other way round for free: ready-made ground is keyed on the ground worker's bytes, and moving a function changes those.
export async function maybeGunzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** A file of the extract at `root`, unpacked. */
export function httpFetchBytes(root: string): (path: string) => Promise<Uint8Array> {
  return async path => {
    const r = await fetch(`${root}/${path}`);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return maybeGunzip(new Uint8Array(await r.arrayBuffer()));
  };
}
