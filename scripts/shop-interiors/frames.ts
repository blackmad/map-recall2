// Shop-interior regression frames (lane shop-interiors-20261211): David's 12-11 ride notes as named poses, the
// panorama cut to the game's first-person pose beside the game today and with the lane's flags.
//
//   npx tsx scripts/shop-interiors/frames.ts prep        # pick panoramas, cut the photo at the game pose, write the job
//   PW_PORT=4494 BUNDLES_DIR=<bundles> SHOP_FRAMES_JOB=<OUT>/job.json \
//     bash /tmp/canal-pw.sh npx playwright test tests/e2e/shop-interiors-frames.spec.ts --project=desktop --workers=1
//   npx tsx scripts/shop-interiors/frames.ts sheet       # photo | today | with, one row per pose
//   npx tsx scripts/shop-interiors/frames.ts prep-notes  # NOTE_POSES (David's ride poses, no panorama) as the job
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { captureYear, listPanoramas, orderRecencyFirst, pickRecencyFirst } from '../panoramas/pick.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { fpsFor, frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { FPS_FOV_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

export const OUT = process.env.SHOP_FRAMES_OUT ?? '/Users/blackmad/Code/map-recall2-worktrees/_pruned-sheets/shop-interiors-20261211/frames';
const W = 1440, H = 900;
/** Variant name -> extra query (after ?engine=own&cam=fps). */
const VARIANTS: Record<string, string> = JSON.parse(process.env.SHOP_FRAMES_VARIANTS ?? '{"today":"","with":"&shopRooms2=1&shopKinds2=1&queerFlags=1"}');

/** The ride notes (feedback id) as named regression poses: target = the shop's OSM point. */
export const SHOP_POSES: { key: string; label: string; target: [number, number]; lookDownDeg?: number; pano?: string; minM?: number; maxM?: number }[] = [
  { key: 'ah-c80559c2', label: 'c80559c2 Albert Heijn, Bilderdijkstraat (sad supermarket room)', target: [4.87073, 52.37037] },
  { key: 'washomatic-27636aa8', label: '27636aa8 Wash-o-Matic, De Clercqstraat (launderette)', target: [4.873615, 52.371552] },
  { key: 'coolblue-8318be3f', label: '8318be3f Coolblue, Bilderdijkstraat 91 (appliances, not phones)', target: [4.871001, 52.369348] },
  { key: 'pamela-2011111c', label: '2011111c / 14c72c27 Pamela, Jacob van Lennepstraat 86 (queer bar, flag)', target: [4.871893, 52.36597] },
  { key: 'walst-34fc9d56', label: '34fc9d56 Electro Walst, Jan Pieter Heijestraat 152 (lamp shop)', target: [4.864541, 52.361644] },
  { key: 'trakteren-c544841b', label: 'c544841b Trakteren, Jan Pieter Heijestraat 119A (coffee bar)', target: [4.864234, 52.362638] },
  { key: 'makelaar-bert-ee4d4a77', label: 'ee4d4a77 Makelaar Bert, Jan Pieter Heijestraat (office)', target: [4.86343, 52.363341] },
];

/** Re-shoots at closer poses (coordinator 12-11: AH and the makelaar were seen from too far): 3-9 m from the shop. */
export const CLOSER_POSES: typeof SHOP_POSES = [
  { key: 'ah-close-c80559c2', label: 'c80559c2 Albert Heijn, Bilderdijkstraat (closer)', target: [4.87073, 52.37037], minM: 2, maxM: 13, lookDownDeg: 6 },
  { key: 'makelaar-close-ee4d4a77', label: 'ee4d4a77 Makelaar Bert, Jan Pieter Heijestraat (closer)', target: [4.86343, 52.363341], minM: 3, maxM: 9, lookDownDeg: 6 },
];
/** Busy shop streets for the interiors' city-wide cost (rooms on against off): a pose on the street at its middle. */
export const PERF_POSES: typeof SHOP_POSES = [
  { key: 'perf-kalverstraat', label: 'Kalverstraat (mid)', target: [4.89187, 52.36985], minM: 2, maxM: 20 },
  { key: 'perf-leidsestraat', label: 'Leidsestraat (mid)', target: [4.88645, 52.36455], minM: 2, maxM: 20 },
  { key: 'perf-ferdinand-bolstraat', label: 'Ferdinand Bolstraat (mid)', target: [4.89205, 52.35545], minM: 2, maxM: 20 },
];
/** Notes routed 2026-12-11 late: HEMA Jan Pieter Heijestraat ("hema interior is bad") and Hong Kong, Kinkerstraat ("asian supermarket interior please"). */
export const LATE_POSES: typeof SHOP_POSES = [
  { key: 'hema-816c73b2', label: '816c73b2 HEMA, Jan Pieter Heijestraat (interior)', target: [4.862965, 52.364772] },
  { key: 'hongkong-171d2e91', label: '171d2e91 Hong Kong, Kinkerstraat (Asian supermarket)', target: [4.863719, 52.365174] },
];
/** Long stores on a block (shopCellRooms.ts): the template front and the store's cells beyond it. */
export const BLOCK_POSES: typeof SHOP_POSES = [
  { key: 'ah-block-168275', label: 'Albert Heijn, 45 m block front (pand 0363100012168275)', target: [4.891796, 52.359713] },
  { key: 'action-block-239578', label: 'Action, 33 m block front (pand 0363100012239578)', target: [4.930695, 52.357149] },
];
/** Feedback cause 1 (frontGround.ts: a store owns its ground storey), named regressions: David's Fysio Beter shot, the
 *  bookshop corner and the six 12-11 notes; plus the two fronts a shown model replaces (cityExtras 'signature' hides the
 *  pand: c7d09365 Giant under the bespoke GLB overtoom-197, 3f545a9d Kinkerstraat 224-242 under the block face
 *  chunk-face-kinker-206-242), which no mesher flag reaches. */
export const GROUND_POSES: typeof SHOP_POSES = [
  { key: 'fysio-155872', label: 'Fysio Beter, Overtoom (doorcase before the glass, window heads behind it)', target: [4.869668, 52.361415] },
  { key: 'boycott-131214', label: 'Boycott Books, Baarsjesweg (corner, cut cells)', target: [4.860141, 52.365318] },
  { key: 'kinker-08b9ff6b', label: '08b9ff6b Kinkerstraat, Room (building under the store)', target: [4.87112, 52.367041] },
  { key: 'kinker-0f9921f7', label: '0f9921f7 Kinkerstraat, Vitaminstore (only half the store)', target: [4.871812, 52.367005] },
  { key: 'giant-c7d09365', label: 'c7d09365 Giant, Overtoom 197 (model overtoom-197 hides the front)', target: [4.870181, 52.361258] },
  { key: 'kinker-3f545a9d', label: '3f545a9d Kinkerstraat 224-242 (block face hides the fronts: blank boards)', target: [4.865778, 52.365661] },
];
/** `?modelFronts=1` (modelFronts.ts): template shops under bespoke models, the board at the model's ground-storey top. */
export const MODEL_POSES: typeof SHOP_POSES = [
  { key: 'giant-c7d09365', label: 'c7d09365 Giant, Overtoom 197 (overtoom-197)', target: [4.870181, 52.361258], minM: 4, maxM: 16 },
  { key: 'duchess-175847', label: 'Duchess, Spuistraat 172 (spuistraat-172)', target: [4.889353, 52.372811], minM: 4, maxM: 16 },
  { key: 'hilfiger-168349', label: 'Tommy Hilfiger, Rokin 102 (rokin-102-leesmuseum)', target: [4.891825, 52.369373], minM: 4, maxM: 16 },
  { key: 'anderekoek-176351', label: 'Andere Koek, Raadhuisstraat arcade (raadhuisstraat-galerij)', target: [4.88639, 52.373398], minM: 4, maxM: 16 },
];
/** Note 838bed6c: a front filling its short corner run wraps the corner (filledAsIs; extras-census --ground cornerWraps). */
export const CORNER_POSES: typeof SHOP_POSES = [
  { key: 'koffie-838bed6c', label: '838bed6c Koffie Salon, Eerste Helmersstraat (pand 0363100012162951)', target: [4.874649, 52.363255], minM: 5, maxM: 18 },
  { key: 'corner-12170058', label: 'Jordaan corner shop (pand 0363100012170058)', target: [4.881209, 52.368647], minM: 5, maxM: 18 },
  { key: 'corner-12169961', label: 'Jordaan corner shop (pand 0363100012169961)', target: [4.880974, 52.372281], minM: 5, maxM: 18 },
];
/** Lane shopfront-feedback-20261212, named regressions: the Hudsonhof return of evertsen-91-135 (pand 0363100012085815)
 *  that the block face's kit retail drew as Dirk glass (kitRetail.ts SIDE_EVIDENCE), and note ccd27292 "why flat?",
 *  Club 204 on Overtoom (pand 0363100012153778), whose cut painted cells stayed flat shelves (shopCellRooms.ts cellCutPanes). */
export const FEEDBACK_POSES: typeof SHOP_POSES = [
  { key: 'hudsonhof-085815', label: 'Hudsonhof return, evertsen-91-135 (pand 0363100012085815): residential, no Dirk', target: [4.852278, 52.370011], minM: 8, maxM: 30, lookDownDeg: 6 },
  { key: 'club204-ccd27292', label: 'ccd27292 Club 204, Overtoom (cut painted cells)', target: [4.860215, 52.359165], minM: 6, maxM: 18, lookDownDeg: 6 },
  // Lane shop-glass-20261212 (feedback cluster A, round-48 regressions; shopCellRooms.ts): the subject of each note. The
  // exact ride poses are NOTE_POSES below (`frames.ts prep-notes`).
  { key: 'salsa-d4e8e0ab', label: 'd4e8e0ab Salsa Shop, Amstelstraat (room with no glass)', target: [4.89990, 52.36588], minM: 4, maxM: 16, lookDownDeg: 6 },
  { key: 'amstelstraat-de1c32da', label: 'de1c32da / 60832119 Amstelstraat (no glass; half window)', target: [4.89947, 52.36592], minM: 4, maxM: 16, lookDownDeg: 6 },
  { key: 'paardenstraat-bdf1d78b', label: 'bdf1d78b Paardenstraat, Amsterdamsche Bank (black cells)', target: [4.89800, 52.36650], minM: 4, maxM: 20, lookDownDeg: 6 },
  { key: 'regulier-969841cf', label: '969841cf Reguliersbreestraat corner (black curved ground floor)', target: [4.89535, 52.36628], minM: 6, maxM: 25, lookDownDeg: 6 },
  { key: 'rokin-e38c6002', label: 'e38c6002 Rokin, Tours Tickets / Capisoft (blurry interior)', target: [4.89220, 52.37120], minM: 4, maxM: 18, lookDownDeg: 6 },
  { key: 'dam-2a6c7f00', label: '2a6c7f00 Dam, curved shop room (camera inside)', target: [4.89290, 52.37370], minM: 3, maxM: 15, lookDownDeg: 6 },
  { key: 'damstraat-8396709d', label: '8396709d Damstraat (black block of shop windows)', target: [4.89540, 52.37225], minM: 4, maxM: 20, lookDownDeg: 6 },
  { key: 'renes-028002dc', label: "028002dc Rene's Croissants (internal partition)", target: [4.89455, 52.37195], minM: 3, maxM: 15, lookDownDeg: 6 },
  { key: 'hugo-cdcf78a1', label: 'cdcf78a1 2e Hugo de Grootstraat (half window)', target: [4.87360, 52.37478], minM: 4, maxM: 16, lookDownDeg: 6 },
  { key: 'houthavens-aab904f3', label: 'aab904f3 Barentszstraat, Houthavens (black windows at distance)', target: [4.87847, 52.39166], minM: 6, maxM: 30, lookDownDeg: 4 },
  // Lane chain-fronts-specs-20261212 (chainFrontOnce.ts, storefrontSpecFit.ts, hotelFront.ts): David's 12-12 notes.
  { key: 'ah-westermarkt-4bbb6778', label: '4bbb6778 AH Westermarkt: blocky AH and white logo panel over the real logo (old chain fascia)', target: [4.883929, 52.373908], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'ah-fhs-4d040a66', label: '4d040a66 AH Frederik Hendrikstraat: white bars round the logo (old chain logo panel)', target: [4.873603, 52.375525], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'salvo-093d1931', label: '093d1931 / eccff7f9 Salvo Italian under the De Aardige Pers spec, 2e Hugo de Grootstraat 9', target: [4.874401, 52.374182], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'el-torado-5b5469d3', label: '5b5469d3 El Torado spec over the first-floor windows, Reguliersbreestraat', target: [4.894716, 52.366691], minM: 6, maxM: 20, lookDownDeg: 4 },
  { key: 'kemang-097185b4', label: '097185b4 KEMANG: minimarket template (OSM shop=convenience), not a spec', target: [4.87337, 52.374677], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'el-fath-2f926fff', label: '2f926fff EL FATH: minimarket template (OSM shop=convenience), really a butcher/greengrocer', target: [4.873106, 52.375622], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'hema-1fcd668d', label: '1fcd668d HEMA unit beside the AH row, Haarlemmerplein 10 (chain units)', target: [4.884634, 52.384728], minM: 6, maxM: 25, lookDownDeg: 6 },
  { key: 'balraj-68427cca', label: '68427cca Balraj spec and the OMA S FRIET frites unit, Haarlemmerdijk', target: [4.888496, 52.382024], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'sweets-fb253929', label: 'fb253929 SWEETS bridge-keeper house drawn as a glazed hotel shopfront, Nassauplein', target: [4.881911, 52.385101], minM: 8, maxM: 25, lookDownDeg: 4 },
  { key: 'stach-82f80a53', label: '82f80a53 STACH corner, Haarlemmerstraat (corner pier, not changed by this lane)', target: [4.889647, 52.381383], minM: 6, maxM: 20, lookDownDeg: 6 },
  { key: 'tea-stories-df2059f4', label: 'df2059f4 Tea Stories corner, Haarlemmerdijk (dark chamfer, not changed by this lane)', target: [4.886135, 52.383332], minM: 6, maxM: 20, lookDownDeg: 6 },

];

/**
 * Lane shop-glass-20261212: David's ride poses for the notes above, as he stood. The note's `context.mapCenter` is the
 * camera's look-ahead point, `camera - player` game px (3 per m, y south) ahead of the rider: the rider is mapCenter less
 * that; the heading is player.angle + 90 deg. His frames are first person. `frames.ts prep-notes` writes a job of these with
 * no panorama, for in-game before | after frames.
 */
export const NOTE_POSES: Array<{ key: string; label: string; lngLat: [number, number]; headingDeg: number }> = [
  { key: 'd4e8e0ab', label: 'd4e8e0ab Salsa Shop, Amstelstraat: "looks bad" (room, no glass)', lngLat: [4.89979, 52.366177], headingDeg: 160.0 },
  { key: 'de1c32da', label: 'de1c32da / 60832119 Amstelstraat: "why no glass?" / "weird half window"', lngLat: [4.899454, 52.366215], headingDeg: 184.2 },
  { key: 'bdf1d78b', label: 'bdf1d78b Paardenstraat: "why black?"', lngLat: [4.898158, 52.366225], headingDeg: 340.7 },
  { key: '969841cf', label: '969841cf Reguliersbreestraat: "awful black/blank corner"', lngLat: [4.895862, 52.36624], headingDeg: 271.5 },
  { key: 'e38c6002', label: 'e38c6002 Rokin: "blurry interior"', lngLat: [4.892775, 52.371404], headingDeg: 251.5 },
  { key: '2a6c7f00', label: '2a6c7f00 Dam: "weird when I\'m close"', lngLat: [4.892696, 52.37343], headingDeg: 21.9 },
  { key: '8396709d', label: '8396709d Damstraat: "poking out the edges, totally black"', lngLat: [4.894915, 52.372151], headingDeg: 72.6 },
  { key: '028002dc', label: '028002dc Rene\'s Croissants: "internal partition"', lngLat: [4.894759, 52.372222], headingDeg: 204.9 },
  { key: 'cdcf78a1', label: 'cdcf78a1 2e Hugo de Grootstraat: "half window"', lngLat: [4.873123, 52.374721], headingDeg: 81.5 },
  { key: 'aab904f3', label: 'aab904f3 Barentszstraat, Houthavens: "black at this draw distance"', lngLat: [4.878784, 52.391612], headingDeg: 276.8 },
];

/** `prep-notes`: a job of NOTE_POSES (no panorama) at 1440 x 900 dpr 2, for the spec's variants. */
function prepNotes(): void {
  mkdirSync(OUT, { recursive: true });
  const poses = NOTE_POSES.map(n => {
    const rd = lngLatToRd(n.lngLat[0], n.lngLat[1]);
    const pose: FramePose = { rd: { x: rd[0], y: rd[1] }, lngLat: n.lngLat, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: n.headingDeg, lookDownDeg: 6, vfovDeg: FPS_FOV_DEG, width: W, height: H, clipped: [] };
    return { key: n.key, label: n.label, lngLat: n.lngLat, headingDeg: n.headingDeg, fps: fpsFor(pose), pano: 'none', panoTime: '----------', distanceM: 0 };
  });
  writeFileSync(`${OUT}/job.json`, JSON.stringify({ out: OUT, width: W, height: H, dpr: 2, poses, variants: VARIANTS }, null, 1));
  console.log(`wrote ${OUT}/job.json (${poses.length} poses)`);
}
const POSE_SET = (({ feedback: FEEDBACK_POSES, notes: SHOP_POSES, closer: CLOSER_POSES, perf: PERF_POSES, late: LATE_POSES, block: BLOCK_POSES, ground: GROUND_POSES, model: MODEL_POSES, corner: CORNER_POSES } as Record<string, typeof SHOP_POSES>)[process.env.SHOP_FRAMES_SET ?? 'notes'] ?? SHOP_POSES).filter(p => !process.env.SHOP_FRAMES_KEYS || process.env.SHOP_FRAMES_KEYS.split(',').includes(p.key));

type Pano = { pano_id: string; timestamp: string; geometry: { coordinates: [number, number, number] }; tags?: string[]; _links: any };
const M = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** Street panoramas 6-25 m from the shop, daytime (shops lit and open), recency first, nearest to 10 m. */
async function pickPanos(t: (typeof SHOP_POSES)[number]): Promise<{ rec: Pano; d: number; heading: number }[]> {
  const [lng, lat] = t.target;
  const listed = await listPanoramas({ near: [lng, lat], radius: t.maxM ?? 25, pageSize: 200 }, 1);
  const all: { rec: Pano; d: number; heading: number }[] = [];
  for (const p of listed as Pano[]) {
    if ((p.tags ?? []).includes('surface-water')) continue;
    const [plng, plat] = p.geometry.coordinates, dx = (lng - plng) * M(lat), dy = (lat - plat) * 110_540, d = Math.hypot(dx, dy);
    if (d < (t.minM ?? 6) || d > (t.maxM ?? 25)) continue;
    all.push({ rec: p, d, heading: (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360 });
  }
  if (t.pano) return all.filter(a => a.rec.pano_id === t.pano);
  const score = (p: Pano) => {
    const h = +p.timestamp.slice(11, 13);
    return (h >= 8 && h <= 17 ? 4 : 0);
  };
  const near12 = (a: { d: number }, b: { d: number }) => Math.abs(a.d - 10) - Math.abs(b.d - 10);
  const r = pickRecencyFirst(all, { year: a => captureYear(a.rec), usable: a => score(a.rec) >= 4 || 'night capture', quality: near12 });
  const rest = orderRecencyFirst(r.rejected.map(x => x.item), { year: a => captureYear(a.rec), prefer: a => -score(a.rec), preferWindowYears: Infinity, preferMaxYearsOlder: Infinity, quality: near12 });
  return [...r.ordered, ...rest];
}

async function prep(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const poses: unknown[] = [];
  for (const t of POSE_SET) {
    let pick: Awaited<ReturnType<typeof pickPanos>>[number] | null = null, img = null;
    const badMissions = new Set<string>(), mission = (id: string) => id.replace(/_pano_.*$/, '');
    for (const cand of (await pickPanos(t)).slice(0, 30)) {
      if (badMissions.has(mission(cand.rec.pano_id))) continue;
      img = await loadEquirect(cand.rec, 'full'); if (img) { pick = cand; break; }
      badMissions.add(mission(cand.rec.pano_id)); console.log(`${t.key}: ${cand.rec.pano_id} image unavailable, skipping its mission`);
    }
    if (!pick || !img) { console.log(`${t.key}: no panorama`); continue; }
    const [plng, plat] = pick.rec.geometry.coordinates;
    const rd = lngLatToRd(plng, plat);
    const pose: FramePose = { rd: { x: rd[0], y: rd[1] }, lngLat: [plng, plat], eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: pick.heading, lookDownDeg: t.lookDownDeg ?? 10, vfovDeg: FPS_FOV_DEG, width: W, height: H, clipped: [] };
    const cut = cutPerspective(img, frameFor(pose), gridConvergenceDeg(pose.lngLat));
    await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).png().toFile(`${OUT}/${t.key}-photo.png`);
    poses.push({ key: t.key, label: t.label, lngLat: pose.lngLat, headingDeg: pose.headingDeg, fps: fpsFor(pose), pano: pick.rec.pano_id, panoTime: pick.rec.timestamp, distanceM: +pick.d.toFixed(1) });
    console.log(`${t.key}: pano ${pick.rec.pano_id} ${pick.rec.timestamp.slice(0, 10)} at ${pick.d.toFixed(1)} m, heading ${pick.heading.toFixed(0)}`);
  }
  writeFileSync(`${OUT}/job.json`, JSON.stringify({ out: OUT, width: W, height: H, dpr: 2, poses, variants: VARIANTS }, null, 1));
}

async function label(file: string, text: string, w: number, h: number): Promise<Buffer> {
  const svg = Buffer.from(`<svg width="${w}" height="30"><rect width="${w}" height="30" fill="black" opacity="0.72"/><text x="10" y="21" font-size="15" font-family="Helvetica" fill="white">${text.replace(/&/g, '&amp;')}</text></svg>`);
  return sharp(file).resize(w, h).composite([{ input: svg, top: 0, left: 0 }]).jpeg({ quality: 86 }).toBuffer();
}

async function sheet(): Promise<void> {
  const job = JSON.parse(readFileSync(`${OUT}/job.json`, 'utf8'));
  const pw = 720, ph = 450, gap = 6, rows: Buffer[] = [];
  for (const p of job.poses) {
    // A note pose (prep-notes) has no panorama: its row is the variants alone.
    const photo = existsSync(`${OUT}/${p.key}-photo.png`) ? [`${OUT}/${p.key}-photo.png`] : [];
    const names = Object.keys(job.variants), files = [...photo, ...names.map(n => `${OUT}/${p.key}-${n}.png`)];
    if (!files.every(existsSync)) { console.log(`${p.key}: missing frames`); continue; }
    const caps = [...(photo.length ? [`panorama ${p.pano} ${p.panoTime.slice(0, 10)} (CC BY 4.0) | ${p.label}`] : []), ...names.map((n, i) => `${!photo.length && !i ? `${p.label} | ` : ''}${n}: ?engine=own&cam=fps${job.variants[n]}`)];
    const panels = await Promise.all(files.map((f, i) => label(f, caps[i], pw, ph)));
    const row = await sharp({ create: { width: pw * files.length + gap * (files.length - 1), height: ph, channels: 3, background: '#111' } }).composite(panels.map((input, i) => ({ input, left: i * (pw + gap), top: 0 }))).jpeg({ quality: 86 }).toBuffer();
    writeFileSync(`${OUT}/row-${p.key}.jpg`, row);
    rows.push(row);
  }
  const total = rows.length * ph + (rows.length - 1) * gap, cols = (job.poses.some((p: { key: string }) => existsSync(`${OUT}/${p.key}-photo.png`)) ? 1 : 0) + Object.keys(job.variants).length;
  await sharp({ create: { width: pw * cols + gap * (cols - 1), height: total, channels: 3, background: '#111' } }).composite(rows.map((input, i) => ({ input, left: 0, top: i * (ph + gap) }))).jpeg({ quality: 84 }).toFile(`${OUT}/sheet.jpg`);
  console.log(`wrote ${OUT}/sheet.jpg (${rows.length} rows)`);
}

const cmd = process.argv[2];
if (cmd === 'prep') await prep(); else if (cmd === 'prep-notes') prepNotes(); else if (cmd === 'sheet') await sheet(); else console.log('usage: frames.ts prep | prep-notes | sheet');
