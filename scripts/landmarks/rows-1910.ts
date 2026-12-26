/** Every street written in the words of amsterdam-1910-row.ts, by model id. */
import type {BuildingTools} from './cultural-builders';
import {ADMIRAAL} from './admiraal-builder';
import {BEETHOVENSTRAAT} from './beethovenstraat-builder';
import {FERDINAND_BOLSTRAAT} from './ferdinandbolstraat-builder';
import {OVERTOOM} from './overtoom-builder';
import {OVERTOOM_10} from './overtoom-10-builder';
import {OVERTOOM_5} from './overtoom-5-builder';
import {OVERTOOM_109} from './overtoom-109-builder';
import {OVERTOOM_219} from './overtoom-219-builder';
import {OVERTOOM_337} from './overtoom-337-builder';
import {OVERTOOM_391} from './overtoom-391-builder';
import {OVERTOOM_429} from './overtoom-429-builder';
import {OVERTOOM_471} from './overtoom-471-builder';
import {OVERTOOM_200} from './overtoom-200-builder';
import {OVERTOOM_306} from './overtoom-306-builder';
import {CONSTANTIJN} from './constantijn-builder';
import {DA_COSTAKADE} from './da-costakade-builder';
import {JAVASTRAAT} from './java-builder';
import {JAVASTRAAT_2} from './java-2-builder';
import {MARNIXSTRAAT} from './marnixstraat-builder';
import {MARNIXSTRAAT_2} from './marnixstraat-2-builder';
import {SARPHATISTRAAT} from './sarphatistraat-builder';
import {SPAARNDAMMERSTRAAT} from './spaarndammerstraat-builder';
import {WETERINGSCHANS} from './weteringschans-builder';
import {WETERINGSCHANS_2} from './weteringschans-2-builder';
import {ZEEBURGERDIJK} from './zeeburgerdijk-builder';

export const ROWS_1910: Record<string, (w: number, d: number, b: BuildingTools) => void> = {...ADMIRAAL, ...ZEEBURGERDIJK, ...CONSTANTIJN, ...DA_COSTAKADE, ...WETERINGSCHANS, ...MARNIXSTRAAT, ...SARPHATISTRAAT, ...WETERINGSCHANS_2, ...MARNIXSTRAAT_2, ...SPAARNDAMMERSTRAAT, ...BEETHOVENSTRAAT, ...FERDINAND_BOLSTRAAT, ...OVERTOOM, ...OVERTOOM_306, ...OVERTOOM_200, ...OVERTOOM_10, ...OVERTOOM_5, ...OVERTOOM_109, ...OVERTOOM_219, ...OVERTOOM_337, ...OVERTOOM_391, ...OVERTOOM_429, ...OVERTOOM_471, ...JAVASTRAAT, ...JAVASTRAAT_2};
