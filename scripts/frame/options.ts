/**
 * `npm run frame` options: what to shoot, on which device, against which revision. Pure, so the tests need no browser.
 */
import { PIXELS_PER_METER } from '../../src/canalRecall/osm/roadProjection.ts';

export type Device = 'desktop' | 'phone';
/** `heading`: the view from above that turns with the bike. */
export type Cam = 'fps' | 'chase' | 'close' | 'heading';
/** Where the rider stands (WGS84) and looks (degrees clockwise from north). */
export interface Pose { name: string; lat: number; lng: number; heading: number; /** Names the pose came with keep their own camera. */ cam?: Cam }
export interface Options {
  poses: Pose[];
  devices: Device[];
  cam: Cam;
  /** Revision of the before frame; null shoots this checkout only. `auto` is the merge base with origin/main. */
  before: string | null;
  photo: boolean;
  hud: boolean;
  /** Free Ride's map: every street carries its name. Implies `hud`. */
  free: boolean;
  /** Click this point before the picture is taken (WGS84, metres above the street); shows the card, so it implies `hud`. */
  tap: [lat: number, lng: number, heightM: number] | null;
  /** Extra page query (`roofDepth=0&tier=low`). */
  query: string;
  /** Player settings (`game/preferences.ts`), for a switch that has no page flag. */
  prefs: Record<string, unknown>;
  out: string;
  boat: boolean;
  timeoutS: number;
  jobs: number;
  /** Shoot although a committed bundle does not match its source. */
  allowStale: boolean;
  /** Feedback note ids (first characters) and the queue file they are read from. */
  notes: string[];
  queue: string;
  /** Random places over the city, on top of the named ones (random.ts). */
  random: number;
  seed: number;
  /** Shoot the places where the sky showed through the ground and compare (known.ts); update writes the gains. */
  known: string;
  update: boolean;
}

export const USAGE = `npm run frame -- --at lat,lng,heading [options]

  --at lat,lng,heading    where the bike stands and looks; repeat it for more places. name:lat,lng,heading names one.
                          The order is the live site's ?at= link: latitude first.
  --poses file.json       [{name, lat, lng, heading}] (also reads the random rides' {n, lat, lng, bearing})
  --notes id,id           feedback notes, each at the pose it was written from (--queue file, default the cached queue)
  --random n              n places spread over the city; --seed s gives the same ones again
  --known file.json       the places in a see-through list, compared with it; --update writes what got better
  --before [ref]          also shoot the same view before this branch (default: where it left origin/main), side by side
  --no-photo              leave out the street panorama
  --device desktop|phone  one device only (default both)
  --cam fps|chase|close|heading   camera (default fps, the rider's eye; heading is the view from above; a note keeps its own)
                          Street names are drawn with the cards, in Free Ride: --free shows them
  --hud                   keep the game's own cards and buttons (default hidden)
  --free                  as in Free Ride: every street carries its name; turns --hud on
  --tap lat,lng,height    click that point (metres above the street) and shoot the card it opens; turns --hud on
  --query 'flag=0&x=1'    extra page flags, on both sides
  --prefs '{"distanceHaze":false}'  player settings, on both sides
  --out dir               default artifacts/frames/<first name>
  --boat                  ride the boat (default always the bike)
  --timeout seconds       how long to wait for one view to finish drawing (default 420)
  --jobs n                pages open at once (default 2)
  --allow-stale           shoot although a bundle does not match its source`;

const CAMS: readonly string[] = ['fps', 'chase', 'close', 'heading'];
/** Amsterdam and what the extract holds around it: catches a swapped lat,lng before a page is loaded. */
const inCity = (lat: number, lng: number): boolean => lat > 52.2 && lat < 52.5 && lng > 4.6 && lng < 5.2;

export function checkedPose(name: string, lat: number, lng: number, heading: number, cam?: Cam): Pose {
  if (![lat, lng, heading].every(Number.isFinite)) throw new Error(`${name}: expected lat,lng,heading`);
  if (!inCity(lat, lng)) throw new Error(`${name}: ${lat},${lng} is not in Amsterdam${inCity(lng, lat) ? ' (latitude comes first: swap them)' : ''}`);
  return { name: name.replace(/[^\w.-]+/g, '-'), lat, lng, heading: ((heading % 360) + 360) % 360, ...(cam ? { cam } : {}) };
}

export function parsePose(text: string): Pose {
  const m = /^(?:([^:]+):)?(.+)$/.exec(text.trim());
  const parts = (m?.[2] ?? '').split(',').map(s => (s.trim() === '' ? NaN : Number(s)));
  if (parts.length !== 3) throw new Error(`--at ${text}: expected lat,lng,heading`);
  const [lat, lng, heading] = parts;
  return checkedPose(m?.[1] ?? `${lat.toFixed(5)}_${lng.toFixed(5)}_${Math.round(heading)}`, lat, lng, heading);
}

/** A poses file's entries; the random rides (scripts of 2026-12-22) call the fields n and bearing. */
export function posesFromJson(json: unknown): Pose[] {
  if (!Array.isArray(json)) throw new Error('--poses: expected a JSON array');
  return json.map((p, i) => checkedPose(String(p.name ?? p.n ?? `pose-${i}`), Number(p.lat), Number(p.lng), Number(p.heading ?? p.bearing), CAMS.includes(p.cam) ? p.cam : undefined));
}

interface NoteContext {
  mapCenter: { lng: number; lat: number };
  camera: { x: number; y: number };
  player: { x: number; y: number; angle: number };
  world?: { pitch?: number };
}
/**
 * A feedback note's pose. The note's camera centre is `mapCenter`; the rider stood (player - camera) game pixels from
 * it, x east and y south. A world pitch past the chase camera's cap of 75 means the rider's-eye camera was on.
 */
export function poseOfNote(id: string, c: NoteContext, pixelsPerMeter = PIXELS_PER_METER): Pose {
  const east = (c.player.x - c.camera.x) / pixelsPerMeter, south = (c.player.y - c.camera.y) / pixelsPerMeter;
  return checkedPose(id, c.mapCenter.lat - south / 111_320, c.mapCenter.lng + east / (111_320 * Math.cos(c.mapCenter.lat * Math.PI / 180)),
    c.player.angle * 180 / Math.PI + 90, (c.world?.pitch ?? 0) > 75 ? 'fps' : 'chase');
}

/** Poses sharing a name would overwrite each other's frames (a ride A, B, A): the later ones get -2, -3. */
export function uniqueNames(poses: Pose[]): Pose[] {
  const used = new Set<string>();
  return poses.map(p => {
    let name = p.name;
    for (let k = 2; used.has(name); k++) name = `${p.name}-${k}`;
    used.add(name);
    return { ...p, name };
  });
}

export function parseArgs(argv: string[], readJson: (file: string) => unknown): Options {
  const o: Options = { poses: [], devices: ['desktop', 'phone'], cam: 'fps', before: null, photo: true, hud: false, free: false, tap: null, query: '', prefs: {}, out: '', boat: false, timeoutS: 420, jobs: 2, allowStale: false, notes: [], queue: '.cache/canal-feedback/queue-open.json', random: 0, seed: 0, known: '', update: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = (): string => { const v = argv[++i]; if (v === undefined || v.startsWith('--')) throw new Error(`${flag} needs a value`); return v; };
    const number = (): number => { const n = Number(value()); if (!(n > 0)) throw new Error(`${flag}: expected a number above 0`); return n; };
    switch (flag) {
      case '--at': o.poses.push(parsePose(value())); break;
      case '--poses': o.poses.push(...posesFromJson(readJson(value()))); break;
      case '--notes': o.notes.push(...value().split(',').filter(Boolean)); break;
      case '--queue': o.queue = value(); break;
      case '--random': o.random = Math.round(number()); break;
      case '--seed': o.seed = Math.round(number()); break;
      case '--known': o.known = value(); break;
      case '--update': o.update = true; break;
      case '--before': o.before = argv[i + 1] && !argv[i + 1].startsWith('--') ? value() : 'auto'; break;
      case '--no-photo': o.photo = false; break;
      case '--device': { const d = value(); if (d !== 'desktop' && d !== 'phone') throw new Error('--device: desktop or phone'); o.devices = [d]; break; }
      case '--cam': { const c = value(); if (!CAMS.includes(c)) throw new Error(`--cam: ${CAMS.join(', ')}`); o.cam = c as Cam; break; }
      case '--hud': o.hud = true; break;
      case '--free': o.free = o.hud = true; break;
      case '--tap': {
        const t = value().split(',').map(Number);
        if (t.length !== 3 || !t.every(Number.isFinite) || !inCity(t[0], t[1])) throw new Error('--tap: expected lat,lng,height');
        o.tap = t as [number, number, number]; o.hud = true; break;
      }
      case '--query': o.query = value().replace(/^[?&]+/, ''); break;
      case '--prefs': {
        const prefs: unknown = JSON.parse(value());
        if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) throw new Error('--prefs: expected a JSON object');
        o.prefs = prefs as Record<string, unknown>; break;
      }
      case '--out': o.out = value(); break;
      case '--boat': o.boat = true; break;
      case '--timeout': o.timeoutS = number(); break;
      case '--jobs': o.jobs = Math.max(1, Math.round(number())); break;
      case '--allow-stale': o.allowStale = true; break;
      default: throw new Error(`unknown option ${flag}`);
    }
  }
  if (o.notes.length) {
    const queue = readJson(o.queue) as { notes?: { id: string; context: NoteContext }[] };
    for (const id of o.notes) {
      const note = queue.notes?.find(n => n.id.startsWith(id));
      if (!note) throw new Error(`no note ${id} in ${o.queue}`);
      o.poses.push(poseOfNote(id, note.context));
    }
  }
  if (!o.poses.length && !o.random && !o.known) throw new Error('nothing to shoot: give --at, --poses, --notes, --random or --known');
  o.seed ||= Date.now() % 1_000_000 + 1;
  o.poses = uniqueNames(o.poses);
  o.out ||= `artifacts/frames/${o.poses[0]?.name ?? (o.known ? 'see-through' : `random-${o.seed}`)}`;
  return o;
}
