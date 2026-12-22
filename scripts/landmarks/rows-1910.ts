/** Every street written in the words of amsterdam-1910-row.ts, by model id. */
import type {BuildingTools} from './cultural-builders';
import {ADMIRAAL} from './admiraal-builder';
import {DA_COSTAKADE} from './da-costakade-builder';
import {MARNIXSTRAAT} from './marnixstraat-builder';
import {SARPHATISTRAAT} from './sarphatistraat-builder';
import {WETERINGSCHANS} from './weteringschans-builder';
import {ZEEBURGERDIJK} from './zeeburgerdijk-builder';

export const ROWS_1910: Record<string, (w: number, d: number, b: BuildingTools) => void> = {...ADMIRAAL, ...ZEEBURGERDIJK, ...DA_COSTAKADE, ...WETERINGSCHANS, ...MARNIXSTRAAT, ...SARPHATISTRAAT};
