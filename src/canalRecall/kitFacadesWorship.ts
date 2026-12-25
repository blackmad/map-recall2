/**
 * Modern churches and mosques, read by eye off the city's street panoramas (2026-12-22, windowless-walls pass). worshipBuildings.ts gives a post-1960
 * worship building plain walls when its crops showed no window rows, so 17 of them stood in the city as blank boxes. Each entry is
 * one building seen from two or three sides: the wall's colour, its window rows, and any band of cladding under the roof. Heights are metres above
 * the ground, judged against doors and storeys. A wall that really is blank stays blank only where `blind` names it.
 *
 * Looked at and left out: 126000 (inside a housing block, not visible) and 155663 (behind trees).
 */
import type { KitFacade } from './kitFacades.js';
import type { KitWindowRow } from './landmarkKits.js';

type Row = [z0: number, z1: number, widthM: number, bayM: number, form?: 'ribbon' | 'round' | 'pointed'];
const rows = (list: Row[]): KitWindowRow[] => list.map(([z0, z1, widthM, bayM, form]) =>
  form === 'ribbon' ? { z0, z1, widthM, bayM, ribbon: true } : { z0, z1, widthM, bayM, head: form ?? 'flat' });
const church = (why: string, wallHex: string, list: Row[], more: Partial<KitFacade> = {}): KitFacade =>
  ({ why, wallHex, rows: rows(list), glassHex: '#3d464b', frameHex: '#5a5f60', cladding: [], ...more });

export const WORSHIP_FACADES: Readonly<Record<string, KitFacade>> = Object.fromEntries(Object.entries({
  '069508': church('yellow brick, three storeys of small yellow-framed windows', '#b48e5c', [[1.2, 2.2, 1.5, 4], [4.7, 6.3, 1.2, 4], [8, 9.6, 1.2, 4], [11.3, 12.9, 1.2, 4], [14.4, 16, 1.2, 4]], { frameHex: '#cdb765' }),
  '073895': church('synagogue of white block, few windows', '#b4b5b0', [[1, 2.3, 1.4, 5]], { frameHex: '#33475f' }),
  '080392': church('red-brown brick, tall windows from floor to roof edge', '#7d4e42', [[0.6, 5.2, 1.1, 2.8]], { frameHex: '#3a3d3f' }),
  '098124': church('brown brick, two storeys of wide windows', '#75655a', [[0.9, 2.7, 2.5, 3.4], [4.2, 6, 2.5, 3.4]], { frameHex: '#cfcabb' }),
  '100328': church('white brick, narrow windows and a strip under the roof edge', '#aba69b', [[0.4, 2.5, 0.45, 3.4], [3.05, 3.6, 2, 2.4, 'ribbon']]),
  '101255': church('dark ribbed brick, a strip of glass under a concrete roof band', '#5b4a44', [[3.7, 4.4, 2, 1.6, 'ribbon']],
    { cladding: [{ kind: 'panels', hex: '#8d8b83', z0: 4.6, pitchM: 6, rowM: 2, lineHex: '#77756e' }] }),
  '109328': church('Gunung Batu, yellow brick with narrow upright windows', '#a58c66', [[0.9, 3.6, 0.45, 1.7]], { frameHex: '#e0ddd2' }),
  '119483': church('low pavilion, glass and white panels between red posts', '#cbcac3', [[0.8, 2.9, 2, 1.5, 'ribbon']], { frameHex: '#e6e4dc' }),
  '120748': church('Andrieskerk, brown brick with a row of large windows high in the wall', '#75695a', [[5, 7.2, 1.9, 3.4]], { frameHex: '#a9aaa3', blind: [[4.868385, 52.331858]] }),
  '124248': church('red-brown brick under a strip of windows', '#6d4c42', [[3.4, 4.3, 2, 1.2, 'ribbon']], { frameHex: '#cfd2cc' }),
  '124586': church('striped brick wall, a strip of windows above it', '#8d7a6c', [[5.7, 7.2, 2, 1.2, 'ribbon']], { frameHex: '#cfcdc4' }),
  '125533': church('Taibah mosque, white brick with three rows of pointed windows', '#cdd3d6', [[0.6, 3, 1.8, 3.3, 'pointed'], [3.9, 5.6, 1.8, 3.3], [6.2, 8.7, 1.8, 3.3, 'pointed']], { frameHex: '#eef0f0', glassHex: '#4c5f62' }),
  '134386': church('Weerenkapel, white walls, a strip of windows under a green roof band', '#dcdcd6', [[2.7, 3.4, 2, 1.4, 'ribbon']],
    { frameHex: '#2d3432', cladding: [{ kind: 'boards', hex: '#23604c', z0: 3.6, pitchM: 0.4 }] }),
  '146056': church('Jewish cultural centre, white brick with a strip of windows upstairs', '#c6caca', [[4.9, 6.4, 2, 1.7, 'ribbon']], { frameHex: '#7f8a8c' }),
  '161733': church('village church, brown brick with tall round-headed windows', '#7d5c4b', [[2.6, 6.6, 1.5, 4.2, 'round']], { frameHex: '#d8d5ca' }),
  '239394': church('Koninkrijkszaal, dark brick under a strip of glass', '#5f4841', [[3.3, 4.3, 2, 1.3, 'ribbon']], { frameHex: '#b9c0bb' }),
  '240297': church('Wi Eegi Kerki, pale brick with a few wide windows', '#b8b2a8', [[0.9, 2.3, 2.4, 8]], { frameHex: '#4a4d4e' }),
  '241807': church('Taqwa mosque, white with windows at street level and under the roof', '#e0e2e1', [[0.6, 2.3, 1.8, 4], [5.5, 6.8, 2, 1.4, 'ribbon']], { frameHex: '#5c686c' }),
}).map(([pand, f]) => [`NL.IMBAG.Pand.0363100012${pand}`, f]));
