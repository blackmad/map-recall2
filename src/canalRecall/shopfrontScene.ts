// One shopfront of the gallery page (public/canal-drive/shopfronts.html) as the game builds it: a plain house of a
// stated width between two neighbours, whose shop row says "this template" or "this chain", through the game's own
// decoration chain and chunk builder (galleryPipeline.ts, surveyedEnvelopeTransport.ts). Nothing here draws a front:
// a change to the game's fronts is a change to the gallery. Pure (no DOM, no three), so a test can pin it.
import { setShopfronts, setShopTemplates } from './shopfronts.js';
import { CHAIN_TEMPLATES, RETAIL_TEMPLATES } from './retailTemplates.js';
import { hotelPlainSkips } from './hotelFront.js';
import { SHOP_KINDS } from './bayTextures.js';
import { fromLocal, gameDecorator, type Feature, type Vec2 } from './galleryPipeline.js';
import { buildTransportedEnvelopeChunk } from './surveyedEnvelopeTransport.js';
import type { Chunk } from './threeBuildingMesh.js';

export type SceneEntry = { id: string; kind: 'chain' | 'template'; template: string; word?: string };
export type SceneOptions = { /** The shop building's frontage (m). */ widthM?: number; /** Another number, another house and door side. */ seed?: number };
export type ShopfrontScene = { features: Feature[]; walls: Chunk; extras: Chunk | null };

export const SCENE_WIDTH_M = 7;
const DEPTH_M = 11, NEIGHBOUR_M = 7, STREET_M = 8;
const HOUSE = { height: 12.4, constructionYear: 1890 };

/** The shop row a pand of this front has in shop-templates.json: a chain template is its own name, any other chain '@key'. */
export const rowWord = (e: SceneEntry): string =>
  e.kind === 'template' ? e.word ?? '' : (CHAIN_TEMPLATES as readonly string[]).includes(e.id) && e.id === e.template ? '' : `@${e.id}`;

export function shopfrontScene(e: SceneEntry, o: SceneOptions = {}): ShopfrontScene {
  const w = o.widthM ?? SCENE_WIDTH_M, seed = o.seed ?? 0;
  const id = (i: number): string => `NL.IMBAG.Pand.0363100${900_000_000 + (seed % 10_000) * 10 + i}`;
  const house = (i: number, xa: number, xb: number): Feature => ({
    type: 'Feature', properties: { id: id(i), minHeight: 0, building: 'yes', ...HOUSE },
    geometry: { type: 'Polygon', coordinates: [([[xa, 0], [xb, 0], [xb, DEPTH_M], [xa, DEPTH_M], [xa, 0]] as Vec2[]).map(([x, y]) => fromLocal(x, y))] },
  });
  const at = fromLocal(0, -0.4), template = (RETAIL_TEMPLATES as readonly string[]).indexOf(e.template);
  setShopfronts({ version: 1, kinds: [...SHOP_KINDS], buildings: hotelPlainSkips(e.template) ? {} : { [id(0)]: SHOP_KINDS.indexOf('groundShop') } });
  setShopTemplates({ version: 1, templates: [...RETAIL_TEMPLATES], buildings: { [id(0)]: [template, at[0], at[1], rowWord(e)] } });
  const decorate = gameDecorator();
  const features = [house(0, -w / 2, w / 2), house(1, -w / 2 - NEIGHBOUR_M, -w / 2), house(2, w / 2, w / 2 + NEIGHBOUR_M)].map(decorate);
  const streets = Float32Array.from([-400, -STREET_M, 400, -STREET_M]);
  const chunk = (mode: 'walls' | 'extras'): Chunk => buildTransportedEnvelopeChunk(features, { look: 'photo', mode, streets }).chunk;
  const walls = chunk('walls'), extras = chunk('extras');
  return { features, walls, extras: extras.vertexCount ? extras : null };
}
