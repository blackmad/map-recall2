/** Five houses from five groups, each a line of the row kits: the trial of 28 December 2026. */
import {all, cornice, course, stripes} from '../../landmarks/amsterdam-1870-row';
import {b3, BARE, B, F, fl, hm, R, sh, tall, top} from '../../landmarks/amsterdam-1890-row';
import {bell, box, lid} from '../../landmarks/java-builder';
import {doors, win} from '../../landmarks/amsterdam-1910-row';
import {archPorch, keys, wedges, type LineHouse} from '../line.ts';

const A = [0.95, 2.35, 3.72], C = [0.95, 2.6, 4.2], D = [0.95, 2.45, 3.95], E = [1.2, 3.05, 5.0];
export const trial: LineHouse[] = [
  {id: 'red-doors-wedges', pand: '0363100012157692', W: 4.74, base: 0.7, tints: {brick: '#77604f', greyBrick: '#6a5547'},
    from: F(fl([[3.5, 5.3], [6.4, 8.1], [9.2, 11.0]], 0.3), 12.2, b3([0.9, 2.65, 4.3], 0.95, 9), sh(5.1, 'N'), {...BARE, band: true, foot: 3.25, r: [[tall(2.5), 1.75]]}), fromW: 5.1,
    sized: F(fl([[3.75, 5.55], [6.65, 8.45], [9.6, 11.25]], 0.3), 13.9, b3(A, 0.86, 9), sh(4.74, 'N'), {...BARE, band: true, foot: 3.3, r: [[tall(2.5), 2.35]]}),
    line: F(fl([[3.75, 5.55], [6.65, 8.45], [9.6, 11.25]]), 13.9, b3(A, 0.86, 9), hm([[0.25, 2]], [2.8, 3.65], {w: 0.78, y: [0.7, 2.6], leaf: 'red'}),
      {heads: ['flat', 'flat', 'flat'], gutter: 'coping', foot: 3.3, up: 0.5, r: [[tall(2.0, 1.05), 2.35]], more: all(cornice(13.9, 1.3), stripes(A, [4.95, 7.9, 10.7], 1.0), wedges(A, [5.55, 8.45, 11.25], 0.86), wedges([0.65, 1.5], [2.95], 0.8), wedges([3.2], [2.75], 1.6))})},
  {id: 'half-gable', pand: '0363100012144215', W: 7.18, base: 0.85, tints: {brick: '#6f5a54', greyBrick: '#5c4943'},
    from: F(fl([[4.6, 6.9], [8.4, 10.8]]), 11.9, [...b3([1.05, 2.05, 3.05], 0.8, 9), {t: 4.8, w: 0.9}], hm([[4.2, 1]], [1.05, 2.05, 3.05], {w: 0.85, y: [0.6, 3.2]}), {k: B, r: [[tall(2.6, 1.2), 2.05]], band: true, dormers: [4.8]}), fromW: 5.7,
    sized: F(fl([[3.55, 5.55], [6.55, 8.5], [9.55, 11.55]]), 12.6, [...b3([0.85, 2.65, 3.6], 0.9, 9), {t: 5.6, w: 0.9}], hm([[5.2, 1]], [0.85, 2.65, 3.6], {w: 0.95, y: [0.6, 2.55]}), {k: B, r: [[tall(2.6, 1.2), 0.95]], band: true, dormers: [5.6]}),
    line: F(fl([[3.55, 5.55], [6.55, 8.5], [9.55, 11.55]]), 12.6, [{t: 0.85, w: 1.05}, {t: 2.65, w: 0.93}, {t: 3.6, w: 0.93}, {t: 5.2, w: 0.58, raise: 0.4}, {t: 6.05, w: 0.58, raise: 0.4}], {doors: doors(4.85, 2, 'red', 0.8), windows: [win(0.85, 1.05, 0.7, 2.55), win(2.65, 0.93, 0.5, 2.55), win(3.6, 0.93, 0.5, 2.55)]},
      {heads: ['flat', 'flat', 'flat'], gutter: 'coping', foot: 2.95, up: 1.3, r: [[tall(1.7, 0.9), 0.95]], tops: [{m: 5.8, half: [], line: [[4.4, 13.2], [4.6, 13.75], [5.1, 13.95], [6.8, 15.75], [7.18, 15.35]], w: 0.5, at: 6.05, y: [12.65, 14.0], hoist: false, coping: 'ochre'}]})},
  {id: 'three-with-rails', pand: '0363100012155464', W: 5.12, base: 0.4, tints: {brick: '#70564f', greyBrick: '#604842'},
    from: F(fl([[4.9, 6.9], [7.7, 9.7], [10.8, 12.7]]), 13.9, b3([1.05, 2.5, 3.95], 1.05, 9), sh(5, 'N', 'green'), {...BARE, k: R, band: true, r: [[lid(2.1, 1.2), 2.5]]}), fromW: 5,
    sized: F(fl([[3.75, 5.8], [6.55, 8.7], [9.5, 11.6]]), 13.45, b3(C, 1.1, 9), sh(5.12, 'N', 'green'), {...BARE, k: R, band: true, r: [[lid(1.55, 1.2), 2.6]]}),
    line: F(fl([[3.75, 5.8], [6.55, 8.7], [9.5, 11.6]], 0.2), 13.45, b3(C, 1.1, 1, 1, 1.45), {paint: [[0.05, 5.07]], col: 'white', doors: [...doors(0.35, 1, 'dark', 0.85), ...doors(3.95, 1, 'dark', 0.85)], windows: [win(2.55, 2.3, 0.7, 2.9)]},
      {heads: ['arch', 'arch', 'flat'], gutter: 'coping', up: 0.6, iron: 0.14, r: [[lid(1.55, 1.2), 2.6]], more: all(cornice(13.45, 0.6), course([12.3], 'greyBrick', 0.1, 0.05))})},
  {id: 'balcony-stack', pand: '0363100012161420', W: 5.08, base: 0.6, left: -0.55, tints: {brick: '#755750', greyBrick: '#6b483f', red: '#6b483f'},
    from: F(fl([[4.6, 6.6], [8.0, 10.0]]), 11.6, b3([1.3, 3.2, 4.8], 1.0), hm([[0.9, 1]], [3.0, 4.6]), {k: B, r: [[box(2.7), 3.2]], up: 2.0}), fromW: 5.86,
    sized: F(fl([[4.45, 6.5], [7.8, 9.95], [11.25, 13.25]]), 15.1, b3(D, 1.05), hm([[0.5, 1]], [2.45, 3.95]), {k: B, r: [[box(2.7), 2.45]], up: 2.0}),
    line: F(fl([[4.45, 6.5], [7.8, 9.95], [11.25, 13.25]], 0.6), 15.1, b3(D, 1.05, 1, 0, 1.85), hm([], [2.45, 3.95], {w: 1.0, y: [0.75, 2.75]}),
      {heads: ['arch', 'arch', 'flat'], gutter: 'arcade', foot: 3.45, up: 0.5, r: [[lid(1.4, 1.1), 2.45]], more: archPorch(0.95, 1.35, 2.95)})},
  {id: 'banded-neck', pand: '0363100012152920', W: 6.01, base: 0.5, tints: {brick: '#6c4f48', greyBrick: '#573d38'},
    from: F(fl([[3.9, 6.1], [7.6, 9.8], [11.2, 13.3]]), 14.8, b3([1.0, 2.7, 4.8], 1.05), sh(5.7, 'R'), {k: R, band: true, r: [[bell(2.7), 2.7]]}), fromW: 5.7,
    sized: F(fl([[4.05, 6.4], [7.6, 9.9], [10.95, 13.35]]), 15.7, b3(E, 1.12), sh(6.01, 'R'), {k: R, band: true, r: [[bell(2.7), 3.05]]}),
    line: F(fl([[4.05, 6.4], [7.6, 9.9], [10.95, 13.35]], 0.35), 15.7, b3(E, 1.12, 1, 0, 2.1), hm([], [3.05, 5.0], {w: 1.12, y: [0.7, 2.85]}),
      {heads: ['arch', 'arch', 'arch'], gutter: 'blocks', foot: 3.5, up: 0.5, r: [[top([[1.35, 0.1], [1.2, 0.35], [0.85, 0.7], [0.82, 1.75], [1.15, 1.8], [1.15, 2.15]], [-0.75, 1.15], {w: 0.95, coping: 'ochre'}), 3.05]], more: all(stripes(E, [4.05, 5.85, 7.5, 9.3, 10.85, 12.7], 1.3), keys(E, [6.4, 9.9, 13.35], 1.12), course([14.6], 'greyBrick', 0.16), archPorch(1.15, 1.6, 3.3), stripes([1.15, 3.05, 5.0], [0.9, 2.0], 1.65))})},
];
