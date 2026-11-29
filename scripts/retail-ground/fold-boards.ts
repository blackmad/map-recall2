/**
 * Lane retail-r3-20261129: fold the boards measured on panoramas (measure-board.ts -> data/retail-ground/shop-boards.json)
 * into a template extract's `boards` map (pand id -> "#board/#letters"; retailShopBoard.ts shopBoardOf), for the pands
 * that keep that template; a chain's (an '@key' word or a chain template: AH, Jumbo, FEBO...) keeps its brand board. build-templates.ts calls foldBoards on every build; run alone it patches the staged extract
 * (and with --publish the published one) without rebuilding the rows.
 *   node --import tsx scripts/retail-ground/fold-boards.ts [--publish]
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { encodeBoard } from '../../src/canalRecall/retailShopBoard.ts';
import { CHAIN_TEMPLATES } from '../../src/canalRecall/retailTemplates.ts';

export const BOARDS_FILE = 'data/retail-ground/shop-boards.json';
export function foldBoards(out: { templates: string[]; buildings: Record<string, [number, ...unknown[]]>; boards?: Record<string, string> }, file = BOARDS_FILE): { boards: number; measured: number } {
  if (!fs.existsSync(file)) return { boards: 0, measured: 0 };
  const read = (JSON.parse(fs.readFileSync(file, 'utf8')) as { buildings: Record<string, { template: string; fascia: string; letters: string }> }).buildings;
  const boards = Object.fromEntries(Object.entries(read).filter(([id, v]) => out.buildings[id] && out.templates[out.buildings[id][0]] === v.template && !String(out.buildings[id][3] ?? '').startsWith('@') && !(CHAIN_TEMPLATES as readonly string[]).includes(v.template))
    .map(([id, v]) => [id, encodeBoard(v.fascia, v.letters)] as const).sort((p, q) => p[0] < q[0] ? -1 : 1));
  if (Object.keys(boards).length) out.boards = boards; else delete out.boards;
  return { boards: Object.keys(boards).length, measured: Object.keys(read).length };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = ['data/retail-ground/shop-templates.json', ...(process.argv.includes('--publish') ? ['public/data/extracts/amsterdam/shop-templates.json'] : [])];
  for (const f of files) {
    const out = JSON.parse(fs.readFileSync(f, 'utf8'));
    const r = foldBoards(out);
    fs.writeFileSync(f, JSON.stringify(out));
    console.log(`${f}: ${r.boards} boards of ${r.measured} measured`);
  }
}
