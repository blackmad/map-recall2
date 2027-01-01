// What one landmark model changes when it arrives. The layer used to answer by going over every resident model again:
// their suppressed buildings, their highlight and their level of detail, so each arrival cost more the more models
// already stood there (2026-12-26: about 40 % of an arrival's time with 100 resident). Mostly only the newcomer changes.

import { landmarkHighlightStates, type EntryState, type LandmarkEntryLike, type LandmarkLike } from '../look/highlightLandmarks.ts';

export interface ArrivalInput<E extends LandmarkEntryLike> {
  entry: E & { arriving?: boolean; spec: { hostWallOpenings?: readonly unknown[] } };
  landmark: LandmarkLike | null | undefined;
  /** The highlight style keeps materials (look/highlight.ts): states are per entry. */
  keepMaterials: boolean;
  /** The layer composes the basemap's own building filter (the demo page). */
  managesBasemap: boolean;
}

/**
 * `suppression` 'own': the hidden buildings stay as they are, because the newcomer still dissolves in over the building it
 * replaces (they are applied when that ends). `light`: the state only the newcomer takes; null when it carries the
 * card's landmark, is a building-type area (lit per building), or the style tints materials: the whole set is lit again.
 */
export function arrivalPlan<E extends LandmarkEntryLike>({ entry, landmark, keepMaterials, managesBasemap }: ArrivalInput<E>): {
  suppression: 'own' | 'all'; light: EntryState | null;
} {
  const suppression = entry.arriving && !entry.spec.hostWallOpenings?.length && !managesBasemap ? 'own' : 'all';
  if (entry.spec.sceneFactory) return { suppression, light: null };
  if (!keepMaterials) return { suppression, light: landmark?.id ? null : 'plain' };
  const state: EntryState = landmarkHighlightStates([entry], landmark).states.get(entry) ?? 'plain';
  return { suppression, light: state === 'highlight' ? null : state };
}
