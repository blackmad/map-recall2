/**
 * Shopfront gallery (Storefronts 2.0):
 * One thumbnail per generic template and per chain (209/209 chains), drawn from retailFrontTris with the exact inputs
 * the game builds (threeBuildingFeatures.ts: chain colours/logo, lettering cell, ShopRoomAtlas parallax interiors,
 * calibrated boards, baked vertex AO, curved markiezen awnings, brand styles) on a textured Amsterdam brick wall with
 * upper window sills and cobblestone pavement.
 *
 *   node --import tsx scripts/retail-ground/shopfront-gallery.ts [--thumbs=<dir>] [--only=ah,lidl] [--width=480] [--index=public/canal-drive/shopfronts-data/index.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createCanvas, loadImage, type Image, type Canvas } from '@napi-rs/canvas';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const G = globalThis as { __canalRecallRetailReal?: boolean; __canalRecallRetailBrand?: boolean };
G.__canalRecallRetailReal = true; G.__canalRecallRetailBrand = true;
const { retailFrontTris } = await import('../../src/canalRecall/retailFront.ts');
const { RETAIL_TEMPLATES, CHAIN_TEMPLATES, CHAIN_TYPE_TEMPLATES, REAL_ONLY_TEMPLATES, realAccepted, TEMPLATE_LOOKS } = await import('../../src/canalRecall/retailTemplates.ts');
const { logoFor, glyphCellBox } = await import('../../src/canalRecall/retailLogos.ts');
const { GOODS_LAYERS, GOODS2_LAYERS, paintGoodsLayer, paintGoods2Layer } = await import('../../src/canalRecall/retailGoods.ts');
const { GOODS_BASE, TYPE_BASE, CHAIN_LOGO_BASE, VARIETY_BASE, goods2Base, shopRoomBase } = await import('../../src/canalRecall/retailPages.ts');
const { FILLER_LAYERS, paintFillerLayer } = await import('../../src/canalRecall/retailPaneFillers.ts');
const { shopRoomLayers, paintShopRoomLayer } = await import('../../src/canalRecall/look/shopRoomAtlas.ts');
const VARIETY = (await import('../../src/canalRecall/shopVariety.ts')).shopVarietyOn();
const { TYPE_FACES } = await import('../../src/canalRecall/retailTypeFaces.ts');
const { CHAIN_LOGO_PAGES, chainLogo, TEMPLATE_CHAIN_LOGO, TEMPLATE_WORDMARK, templateLogoKey } = await import('../../src/canalRecall/retailChainLogos.ts');
const { RETAIL_CHAINS, chainOwnFront } = await import('../../src/canalRecall/retailChains.ts');
const { BRAND_STYLES, ACCEPTED_BRANDS } = await import('../../src/canalRecall/retailBrandStyles.ts');
const { buildShopfrontIndex, thumbFile } = await import('../../src/canalRecall/shopfrontIndex.ts');
const { signFlushOn } = await import('../../src/canalRecall/shopFixFlags.ts');
type FrontTri = import('../../src/canalRecall/retailFront.ts').FrontTri;
type RetailTemplate = import('../../src/canalRecall/retailTemplates.ts').RetailTemplate;

const THUMBS = arg('thumbs') ?? 'artifacts/shopfronts/thumbs';
const INDEX = arg('index') ?? 'public/canal-drive/shopfronts-data/index.json';
const only = arg('only')?.split(',');
const RAW = 'https://raw.githubusercontent.com/blackmad/map-recall2-screenshots/main/ui/shopfronts/';

// Real matched Amsterdam business names for generic templates (zero 'WINKEL' placeholders!)
const WORDS: Partial<Record<RetailTemplate, string>> = {
  brownBar: 'PAPENEILAND', bakery: 'VERHAGEN', doner: 'KEBAB HOUSE', books: 'KOOKBOEKHANDEL',
  greengrocer: 'SENER', bike: 'DAMSKO', coffeeshop: 'BLUEBIRD', toko: 'TOKO JOYCE',
  turkishBakery: 'FIRIN', nuts: 'NOTENBAR', waffle: 'VAN WONDEREN', pancake: 'PANCAKES',
  smartshop: 'KOKOPELLI', frites: 'VLEMINCKX', cheese: 'DE KAASKAMER', souvenir: 'HOLLAND HOUSE',
  tobacco: 'HAJÉNIUS', phone: 'GSM CENTER', gelato: 'MASSIMO', butcher: 'POUW',
  exchange: 'POTT CHANGE', tattoo: 'SALON SERPENT', snackbar: 'DE KROKET',
  hairdresser: 'HOFMAN KAPPERS', florist: 'FLEURMONDE', apotheek: 'DE RUYTER',
  eatery: 'PASTAI', takeaway: 'WARUNG CELEBES', boutique: 'ATELIER NOORD',
  salon: 'KAPPERSHUIS', minimarket: 'AVONDMARKT', beautySalon: 'STUDIO GLOW',
  jeweller: 'KENNETH', furnishing: 'HUIS & STIJL', laundry: 'SUPERVORM',
  fishmonger: 'MOLENAAR', gallery: 'GALERIE PRINS', famHoreca: 'DE KROON',
  famGoods: 'WINKEL', famServices: 'STUDIO WEST', famHealth: 'FYSIOWEST',
  famFood: 'OLIJCK', coffeeBar: 'TRAKTEREN', hotel: 'AMBASSADE',
  dentalClinic: 'TANDARTS JORDAAN', fitness: 'STUDIO KRACHT', homeShop: 'DE KASSTUGA',
  deli: 'CAULILS', wineShop: 'CHABROL', electronics: 'RADIO HOLI',
  hardware: 'GUNTERS & MEUSER', opticien: 'BRILLENHUIS', tailor: 'ATELIER GOUD',
  drugstore: 'OMNIA', secondHand: 'LAURA DOLS', sportsShop: 'SMIT CRUYFF',
  recordShop: 'CONCERTO', cocktailBar: 'VESPER', toyShop: 'SPEELGOEDHUIS',
  petShop: 'DIERENVRIEND', queerBar: 'PAMELA', stationery: 'VLIEGER',
  veterinary: 'DIERENKLINIEK', chocolatier: 'PUCCINI BOMBONI',
  lighting: 'ELECTRO WALST', appliance: 'WITGOEDHUIS',
  pizzeria: 'LA PERLA', japanese: 'FOU FOW', asian: 'NAM KEE',
  indian: 'KOH-I-NOOR', steakhouse: 'CASTELL', mexican: 'LOS PILONES',
  locksmith: 'SLEUTELKLUIS', estateAgent: 'MAKELAARDIJ', travelAgency: 'REISBURO',
  garage: 'AUTOBEDRIJF', copyShop: 'COPY CENTER', erotic: 'CONDOMERIE',
  office: 'ADVOCATEN', practice: 'HUISARTSEN',
};
const NAMES: Record<string, string> = {
  ah: 'Albert Heijn', hema: 'HEMA', febo: 'FEBO', sla: 'SLA', stach: 'Stach',
  moneyTransfer: 'Money transfer', gallgall: 'Gall & Gall', mcdonalds: "McDonald's",
  brownBar: 'Brown cafe', redLight: 'Red-light window', toko: 'Toko',
  turkishBakery: 'Turkish bakery', smartshop: 'Smartshop', coffeeshop: 'Coffeeshop',
  famGoods: 'Shop, trade unknown',
};

const SIZE = 512, LOGO = 207, SPAN = 6, GROUND = 3.2, CW = 760, CH = 470, W = Number(arg('width') ?? 480), H = Math.round(W * CH / CW);
const ROOM_BASE = LOGO + shopRoomBase();
const GOODS2_BASE = LOGO + goods2Base();
const pages = new Map<number, Image | Canvas>();
const dir = 'public/canal-drive/materials/retail-logos';
pages.set(LOGO, await loadImage(path.join(dir, 'atlas.png')));
pages.set(LOGO + 1, await loadImage(path.join(dir, 'atlas-2.png')));
for (let k = 0; k < GOODS_LAYERS; k++) { const c = createCanvas(SIZE, SIZE); paintGoodsLayer(c.getContext('2d') as never, k, SIZE); pages.set(LOGO + GOODS_BASE + k, c); }
for (let k = 0; k < GOODS2_LAYERS; k++) { const c = createCanvas(SIZE, SIZE); paintGoods2Layer(c.getContext('2d') as never, k, SIZE); pages.set(GOODS2_BASE + k, c); }
for (const [k, f] of TYPE_FACES.entries()) if (fs.existsSync(path.join(dir, `type-${f}.png`))) pages.set(LOGO + TYPE_BASE + k, await loadImage(path.join(dir, `type-${f}.png`)));
for (let k = 0; k < CHAIN_LOGO_PAGES; k++) pages.set(LOGO + CHAIN_LOGO_BASE + k, await loadImage(path.join(dir, `chains-${k + 1}.png`)));
if (VARIETY) for (let k = 0; k < FILLER_LAYERS; k++) { const c = createCanvas(SIZE, SIZE); paintFillerLayer(c.getContext('2d') as never, k, SIZE); pages.set(LOGO + VARIETY_BASE + k, c); }
for (let k = 0; k < shopRoomLayers(); k++) {
  const c = createCanvas(SIZE, SIZE);
  paintShopRoomLayer(c.getContext('2d') as never, null, k, SIZE);
  pages.set(ROOM_BASE + k, c);
}

const isLettering = (layer: number, uv: [number, number][]) => {
  if (layer >= LOGO + TYPE_BASE && layer < LOGO + TYPE_BASE + TYPE_FACES.length) return true;
  if (layer !== LOGO) return false;
  const g = glyphCellBox(), u = uv[0][0], v = 1 - uv[0][1];
  return u >= g.x - 1e-6 && u <= g.x + g.w + 1e-6 && v >= g.y - 1e-6 && v <= g.y + g.h + 1e-6;
};
const isShopRoom = (layer: number) => layer >= ROOM_BASE && layer < ROOM_BASE + shopRoomLayers();
const isGoodsLayer = (layer: number) =>
  (layer >= LOGO + GOODS_BASE && layer < LOGO + GOODS_BASE + GOODS_LAYERS)
  || (layer >= LOGO + VARIETY_BASE && layer < GOODS2_BASE + GOODS2_LAYERS);

const tinted = new Map<string, Canvas>();
function lettering(layer: number, ink: string): Canvas {
  const key = `${layer}|${ink}`, hit = tinted.get(key); if (hit) return hit;
  const c = createCanvas(SIZE, SIZE), x = c.getContext('2d'); x.drawImage(pages.get(layer) as Image, 0, 0, SIZE, SIZE);
  const d = x.getImageData(0, 0, SIZE, SIZE), a = hexRgb(ink);
  for (let i = 0; i < d.data.length; i += 4) {
    const cover = d.data[i];
    d.data[i] = a[0]; d.data[i + 1] = a[1]; d.data[i + 2] = a[2]; d.data[i + 3] = cover;
  }
  x.putImageData(d, 0, 0); tinted.set(key, c); return c;
}
function hexRgb(h: string): number[] { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

const yaw = 18 * Math.PI / 180, f = 95;
function project(p: number[]): [number, number] {
  const dx = p[0] - (SPAN / 2 + 2.4), dy = p[1] - 8.8, dz = p[2] - 1.75;
  const rx = dx * Math.cos(yaw) - dy * Math.sin(yaw), ry = dx * Math.sin(yaw) + dy * Math.cos(yaw), depth = -ry;
  return [CW / 2 + (rx / depth) * f * 9, CH * 0.63 - (dz / depth) * f * 9];
}
// SUNNY_LIGHT directional shading + baked vertex AO
const lightK = (n: number[], lit?: boolean, ao = 1) => {
  const L = [0.42, 0.72, 0.56], ln = Math.hypot(...L);
  const base = lit ? 0.96 : 0.56 + 0.46 * Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ln);
  return Math.min(1, base * ao);
};
const shade = (hex: string, k: number) => `rgb(${hexRgb(hex).map(v => Math.min(255, Math.round(v * k))).join(',')})`;
const WALL = '#7f4c3a';

/** The input the game builds for a pand with this template / chain (Storefronts 2.0 with ShopRoomAtlas parallax). */
function inputFor(template: RetailTemplate, chainKey: string | null, seed: string, exampleName?: string) {
  const chainRow = chainKey ? RETAIL_CHAINS[chainKey] : undefined;
  const real = realAccepted(template), retailChain = chainRow && (real || chainOwnFront(chainKey!)) ? chainRow : undefined, chainWord = chainRow && !retailChain ? chainRow.word : undefined;
  const tk = templateLogoKey(template, true, real), cl = retailChain && chainKey ? chainLogo(chainKey) : tk ? chainLogo(tk) : null;
  const own = logoFor(template);
  const logo = cl ? { layer: LOGO + CHAIN_LOGO_BASE + cl.page, rect: cl.rect, aspect: cl.aspect } : own ? { layer: LOGO + own.page, rect: own.rect, aspect: own.aspect } : undefined;
  const word = chainKey ? chainWord : (WORDS[template] ?? exampleName ?? template.toUpperCase());
  const brandKey = chainKey ?? template;
  return {
    template, seed, door: { a0: SPAN - 1.9, a1: SPAN - 0.9, depthM: 0.5 }, letters: LOGO,
    shopRoom: ROOM_BASE,
    ...(word ? { word } : {}), ...(logo ? { logo } : {}),
    ...(real ? { goods: LOGO + GOODS_BASE, goods2: GOODS2_BASE, faces: LOGO + TYPE_BASE, ...(VARIETY ? { variety: LOGO + VARIETY_BASE } : {}) } : {}),
    ...(retailChain ? { chain: { fascia: retailChain.fascia, letters: retailChain.letters, word: retailChain.word, ...(retailChain.goods ? { goods: retailChain.goods } : {}) } } : {}),
    ...(retailChain?.awning ? { awning: retailChain.awning } : {}), ...(retailChain?.frame ? { frameHex: retailChain.frame } : {}),
    ...(brandKey in BRAND_STYLES ? { brand: brandKey, wallHex: WALL } : {}),
  };
}

/** Draw textured Amsterdam brick facade + upper windows + cobblestone pavement context. */
function drawBrickBackdrop(ctx: ReturnType<Canvas['getContext']>) {
  // Daylight Amsterdam sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, CH);
  sky.addColorStop(0, '#7fa4c4'); sky.addColorStop(0.55, '#b6cadb'); sky.addColorStop(1, '#d8dfd8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, CW, CH);

  // Brick facade polygon
  const wPts = [[-5, 0, 0], [SPAN + 1.5, 0, 0], [SPAN + 1.5, 0, 7.2], [-5, 0, 7.2]].map(project);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(wPts[0][0], wPts[0][1]);
  for (let i = 1; i < wPts.length; i++) ctx.lineTo(wPts[i][0], wPts[i][1]);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = WALL; ctx.fill();
  // Subtle brick courses & mortar lines
  ctx.strokeStyle = 'rgba(225,212,196,0.16)'; ctx.lineWidth = 0.8;
  for (let z = 0.2; z < 7.0; z += 0.16) {
    const a = project([-4.8, 0, z]), b = project([SPAN + 1.4, 0, z]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  // Upper-storey Amsterdam window context (above ground storey z = 3.9..5.6)
  for (const wx of [0.8, 2.5, 4.2]) {
    const win = [[wx, 0.01, 3.85], [wx + 1.05, 0.01, 3.85], [wx + 1.05, 0.01, 5.45], [wx, 0.01, 5.45]].map(project);
    ctx.fillStyle = '#e8e2d6';
    ctx.beginPath(); ctx.moveTo(win[0][0] - 3, win[0][1] + 3); ctx.lineTo(win[1][0] + 3, win[1][1] + 3); ctx.lineTo(win[2][0] + 3, win[2][1] - 3); ctx.lineTo(win[3][0] - 3, win[3][1] - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#252c32';
    ctx.beginPath(); ctx.moveTo(win[0][0], win[0][1]); ctx.lineTo(win[1][0], win[1][1]); ctx.lineTo(win[2][0], win[2][1]); ctx.lineTo(win[3][0], win[3][1]); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Amsterdam klinker pavement
  const pPts = [[-5, 0, 0], [SPAN + 1.5, 0, 0], [SPAN + 1.5, 4.2, 0], [-5, 4.2, 0]].map(project);
  ctx.fillStyle = '#8b867d';
  ctx.beginPath(); ctx.moveTo(pPts[0][0], pPts[0][1]);
  for (let i = 1; i < pPts.length; i++) ctx.lineTo(pPts[i][0], pPts[i][1]);
  ctx.closePath(); ctx.fill();
  // Soft contact AO along building plinth line
  const a0 = project([-4.8, 0, 0]), a1 = project([SPAN + 1.4, 0, 0]);
  ctx.strokeStyle = 'rgba(20,18,16,0.32)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
}

function drawFront(tris: FrontTri[]): Canvas {
  const canvas = createCanvas(CW, CH), ctx = canvas.getContext('2d');
  drawBrickBackdrop(ctx);

  // Sort by camera-space depth (accurate back-to-front ordering for recessed doors, mullions, awnings, blade signs)
  const camDepth = (p: number[]) => {
    const dx = p[0] - (SPAN / 2 + 2.4), dy = p[1] - 8.8;
    return -(dx * Math.sin(yaw) + dy * Math.cos(yaw));
  };
  const all = tris.map((tr, k) => ({
    tr, k,
    d: (camDepth(tr.p[0]) + camDepth(tr.p[1]) + camDepth(tr.p[2])) / 3,
    yAvg: (tr.p[0][1] + tr.p[1][1] + tr.p[2][1]) / 3,
  })).sort((a, b) => (a.yAvg - b.yAvg) || (b.d - a.d) || (a.k - b.k));

  /** Perspective-correct textured triangle via 2-level 3D subdivision (eliminates PS1 affine diagonal wave). */
  const drawTexturedTri = (
    p0: number[], p1: number[], p2: number[],
    uv0: [number, number], uv1: [number, number], uv2: [number, number],
    img: Image | Canvas, k: number, depth = 2,
  ) => {
    if (depth > 0) {
      const m01 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const m12 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2];
      const m20 = [(p2[0] + p0[0]) / 2, (p2[1] + p0[1]) / 2, (p2[2] + p0[2]) / 2];
      const u01: [number, number] = [(uv0[0] + uv1[0]) / 2, (uv0[1] + uv1[1]) / 2];
      const u12: [number, number] = [(uv1[0] + uv2[0]) / 2, (uv1[1] + uv2[1]) / 2];
      const u20: [number, number] = [(uv2[0] + uv0[0]) / 2, (uv2[1] + uv0[1]) / 2];
      drawTexturedTri(p0, m01, m20, uv0, u01, u20, img, k, depth - 1);
      drawTexturedTri(m01, p1, m12, u01, uv1, u12, img, k, depth - 1);
      drawTexturedTri(m20, m12, p2, u20, u12, uv2, img, k, depth - 1);
      drawTexturedTri(m01, m12, m20, u01, u12, u20, img, k, depth - 1);
      return;
    }
    const [x0, y0] = project(p0), [x1, y1] = project(p1), [x2, y2] = project(p2);
    const [u0, v0] = uv0, [u1, v1] = uv1, [u2, v2] = uv2;
    const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    if (Math.abs(den) < 1e-9) return;
    const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den;
    const c = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den;
    const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den;
    const d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den;
    ctx.save(); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.clip();
    ctx.setTransform(a, b, c, d, x0 - a * u0 - c * v0, y0 - b * u0 - d * v0);
    ctx.drawImage(img as Image, 0, 0, SIZE, SIZE);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (k < 1) { ctx.fillStyle = `rgba(0,0,0,${(1 - k).toFixed(3)})`; ctx.fill(); }
    ctx.restore();
  };

  const drawnGoodsQuads = new Set<string>();
  for (const { tr } of all) {
    const q = tr.p.map(p => project(p)), k = lightK(tr.n, tr.lit, tr.ao ?? 1);
    if (tr.layer !== undefined && tr.uv && pages.has(tr.layer)) {
      if (isShopRoom(tr.layer)) {
        const [ar] = hexRgb(tr.accentHex ?? '#2080c0');
        const sub = Math.min(3, Math.floor((ar / 255) * 4));
        const colIdx = sub % 2, rowIdx = Math.floor(sub / 2);
        const uOrg = colIdx * 0.5 + 0.015, vOrg = rowIdx * 0.5 + 0.015;
        const img = pages.get(tr.layer)!;
        const t = tr.uv.map(([u, v]) => [(uOrg + u * 0.22) * SIZE, (vOrg + (1 - v) * 0.47) * SIZE] as [number, number]);
        drawTexturedTri(tr.p[0], tr.p[1], tr.p[2], t[0], t[1], t[2], img, 1, 2);
        const minY = Math.min(q[0][1], q[1][1], q[2][1]), maxY = Math.max(q[0][1], q[1][1], q[2][1]);
        ctx.save(); ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.closePath(); ctx.clip();
        const g = ctx.createLinearGradient(0, minY, 0, maxY);
        g.addColorStop(0, 'rgba(20,24,28,0.24)');
        g.addColorStop(0.22, 'rgba(170,194,212,0.14)');
        g.addColorStop(1, 'rgba(110,115,118,0.04)');
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        continue;
      }
      const inkHex = signFlushOn() ? ((tr as { accentHex?: string }).accentHex ?? tr.hex) : tr.hex;
      const img = isLettering(tr.layer, tr.uv) ? lettering(tr.layer, inkHex) : pages.get(tr.layer)!;
      const t = tr.uv.map(([u, v]) => [u * SIZE, (1 - v) * SIZE] as [number, number]);
      if (isGoodsLayer(tr.layer)) {
        // Storefronts 2.0: render every shop-specific goods quad inside a seamless 3D recessed room box (-0.85 m back) + Fresnel glass!
        const depth = -0.85;
        const a0 = Math.min(tr.p[0][0], tr.p[1][0], tr.p[2][0]), a1 = Math.max(tr.p[0][0], tr.p[1][0], tr.p[2][0]);
        const z0 = Math.min(tr.p[0][2], tr.p[1][2], tr.p[2][2]), z1 = Math.max(tr.p[0][2], tr.p[1][2], tr.p[2][2]);
        const o = tr.p[0][1];
        const quadKey = `${a0.toFixed(3)}|${a1.toFixed(3)}|${z0.toFixed(3)}|${z1.toFixed(3)}|${tr.layer}`;
        if (drawnGoodsQuads.has(quadKey)) continue;
        drawnGoodsQuads.add(quadKey);
        const uMin = Math.min(t[0][0], t[1][0], t[2][0]), uMax = Math.max(t[0][0], t[1][0], t[2][0]);
        const vMin = Math.min(t[0][1], t[1][1], t[2][1]), vMax = Math.max(t[0][1], t[1][1], t[2][1]);
        const qBox = [[a0, o, z0], [a1, o, z0], [a1, o, z1], [a0, o, z1]].map(project);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(qBox[0][0], qBox[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(qBox[i][0], qBox[i][1]);
        ctx.closePath(); ctx.clip();
        const fillQuad = (pts: number[][], col: string) => {
          const qp = pts.map(project);
          ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(qp[0][0], qp[0][1]);
          for (let i = 1; i < qp.length; i++) ctx.lineTo(qp[i][0], qp[i][1]);
          ctx.closePath(); ctx.fill();
        };
        // Side walls, floor & ceiling in true 3D perspective
        fillQuad([[a0, o, z0], [a0, depth, z0], [a0, depth, z1], [a0, o, z1]], '#46413b');
        fillQuad([[a1, o, z0], [a1, depth, z0], [a1, depth, z1], [a1, o, z1]], '#3a3630');
        fillQuad([[a0, o, z0], [a1, o, z0], [a1, depth, z0], [a0, depth, z0]], '#3c342c');
        fillQuad([[a0, o, z1], [a1, o, z1], [a1, depth, z1], [a0, depth, z1]], '#6a655e');
        // Recessed back wall (both triangles of the full quad — zero diagonal seam!)
        const pBL = [a0, depth, z0], pBR = [a1, depth, z0], pTR = [a1, depth, z1], pTL = [a0, depth, z1];
        // Note: check mirrored UVs from tr.uv so mirrored goodsTiles stay mirrored
        const uLeft = tr.p[0][0] <= tr.p[1][0] ? t[0][0] : t[1][0];
        const mirror = Math.abs(uLeft - uMax) < Math.abs(uLeft - uMin);
        const uvBL: [number, number] = [mirror ? uMax : uMin, vMax];
        const uvBR: [number, number] = [mirror ? uMin : uMax, vMax];
        const uvTR: [number, number] = [mirror ? uMin : uMax, vMin];
        const uvTL: [number, number] = [mirror ? uMax : uMin, vMin];
        drawTexturedTri(pBL, pBR, pTR, uvBL, uvBR, uvTR, img, Math.min(1, k * 0.92), 2);
        drawTexturedTri(pBL, pTR, pTL, uvBL, uvTR, uvTL, img, Math.min(1, k * 0.92), 2);
        // Physical Fresnel glazing reflection + subtle top lintel shadow over the glass plane
        const minY = Math.min(qBox[0][1], qBox[1][1], qBox[2][1], qBox[3][1]);
        const maxY = Math.max(qBox[0][1], qBox[1][1], qBox[2][1], qBox[3][1]);
        const g = ctx.createLinearGradient(0, minY, 0, maxY);
        g.addColorStop(0, 'rgba(18,22,26,0.28)');
        g.addColorStop(0.18, 'rgba(168,194,214,0.18)');
        g.addColorStop(0.55, 'rgba(140,152,162,0.05)');
        g.addColorStop(1, 'rgba(80,82,84,0.06)');
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        continue;
      }
      drawTexturedTri(tr.p[0], tr.p[1], tr.p[2], t[0], t[1], t[2], img, k, isLettering(tr.layer, tr.uv) ? 1 : 2);
      continue;
    }
    ctx.fillStyle = tr.layer !== undefined ? '#2a2622' : shade(tr.hex, k);
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.5; ctx.stroke();
  }
  return canvas;
}

async function thumb(input: ReturnType<typeof inputFor>, file: string): Promise<number> {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
  const tris: FrontTri[] = retailFrontTris(input as never, e, 0, SPAN, 0, GROUND);
  const png = drawFront(tris).toBuffer('image/png');
  let q = 82, buf = await sharp(png).resize(W, H).webp({ quality: q }).toBuffer();
  while (buf.length > 40_000 && q > 40) { q -= 8; buf = await sharp(png).resize(W, H).webp({ quality: q }).toBuffer(); }
  fs.writeFileSync(file, buf);
  return buf.length;
}

const extract = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8'));
const chainProv = JSON.parse(fs.readFileSync(path.join(dir, 'chain-provenance.json'), 'utf8')) as Record<string, { wikidata?: string; source?: string }>;
const tplProv = (JSON.parse(fs.readFileSync(path.join(dir, 'provenance.json'), 'utf8')) as { logos: Record<string, { page?: string }> }).logos;
const provByWikidata = new Map(Object.values(chainProv).filter(p => p.wikidata && p.source).map(p => [p.wikidata!, p.source!]));
const logoSource = (key: string, kind: 'chain' | 'template'): string | undefined => {
  if (kind === 'template') return (TEMPLATE_WORDMARK[key] ? chainProv[TEMPLATE_WORDMARK[key]]?.source : undefined) ?? tplProv[key]?.page ?? (chainLogo(TEMPLATE_CHAIN_LOGO[key] ?? '') ? chainProv[TEMPLATE_CHAIN_LOGO[key]]?.source : undefined);
  const c = RETAIL_CHAINS[key];
  return chainProv[key]?.source ?? (c?.wikidata ? provByWikidata.get(c.wikidata) : undefined);
};
const index = buildShopfrontIndex({
  extract, chainTemplates: CHAIN_TEMPLATES, chainTypeTemplates: CHAIN_TYPE_TEMPLATES, chains: RETAIL_CHAINS, names: NAMES,
  brandAccepted: k => ACCEPTED_BRANDS.includes(k), logoSource, thumbBase: RAW,
});
fs.mkdirSync(THUMBS, { recursive: true });
let n = 0, bytes = 0, biggest = 0;
const drawn = new Set<string>();
for (const en of index) {
  if (only && !only.includes(en.id)) continue;
  const tpl = en.template as RetailTemplate;
  if (!(RETAIL_TEMPLATES as readonly string[]).includes(tpl) || !TEMPLATE_LOOKS[tpl]) { console.warn(`skip ${en.id}: no template ${tpl}`); continue; }
  if ((REAL_ONLY_TEMPLATES as readonly string[]).includes(tpl) && !realAccepted(tpl) && !(en.kind === 'chain' && RETAIL_CHAINS[en.id] && chainOwnFront(en.id))) { console.warn(`skip ${en.id}: ${tpl} not accepted`); continue; }
  const chainKey = en.kind === 'chain' && RETAIL_CHAINS[en.id] ? en.id : null;
  const size = await thumb(inputFor(tpl, chainKey, `gallery-${en.id}`, en.name), path.join(THUMBS, thumbFile(en.kind, en.id)));
  drawn.add(`${en.kind}:${en.id}`); n++; bytes += size; biggest = Math.max(biggest, size);
}
fs.mkdirSync(path.dirname(INDEX), { recursive: true });
fs.writeFileSync(INDEX, JSON.stringify({ version: 1, source: extract.source, entries: only ? index : index.map(e => (drawn.has(`${e.kind}:${e.id}`) ? { ...e, drawn: true } : { ...e, drawn: false, thumb: null, thumb3d: null })) }, null, 1) + '\n');
console.log(`wrote ${n} thumbnails to ${THUMBS} (${(bytes / 1024).toFixed(0)} KB total, largest ${(biggest / 1024).toFixed(1)} KB) and ${index.length} index entries to ${INDEX}`);
