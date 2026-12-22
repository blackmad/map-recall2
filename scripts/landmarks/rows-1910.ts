/** Every street written in the words of amsterdam-1910-row.ts, by model id. */
import type {BuildingTools} from './cultural-builders';
import {ADMIRAAL} from './admiraal-builder';
import {BEETHOVENSTRAAT} from './beethovenstraat-builder';
import {FERDINAND_BOLSTRAAT} from './ferdinandbolstraat-builder';
import {DA_COSTAKADE} from './da-costakade-builder';
import {MARNIXSTRAAT} from './marnixstraat-builder';
import {MARNIXSTRAAT_2} from './marnixstraat-2-builder';
import {SARPHATISTRAAT} from './sarphatistraat-builder';
import {SPAARNDAMMERSTRAAT} from './spaarndammerstraat-builder';
import {WETERINGSCHANS} from './weteringschans-builder';
import {WETERINGSCHANS_2} from './weteringschans-2-builder';
import {ZEEBURGERDIJK} from './zeeburgerdijk-builder';

export const ROWS_1910: Record<string, (w: number, d: number, b: BuildingTools) => void> = {...ADMIRAAL, ...ZEEBURGERDIJK, ...DA_COSTAKADE, ...WETERINGSCHANS, ...MARNIXSTRAAT, ...SARPHATISTRAAT, ...WETERINGSCHANS_2, ...MARNIXSTRAAT_2, ...SPAARNDAMMERSTRAAT, ...BEETHOVENSTRAAT, ...FERDINAND_BOLSTRAAT};
