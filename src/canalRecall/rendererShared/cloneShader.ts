/**
 * A clone of a material that shares its source's program still has its shader written before three.js finds that the
 * program exists: some dozens of replacements in two texts of 50 to 100 KB, inside the frame that first draws the clone,
 * and the texts are thrown away. Each dissolving house chunk and ground cell is such a clone. This writes the source's
 * shader once and hands it out again while three.js starts from the same texts.
 */
export interface ShaderSource { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }
interface CompilesShader { onBeforeCompile: (shader: any, renderer: any) => void; customProgramCacheKey: () => string }
interface Written { by: unknown; key: string; vertexIn: string; fragmentIn: string; vertexOut: string; fragmentOut: string; uniforms: Record<string, unknown> }

const written = new WeakMap<object, Written[]>();
/** A source is written for a few kinds of scene at most (shadows, fog). */
const KEPT = 4;

/** As `source.onBeforeCompile(shader, renderer)`: the same texts, and the same uniform objects put on `shader`. */
export function writeAsSource(source: CompilesShader, shader: ShaderSource, renderer: unknown): void {
  const by = source.onBeforeCompile, key = source.customProgramCacheKey(), vertexIn = shader.vertexShader, fragmentIn = shader.fragmentShader;
  let list = written.get(source);
  const hit = list?.find(w => w.by === by && w.key === key && w.vertexIn === vertexIn && w.fragmentIn === fragmentIn);
  if (hit) { shader.vertexShader = hit.vertexOut; shader.fragmentShader = hit.fragmentOut; Object.assign(shader.uniforms, hit.uniforms); return; }
  const before = { ...shader.uniforms };
  source.onBeforeCompile(shader, renderer);
  const uniforms: Record<string, unknown> = {};
  for (const name of Object.keys(shader.uniforms)) if (shader.uniforms[name] !== before[name]) uniforms[name] = shader.uniforms[name];
  if (!list) written.set(source, list = []);
  list.push({ by, key, vertexIn, fragmentIn, vertexOut: shader.vertexShader, fragmentOut: shader.fragmentShader, uniforms });
  if (list.length > KEPT) list.shift();
}
