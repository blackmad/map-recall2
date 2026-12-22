// The herring stalls (David, 2026-12-22). OpenStreetMap maps about 90 fish shops and stands in the city box; the ones
// here are the free-standing stalls that the 2025 panoramas or the 2026 aerial photo show and that the game did not have
// yet (Frens, Stubbe's and Jonk are landmark models of their own, scripts/landmarks/kiosk-*-builder.ts).
// Place, size and front are read off the aerial photo and the panoramas. They are drawn open, as in the day: hatch up,
// herring on the counter, flags out.
import { IconSoup, offsetFrom, type IconArrays, type V } from './soup';

export interface FishStall {
  id: string; name: string; at: [number, number];
  /** Compass bearing the counter faces; width along the counter and depth, metres. */
  bearing: number; width: number; depth: number;
  /** Walls, the band under the counter, the hatch's stripe and the sign's letters. */
  wall: string; band: string; stripe: string; letters: string;
  /** The register's plain box for the same stall, hidden while this one stands (BAG pand). */
  pand?: string;
}
const RED = '#cf3b36', BLUE = '#2b5aa6', WHITE = '#f3f2ec';

export const FISH_STALLS: readonly FishStall[] = [
  { id: 'henks', name: "Henk's Haring", at: offsetFrom(52.37180, 4.89579, -0.1, -0.3), bearing: 21, width: 4.2, depth: 2.6, wall: WHITE, band: BLUE, stripe: RED, letters: RED },
  { id: 'naatje', name: 'Haring Naatje', at: offsetFrom(52.39141, 4.94262, 0.3, -0.3), bearing: 23, width: 5, depth: 3, wall: '#dfe9ee', band: BLUE, stripe: BLUE, letters: BLUE },
  { id: 'kras', name: 'Kras Haring', at: offsetFrom(52.37123, 4.91588, -0.4, 0.2), bearing: 240, width: 4, depth: 3.6, wall: '#a9937c', band: '#8b7763', stripe: RED, letters: '#2c2f33' },
  { id: 'simon', name: 'Simon en Simon', at: offsetFrom(52.36221, 4.89915, 0.2, 0.6), bearing: 254, width: 4.6, depth: 2.4, wall: WHITE, band: '#27407a', stripe: RED, letters: RED, pand: 'NL.IMBAG.Pand.0363100012182593' },
  { id: 'evert', name: "Evert's Vishuisje", at: offsetFrom(52.36902, 4.87124, 0.4, 0.6), bearing: 246, width: 4.4, depth: 4, wall: WHITE, band: '#c9ced0', stripe: BLUE, letters: RED },
  { id: 'gigant', name: 'Haringkar de Gigant', at: offsetFrom(52.37420, 4.88391, -0.1, -0.2), bearing: 184, width: 4.4, depth: 3.4, wall: '#e8e9e6', band: '#c07a45', stripe: BLUE, letters: BLUE, pand: 'NL.IMBAG.Pand.0363100012174407' },
  { id: 'luckys', name: "Lucky's Vispaleis", at: offsetFrom(52.33442, 4.95838, -1.2, -0.9), bearing: 313, width: 6, depth: 2.6, wall: WHITE, band: RED, stripe: RED, letters: BLUE },
  { id: 'zeemeeuw', name: 'De Zeemeeuw', at: offsetFrom(52.39062, 4.92512, 1.1, 0), bearing: 275, width: 8, depth: 3, wall: '#e9eff2', band: BLUE, stripe: BLUE, letters: BLUE, pand: 'NL.IMBAG.Pand.0363100012254205' },
  { id: 'haring-zo', name: 'Haring & Zo', at: [4.89047, 52.37267], bearing: 284, width: 4.2, depth: 2.6, wall: '#4a5a6b', band: '#3a4654', stripe: RED, letters: BLUE },
  { id: 'haarlemmerplein', name: 'Hollandse Nieuwe', at: offsetFrom(52.38484, 4.88382, 0.3, -3), bearing: 45, width: 3.6, depth: 2.3, wall: WHITE, band: '#3a66a8', stripe: BLUE, letters: RED },
];

export const STALL_H = 2.55, SIGN_H = 0.62, COUNTER_H = 1.05;
/** The sign board's front face, in the stall's frame (x along the counter, +y toward the customer): the layer letters it. */
export function signRect(s: FishStall): { x: number; y: number; z: number; width: number; height: number } {
  return { x: 0, y: s.depth / 2 + 0.03, z: STALL_H + 0.2 + SIGN_H / 2, width: Math.min(s.width - 0.7, 4.4), height: SIGN_H };
}

function flag(b: IconSoup, x: number, y: number, z: number, side: number): void {
  const top: V = [x + side * 0.5, y + 0.25, z + 1.75];
  b.bar([x, y, z - 0.4], top, 0.05, '#e4e2da', 3);
  // Red, white and blue cloth hanging from the raked pole, with a soft fold in the middle.
  const at = (u: number, v: number): V => [top[0] - side * 0.16 * v + side * 0.95 * u, top[1] - 0.08 * v + Math.sin(u * 5) * 0.09, top[2] - 0.62 * v - 0.32 * u];
  [RED, WHITE, BLUE].forEach((hex, i) => { for (let k = 0; k < 3; k++) b.sheet(at(k / 3, (i + 1) / 3), at((k + 1) / 3, (i + 1) / 3), at((k + 1) / 3, i / 3), at(k / 3, i / 3), hex); });
}
function herring(b: IconSoup, x: number, y: number, z: number): void {
  b.bar([x, y - 0.13, z], [x, y + 0.1, z], 0.075, '#b9c6cf', 4, 0.05);
  b.bar([x, y - 0.1, z + 0.02], [x, y + 0.05, z + 0.02], 0.055, '#e3a291', 4);
  b.box(x - 0.045, y + 0.1, z - 0.015, x + 0.045, y + 0.17, z + 0.015, '#8fa0ab');
}

/** The stall in metres: x along the counter, +y toward the customer, z up. */
export function stallModel(s: FishStall): IconArrays {
  const b = new IconSoup(), w = s.width / 2, d = s.depth / 2, h = STALL_H, t = 0.1, c = COUNTER_H, head = 2.25;
  // Shell: floor plinth, back and side walls, the front below the counter and above the hatch; the inside is lit and pale.
  b.box(-w + 0.06, -d + 0.06, 0, w - 0.06, d - 0.06, 0.14, '#55595a');
  b.box(-w, -d, 0.12, w, -d + t, h, s.wall);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -w : w - t; b.box(x0, -d + t, 0.12, x0 + t, d, h, s.wall);
    b.box(side * w - 0.02, -d + 0.05, 0.12, side * w + 0.02, d - 0.05, 0.75, s.band);
  }
  b.box(-w + t, d - t, 0.12, w - t, d, c, s.band); b.box(-w + t, d - t, head, w - t, d, h, s.wall);
  b.box(-w + 0.06, d - 0.02, 0.82, w - 0.06, d + 0.03, 0.92, WHITE);
  b.box(-w + t, -d + t, c, w - t, -d + t + 0.03, h, '#e6d9bd');
  b.box(-w + 0.3, -d + t + 0.03, 1.25, w - 0.3, -d + 0.42, 1.32, '#c9ced0'); b.box(-w + 0.3, -d + t + 0.03, 1.72, w - 0.3, -d + 0.38, 1.77, '#a37b50');
  const jars = [RED, '#e9b93d', '#5b8f55', WHITE, '#e07f3b'];
  for (let i = 0, x = -w + 0.5; x < w - 0.45; x += 0.34, i++) b.box(x, -d + 0.18, 1.77, x + 0.17, -d + 0.33, 1.97 + (i % 3) * 0.05, jars[i % jars.length]);
  // Counter of bright steel, ice trays with the herring in a row, onions, gherkins and a lemon.
  b.box(-w + 0.02, d - 0.55, c, w - 0.02, d + 0.3, c + 0.07, '#cfd6d8');
  const z = c + 0.07, trays = Math.max(2, Math.floor((s.width - 0.6) / 1.05)), step = (s.width - 0.5) / trays;
  for (let k = 0; k < trays; k++) {
    const x0 = -w + 0.25 + k * step + 0.05, x1 = x0 + step - 0.1;
    b.box(x0, d - 0.4, z, x1, d + 0.12, z + 0.07, '#f7fafb', '#e3eef2');
    if (k % 3 === 2) { // the garnish tray
      for (let i = 0; i < 6; i++) { const x = x0 + 0.1 + i * (x1 - x0 - 0.2) / 5; b.box(x - 0.05, d - 0.3 + (i % 2) * 0.18, z + 0.07, x + 0.05, d - 0.18 + (i % 2) * 0.18, z + 0.13, ['#e8c738', '#5d8b3f', '#f4efe2'][i % 3]); }
    } else for (let x = x0 + 0.1; x < x1 - 0.06; x += 0.125) herring(b, x, d - 0.14, z + 0.115);
  }
  // The hatch, propped up as the awning, with its striped edge.
  const out = 1.25, z0 = head + 0.12, z1 = head + 0.3, stripes = Math.max(6, Math.round(s.width / 0.45));
  for (let k = 0; k < stripes; k++) {
    const xa = -w + k * s.width / stripes, xb = -w + (k + 1) * s.width / stripes, hex = k % 2 ? WHITE : s.stripe;
    b.sheet([xa, d, z0], [xa, d + out, z1], [xb, d + out, z1], [xb, d, z0], hex, hex);
    b.sheet([xa, d + out, z1 - 0.24], [xb, d + out, z1 - 0.24], [xb, d + out, z1], [xa, d + out, z1], hex);
  }
  for (const side of [-1, 1]) b.bar([side * (w - 0.08), d, 1.65], [side * (w - 0.08), d + out - 0.1, z1], 0.05, '#c5cacb', 3);
  // Roof slab, the sign on it and the two flags.
  b.box(-w - 0.12, -d - 0.12, h, w + 0.12, d + 0.16, h + 0.16, '#e9e9e4', '#b9bdbd');
  const sign = signRect(s);
  b.box(-sign.width / 2 - 0.06, sign.y - 0.12, h + 0.16, sign.width / 2 + 0.06, sign.y - 0.02, sign.z + SIGN_H / 2 + 0.06, WHITE);
  b.box(-0.55 * w, -d + 0.4, h + 0.16, -0.55 * w + 0.8, -d + 1, h + 0.6, '#c3c8c9');
  for (const side of [-1, 1]) flag(b, side * (w - 0.1), d + 0.1, h, side);
  // Two standing tables and the price board on the pavement.
  for (const side of [-1, 1]) {
    const x = side * w * 0.5, y = d + 2.05;
    b.drum(x, y, 0, 0.04, 0.26, '#4b5053', 8); b.bar([x, y, 0.04], [x, y, 1.06], 0.07, '#8b9092', 6); b.drum(x, y, 1.06, 1.1, 0.36, '#c49a62', 12);
  }
  const bx = w + 0.55, by = d + 0.75;
  for (const side of [-1, 1]) b.sheet([bx - 0.3, by + side * 0.24, 0], [bx + 0.3, by + side * 0.24, 0], [bx + 0.3, by, 0.98], [bx - 0.3, by, 0.98], '#33383a');
  for (const [z2, hex] of [[0.72, WHITE], [0.55, '#e9b93d'], [0.38, WHITE]] as const) { const y = by + 0.24 * (1 - z2 / 0.98) + 0.02; b.sheet([bx - 0.2, y, z2 - 0.04], [bx + 0.2, y, z2 - 0.04], [bx + 0.2, y - 0.01, z2 + 0.03], [bx - 0.2, y - 0.01, z2 + 0.03], hex); }
  return b.done();
}
