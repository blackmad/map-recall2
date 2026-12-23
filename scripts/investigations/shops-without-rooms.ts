/**
 * Job B fault 2 (shops-without-rooms), branch mistral/investigations, 2026-12-23.
 *
 * Citywide count of custom buildings (pands covered by a bespoke GLB model, public/canal-drive/models/covers.json)
 * that have shops at their address but no live shop interior. Mechanism (src/canalRecall/modelFronts.ts, lane
 * shop-interiors-20261211, `?modelFronts=1` off by default): a template shop whose pand a bespoke model covers
 * draws NO front while the model shows — the model's own glass (plain grey) is all the rider sees, and no room
 * is drawn unless the pand has live retail bays (public/data/extracts/amsterdam/retail-bays.json) or a bespoke
 * room (bespoke-rooms.json). The file's own comment counted 571 template pands under bespoke models on
 * 2026-12-12; this script recounts from the current extracts.
 *
 *   node --import tsx scripts/investigations/shops-without-rooms.ts [--json=docs/investigations/shops-without-rooms.json]
 *
 * Case study: Jodenbreestraat 11 = pand 0363100012185418 (BAG VBO 0363010000980007, 701 m2 winkelfunctie,
 * bouwjaar 1996, status Verbouwing), covered by the bespoke model `jodenbreestraat-11`
 * (public/canal-drive/models/jodenbreestraat-11.glb). The model bakes its own shop signs (materials
 * sign-label-gold/stone/dark) and white window frames (materials white/frame) into the GLB, and its glass
 * material draws the plain grey panes; the pand has no retail bays and no bespoke room, so no live interior.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

const covers = read('public/canal-drive/models/covers.json');
const bays = read('public/data/extracts/amsterdam/retail-bays.json');
const rooms = read('public/data/extracts/amsterdam/bespoke-rooms.json');
const templates = read('public/data/extracts/amsterdam/shop-templates.json');
const anchors = read('public/data/extracts/amsterdam/shop-anchors.json');

const strip = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
// pands with a drawn template row (the modelFronts case): buildings[] or units[] in the published extract
const rowPands = new Set<string>([...Object.keys(templates.buildings ?? {}), ...Object.keys(templates.units ?? {})].map(strip));
// pands with any shop evidence (a mapped shop POI inside the footprint)
const anchorPands = new Set<string>(Object.keys(anchors.buildings ?? {}).map(strip));
// pands with a live interior
const bayPands = new Set<string>(Object.keys(bays.bays ?? {}));
const roomPands = new Set<string>(Object.keys(rooms.pands ?? {}));

// covered pands -> model name
const modelOf = new Map<string, string>();
for (const [model, rec] of Object.entries(covers.models as Record<string, { p?: string[] }>)) {
  for (const p of rec.p ?? []) if (!modelOf.has(p)) modelOf.set(p, model);
}

interface Row { pand: string; model: string; lng: number; lat: number; row: boolean; anchor: boolean }
const rows: Row[] = [];
for (const [pand, model] of modelOf) {
  const hasRow = rowPands.has(pand), hasAnchor = anchorPands.has(pand);
  if (!hasRow && !hasAnchor) continue; // no shop at the address
  if (bayPands.has(pand) || roomPands.has(pand)) continue; // has a live interior
  // coordinates: the template row anchor, else the first shop anchor point
  let lng = 0, lat = 0;
  const b = templates.buildings?.[`NL.IMBAG.Pand.${pand}`];
  const u = templates.units?.[`NL.IMBAG.Pand.${pand}`];
  const a = anchors.buildings?.[`NL.IMBAG.Pand.${pand}`];
  if (b) { lng = b[1]; lat = b[2]; }
  else if (u?.length) { lng = (u[0][1] + u[0][3]) / 2; lat = (u[0][2] + u[0][4]) / 2; }
  else if (a?.length) { lng = a[0][0]; lat = a[0][1]; }
  rows.push({ pand, model, lng: +lng.toFixed(6), lat: +lat.toFixed(6), row: hasRow, anchor: hasAnchor });
}

const withRow = rows.filter(r => r.row);
const out = {
  rule: 'scripts/investigations/shops-without-rooms.ts: covers.json models x shop evidence minus retail-bays/bespoke-rooms',
  date: '2026-12-23',
  coveredPands: modelOf.size,
  coveredWithShopEvidence: rows.length,
  withTemplateRow: withRow.length,
  withAnchorOnly: rows.length - withRow.length,
  withLiveInteriorExcluded: { bays: bayPands.size, bespokeRooms: roomPands.size },
  worst20: [...withRow].sort((a, b) => a.model.localeCompare(b.model)).slice(0, 20),
  jodenbreestraat11: rows.find(r => r.pand === '0363100012185418') ?? null,
  byModel: rows.reduce((m, r) => ((m[r.model] = (m[r.model] ?? 0) + 1), m), {} as Record<string, number>),
};
console.log(JSON.stringify({ ...out, worst20: undefined, byModel: Object.entries(out.byModel).sort((a, b) => b[1] - a[1]).slice(0, 10) }, null, 1));
console.log('sample (template-row pands):'); for (const r of withRow.slice(0, 20)) console.log(`  ${r.pand} ${r.model} ${r.lng},${r.lat}`);
if (flag('json')) writeFileSync(flag('json')!, JSON.stringify(out, null, 1));
