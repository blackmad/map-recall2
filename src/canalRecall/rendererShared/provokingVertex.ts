import { contactShadeOn, wallOpeningsDoors } from '../wallShadeGrid.js';

/**
 * A `flat` varying has one value for a whole triangle: in WebGL that of its last corner, in Metal that of its first. So
 * Safari (ANGLE on Metal) writes its own reordered copy of the index list of every draw whose program has a flat varying,
 * keeps up to four of them a list and charges them to the page: pages of others were closed at iOS's 2 GB for it
 * (swf2es 885, volya-engine 443). The house and model shaders (look/cityLook.ts) have five. Where the browser offers to
 * take the first corner, nothing is copied.
 *
 * Every flat value there is one number for the whole triangle, so either corner gives the same picture. Contact shade
 * and the doors' recesses (look/contactShadeGlsl.ts, both off by default) read the wall's top from the last corner and
 * keep WebGL's order. `?firstVertex=0` keeps it too.
 */
export function wantsFirstVertex(search: string): boolean {
  return !/[?&]firstVertex=0\b/.test(search) && !contactShadeOn(search) && !wallOpeningsDoors(search);
}

interface ProvokingVertex { FIRST_VERTEX_CONVENTION_WEBGL: number; provokingVertexWEBGL(mode: number): void }

/** Sets it on a new context; a restored one has forgotten it. Whether it took. */
export function firstVertexProvokes(gl: Pick<WebGL2RenderingContext, 'getExtension'>, search = globalThis.location?.search ?? ''): boolean {
  if (!wantsFirstVertex(search)) return false;
  const ext = gl.getExtension('WEBGL_provoking_vertex') as ProvokingVertex | null;
  if (!ext) return false;
  ext.provokingVertexWEBGL(ext.FIRST_VERTEX_CONVENTION_WEBGL);
  return true;
}
