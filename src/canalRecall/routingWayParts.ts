// Lane shops-onesource-20261211 (the Leidsestraat FEBO, OSM node 2138577015): a streets-routing.json entry is one name's
// ways merged, `path` its first part only and `paths` every part (3,610 of 47,532 entries have more than one; 25,071
// parts sat past the first). Readers that walked `path` alone lost most of a split street: the retail build's street set
// had no Leidsestraat between Leidseplein and Prinsengracht, so every shop there was hosted `front: 'nearest'` and its
// front went on a wall no rider sees. Pure.

/** A streets-routing.json way: [lat, lng] points. */
export type RoutingWay = { path: ReadonlyArray<readonly [number, number]>; paths?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> };

/** Every part of a routing way: `paths` when it has them, else `path`. */
export function routingWayParts(w: RoutingWay): ReadonlyArray<ReadonlyArray<readonly [number, number]>> {
  return w.paths && w.paths.length ? w.paths : [w.path];
}

/** Every segment of every part, as [a, b] point pairs ([lat, lng]). */
export function* routingWaySegments(w: RoutingWay): Generator<readonly [readonly [number, number], readonly [number, number]]> {
  for (const part of routingWayParts(w)) for (let i = 1; i < part.length; i++) yield [part[i - 1], part[i]] as const;
}

/** Each way split into one record per part (`path` that part, no `paths`), for readers written against `path`. */
export function routingWayRecords<W extends RoutingWay>(ways: readonly W[]): Array<Omit<W, 'paths'> & { path: W['path'] }> {
  const out: Array<Omit<W, 'paths'> & { path: W['path'] }> = [];
  for (const w of ways) { const { paths: _p, ...rest } = w; for (const part of routingWayParts(w)) out.push({ ...rest, path: part } as Omit<W, 'paths'> & { path: W['path'] }); }
  return out;
}
