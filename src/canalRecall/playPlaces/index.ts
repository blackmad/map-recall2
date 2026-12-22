export { VONDEL_VAN_EYCK } from './vondelVanEyck';
export { DIERENCAPEL } from './dierencapel';
export type { PlayPart, PlayPlace } from './types';
import { DIERENCAPEL } from './dierencapel';
import { VONDEL_VAN_EYCK } from './vondelVanEyck';
import type { PlayPlace } from './types';
export const PLAY_PLACES: readonly PlayPlace[] = [VONDEL_VAN_EYCK, DIERENCAPEL];
