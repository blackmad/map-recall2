/**
 * The storeys of a building over a passage (buildingPassages.ts `passage:<id>:<i>` pieces). The tiles hold such a building
 * as parts: the ground beside the road, and a deck over it from an assumed headroom (3.5 or 4.5 m) to the roof. Each part
 * laid out its own storeys, so the windows over the road stood at other heights than those beside it, and the walls along
 * the road had windows the deck cut in half (David 2026-12-23 on Potvisstraat: "windows weird here"; 509 buildings).
 * Now the deck draws the storeys the whole building has, and starts on one of their floor lines where its storeys are known.
 * Pure, no DOM.
 */
import type { RunLayout } from './facadeLayout.js';

export const isPassageDeck = (id: string, baseM: number): boolean => baseM > 0.5 && id.startsWith('passage:');
/** Headroom a rider needs under a deck; the assumed 3.5 or 4.5 m is a guess, the floor line is the building's own. */
export const MIN_HEADROOM_M = 2.7;

/** The floor line of a building of equal storeys nearest the assumed headroom, never the roof. */
export function deckFloorM(heightM: number, storeys: number, headroomM: number): number {
  const storeyM = heightM / storeys;
  let floor = Math.max(1, Math.round(headroomM / storeyM));
  while (floor * storeyM < MIN_HEADROOM_M) floor++;
  return floor < storeys ? floor * storeyM : headroomM;
}

/** `whole` the wall laid out from the street; what of it shows over a deck `exposedM` high: its whole storeys, and under them the rest as `groundM`. */
export function deckLayout(whole: RunLayout | null, exposedM: number): RunLayout | null {
  if (!whole) return null;
  const storeys = Math.max(0, Math.min(whole.storeys, Math.floor(exposedM / whole.storeyM + 0.08)));
  const storeyM = storeys ? Math.min(whole.storeyM, exposedM / storeys) : whole.storeyM;
  return { ...whole, storeys, storeyM, groundM: Math.max(0, exposedM - storeys * storeyM), doorBays: [] };
}

/** A wall along a passage: its building's deck hangs over most of it. */
export function underDeck(cuts: ReadonlyArray<{ a0: number; a1: number; z0: number; other: string }> | undefined, baseM: number): boolean {
  return baseM < 0.5 && !!cuts && cuts.filter(c => c.z0 > baseM + 2 && c.other.startsWith('passage:')).reduce((s, c) => s + c.a1 - c.a0, 0) > 0.5;
}
