// The page's address switches (`?name=value`), parsed once per address. Switches read inside a frame (glass, fog, a
// building's base) parsed the whole address on every call: about 250 ms of a 30 s phone ride.

let parsedFrom: string | null = null;
let parsed: URLSearchParams | null = null;

/** The parameters of `search`. Shared and remembered for the last address asked about: read them, never change them. */
export function urlParams(search: string): Pick<URLSearchParams, 'get' | 'has'> {
  if (parsed === null || search !== parsedFrom) { parsed = new URLSearchParams(search); parsedFrom = search; }
  return parsed;
}
