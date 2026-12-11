// Drape seal (lane feedback-late-20261211; GROUND_TRIALS `drapeSeal`, on by default, `?drapeSeal=0` off): the survey polygons' adaptive drape
// (roadSurfaces.ts drapeAdaptive) left T-junctions, and the cracks along them showed the clear colour through the ground.
//
// David 2026-12-11 on Nicolaas Beetsstraat at the Kinkerstraat (17b8da22, 52.36569 4.86544): "what are these lines".
// Thin pale-blue lines ran diagonally across the klinker carriageway and the Ten Katestraat paving (a631e11d): the long
// internal edges of a polygon's earcut. drapeAdaptive splits each triangle at its longest edge on its own test, so a
// triangle that split put a vertex (on the relief) on an edge its neighbour drew straight; the land is culled under the
// survey, so the sliver between showed the sky. The land grid's float bound (`?floatBound=0` turns it off, lane G1 item
// D) creases the surface at half steps and made the splits, and so the cracks, common: with floatBound=0 the lines go.
//
// The seal: the leaves of a call are kept, and a leaf whose edge carries another leaf's split points (recursively, the
// splits are at midpoints) is fanned from the corner opposite that edge through them, each piece then sealed against its
// own edges, so both sides share every vertex position. A split point takes the polygon's own height (a neighbour
// across a deck end drapes on another surface: OSM7377715), and the corner fan keeps the leaf's height over the edge
// (a centroid fan cut thirds-high shards: the overschiestraat and sportparklaan shard pins, gate round 45). Leaves
// without one draw as before; with the trial off nothing changes.

/** The split points of every polygon a build drapes ("x,y" → z), and their leaves' emission, run after all are split. */
export interface DrapeSealCtx { splitAt: Map<string, number>; jobs: (() => void)[] }
