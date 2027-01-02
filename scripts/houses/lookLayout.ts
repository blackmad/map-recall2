// Where a wall finds its pictures: the numbers a house chunk carries (the layer of each corner, places within it) mean
// something only with these lists. Another window style in the middle, one more chain logo, and an older house file would
// draw shop signs on roofs. So files are used only by a site with the same lists (housesSource.ts). Repainting a picture in its
// place changes nothing here, and older files simply show it.
import { CELL_KINDS, CELL_LAYER_COUNT, CELL_VARIANTS, STYLE_DIMS } from '../../src/canalRecall/facadeCells';
import { BAY_ENTRIES, BAY_LAYER_COUNT, BAY_STYLES, FATIH_MASONRY_LAYER } from '../../src/canalRecall/bayLook';
import * as retailGoods from '../../src/canalRecall/retailGoods';
import * as retailLogos from '../../src/canalRecall/retailLogos';
import * as retailPages from '../../src/canalRecall/retailPages';
import { CHAIN_LOGO_PACK } from '../../src/canalRecall/retailChainLogos.gen';
import * as fillers from '../../src/canalRecall/retailPaneFillers';
import * as typeFaces from '../../src/canalRecall/retailTypeFaces';
import { ROOF_CELL_KINDS } from '../../src/canalRecall/roofCells';
import { flatRoofSurfaceLayer } from '../../src/canalRecall/roofs/flatRoofSurface';
import { SLOT_LAYERS, WINDOW_GRID_LAYER_FLAG } from '../../src/canalRecall/look/cityLook';
import { lookAtlasLayers } from '../../src/canalRecall/look/paintLookAtlas';
import * as shopRooms from '../../src/canalRecall/look/shopRoomAtlas';
import { THIN_CLASS } from '../../src/canalRecall/look/thinFade';
import { MODEL_FRONT_SUFFIX } from '../../src/canalRecall/modelFronts';
import { PANE_SUFFIX } from '../../src/canalRecall/nearRooms';
import { RETAIL_BAY_SUFFIX } from '../../src/canalRecall/retailBays/mesh';
import { CELL_PANE_SUFFIX } from '../../src/canalRecall/shopCellRooms';

export function lookLayout(): Record<string, unknown> {
  return {
    bays: [CELL_KINDS, CELL_LAYER_COUNT, CELL_VARIANTS, STYLE_DIMS, BAY_ENTRIES, BAY_LAYER_COUNT, BAY_STYLES, FATIH_MASONRY_LAYER],
    roofs: [ROOF_CELL_KINDS, flatRoofSurfaceLayer()],
    slots: [SLOT_LAYERS.map(l => l.cell), WINDOW_GRID_LAYER_FLAG],
    layers: [lookAtlasLayers('photo', true), retailLogos.retailLogoLayer(), retailPages.GOODS_BASE, retailPages.TYPE_BASE, retailPages.CHAIN_LOGO_BASE, retailPages.VARIETY_BASE, retailPages.goods2Base(), retailPages.shopRoomBase(), retailPages.retailPageCount()],
    signs: [retailLogos.LOGO_GRID, retailLogos.LOGOS, retailLogos.LOGOS_2, retailLogos.GLYPH_CHARS, retailLogos.GLYPH_GRID, retailLogos.GLYPH_CELL, retailLogos.GLYPH_V, retailLogos.GLYPH_INK, retailLogos.SANS_PAGE, retailLogos.SANS_CELL, CHAIN_LOGO_PACK, typeFaces.TYPE_FACES, typeFaces.TYPE_CHARS, typeFaces.TYPE_PAGE],
    shops: [retailGoods.GOODS_KINDS, retailGoods.GOODS_KINDS_2, retailGoods.GOODS_GRID, retailGoods.GOODS2_GRID, fillers.FILLER_CELLS, fillers.FILLER_KINDS, shopRooms.SHOP_ROOM_GRID, shopRooms.shopRoomFamilies()],
    names: [PANE_SUFFIX, CELL_PANE_SUFFIX, MODEL_FRONT_SUFFIX, RETAIL_BAY_SUFFIX, THIN_CLASS],
  };
}
