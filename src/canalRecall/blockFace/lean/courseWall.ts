/**
 * Lean faces, band-brick storeys against the photo (bilder-236022-167243 plot 1, David 2026-12-01: "the big left
 * Intertoys block is drawn yellow-buff; the photo is dark brown brick"). The author drew the block `bands: courses` with
 * `courseStoreys: [1, 2, 3]`: every upper storey laid WHOLE in the band brick (buff #c8a860), so the wall rendered buff
 * over a dark brown palette brick (#5a3a30) and a dark brown photo wall (#352c28). The photo shows thin buff courses on
 * brown brick, which `bands: courses` draws without `courseStoreys`. Neither the colour read nor the exposure guard nor a
 * palette default was at fault, and the colour patch could not fix it (it scales the palette brick, which was right).
 *
 * The rule: a design front with `courseStoreys` whose plots' photo wall (facade-compare `wallColour.photo`, the same
 * upper-wall pixels the colour check reads) is nearer the palette brick than the band brick on most plots loses its
 * `courseStoreys` (the thin courses stay), with a receipt in the design's notes. Pure; mutates the designs.
 */
import type {FaceDesigns} from './designs.ts';

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export interface CourseRepair { design: string; plots: string[]; receipt: string }

/** Brick or band nearer the photo wall, per plot; `null` when unread or the palette has no brick/band. */
export function nearerWall(photo: number[] | null | undefined, brick?: string, band?: string): 'brick' | 'band' | null {
  if (!photo || !brick || !band || !/^#[0-9a-f]{6}$/i.test(brick) || !/^#[0-9a-f]{6}$/i.test(band)) return null;
  return dist(photo, hex(brick)) < dist(photo, hex(band)) ? 'brick' : 'band';
}

/**
 * `walls[i]` is plot i's photo wall colour (or null). Returns the repairs made. Only own designs carry `courseStoreys`
 * in the lean pipeline today; a shared design's body is handled the same way.
 */
export function courseStoreysTowardPhoto(fd: FaceDesigns, walls: (number[] | null)[]): CourseRepair[] {
  const out: CourseRepair[] = [];
  for (const d of fd.designs) {
    const fronts = (d.design ? d.design.fronts : d.type ? [d.type.body] : []) as Record<string, unknown>[];
    const pal = (d.design ? d.design.palette : d.type ? Object.values(d.type.palettes ?? {})[0] : undefined) as {brick?: string; band?: string} | undefined;
    const plots = fd.plots.map((p, i) => ({p, i})).filter(x => x.p.design === d.id);
    const brick = (x: {p: {placement?: {paletteOverrides?: {brick?: string}}}}) => x.p.placement?.paletteOverrides?.brick ?? pal?.brick;
    const votes = plots.map(x => nearerWall(walls[x.i], brick(x as never), pal?.band)).filter(v => v);
    if (!votes.length || votes.filter(v => v === 'brick').length / votes.length < 0.6) continue;
    let changed = false;
    for (const f of fronts) if (f.bands === 'courses' && Array.isArray(f.courseStoreys) && f.courseStoreys.length) { delete f.courseStoreys; changed = true; }
    if (!changed) continue;
    const receipt = `lean course storeys: the photo wall is nearer the brick ${pal?.brick} than the band ${pal?.band} on ${votes.filter(v => v === 'brick').length}/${votes.length} plots (${plots.map(x => walls[x.i] ? `#${walls[x.i]!.map(c => c.toString(16).padStart(2, '0')).join('')}` : 'unread').join(', ')}); storeys no longer laid whole in band brick, the thin courses kept (courseWall.ts)`;
    if (d.design) d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean course storeys')), receipt];
    else if (d.type) d.type.notes = [...(d.type.notes ?? []).filter(n => !n.startsWith('lean course storeys')), receipt];
    out.push({design: d.id, plots: plots.map(x => x.p.pandId), receipt});
  }
  return out;
}
