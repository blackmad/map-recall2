export { VONDEL_VAN_EYCK } from './vondelVanEyck';
export { DIERENCAPEL } from './dierencapel';
export { WESTERPARK_FRAME, WESTERPARK_STONES } from './westerpark';
export type { PlayPart, PlayPlace } from './types';
import { DIERENCAPEL } from './dierencapel';
import { VONDEL_VAN_EYCK } from './vondelVanEyck';
import { WESTERPARK_FRAME, WESTERPARK_STONES } from './westerpark';
import type { PlayPlace } from './types';
export const PLAY_PLACES: readonly PlayPlace[] = [VONDEL_VAN_EYCK, DIERENCAPEL, WESTERPARK_FRAME, WESTERPARK_STONES];
