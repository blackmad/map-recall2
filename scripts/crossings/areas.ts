// The register's areas (G3 scope order, docs/handoffs/ground-v2-plan-20261110.md): the places a draft run scans.
// A corridor is a polyline with a half width; a place list is points with a radius. Coordinates WGS84 [lng, lat].
import type { LngLat } from './sources.ts';

export interface Area {
  id: string;
  description: string;
  /** Corridor polylines with their half width (metres). */
  corridors?: { line: LngLat[]; halfM: number }[];
  /** Named places with their radius (metres). */
  places?: { id: string; label: string; at: LngLat; r: number }[];
}

/**
 * The plan's eight named places (user shots on build 93440cb, 2026-11-10). Positions are the user's shot locations,
 * checked against the orthophoto; G0's groundRegressions.ts holds the same set for the audit.
 */
export const NAMED_PLACES: NonNullable<Area['places']> = [
  { id: 'piet-kranenbergpad', label: 'Piet Kranenbergpad under the ring (A10) and the Schiphol rail decks', at: [4.85323, 52.33879], r: 140 },
  { id: 'amstelveenseweg', label: 'Amstelveenseweg under the A10 and the ring railway', at: [4.8574, 52.3385], r: 140 },
  { id: 'schinkel-jachthavenweg', label: 'Schinkel bank by the Jachthavenweg, under the A10 and rail bridges', at: [4.8485, 52.3392], r: 160 },
  { id: 'overschiestraat', label: 'Overschiestraat under the ring railway and the A10', at: [4.8410, 52.34335], r: 140 },
  { id: 'sportparklaan', label: 'Sportparklaan beside the A10 (sports fields, no crossing)', at: [4.8394, 52.3420], r: 120 },
  { id: 'anthony-fokkerweg', label: 'Anthony Fokkerweg: the A10 link under the Nieuwe Haagseweg and the ring railway', at: [4.8420, 52.3388], r: 200 },
  { id: 'vlaardingenlaan-naaldwijkstraat', label: 'Vlaardingenlaan / Naaldwijkstraat (flat ground, no crossing)', at: [4.8422, 52.3469], r: 80 },
  { id: 'cornelis-lelylaan-delflandlaan', label: 'Cornelis Lelylaan / Delflandlaan', at: [4.8405, 52.3577], r: 140 },
];

/**
 * The viaduct census's dry decks inside the ride ring (lane 0-B2, 2026-12-17), in census order
 * (docs/reports/viaduct-census-top100-20261217.json `rank`; the queue's feedback places beside them). Each place is a
 * census row's worst crossings, not its way centre: the draft clusters every BGT deck inside.
 */
export const VIADUCT_PLACES: NonNullable<Area['places']> = [
  { id: 'haarlemmer-houttuinen', label: '#1/#11/#71 Haarlemmer Houttuinen: the Amsterdam–Haarlem rail viaduct over the Westerdokskade and the Eenhoornsluis', at: [4.8899, 52.38215], r: 90 },
  { id: 'radarweg', label: '#2/#3 Radarweg decks over the Sloterdijk yard', at: [4.8361, 52.38895], r: 90 },
  { id: 'bos-en-lommerweg-ring-rail', label: '#5 Bos en Lommerweg under the western ring railway', at: [4.83767, 52.37888], r: 60 },
  { id: 'ruijterkade-west-footway', label: '#6 the footway (layer 1) west of Centraal by the IJ tunnel ramps', at: [4.89577, 52.38095], r: 60 },
  { id: 'piet-heinkade', label: '#8 Piet Heinkade footways (layer 1) by the Muziekgebouw', at: [4.9122, 52.37729], r: 140 },
  { id: 'brettenpad-ringweg-west', label: '#9 Brettenpad and the museum tram under the Ringweg-West', at: [4.84442, 52.3862], r: 60 },
  { id: 'westerpark-rail', label: 'feedback westerpark-rail-uncovering: rails west of the Westerpark', at: [4.84144, 52.3862], r: 70 },
  { id: 'tussen-de-bogen', label: '#11 Tussen de Bogen, Planciusstraat and Houtmankade under the Amsterdam–Haarlem rail viaduct', at: [4.8845, 52.38525], r: 110 },
  { id: 'jan-van-galenstraat-a10', label: '#14/#20/#22 Jan van Galenstraat at the A10 West ("should there be a bridge?")', at: [4.8425, 52.37229], r: 100 },
  { id: 'jan-tooropstraat-a10', label: 'feedback jan-tooropstraat-a10: Jan Tooropstraat beside the A10 West', at: [4.83765, 52.37078], r: 100 },
  { id: 'zeeburgerdijk-rail', label: '#15 Zeeburgerdijk under the railway to Muiderpoort', at: [4.93139, 52.36605], r: 60 },
  { id: 'a10-lelylaan-links', label: '#19/#24/#26 the A10 and its links over the Saskia van Uijlenburgkade / Schipluidenlaan', at: [4.8425, 52.3563], r: 90 },
  { id: 'isolatorweg-metro', label: '#25 the metro service track over a cycleway by Isolatorweg', at: [4.85072, 52.39531], r: 50 },
  { id: 'czaar-peterstraat-rail', label: '#31/#33/#53 Czaar Peterstraat and Frans de Wollantstraat under the railway', at: [4.9329, 52.3712], r: 90 },
  { id: 'wijttenbachstraat-rail', label: '#34/#45/#66 Wijttenbachstraat and the Oosterspoorplein under the railway', at: [4.931, 52.3609], r: 90 },
  { id: 'de-ruijterkade', label: '#35 De Ruijterkade by the IJ tunnel ramps', at: [4.90268, 52.37884], r: 80 },
  { id: 'amstel-rail-4915', label: '#36/#38 the railway south of Amstel station', at: [4.9155, 52.34945], r: 70 },
  { id: 'nieuwe-leeuwarderweg-bridges', label: '#40/#41/#54 the Hederabrug, Klimopbrug and a cycle bridge over the Nieuwe Leeuwarderweg', at: [4.923, 52.393], r: 160 },
  { id: 'ringweg-zuid-4870', label: '#44/#70 Ringweg-Zuid decks east of the Parnassusweg', at: [4.87045, 52.33885], r: 80 },
  { id: 'oostertoegang', label: '#46/#80/#88 Oostertoegang under the Centraal tracks', at: [4.904, 52.3775], r: 80 },
  { id: 'henk-sneevlietweg', label: '#64 Henk Sneevlietweg over the Naaldwijkstraat footways', at: [4.84217, 52.34591], r: 50 },
  { id: 'kattenburgerstraat-rail', label: '#67 Kattenburgerstraat under the railway', at: [4.92144, 52.37578], r: 50 },
  { id: 'vondelbrug', label: '#72 the Vondelbrug (Vondelpark under the Van Baerlestraat)', at: [4.87682, 52.36059], r: 50 },
  { id: 'johan-van-hasseltweg', label: '#76 Johan van Hasseltweg over the Nieuwe Leeuwarderweg', at: [4.91976, 52.3893], r: 70 },
  { id: 'westerpark-rail-viaduct', label: '#83 the Westerpark cycleway and bus lane under the rail viaduct (Spaarndammerstraat)', at: [4.88164, 52.38657], r: 60 },
  { id: 'sloterdijkerweg-rail', label: '#92 Sloterdijkerweg under the railway (feedback spaarndammerbuurt-rail-bridge)', at: [4.8503, 52.38895], r: 60 },
  { id: 'ringweg-zuid-amstel', label: '#96 the Ringweg-Zuid over the Amstel dykes', at: [4.899, 52.3331], r: 120 },
];

export const AREAS: Record<string, Area> = {
  viaducts: { id: 'viaducts', description: "The viaduct census's dry decks inside the ride ring, in census order (lane 0-B2, 2026-12-17).", places: VIADUCT_PLACES },
  named: { id: 'named', description: "The plan's eight named places (user shots 2026-11-10).", places: NAMED_PLACES },
  'ring-rail': {
    id: 'ring-rail',
    description: 'The ring railway Sloterdijk – Lelylaan – Zuid – RAI (and the metro 50/51 beside it).',
    corridors: [{ line: [[4.8378, 52.3890], [4.8352, 52.3780], [4.8340, 52.3650], [4.8343, 52.3570], [4.8360, 52.3480], [4.8400, 52.3425], [4.8480, 52.3395], [4.8600, 52.3385], [4.8722, 52.3389], [4.8800, 52.3380], [4.8895, 52.3376], [4.8990, 52.3384]], halfM: 110 }],
  },
  a10: {
    id: 'a10',
    description: 'The A10 ring (Ringweg-Noord, -Oost, -Zuid, -West).',
    corridors: [{ line: [[4.8435, 52.3925], [4.8390, 52.3800], [4.8380, 52.3650], [4.8370, 52.3520], [4.8420, 52.3415], [4.8600, 52.3378], [4.8800, 52.3366], [4.9000, 52.3355], [4.9180, 52.3400], [4.9400, 52.3470], [4.9500, 52.3560], [4.9560, 52.3700], [4.9520, 52.3850], [4.9400, 52.3980], [4.9150, 52.4050], [4.8900, 52.4050], [4.8650, 52.4010], [4.8500, 52.3970], [4.8435, 52.3925]], halfM: 120 }],
  },
  tunnels: {
    id: 'tunnels',
    description: 'The IJ and Coen tunnel approaches (and the Piet Hein tunnel).',
    places: [
      { id: 'ijtunnel-south', label: 'IJtunnel south approach', at: [4.9110, 52.3720], r: 450 },
      { id: 'ijtunnel-north', label: 'IJtunnel north approach', at: [4.9230, 52.3880], r: 500 },
      { id: 'coentunnel-south', label: 'Coentunnel south approach', at: [4.8430, 52.3960], r: 500 },
      { id: 'piet-heintunnel-west', label: 'Piet Heintunnel west approach', at: [4.9350, 52.3725], r: 350 },
    ],
  },
};

const KX = 111320 * Math.cos((52.37 * Math.PI) / 180), KY = 110540;
/** The area as query boxes of at most `sizeM` (w, s, e, n), each with the test for "inside the area". */
export function areaBoxes(a: Area, sizeM = 700): { boxes: [number, number, number, number][]; inside: (p: LngLat) => boolean } {
  const boxes: [number, number, number, number][] = [];
  const seen = new Set<string>();
  const add = (lng: number, lat: number, r: number) => {
    // Snap to a grid so overlapping corridor boxes reuse cache entries.
    const gx = sizeM / KX, gy = sizeM / KY;
    for (let i = Math.floor((lng - r / KX) / gx); i <= Math.floor((lng + r / KX) / gx); i++) for (let j = Math.floor((lat - r / KY) / gy); j <= Math.floor((lat + r / KY) / gy); j++) {
      const k = `${i}_${j}`;
      if (seen.has(k)) continue;
      seen.add(k);
      boxes.push([i * gx, j * gy, (i + 1) * gx, (j + 1) * gy]);
    }
  };
  for (const p of a.places ?? []) add(p.at[0], p.at[1], p.r);
  for (const c of a.corridors ?? []) for (let i = 0; i + 1 < c.line.length; i++) {
    const [p, q] = [c.line[i], c.line[i + 1]], L = Math.hypot((q[0] - p[0]) * KX, (q[1] - p[1]) * KY);
    for (let t = 0; t <= L; t += 100) add(p[0] + ((q[0] - p[0]) * t) / L, p[1] + ((q[1] - p[1]) * t) / L, c.halfM);
  }
  const inside = (p: LngLat) => (a.places ?? []).some(q => Math.hypot((p[0] - q.at[0]) * KX, (p[1] - q.at[1]) * KY) <= q.r) || (a.corridors ?? []).some(c => c.line.some((q, i) => {
    if (i + 1 >= c.line.length) return false;
    const r = c.line[i + 1], ax = q[0] * KX, ay = q[1] * KY, bx = r[0] * KX, by = r[1] * KY, px = p[0] * KX, py = p[1] * KY;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + dx * t - px, ay + dy * t - py) <= c.halfM;
  }));
  return { boxes, inside };
}
