/**
 * A domed roof clock tower (koepeltorentje met uurwerk): a polygonal drum standing on a roof, a cornice, a dome over it
 * and clock dials set in small gablets that break the foot of the dome on some facets. Pure plan and stage geometry in a
 * wall frame, no three.js, the convention of cornerTurret.ts:
 *   t  along the wall, from the viewer's left end, facing the wall from outside;
 *   o  out of the wall (0 = the wall plane; o < 0 is inside the building);
 *   y  up.
 *
 * Why (2026-11-28, landmarks r21-a, Weesperplein 4, the Diamantbeurs, G. van Arkel 1910-11): the building's signature
 * is the octagonal tower over the entrance bay with a copper dome carrying four round clock dials (register 518478:
 * "een octagonaal torentje met een ronde, met koper beklede, bekroning ... voorzien van vier ronde wijzerplaten").
 * cornerTurret.ts covers a corbelled oriel turret under a cone; a dome with dials in gablets is a different stack (the
 * dials stand above the drum cornice, inside the dome's silhouette), and builders drew it inline. This module returns
 * the drum facets (via turretFacets), which facets carry a dial, the dial centre and radius checked against the gablet,
 * and validates the stack. Nothing changes for models that do not call it.
 */
import {turretFacets, type TurretFacet} from './cornerTurret';

export interface ClockDomeSpec {
  /** Drum polygon: sides, apothem and plan centre in the wall frame (t, o). */
  sides: number;
  apothem: number;
  centre: [number, number];
  /** Drum walls from y0 (the roof it stands on) to y1 (the cornice). */
  drum: [number, number];
  /** Cornice band height over the drum top, and its projection beyond the apothem. */
  cornice: {h: number; out: number};
  /** Dome springing at drum[1] + cornice.h, rising `rise` to the crown; `finial` above the crown. */
  dome: {rise: number; finial: number};
  /** Clock dials: `count` dials on facets spaced evenly from the front (count divides sides), centre height, radius. */
  dials: {count: number; y: number; r: number};
  /** Facet 0 normal direction from the wall normal (radians, + towards +t). Default 0. */
  facing?: number;
}

export interface ClockDomePlan {
  facets: TurretFacet[];
  /** Facet indices carrying a dial gablet. */
  dialFacets: number[];
  spring: number;
  crown: number;
  top: number;
  /** Gablet: from the spring to `gabletTop`, as wide as the facet; the dial sits in it at `dialY`. */
  gabletTop: number;
  dialY: number;
}

/** Plan and stage stack of a domed clock tower; throws on an impossible stack. */
export function clockDome(s: ClockDomeSpec): ClockDomePlan {
  if (!(s.drum[1] > s.drum[0])) throw new Error('clockDome: drum must rise (y1 > y0)');
  if (!(s.cornice.h >= 0) || !(s.dome.rise > 0) || !(s.dome.finial >= 0)) throw new Error('clockDome: cornice >= 0, dome rise > 0, finial >= 0');
  if (!(s.dials.count >= 1) || s.sides % s.dials.count !== 0) throw new Error('clockDome: dial count must divide the number of sides');
  const facets = turretFacets({sides: s.sides, apothem: s.apothem, centre: s.centre, facing: s.facing ?? 0});
  const step = s.sides / s.dials.count;
  const dialFacets = Array.from({length: s.dials.count}, (_, k) => k * step);
  const spring = s.drum[1] + s.cornice.h, crown = spring + s.dome.rise;
  // a dial must clear the spring and fit the facet; the gablet rises 0.25 r above the dial and stays under the crown
  if (s.dials.y - s.dials.r < spring - 1e-9) throw new Error('clockDome: dial dips below the dome spring');
  if (2 * s.dials.r > facets[0].width + 1e-9) throw new Error('clockDome: dial wider than its facet');
  const gabletTop = s.dials.y + s.dials.r * 1.25;
  if (gabletTop > crown + 1e-9) throw new Error('clockDome: dial gablet rises past the crown');
  return {facets, dialFacets, spring, crown, top: crown + s.dome.finial, gabletTop, dialY: s.dials.y};
}
