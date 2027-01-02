// The facade texture atlas painter: every bay, roof, glass and (city look) material-slot cell of a look as the colour
// RGBA and tint-mask RG layers of the building texture arrays. Moved out of threeBuildingsBrowser.ts (#129 atlas
// extract) so its import closure is exactly what the pre-painted atlas (look/lookAtlas.ts,
// scripts/look-atlas/build-look-atlas.ts) depends on: the extract's source fingerprint hashes this file's closure.
import { CELL_LAYER_COUNT, CELL_PX, cellLayer, CELL_KINDS, CELL_VARIANTS, paintFatihMasonryCell } from '../facadeCells.js';
import { paintRoofLayers } from '../roofCells.js';
import { BAY_ENTRIES, BAY_LAYER_COUNT, bayVariant } from '../bayLook.js';
import { paintGlassBlockCell } from '../glassBlockTexture.js';
import { SHOP_KINDS, bayTextures, releaseBayTextures, type Look } from '../bayTextures.js';
import { retailGroundOn } from '../retailTemplates.js';
import { glyphCellBox, LOGO_ATLAS_PATH, LOGO_ATLAS_2_PATH, LOGOS, LOGOS_2, retailLogoLayer } from '../retailLogos.js';
import { LOOK_VARIANTS, PHOTO_WALL_CELL_MEAN } from './palette.js';
import { CHAIN_LOGO_BASE, GOODS_BASE, TYPE_BASE, VARIETY_BASE, goods2Base, retailPageCount, retailRealOn, shopRoomBase } from '../retailPages.js';
import { shopRoomLayers, paintShopRoomLayer, paintShopRoomSharpLayer, shopRoomSharpLayers } from './shopRoomAtlas.js';
import { retailIndie2On } from '../retailIndie2.js';
import { FILLER_LAYERS, paintFillerLayer } from '../retailPaneFillers.js';
import { shopVarietyOn } from '../shopVariety.js';
import { GOODS_LAYERS, GOODS2_LAYERS, paintGoods2Layer, paintGoodsLayer, type Ctx2D } from '../retailGoods.js';
import { TYPE_FACES } from '../retailTypeFaces.js';
import { cellBoardMap, chainPageCells, letterTexel, logoAtlasCells, logoTexel } from '../signFlush.js';
import { signFlushOn } from '../shopFixFlags.js';
import { CHAIN_LOGO_PACK } from '../retailChainLogos.gen.js';
import { CRISP_LETTER_PX, crispLetterMap, crispPageLayers } from './crispLetters.js';
import { CHAIN_LOGO_PAGES, chainLogoPath } from '../retailChainLogos.js';
import { FACADE_STYLES } from '../genericFacades.js';
import { PROCEDURAL_RECIPE_LAYER_OFFSET } from '../streetFacadeRendering.js';
import { SLOT_LAYER_COUNT, loadCityBrick, paintSlotLayers, slotCanvases } from './cityLook.js';
import { flatRoofSurfaceEnabled, flatRoofSurfaceLayer, paintFlatRoofSurfaceCell } from '../roofs/flatRoofSurface.js';

export const ROOF_LAYER_COUNT = 4;

/** Painting time per main-thread slice while the facade textures build (first load: never more than a frame's share). */
export const TEXTURE_SLICE_MS = 6;
/**
 * The same after a WebGL context restore, when the city has no facades until the build ends: each yield waits a whole
 * frame, so at 6 ms the ~200 bay cells took ~32 s in headless Chromium (issue #20). Longer slices, still bounded.
 */
export const RESTORE_TEXTURE_SLICE_MS = 32;

/** Layer counts of a look's arrays: `layers` bay/roof/glass cells, then (city look) the slot layers from `slotBase`. */
export function lookAtlasLayers(look: Look, slots: boolean): { layers: number; total: number } {
  const layers = (BAY_LAYER_COUNT + ROOF_LAYER_COUNT) + 1;
  // The flat-roof surface (lane R5-E, roofs/flatRoofSurface.ts) after the slot layers, at a fixed ordinal with or without them.
  const surface = flatRoofSurfaceEnabled() ? flatRoofSurfaceLayer() : null;
  const total = surface !== null ? surface + 1 : layers + (slots ? SLOT_LAYER_COUNT : 0);
  // Lane retail-ground (`?retailGround=1`): the chain-logo layers at their fixed ordinals (retailLogos.ts) after the rest:
  // the first page and (round 6) the second.
  const logo = retailGroundOn() ? retailLogoLayer() : null;
  return { layers, total: logo !== null ? Math.max(total, logo + retailPageCount()) : total };
}

/** A look's painted arrays: `colour` RGBA and `mask` RG, `total` layers of `size`², rows bottom-up. */
export type LookAtlasArrays = { colour: Uint8Array; mask: Uint8Array; size: number; layers: number; total: number };

/**
 * The bay drawings are drawn crisp for a standalone page; seen as whole streets
 * at game scale they read as noise. Soften them where it costs nothing a player
 * learns from: wall texture is pulled toward its mean (brick reads as colour,
 * not speckle) and the darkest glass is lifted so windows stop being black
 * holes. Frames, doors and stone keep their contrast, so the facade rhythm stays.
 */
export function calmBayLayers(colour: Uint8Array, mask: Uint8Array, layers: number, look: Look, size = CELL_PX, glassLiftOverride?: number): void {
  const px = size * size;
  const { wallPull, liftBrick } = LOOK_VARIANTS[look], glassLift = glassLiftOverride ?? LOOK_VARIANTS[look].glassLift;
  for (let layer = 0; layer < layers; layer++) {
    // Mean wall colour of this layer (mask.r is the wall tint weight).
    let sum = [0, 0, 0], n = 0;
    for (let i = 0; i < px; i++) {
      if (mask[(layer * px + i) * 2] > 200) { for (let c = 0; c < 3; c++) sum[c] += colour[(layer * px + i) * 4 + c]; n++; }
    }
    const mean = n ? sum.map(v => v / n) : [200, 200, 200];
    // Brick photos are dark; the tint multiplies them again. Lift wall pixels so the layer's mean is ~0.88 and the tint colour is what you see.
    const meanLum = (mean[0] + mean[1] + mean[2]) / 3;
    const lift = liftBrick && meanLum > 0 ? Math.min(2.4, PHOTO_WALL_CELL_MEAN / meanLum) : 1;
    for (let i = 0; i < px; i++) {
      const at = (layer * px + i) * 4, wall = mask[(layer * px + i) * 2] / 255, accent = mask[(layer * px + i) * 2 + 1];
      if (wall > 0.5) {
        if (liftBrick) {
          // Brick is relief evidence, not a second colour prior. Multiplying a
          // red photograph by surveyed brown/charcoal tint made every street
          // orange. Keep luminance variation and let vertex tint own the hue.
          const lum = (colour[at] + colour[at + 1] + colour[at + 2]) / 3;
          const neutral = Math.min(255, (lum + (meanLum - lum) * wallPull * wall) * (1 + (lift - 1) * wall));
          for (let c = 0; c < 3; c++) colour[at + c] = colour[at + c] * (1 - wall) + neutral * wall;
        } else {
          for (let c = 0; c < 3; c++) colour[at + c] = Math.min(255, (colour[at + c] + (mean[c] - colour[at + c]) * wallPull * wall) * (1 + (lift - 1) * wall));
        }
      } else if (accent < 128) {
        const lum = (colour[at] + colour[at + 1] + colour[at + 2]) / 3;
        if (lum < 90) { const k = glassLift * (1 - lum / 90); for (let c = 0; c < 3; c++) colour[at + c] += (150 - colour[at + c]) * k; }
      }
    }
  }
}

/** What a finished cell's canvas is drawn from (`paintLookArrays` `drawable`). */
export type Drawable = (canvas: HTMLCanvasElement) => Promise<CanvasImageSource>;

async function citySlotLayers(size: number, drawable?: Drawable): Promise<{ colour: Uint8Array; mask: Uint8Array }> {
  const brick = await loadCityBrick(document);
  return paintSlotLayers(document, brick, size, drawable && await Promise.all(slotCanvases(document, brick).map(drawable)));
}

/**
 * Paint a look's arrays on the main thread, in `sliceMs` slices. `slotLayers` paints the city look's material-slot
 * layers (look/cityLook.ts `paintSlotLayers`) after the bay cells (`?cityLook=1` in the shared frame); a caller may
 * pass them already painted instead (`true` paints them here). `sliceMs` may be a function, read at every yield (the
 * settle hold lengthens the slices while it waits). Byte for byte what buildLookTextures always uploaded.
 * `drawable` stands in for drawing a cell's canvas directly (look/atlasWorker.ts).
 */
export async function paintLookArrays(look: Look, size = CELL_PX, options: { slotLayers?: boolean | { colour: Uint8Array; mask: Uint8Array }; sliceMs?: number | (() => number); drawable?: Drawable } = {}): Promise<LookAtlasArrays> {
  // 512 px: the desktop-high texture policy (look/texturePolicy.ts); the bay drawings are 520 x 310 px of their own.
  if (size !== CELL_PX && size !== CELL_PX / 2 && !(size > CELL_PX && size <= CELL_PX * 2)) throw new Error('Unsupported building texture size');
  const drawable = options.drawable;
  const slotLayers = options.slotLayers === true ? await citySlotLayers(size, drawable) : options.slotLayers || undefined;
  const { layers, total } = lookAtlasLayers(look, !!slotLayers);
  // Facade chunks store their layer as a byte; slot meshes carry their own (small) slot ordinal.
  if (layers > 256) throw new Error('Building texture array exceeds byte layer indices');
  const px = size * size, colour = new Uint8Array(px * 4 * total), mask = new Uint8Array(px * 2 * total);
  if (slotLayers) { colour.set(slotLayers.colour, px * 4 * layers); mask.set(slotLayers.mask, px * 2 * layers); }
  let batchStart = performance.now();
  const yieldBudget = async () => {
    const slice = typeof options.sliceMs === 'function' ? options.sliceMs() : options.sliceMs;
    if (performance.now() - batchStart < (slice ?? TEXTURE_SLICE_MS)) return;
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    batchStart = performance.now();
  };
  // Native procedural painters store wall tint in alpha. Downsample one cell at
  // a time so the mobile path never allocates a second full-size city atlas.
  const copyCell = (cell: Uint8ClampedArray, layer: number) => {
    if (size > CELL_PX) { upsampleCell(cell, layer); return; }
    const factor = CELL_PX / size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let red = 0, green = 0, blue = 0, tint = 0;
      for (let dy = 0; dy < factor; dy++) for (let dx = 0; dx < factor; dx++) {
        const at = ((y * factor + dy) * CELL_PX + x * factor + dx) * 4;
        red += cell[at]; green += cell[at + 1]; blue += cell[at + 2]; tint += cell[at + 3];
      }
      const at = layer * px + y * size + x, count = factor * factor;
      colour[at * 4] = Math.round(red / count); colour[at * 4 + 1] = Math.round(green / count); colour[at * 4 + 2] = Math.round(blue / count);
      colour[at * 4 + 3] = 255; mask[at * 2] = Math.round(tint / count);
    }
  };
  // The 256 px painters (procedural cells, roofs, glass block, masonry) into a larger array: bilinear, wrapping (the
  // cells tile), so a 512 px array holds the same pictures; only the bay drawings gain real detail.
  const upsampleCell = (cell: Uint8ClampedArray, layer: number) => {
    const k = CELL_PX / size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const sx = (x + 0.5) * k - 0.5, sy = (y + 0.5) * k - 0.5, x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
      const at = (xx: number, yy: number) => ((((yy % CELL_PX) + CELL_PX) % CELL_PX) * CELL_PX + (((xx % CELL_PX) + CELL_PX) % CELL_PX)) * 4;
      const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      const lerp = (o: number) => (cell[a + o] * (1 - fx) + cell[b + o] * fx) * (1 - fy) + (cell[c + o] * (1 - fx) + cell[d + o] * fx) * fy;
      const out = layer * px + y * size + x;
      colour[out * 4] = Math.round(lerp(0)); colour[out * 4 + 1] = Math.round(lerp(1)); colour[out * 4 + 2] = Math.round(lerp(2));
      colour[out * 4 + 3] = 255; mask[out * 2] = Math.round(lerp(3));
    }
  };
  const roofBase = BAY_LAYER_COUNT;
  copyCell(paintGlassBlockCell(),layers - 1);
  const surfaceLayer = flatRoofSurfaceEnabled() ? flatRoofSurfaceLayer() : null;
  if (surfaceLayer !== null) copyCell(paintFlatRoofSurfaceCell(), surfaceLayer);
  for (const [i, cell] of paintRoofLayers().entries()) { copyCell(cell, roofBase + i); await yieldBudget(); }
  const logoLayer = retailGroundOn() ? retailLogoLayer() : null;
  if (logoLayer !== null) { await paintLogoLayer(colour, mask, logoLayer, size, LOGO_ATLAS_PATH, false, undefined, 0); await paintLogoLayer(colour, mask, logoLayer + 1, size, LOGO_ATLAS_2_PATH, false, undefined, 1); }
  if (logoLayer !== null && retailRealOn()) {
    // Lane retail-real: the window-goods layers (painted here from retailGoods.ts), the lettering faces and the chain
    // logo pages (published PNGs).
    for (let k = 0; k < GOODS_LAYERS; k++) { paintGoodsPage(colour, mask, logoLayer + GOODS_BASE + k, size, k); await yieldBudget(); }
    for (const [k, face] of TYPE_FACES.entries()) await paintLogoLayer(colour, mask, logoLayer + TYPE_BASE + k, size, `materials/retail-logos/type-${face}.png`, true);
    for (let k = 0; k < CHAIN_LOGO_PAGES; k++) await paintLogoLayer(colour, mask, logoLayer + CHAIN_LOGO_BASE + k, size, chainLogoPath(k), false, k);
    // Lane shop-variety (default on; `?shopVariety=0` off): the pane-filler layers after the chain logos (retailPaneFillers.ts).
    if (shopVarietyOn()) for (let k = 0; k < FILLER_LAYERS; k++) { paintGoodsPage(colour, mask, logoLayer + VARIETY_BASE + k, size, k, paintFillerLayer); await yieldBudget(); }
    // Lane retail-r2-20261129 (`?retailIndie2=0` off): the second goods block after the fillers (retailPages.ts goods2Base).
    if (retailIndie2On()) for (let k = 0; k < GOODS2_LAYERS; k++) { paintGoodsPage(colour, mask, logoLayer + goods2Base() + k, size, k, paintGoods2Layer); await yieldBudget(); }
    // Storefronts 2.0: 3 architectural ShopRoomAtlas layers (12 room families) for parallax interior mapping.
    const roomBase = shopRoomBase();
    for (let k = 0, n = shopRoomLayers(); k < n; k++) { paintShopRoomPage(colour, mask, logoLayer + roomBase + k, size, k); await yieldBudget(); }
    // Sharp rooms (computers): every family once more on a layer of its own after the pages (shopRoomAtlas.ts shopRoomsSharpOn).
    for (let k = 0, n = shopRoomSharpLayers(), base = logoLayer + roomBase + shopRoomLayers(); k < n; k++) { paintShopRoomPage(colour, mask, base + k, size, k, paintShopRoomSharpLayer); await yieldBudget(); }
  }
  let brick: CanvasImageSource = document.createElement('canvas');
  if (look === 'photo') {
    const image = new Image(); image.src = new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href;
    try { await image.decode(); brick = image; } catch { /* neutral drawn brick */ }
  }
  const scratch = document.createElement('canvas'); scratch.width = scratch.height = size;
  const ctx = scratch.getContext('2d', { willReadFrequently: true })!;
  for (const entry of BAY_ENTRIES) {
    if (entry.originalMasonry) {
      copyCell(paintFatihMasonryCell(), entry.layer);
      await yieldBudget();
      continue;
    }
    const bayLook = look;
    const painted = bayTextures(bayVariant(entry), brick, bayLook);
    const layer = entry.layer;
    for (const [source, isMask] of [[painted.colour, false], [painted.mask, true]] as const) {
      const drawn = drawable ? await drawable(source) : source;
      ctx.clearRect(0, 0, size, size); ctx.drawImage(drawn, 0, 0, size, size);
      if ('close' in drawn) drawn.close();
      const pixels = ctx.getImageData(0, 0, size, size).data;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const from = ((size - 1 - y) * size + x) * 4, at = layer * px + y * size + x;
        if (isMask) { mask[at * 2] = pixels[from]; mask[at * 2 + 1] = pixels[from + 1]; }
        else { colour[at * 4] = pixels[from]; colour[at * 4 + 1] = pixels[from + 1]; colour[at * 4 + 2] = pixels[from + 2]; colour[at * 4 + 3] = 255; }
      }
    }
    // Its pixels now live in `colour`/`mask`: free its two canvases (1.3 MB) here, not all 190 pairs at the end. The one
    // bay that two cells share is drawn twice for it.
    releaseBayTextures();
    // Lane retail-ground (`?retailGround=1`): the measured shopfront's glass is meant dark and warm (bayTextures.ts puiAt);
    // the grey lift would undo it, so shop cells keep their glass. Flag off: the lift as before.
    const shopGlass = retailGroundOn() && (SHOP_KINDS as readonly string[]).includes(entry.kind) ? 0 : undefined;
    calmBayLayers(colour.subarray(layer * px * 4, (layer + 1) * px * 4), mask.subarray(layer * px * 2, (layer + 1) * px * 2), 1, bayLook, size, shopGlass);
    await yieldBudget();
  }
  return { colour, mask, size, layers, total };
}

/**
 * The chain-logo layer (lane retail-ground, retailLogos.ts): the published atlas drawn to the layer, rows bottom-first,
 * mask zero (the logo's own colours, untinted). An atlas that fails to load leaves a white layer (a plain board).
 */
/** Lane retail-real: one window-goods layer, painted at `size` (retailGoods.ts paintGoodsLayer), mask zero (own colours).
 *  The pane-filler pages too: since round m they are painted on their shop's family room (retailRoomTone.ts), untinted. */
function paintGoodsPage(colour: Uint8Array, mask: Uint8Array, layer: number, size: number, page: number, paint: (ctx: Ctx2D, page: number, size: number) => void = paintGoodsLayer): void {
  const px = size * size, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  paint(ctx as unknown as Ctx2D, page, size);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  canvas.width = 0; // read: free it now
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const from = ((size - 1 - y) * size + x) * 4, at = layer * px + y * size + x;
    colour[at * 4] = pixels[from]; colour[at * 4 + 1] = pixels[from + 1]; colour[at * 4 + 2] = pixels[from + 2]; colour[at * 4 + 3] = 255;
    mask[at * 2] = 0; mask[at * 2 + 1] = 0;
  }
}

/** Storefronts 2.0: paint one ShopRoomAtlas layer (colour RGBA + emissive warmth in mask.g). */
function paintShopRoomPage(colour: Uint8Array, mask: Uint8Array, layer: number, size: number, page: number, paint: (col: Ctx2D, em: Ctx2D | null, page: number, size: number) => void = paintShopRoomLayer): void {
  const px = size * size;
  const colCanvas = document.createElement('canvas'); colCanvas.width = colCanvas.height = size;
  const emCanvas = document.createElement('canvas'); emCanvas.width = emCanvas.height = size;
  const colCtx = colCanvas.getContext('2d', { willReadFrequently: true })!;
  const emCtx = emCanvas.getContext('2d', { willReadFrequently: true })!;
  paint(colCtx as unknown as Ctx2D, emCtx as unknown as Ctx2D, page, size);
  const colPx = colCtx.getImageData(0, 0, size, size).data;
  const emPx = emCtx.getImageData(0, 0, size, size).data;
  colCanvas.width = emCanvas.width = 0; // read: free them now
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const from = ((size - 1 - y) * size + x) * 4, at = layer * px + y * size + x;
    colour[at * 4] = colPx[from]; colour[at * 4 + 1] = colPx[from + 1]; colour[at * 4 + 2] = colPx[from + 2]; colour[at * 4 + 3] = 255;
    mask[at * 2] = emPx[from]; mask[at * 2 + 1] = emPx[from + 1];
  }
}

/**
 * `?crispLetters=1|2` (look/crispLetters.ts, note 8124834c): the lettering pages alone at their published 512 px, in
 * crispPageLayers order, painted as the atlas paints them (same coverage and channels), for their own texture array.
 */
export async function paintCrispLetterPages(level: 1 | 2): Promise<LookAtlasArrays> {
  const map = crispLetterMap(level), layers = crispPageLayers(map), size = CRISP_LETTER_PX, px = size * size;
  const colour = new Uint8Array(px * layers.length * 4), mask = new Uint8Array(px * layers.length * 2);
  for (let k = 0; k < layers.length; k++) {
    const off = layers[k] - map[0];
    if (off === 0) await paintLogoLayer(colour, mask, k, size, LOGO_ATLAS_PATH, false, undefined, 0);
    else if (off === 1) await paintLogoLayer(colour, mask, k, size, LOGO_ATLAS_2_PATH, false, undefined, 1);
    else if (off < CHAIN_LOGO_BASE) await paintLogoLayer(colour, mask, k, size, `materials/retail-logos/type-${TYPE_FACES[off - TYPE_BASE]}.png`, true);
    else await paintLogoLayer(colour, mask, k, size, chainLogoPath(off - CHAIN_LOGO_BASE), false, off - CHAIN_LOGO_BASE);
  }
  return { colour, mask, size, layers: layers.length, total: layers.length };
}

async function paintLogoLayer(colour: Uint8Array, mask: Uint8Array, layer: number, size: number, path = LOGO_ATLAS_PATH, lettering = false, chainPage?: number, logoPage?: 0 | 1): Promise<void> {
  const px = size * size, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
  try { const image = new Image(); image.src = new URL(path, document.baseURI).href; await image.decode(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, size, size); } catch { /* white board */ }
  const pixels = ctx.getImageData(0, 0, size, size).data;
  canvas.width = 0; // read: free it now
  // Round 3c (lane retail-look): the lettering cell is white, its glyph coverage in the tint channel (the letters'
  // colour) and the rest in the accent channel (the board's), so a letter quad takes both from its triangle.
  const g = glyphCellBox(), gx0 = Math.round(g.x * size), gx1 = Math.round((g.x + g.w) * size), gy0 = Math.round(g.y * size), gy1 = Math.round((g.y + g.h) * size);
  // An atlas without the lettering cell (a stale publish, or none loaded: that cell is white) letters nothing: the
  // whole cell takes the board's colour, so a letter quad reads as plain board, never as a solid block.
  // Round 6: only the first page has the lettering cell.
  const glyphs = path === LOGO_ATLAS_PATH, lettered = glyphs && pixels[((gy0 + 1) * size + gx0 + 1) * 4] < 32;
  if (lettering) {
    // A lettering-face page (lane retail-real): every pixel is coverage, as the bold-sans cell. A page that failed to
    // load is white, which would letter a solid block: it takes the board's colour instead.
    const loaded = pixels[0] < 32;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4, at = layer * px + y * size + x, cover = loaded ? pixels[from] : 0;
      // `?signFlush=1` (signFlush.ts): the ground in the wall channel at the flat cell's luminance, as the board draws.
      const t = letterTexel(cover);
      colour[at * 4] = colour[at * 4 + 1] = colour[at * 4 + 2] = t.colour; colour[at * 4 + 3] = 255;
      mask[at * 2] = t.r; mask[at * 2 + 1] = t.g;
    }
    return;
  }
  // `?signFlush=1` on a chain or primary logo page (signFlush.ts logoTexel): the ground round each logo in the wall
  // channel at the flat cell's luminance, so the logo quad's tint (its board) draws it exactly as the board slab.
  const cells = signFlushOn()
    ? chainPage !== undefined
      ? cellBoardMap(pixels, size, chainPageCells(CHAIN_LOGO_PACK.logos, chainPage), CHAIN_LOGO_PACK.size)
      : logoPage !== undefined
        ? cellBoardMap(pixels, size, logoAtlasCells(logoPage, logoPage === 0 ? LOGOS.length : LOGOS_2.length, 512), 512)
        : null
    : null;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const iy = size - 1 - y, from = (iy * size + x) * 4, at = layer * px + y * size + x;
    if (glyphs && x >= gx0 && x < gx1 && iy >= gy0 && iy < gy1) {
      const cover = lettered ? pixels[from] : 0, t = letterTexel(cover);
      colour[at * 4] = colour[at * 4 + 1] = colour[at * 4 + 2] = t.colour; colour[at * 4 + 3] = 255;
      mask[at * 2] = t.r; mask[at * 2 + 1] = t.g;
      continue;
    }
    if (cells) {
      const c = cells.at[iy * size + x], t = logoTexel([pixels[from], pixels[from + 1], pixels[from + 2]], c >= 0 ? cells.boards[c] : null, true);
      colour[at * 4] = t.rgb[0]; colour[at * 4 + 1] = t.rgb[1]; colour[at * 4 + 2] = t.rgb[2]; colour[at * 4 + 3] = 255;
      mask[at * 2] = t.r; mask[at * 2 + 1] = t.g;
      continue;
    }
    colour[at * 4] = pixels[from]; colour[at * 4 + 1] = pixels[from + 1]; colour[at * 4 + 2] = pixels[from + 2]; colour[at * 4 + 3] = 255;
    mask[at * 2] = 0; mask[at * 2 + 1] = 0;
  }
}
