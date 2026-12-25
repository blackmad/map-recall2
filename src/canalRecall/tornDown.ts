// Buildings the register no longer lists. The register (BAG) drops a pand once the city reports it torn down; our building
// tiles are older, so the game kept drawing it, sometimes with its replacement standing in the same place. Pure;
// scripts/remove-torn-down.ts asks the register and takes them out of the tiles.

/** A register building standing on (part of) the outline of one that is gone. */
export interface Successor { id: string; status: string; /** Share of the old outline it covers. */ share: number; /** We draw it already. */ drawn: boolean }
export type Fate =
  /** Nothing stands there now. */ | 'empty'
  /** The new building is drawn too: two buildings in one place. */ | 'drawn-twice'
  /** The new one has a permit or is being built. */ | 'building-site'
  /** The new one is in use but not in our tiles: the old one stays until its outline is there. */ | 'held';

/** Under this share of the old outline a neighbour only touches it. */
export const SUCCESSOR_MIN_SHARE = 0.1;

export function fateOf(successors: readonly Successor[]): Fate {
  const real = successors.filter(s => s.share > 0), total = real.reduce((n, s) => n + s.share, 0);
  if (total < SUCCESSOR_MIN_SHARE) return 'empty';
  const share = (test: (s: Successor) => boolean): number => real.filter(test).reduce((n, s) => n + s.share, 0) / total;
  if (share(s => s.drawn) >= 0.4) return 'drawn-twice';
  return share(s => /^(Bouwvergunning verleend|Bouw gestart)$/.test(s.status)) > 0.5 ? 'building-site' : 'held';
}

/** The register's 16 digits in a tile feature's id (a whole building or a piece of one); null for one from OSM. */
export const registerIdOf = (featureId: unknown): string | null => /(?:^|:)NL\.IMBAG\.Pand\.(\d{16})(?=$|:)/.exec(String(featureId ?? ''))?.[1] ?? null;

/** The buildings of scripts/data/torn-down.json that the tiles leave out, as tile ids: all but the held ones. */
export const leftOut = (list: { buildings: Record<string, { fate: string }> }): Set<string> =>
  new Set(Object.entries(list.buildings).filter(([, b]) => b.fate !== 'held').map(([id]) => `NL.IMBAG.Pand.${id}`));
