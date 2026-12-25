// Lane shop-small-fixes-20261211, cluster R12 (`?propGround=1`; notes 58196008, 317c9df6, Bilderdijkstraat: "bikes in
// the ground"). A shop's pavement props (parked bikes, crates, racks, buckets) were posed on the pand's base. The own
// engine lifts a building to its street-side relief (ownGround/placement.ts frontBase), but the pavement is drawn
// SIDEWALK_TOP (0.14 m: LIFT.raisedBase 0.03 + kerb 0.11) over that relief and may float up to 0.03 m more over hollows
// (roadSurfaces.ts DRAPE_TOL), so a bike lost its tyres under the paving. The props now stand on the pavement's top,
// as the street furniture does (streetFurniture/models.ts RIDE_BASE_LIFT_M 0.15, same reasoning). Pinned against
// SIDEWALK_TOP in shopPropGround.test.ts. Off: 0, every vertex as before.
import { propGroundOn } from './shopFixFlags.js';

/** The pavement's top over a building's base (m): SIDEWALK_TOP (0.14) and a centimetre. It was 0.17 for note 3f050446
 *  (a bike in the ground), whose shop really stood 15 cm under its own pavement: ownGround/shopBase.ts levels it now. */
export const PROP_PAVEMENT_LIFT_M = 0.15;
/** The lift the outside props take (0 with `?propGround=1` off). */
export const propPavementLift = (): number => (propGroundOn() ? PROP_PAVEMENT_LIFT_M : 0);
