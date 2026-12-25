/**
 * Validator for `kind: "large"` intents (schema in intent.ts, `LargeBuildingIntent`). Same contract as the canal-house
 * validator: names, counts and component switches only; no coordinate or metric field anywhere. Wall surfaces are
 * checked against the facts when the fit runs (`fitLarge`), not here.
 */
import {julietRailsProblems, windowHeadsProblems} from '../blockBuilding/windowTrim.ts';
import {arcadePiersProblems} from '../blockBuilding/arcadePiers.ts';
import {windowBoxProblems} from '../blockBuilding/windowBox.ts';
import {galleryProblems} from '../blockBuilding/gallery.ts';
import {boxBalconyProblems} from '../blockBuilding/boxBalcony.ts';
import {balconyBandsProblems} from '../blockBuilding/balconyBands.ts';
import {stackedBlocksProblems} from '../blockBuilding/stackedBlocks.ts';
import {signBoardsProblems} from '../blockBuilding/signBoards.ts';
import {bowBalconyProblems} from '../blockBuilding/bowBalcony.ts';
import {signsProblems, terracesProblems, wallLightsProblems} from '../blockBuilding/wallFeatures.ts';
import {claddingProblems} from './claddingIntent.ts';
import {wallFamilyProblems} from './wallFamily.ts';
import {FLOOR_BAND_LIMITS} from '../blockBuilding/components.ts';
import {blankWallsProblems} from './otherWalls.ts';
import {GROUP_WALL_MATERIALS, LARGE_HOUSE_CROWNS, LARGE_HOUSE_DRESS_KEYS, OTHER_LIKE_FRONTS, OTHER_WINDOW_GRID, ROOF_MATERIALS, SOURCE_KINDS, SWATCHES, WALL_MATERIALS, validateIntent, type BuildingIntent, type LargeBuildingIntent} from './intent.ts';
import {LARGE_GROUNDS, LARGE_SYSTEMS, LARGE_WINDOWS} from '../blockBuilding/systems.ts';
import {ARCH_KINDS} from '../blockBuilding/arch.ts';
import {stoneDressingsProblems} from './stoneDressingsIntent.ts';
import {ribbonStoreysProblems} from './ribbonStoreysIntent.ts';
import {loggiaLookProblems} from '../blockBuilding/loggia.ts';
import {facePanelsProblems} from '../blockBuilding/facePanels.ts';
import {residentialGroundProblems} from '../blockBuilding/residentialGround.ts';
import {HOUSE_COMPONENT_KEYS, HOUSE_GROUNDS, hasHouseComponents, houseAsWall} from './houseComponents.ts';

const COORDINATE_KEYS = /^(x|y|z|left|right|top|bottom|width|height|depth|offset|position|coordinates|ring|vertices|plane)(M)?$|M$/;
const WALL_KEYS = ['wallSurfaces', 'street', 'mainSurface', 'system', 'storeys', 'alignWith', 'baysPerStorey', 'ground', 'windows', 'entrance', 'signage', 'garageDoors', 'garageBays', 'stringCourses', 'cornice', 'piers', 'balconies', 'blankStoreys', 'glazedStoreys', 'police', 'palette', 'arches', 'hoist', 'sills', 'frames', 'deepBars', 'nameBoards', 'crosses', 'curve', 'wallMaterial', 'tiltedBays', 'screen', 'stoneStoreys', 'brickStoreys', 'pilasters', 'lantern', 'gateways', 'hallDoors', 'windowShape', 'windowPattern', 'hand', 'hall', 'columns', 'wallSplit', 'arcade', 'glazing', 'courses', 'souterrain', 'spandrels', 'floorBands', 'groundFactor', 'shell', 'openBays', 'meshScreen', 'loggias', 'plinth', 'houses', 'dressings', 'windowGroup', 'storeyShapes', 'cladding', 'arcadePiers', 'windowBox', 'storeyFactors', 'gallery', 'mansard', 'signBoards', 'falseFront', 'sideLight', 'bayWindows', 'loggiaBands', 'groundPiers', 'boxBalconies', 'stackedBlocks', 'balconyBands', 'wallFamily', 'ribbonStoreys', 'signs', 'wallLights', 'terraces', 'residential', 'renderPanels', 'accentPanels', 'windowHeads', 'julietRails', 'bowBalconies'];
const HOUSE_KEYS = ['schemaVersion', 'kind', 'id', 'pandId', 'address', 'sources', 'walls', 'retailBays', 'otherWalls', 'courtyardWalls', 'likeFronts', 'blankWalls', 'roofPlant', 'roof', 'palette', 'closedBands', 'layeredKit', 'shellRepair', 'shellClose', 'footprint', 'groundClamp', 'footprintParts', 'osmAliases', 'budgetTriangles', 'measured', 'draftedBy', 'crown', 'notes'];
const SIGN_TEXT = /^[A-Za-z0-9&'. -]{1,60}$/;

export function validateLargeIntent(input: unknown): LargeBuildingIntent {
  const problems: string[] = [];
  const intent = input as LargeBuildingIntent;
  const oneOf = (value: unknown, allowed: readonly string[], where: string) => {
    if (!allowed.includes(value as string)) problems.push(`${where}: ${JSON.stringify(value)} not in ${allowed.join('|')}`);
  };
  const count = (value: unknown, where: string, min = 0, max = 60) => {
    if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) problems.push(`${where}: expected integer ${min}..${max}`);
  };
  const colour = (value: unknown, where: string) => {
    if (typeof value !== 'string' || !(value in SWATCHES || /^#[0-9a-f]{6}$/i.test(value))) problems.push(`${where}: unknown colour ${JSON.stringify(value)}`);
  };
  const bool = (value: unknown, where: string) => { if (value !== undefined && typeof value !== 'boolean') problems.push(`${where} must be true or false`); };
  const scan = (value: unknown, path: string) => {
    if (Array.isArray(value)) value.forEach((v, i) => scan(v, `${path}[${i}]`));
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) {
      if (COORDINATE_KEYS.test(k)) problems.push(`${path}.${k}: coordinate/metric field not allowed in an intent recipe`);
      scan(v, `${path}.${k}`);
    }
  };
  scan(input, 'intent');
  if (intent?.kind !== 'large') problems.push('kind must be "large"');
  if (!intent || intent.schemaVersion !== 1) problems.push('schemaVersion must be 1');
  if ((intent as {retailBays?: unknown})?.retailBays !== undefined && (intent as {retailBays?: unknown}).retailBays !== true) problems.push('retailBays: true or absent (largeRetailBays.ts)');
  for (const k of Object.keys(intent ?? {})) if (!HOUSE_KEYS.includes(k)) problems.push(`${k}: unknown field (one of ${HOUSE_KEYS.join(', ')})`);
  if (!/^[a-z0-9-]+$/.test(intent?.id ?? '')) problems.push('id must be a lowercase slug');
  if (!/^\d{16}$/.test(intent?.pandId ?? '')) problems.push('pandId must be 16 digits');
  if (!Array.isArray(intent?.sources) || !intent.sources.length) problems.push('at least one source is required');
  else for (const s of intent.sources) {
    oneOf(s.kind, SOURCE_KINDS, `source ${s.id}.kind`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.capturedAt ?? '')) problems.push(`source ${s.id}.capturedAt must be YYYY-MM-DD`);
    if (s.sha256 !== undefined && !/^[0-9a-f]{64}$/.test(s.sha256)) problems.push(`source ${s.id}.sha256 must be 64 hex digits`);
    if (s.image?.startsWith('source-data://') && !s.sha256) problems.push(`source ${s.id}: a source-data:// image needs its sha256`);
  }
  if (intent?.measured !== undefined) {
    const m = intent.measured;
    if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(m.date ?? '')) problems.push('measured.date must be YYYY-MM-DD');
    if (!Array.isArray(m?.groups)) problems.push('measured.groups: list of wall-group indices');
    else m.groups.forEach(g => count(g, 'measured.groups', 0, Math.max(0, (intent.walls?.length ?? 1) - 1)));
    bool(m?.otherWalls, 'measured.otherWalls');
    bool(m?.stone, 'measured.stone');
    for (const k of Object.keys(m ?? {})) if (!['date', 'groups', 'otherWalls', 'stone'].includes(k)) problems.push(`measured.${k}: unknown field (date, groups, otherWalls, stone)`);
  }
  if (intent?.draftedBy !== undefined) oneOf(intent.draftedBy, ['factory'], 'draftedBy');
  if (intent?.otherWalls !== undefined) oneOf(intent.otherWalls, [...LARGE_SYSTEMS, OTHER_WINDOW_GRID, OTHER_LIKE_FRONTS], 'otherWalls');
  if (intent?.likeFronts !== undefined) {
    const l = intent.likeFronts;
    if (!l || typeof l !== 'object' || Object.keys(l).some(k => k !== 'minWidth' && k !== 'plainBends') || (l.minWidth !== undefined && !(l.minWidth >= 0.6 && l.minWidth <= 6)) || (l.plainBends !== undefined && l.plainBends !== true)) problems.push('likeFronts: {minWidth?: 0.6..6, plainBends?: true}');
    if (intent.otherWalls !== OTHER_LIKE_FRONTS) problems.push(`likeFronts: only with otherWalls "${OTHER_LIKE_FRONTS}"`);
  }
  if (intent?.courtyardWalls !== undefined) {
    if (!Array.isArray(intent.courtyardWalls) || !intent.courtyardWalls.every((s: unknown) => Number.isInteger(s))) problems.push('courtyardWalls: a list of 3DBAG wall surface numbers');
    if (intent.otherWalls !== OTHER_LIKE_FRONTS) problems.push(`courtyardWalls: only with otherWalls "${OTHER_LIKE_FRONTS}"`);
  }
  problems.push(...blankWallsProblems(intent ?? {}));
  bool(intent?.roofPlant, 'roofPlant'); bool(intent?.closedBands, 'closedBands'); bool(intent?.layeredKit, 'layeredKit'); bool(intent?.shellRepair, 'shellRepair'); bool(intent?.shellClose, 'shellClose');
  if (intent?.shellClose && !intent?.shellRepair) problems.push('shellClose: only with shellRepair');
  if (intent?.footprint !== undefined) oneOf(intent.footprint, ['lod22', 'bag', 'core'], 'footprint');
  if (intent?.groundClamp !== undefined && typeof intent.groundClamp !== 'boolean') problems.push('groundClamp: boolean');
  if (intent?.footprintParts !== undefined && intent.footprintParts !== true) problems.push('footprintParts: true or absent');
  if (intent?.osmAliases !== undefined && !(Array.isArray(intent.osmAliases) && intent.osmAliases.length && intent.osmAliases.every((a: unknown) => typeof a === 'string' && /^[wr]\d+$/.test(a)))) problems.push('osmAliases: a non-empty list of OSM way/relation ids (w123, r456)');
  if (intent?.crown !== undefined) {
    const c = intent.crown;
    if (!c || typeof c !== 'object') problems.push('crown: object {storeys, overhang, coffers}');
    else {
      for (const k of Object.keys(c)) if (!['storeys', 'overhang', 'coffers'].includes(k)) problems.push(`crown.${k}: unknown field (storeys, overhang, coffers)`);
      count(c.storeys, 'crown.storeys', 1, 39);
      bool(c.coffers, 'crown.coffers');
      if (!c.overhang || typeof c.overhang !== 'object' || !Object.keys(c.overhang).length) problems.push('crown.overhang: at least one of N, E, S, W');
      else for (const [side, bays] of Object.entries(c.overhang)) {
        if (!['N', 'E', 'S', 'W'].includes(side)) problems.push(`crown.overhang.${side}: N, E, S or W`);
        if (!Number.isInteger(bays) || (bays as number) < 1 || (bays as number) > 12) problems.push(`crown.overhang.${side}: whole bays 1..12 of the front's pitch (not metres)`);
      }
      if (intent.footprint === 'bag' || intent.footprint === 'core') problems.push(`crown: not with footprint "${intent.footprint}" (the crown is fitted to the LoD2.2 shell)`);
    }
  }
  // A raised per-house triangle budget (see LargeBuildingIntent.budgetTriangles): it only ever raises the 12k default.
  if (intent?.budgetTriangles !== undefined) {
    const b = intent.budgetTriangles;
    if (!Number.isInteger(b) || b < 12000 || b > 40000) problems.push(`budgetTriangles: expected an integer 12000..40000 (the large-tier default and the approved cap), got ${JSON.stringify(b)}`);
  }
  if (intent?.roof !== undefined) {
    const r = intent.roof;
    oneOf(r?.material, ROOF_MATERIALS, 'roof.material');
    for (const k of Object.keys(r ?? {})) if (!['material', 'flat', 'surfaces', 'flatHex', 'pitchedHex', 'levelRooftop', 'tidy'].includes(k)) problems.push(`roof.${k}: unknown field (material, flat, surfaces, flatHex, pitchedHex, levelRooftop, tidy)`);
    if (r?.tidy !== undefined) {
      for (const k of Object.keys(r.tidy ?? {})) if (k !== 'evidence') problems.push(`roof.tidy.${k}: unknown field (evidence)`);
      if (typeof r.tidy?.evidence !== 'string' || !r.tidy.evidence.trim()) problems.push('roof.tidy.evidence: say why the 3DBAG roof planes are noise here (photo ids, user note)');
    }
    if (r?.levelRooftop !== undefined) {
      for (const k of Object.keys(r.levelRooftop ?? {})) if (k !== 'evidence') problems.push(`roof.levelRooftop.${k}: unknown field (evidence)`);
      if (typeof r.levelRooftop?.evidence !== 'string' || !r.levelRooftop.evidence.trim()) problems.push('roof.levelRooftop.evidence: say what shows the rooftop is not the 3DBAG plane field (photo ids, user note)');
    }
    if (r?.flat !== undefined) oneOf(r.flat, ROOF_MATERIALS, 'roof.flat');
    if (r?.flatHex !== undefined && !/^#[0-9a-f]{6}$/i.test(r.flatHex)) problems.push(`roof.flatHex: a measured #rrggbb (roof-flat.ts), got ${JSON.stringify(r.flatHex)}`);
    if (r?.pitchedHex !== undefined && !/^#[0-9a-f]{6}$/i.test(r.pitchedHex)) problems.push(`roof.pitchedHex: a measured #rrggbb (roof-flat.ts --pitched), got ${JSON.stringify(r.pitchedHex)}`);
    if (r?.surfaces !== undefined && !Array.isArray(r.surfaces)) problems.push('roof.surfaces: list of {roofSurfaces, material, evidence}');
    else if (r?.surfaces) {
      const listed = new Set<number>();
      r.surfaces.forEach((g, i) => {
        const at = `roof.surfaces[${i}]`;
        for (const k of Object.keys(g ?? {})) if (!['roofSurfaces', 'material', 'evidence'].includes(k)) problems.push(`${at}.${k}: unknown field (roofSurfaces, material, evidence)`);
        oneOf(g?.material, ROOF_MATERIALS, `${at}.material`);
        if (typeof g?.evidence !== 'string' || !g.evidence.trim()) problems.push(`${at}.evidence: say what shows this material (orthophoto, photo id)`);
        if (!Array.isArray(g?.roofSurfaces) || !g.roofSurfaces.length) problems.push(`${at}.roofSurfaces: list the 3DBAG roof surface numbers`);
        else for (const s of g.roofSurfaces) { count(s, `${at}.roofSurfaces`, 0, 100000); if (listed.has(s)) problems.push(`${at}.roofSurfaces: ${s} listed twice`); listed.add(s); }
      });
    }
  }
  for (const k of ['brick', 'frame', 'door'] as const) colour(intent?.palette?.[k], `palette.${k}`);
  for (const k of ['shutters', 'stone', 'band', 'cornice', 'glass'] as const) if (intent?.palette?.[k] !== undefined) colour(intent.palette[k], `palette.${k}`);
  if (intent?.palette?.wallMaterial !== undefined) oneOf(intent.palette.wallMaterial, WALL_MATERIALS.filter(m => m !== 'painted-brick'), 'palette.wallMaterial');
  const seen = new Map<number | string, number>();
  if (!Array.isArray(intent?.walls) || !intent.walls.length) problems.push('at least one wall group is required');
  else intent.walls.forEach((w, i) => {
    const at = `walls[${i}]`;
    for (const k of Object.keys(w)) if (!WALL_KEYS.includes(k)) problems.push(`${at}.${k}: unknown field (one of ${WALL_KEYS.join(', ')})`);
    if (!Array.isArray(w.wallSurfaces) || !w.wallSurfaces.length) problems.push(`${at}.wallSurfaces: list the 3DBAG wall surface indices (scripts/building-recipes/walls.ts)`);
    else for (const s of w.wallSurfaces) {
      count(s, `${at}.wallSurfaces`, 0, 100000);
      // with `shell`, a surface index is unique within its shell (multi-shell pands number each shell from 1)
      const sk = w.shell === undefined ? s : `${w.shell}:${s}`;
      const clash = seen.has(sk) || (w.shell !== undefined ? seen.has(s) : [...seen.keys()].some(k => typeof k === 'string' && k.endsWith(`:${s}`)));
      if (clash) problems.push(`${at}.wallSurfaces: surface ${s} is already in walls[${seen.get(sk) ?? seen.get(s)}]`); else seen.set(sk, i);
    }
    oneOf(w.system, LARGE_SYSTEMS, `${at}.system`);
    if (w.mainSurface !== undefined && !(Array.isArray(w.wallSurfaces) && w.wallSurfaces.includes(w.mainSurface))) problems.push(`${at}.mainSurface: one of the group's wallSurfaces`);
    if (w.storeys !== undefined) count(w.storeys, `${at}.storeys`, 1, 40);
    if (w.alignWith !== undefined) {
      count(w.alignWith, `${at}.alignWith`, 0, Math.max(0, i - 1));
      if (w.storeys !== undefined) problems.push(`${at}: alignWith and storeys are alternatives`);
      if (i === 0 || intent.walls[w.alignWith]?.alignWith !== undefined) problems.push(`${at}.alignWith: name an earlier group that has its own storeys`);
    }
    if (w.baysPerStorey !== undefined) count(w.baysPerStorey, `${at}.baysPerStorey`, 1, 80);
    if (w.ground !== undefined) oneOf(w.ground, LARGE_GROUNDS, `${at}.ground`);
    if (w.windows !== undefined) oneOf(w.windows, LARGE_WINDOWS, `${at}.windows`);
    if (w.entrance !== undefined && typeof w.entrance !== 'boolean') {
      const e = w.entrance;
      for (const k of Object.keys(e)) if (!['bay', 'storeys', 'canopy', 'portal'].includes(k)) problems.push(`${at}.entrance.${k}: unknown field (bay, storeys, canopy, portal)`);
      bool(e.portal, `${at}.entrance.portal`);
      if (e.portal && ((e.storeys ?? 1) > 1 || e.canopy)) problems.push(`${at}.entrance.portal: a portal frames a single-storey entrance without a canopy`);
      if (e.bay !== undefined) count(e.bay, `${at}.entrance.bay`, 0, 79);
      if (e.storeys !== undefined) count(e.storeys, `${at}.entrance.storeys`, 1, 4);
      bool(e.canopy, `${at}.entrance.canopy`);
      if (w.baysPerStorey !== undefined && e.bay !== undefined && e.bay >= w.baysPerStorey) problems.push(`${at}.entrance.bay: ${e.bay} but only ${w.baysPerStorey} bays`);
    }
    if (w.signage !== undefined) {
      const sign = typeof w.signage === 'string' ? {text: w.signage} : w.signage;
      if (typeof sign?.text !== 'string' || !SIGN_TEXT.test(sign.text)) problems.push(`${at}.signage.text: 1..60 of A-Z a-z 0-9 & ' - . space`);
      if (typeof w.signage === 'object') {
        for (const k of Object.keys(w.signage)) if (!['text', 'colour', 'mount', 'along', 'up'].includes(k)) problems.push(`${at}.signage.${k}: unknown field (text, colour, mount, along, up)`);
        if (w.signage.up !== undefined) {
          const a = w.signage.up;
          if (!Array.isArray(a) || a.length !== 2 || !a.every(x => typeof x === 'number' && x >= 0 && x <= 1) || a[1] - a[0] < 0.05 || a[1] - a[0] > 0.6) problems.push(`${at}.signage.up: [from, to] fractions 0..1 of the panel height, 0.05..0.6 apart`);
          if (w.signage.along === undefined) problems.push(`${at}.signage.up: only with along`);
        }
        if (w.signage.along !== undefined) {
          const a = w.signage.along;
          if (!Array.isArray(a) || a.length !== 2 || !a.every(x => typeof x === 'number' && x >= 0 && x <= 1) || a[1] - a[0] < 0.1) problems.push(`${at}.signage.along: [from, to] fractions 0..1 of the panel width, at least 0.1 apart`);
          if (w.signage.mount !== 'wall') problems.push(`${at}.signage.along: only with mount "wall"`);
        }
        if (w.signage.colour !== undefined) colour(w.signage.colour, `${at}.signage.colour`);
        if (w.signage.mount !== undefined) oneOf(w.signage.mount, ['fascia', 'wall', 'glazing', 'canopy', 'cornice'], `${at}.signage.mount`);
        if (w.signage.mount === 'canopy' && !(typeof w.entrance === 'object' && w.entrance.canopy)) problems.push(`${at}.signage.mount: canopy needs entrance.canopy`);
        if (w.signage.mount === 'glazing' && !(typeof w.entrance === 'object' && (w.entrance.storeys ?? 1) > 1)) problems.push(`${at}.signage.mount: glazing needs an entrance hall (entrance.storeys >= 2)`);
      }
    }
    if (w.windowBox !== undefined) {
      problems.push(...windowBoxProblems(w.windowBox, `${at}.windowBox`, w.baysPerStorey, typeof w.storeys === 'number' ? w.storeys : undefined));
      if (w.system === 'curtain-wall' || w.system === 'glazed-hall' || w.screen) problems.push(`${at}.windowBox: on a wall with a face (not curtain-wall, glazed-hall or screen)`);
    }
    if (w.signs !== undefined) {
      problems.push(...signsProblems(w.signs, `${at}.signs`));
      for (const [k, s] of (Array.isArray(w.signs) ? w.signs : []).entries()) if (s?.colour !== undefined) colour(s.colour, `${at}.signs[${k}].colour`);
    }
    if (w.wallLights !== undefined) problems.push(...wallLightsProblems(w.wallLights, `${at}.wallLights`));
    if (w.terraces !== undefined) {
      problems.push(...terracesProblems(w.terraces, `${at}.terraces`, typeof w.storeys === 'number' ? w.storeys : 0));
      if (w.terraces?.colour !== undefined) colour(w.terraces.colour, `${at}.terraces.colour`);
    }
    if (w.signBoards !== undefined) {
      problems.push(...signBoardsProblems(w.signBoards, `${at}.signBoards`));
      for (const [k, b] of (Array.isArray(w.signBoards) ? w.signBoards : []).entries()) if (b?.colour !== undefined) colour(b.colour, `${at}.signBoards[${k}].colour`);
      if (w.system === 'curtain-wall' || w.system === 'glazed-hall') problems.push(`${at}.signBoards: on a wall with a face (not curtain-wall or glazed-hall)`);
    }
    bool(w.falseFront, `${at}.falseFront`);
    if (w.bowBalconies !== undefined) problems.push(...bowBalconyProblems(w.bowBalconies, `${at}.bowBalconies`, typeof w.storeys === 'number' ? w.storeys : undefined));
    if (w.boxBalconies !== undefined) problems.push(...boxBalconyProblems(w.boxBalconies, `${at}.boxBalconies`, w.baysPerStorey, typeof w.storeys === 'number' ? w.storeys : undefined));
    if (w.balconyBands !== undefined) {
      problems.push(...balconyBandsProblems(w.balconyBands, `${at}.balconyBands`, typeof w.storeys === 'number' ? w.storeys : undefined, typeof w.baysPerStorey === 'number' ? w.baysPerStorey : undefined));
      if (['curtain-wall', 'glazed-hall', 'blank'].includes(w.system)) problems.push(`${at}.balconyBands: on a wall with storeys of openings (not curtain-wall, glazed-hall or blank)`);
      if (w.balconies?.storeys.some(s => w.balconyBands!.storeys?.includes?.(s) || (Array.isArray(w.balconyBands!.spans) && w.balconyBands!.spans.some(x => x?.storey === s)))) problems.push(`${at}.balconyBands: not on a storey that also has balconies`);
    }
    if (w.stackedBlocks !== undefined) {
      problems.push(...stackedBlocksProblems(w.stackedBlocks, `${at}.stackedBlocks`, w.baysPerStorey, typeof w.storeys === 'number' ? w.storeys : undefined));
      if (w.baysPerStorey === undefined) problems.push(`${at}.stackedBlocks: needs baysPerStorey (one cell per bay)`);
    }
    if (w.gallery !== undefined) {
      problems.push(...galleryProblems(w.gallery, `${at}.gallery`, w.baysPerStorey, typeof w.storeys === 'number' ? w.storeys : undefined));
      if (w.system === 'curtain-wall' || w.system === 'glazed-hall' || w.screen) problems.push(`${at}.gallery: in front of a wall with a face (not curtain-wall, glazed-hall or screen)`);
    }
    if (w.arcadePiers !== undefined) {
      problems.push(...arcadePiersProblems(w.arcadePiers, `${at}.arcadePiers`, w.baysPerStorey));
      if (w.system === 'curtain-wall' || w.system === 'glazed-hall' || w.screen) problems.push(`${at}.arcadePiers: in front of a wall with a face (not curtain-wall, glazed-hall or screen)`);
      if (typeof w.storeys === 'number' && w.arcadePiers?.storeys?.some?.((k: number) => k >= w.storeys!)) problems.push(`${at}.arcadePiers.storeys: under storeys ${w.storeys}`);
    }
    if (w.arcade !== undefined) {
      if (w.ground !== 'arcade') problems.push(`${at}.arcade needs ground "arcade"`);
      if (!w.arcade || typeof w.arcade !== 'object') problems.push(`${at}.arcade: object`);
      else {
        for (const k of Object.keys(w.arcade)) if (!['pier', 'walk', 'head', 'rise', 'chamfer', 'storeyFactor', 'facing'].includes(k)) problems.push(`${at}.arcade.${k}: unknown field (pier, walk, head, rise, chamfer, storeyFactor, facing)`);
        const range = (v: unknown, lo: number, hi: number, k: string) => { if (v !== undefined && !(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${at}.arcade.${k}: number ${lo}..${hi}`); };
        range(w.arcade.pier, 0.05, 0.5, 'pier'); range(w.arcade.walk, 0.05, 1.2, 'walk'); range(w.arcade.head, 0.4, 0.95, 'head');
        range(w.arcade.rise, 0, 0.5, 'rise'); range(w.arcade.chamfer, 0, 0.45, 'chamfer'); range(w.arcade.storeyFactor, 1, 2.5, 'storeyFactor');
        bool(w.arcade.facing, `${at}.arcade.facing`);
      }
    }
    if (w.crosses !== undefined) {
      for (const k of Object.keys(w.crosses)) if (!['count', 'size', 'colour', 'side'].includes(k)) problems.push(`${at}.crosses.${k}: unknown field (count, size, colour, side)`);
      count(w.crosses.count, `${at}.crosses.count`, 1, 6);
      if (w.crosses.size !== undefined) oneOf(w.crosses.size, ['small', 'medium', 'large'], `${at}.crosses.size`);
      if (w.crosses.colour !== undefined) colour(w.crosses.colour, `${at}.crosses.colour`);
      if (w.crosses.side !== undefined) oneOf(w.crosses.side, ['left', 'right'], `${at}.crosses.side`);
    }
    if (w.garageDoors !== undefined) count(w.garageDoors, `${at}.garageDoors`, 1, 8);
    if (w.garageBays !== undefined) {
      if (!Array.isArray(w.garageBays) || !w.garageBays.length) problems.push(`${at}.garageBays: list of bay indices`);
      else w.garageBays.forEach(b => count(b, `${at}.garageBays`, 0, (w.baysPerStorey ?? 80) - 1));
      if (w.baysPerStorey === undefined) problems.push(`${at}.garageBays needs baysPerStorey`);
      if (w.garageDoors !== undefined) problems.push(`${at}: garageDoors and garageBays are alternatives`);
    }
    for (const k of ['stringCourses', 'cornice', 'piers'] as const) bool(w[k], `${at}.${k}`);
    if (w.balconies !== undefined) {
      if (!Array.isArray(w.balconies.storeys) || !w.balconies.storeys.length) problems.push(`${at}.balconies.storeys: list of storeys (1 = first floor)`);
      else w.balconies.storeys.forEach(s => count(s, `${at}.balconies.storeys`, 1, 39));
      if (w.balconies.bays !== undefined) { if (!Array.isArray(w.balconies.bays) || !w.balconies.bays.length) problems.push(`${at}.balconies.bays: list of bay indices`); else w.balconies.bays.forEach(b => count(b, `${at}.balconies.bays`, 0, (w.baysPerStorey ?? 80) - 1)); if (w.baysPerStorey === undefined) problems.push(`${at}.balconies.bays needs baysPerStorey`); }
      if (w.balconies.rail !== undefined) oneOf(w.balconies.rail, ['glass', 'bars', 'solid'], `${at}.balconies.rail`);
      const bk = Object.keys(w.balconies);
      for (const k of bk) if (!['storeys', 'rail', 'every', 'first', 'bays', 'colour', 'deep', 'windows', 'run', 'brick', 'edge', 'pane', 'posts'].includes(k)) problems.push(`${at}.balconies.${k}: unknown field (storeys, rail, every, first, bays, colour, deep, windows, run, brick, edge, pane, posts)`);
      if (w.balconies.edge !== undefined) colour(w.balconies.edge, `${at}.balconies.edge`);
      if (w.balconies.pane !== undefined && w.balconies.pane !== 'glass' && w.balconies.pane !== 'clearGlass') colour(w.balconies.pane, `${at}.balconies.pane`);
      if (w.balconies.posts !== undefined) {
        const ps = w.balconies.posts as {colour?: unknown; w?: unknown};
        for (const k of Object.keys(ps ?? {})) if (!['colour', 'w'].includes(k)) problems.push(`${at}.balconies.posts.${k}: unknown field (colour, w)`);
        colour(ps?.colour as string, `${at}.balconies.posts.colour`);
        if (ps?.w !== undefined && !(typeof ps.w === 'number' && ps.w >= 0.04 && ps.w <= 0.3)) problems.push(`${at}.balconies.posts.w: 0.04..0.3 of the bay pitch`);
      }
      if (w.balconies.brick !== undefined && typeof w.balconies.brick !== 'boolean') problems.push(`${at}.balconies.brick: true or false`);
      if (w.balconies.colour !== undefined) colour(w.balconies.colour, `${at}.balconies.colour`);
      if (w.balconies.deep !== undefined && !(typeof w.balconies.deep === 'number' && w.balconies.deep >= 0.08 && w.balconies.deep <= 0.45)) problems.push(`${at}.balconies.deep: fraction 0.08..0.45 of the storey height`);
      bool(w.balconies.windows, `${at}.balconies.windows`);
      bool(w.balconies.run, `${at}.balconies.run`);
      if (w.balconies.run && !w.balconies.windows) problems.push(`${at}.balconies.run: needs windows (a run of balconies in front of punched windows)`);
      if (w.balconies.every !== undefined && w.balconies.bays !== undefined) problems.push(`${at}.balconies: give every (with first) or bays, not both`);
      if (w.balconies.first !== undefined && w.balconies.every === undefined) problems.push(`${at}.balconies.first needs every`);
      if (w.balconies.every !== undefined) count(w.balconies.every, `${at}.balconies.every`, 2, 12);
      if (w.balconies.first !== undefined) count(w.balconies.first, `${at}.balconies.first`, 0, Math.max(0, (w.balconies.every ?? 1) - 1));
      if (w.balconies.bays !== undefined) {
        if (!Array.isArray(w.balconies.bays) || !w.balconies.bays.length) problems.push(`${at}.balconies.bays: list of bay indices`);
        else w.balconies.bays.forEach(b => count(b, `${at}.balconies.bays`, 0, (w.baysPerStorey ?? 80) - 1));
        if (w.baysPerStorey === undefined) problems.push(`${at}.balconies.bays needs baysPerStorey`);
      }
      if ((w.balconies.every !== undefined || w.balconies.bays !== undefined) && w.hoist) problems.push(`${at}.balconies: bay selection is not combined with hoist (both cycle the bays)`);
    }
    if (w.blankStoreys !== undefined) { if (!Array.isArray(w.blankStoreys) || !w.blankStoreys.length) problems.push(`${at}.blankStoreys: list of storeys (0 = ground)`); else w.blankStoreys.forEach(s => count(s, `${at}.blankStoreys`, 0, 39)); }
    if (w.glazedStoreys !== undefined) {
      if (!Array.isArray(w.glazedStoreys) || !w.glazedStoreys.length) problems.push(`${at}.glazedStoreys: list of upper storeys (1 = first floor)`);
      else w.glazedStoreys.forEach(s => count(s, `${at}.glazedStoreys`, 1, 39));
      if (w.blankStoreys?.some(s => w.glazedStoreys!.includes(s))) problems.push(`${at}.glazedStoreys: a storey is not both blank and glazed`);
      if (!['brick-bay-grid', 'ribbon-windows', 'plinth-shopfronts'].includes(w.system)) problems.push(`${at}.glazedStoreys: needs brick-bay-grid, ribbon-windows or plinth-shopfronts`);
    }
    if (w.police !== undefined) { bool(w.police.stripe, `${at}.police.stripe`); bool(w.police.lamp, `${at}.police.lamp`); if (w.police.lamp && !w.entrance) problems.push(`${at}.police.lamp: the lamp hangs beside an entrance; add entrance`); }
    if (w.arches !== undefined) {
      for (const k of Object.keys(w.arches)) if (!['windows', 'ground', 'band', 'storeys'].includes(k)) problems.push(`${at}.arches.${k}: unknown field (windows, ground, band, storeys)`);
      if (w.arches.storeys !== undefined) { if (!Array.isArray(w.arches.storeys) || !w.arches.storeys.length) problems.push(`${at}.arches.storeys: list of storeys (0 = ground)`); else w.arches.storeys.forEach(s => count(s, `${at}.arches.storeys`, 0, 39)); }
      if (w.arches.windows !== undefined) oneOf(w.arches.windows, ARCH_KINDS, `${at}.arches.windows`);
      if (w.arches.ground !== undefined) oneOf(w.arches.ground, ARCH_KINDS, `${at}.arches.ground`);
      if (w.arches.band !== undefined) oneOf(w.arches.band, ['brick', 'stone', 'voussoir', 'blocks', 'none'], `${at}.arches.band`);
      if (w.arches.windows !== undefined && !['brick-bay-grid', 'french-window-ledge'].includes(w.system)) problems.push(`${at}.arches.windows: arched windows need system brick-bay-grid or french-window-ledge`);
    }
    if (w.gateways !== undefined) {
      for (const k of Object.keys(w.gateways)) if (!['bays', 'arch', 'keepRow'].includes(k)) problems.push(`${at}.gateways.${k}: unknown field (bays, arch, keepRow)`);
      if (w.gateways.keepRow !== undefined && typeof w.gateways.keepRow !== 'boolean') problems.push(`${at}.gateways.keepRow: boolean`);
      if (!Array.isArray(w.gateways.bays) || !w.gateways.bays.length) problems.push(`${at}.gateways.bays: list of bay indices`);
      else w.gateways.bays.forEach(b => count(b, `${at}.gateways.bays`, 0, (w.baysPerStorey ?? 80) - 1));
      if (w.baysPerStorey === undefined) problems.push(`${at}.gateways.bays needs baysPerStorey`);
      if (w.gateways.arch !== undefined) oneOf(w.gateways.arch, ARCH_KINDS, `${at}.gateways.arch`);
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.gateways: needs system brick-bay-grid`);
      if (w.hoist || w.entrance) problems.push(`${at}.gateways: not with hoist or entrance (both claim the ground storey)`);
    }
    if (w.hallDoors !== undefined) {
      const hd = w.hallDoors;
      for (const k of Object.keys(hd)) if (!['bays', 'arch', 'lights', 'rows', 'h', 'w', 'at', 'frame'].includes(k)) problems.push(`${at}.hallDoors.${k}: unknown field (bays, arch, lights, rows, h, w, at, frame)`);
      if (hd.w !== undefined && !(typeof hd.w === 'number' && hd.w >= 0.5 && hd.w <= 2)) problems.push(`${at}.hallDoors.w: 0.5..2 bays`);
      if (hd.at !== undefined && !(typeof hd.at === 'number' && Math.abs(hd.at) <= 1 && hd.w !== undefined)) problems.push(`${at}.hallDoors.at: -1..1 bays, with w`);
      if (hd.frame !== undefined && !(typeof hd.frame === 'string' && /^#[0-9a-f]{6}$/i.test(hd.frame))) problems.push(`${at}.hallDoors.frame: #rrggbb`);
      if (!Array.isArray(hd.bays) || !hd.bays.length) problems.push(`${at}.hallDoors.bays: list of bay indices`);
      else hd.bays.forEach(b => count(b, `${at}.hallDoors.bays`, 0, (w.baysPerStorey ?? 80) - 1));
      if (w.baysPerStorey === undefined) problems.push(`${at}.hallDoors.bays needs baysPerStorey`);
      if (hd.arch !== undefined) oneOf(hd.arch, ARCH_KINDS, `${at}.hallDoors.arch`);
      if (hd.lights !== undefined) count(hd.lights, `${at}.hallDoors.lights`, 1, 6);
      if (hd.rows !== undefined) count(hd.rows, `${at}.hallDoors.rows`, 1, 8);
      if (hd.h !== undefined && !(typeof hd.h === 'number' && hd.h >= 0.3 && hd.h <= 0.95)) problems.push(`${at}.hallDoors.h: fraction of the ground storey 0.3..0.95`);
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.hallDoors: needs system brick-bay-grid`);
      if (w.hoist || w.entrance || (w.gateways && !w.gateways.keepRow)) problems.push(`${at}.hallDoors: not with hoist, entrance or gateways without keepRow (all claim the ground storey)`);
      if (w.gateways?.keepRow && Array.isArray(hd.bays) && hd.bays.some(b => w.gateways!.bays.includes(b))) problems.push(`${at}.hallDoors.bays: not a gateway bay`);
    }
    if (w.hoist !== undefined) {
      for (const k of Object.keys(w.hoist)) if (!['every', 'first', 'bays', 'arch'].includes(k)) problems.push(`${at}.hoist.${k}: unknown field (every, first, bays, arch)`);
      if ((w.hoist.every === undefined) === (w.hoist.bays === undefined)) problems.push(`${at}.hoist: give every (with first) or bays`);
      if (w.hoist.every !== undefined) count(w.hoist.every, `${at}.hoist.every`, 2, 12);
      if (w.hoist.first !== undefined) count(w.hoist.first, `${at}.hoist.first`, 0, Math.max(0, (w.hoist.every ?? 1) - 1));
      if (w.hoist.bays !== undefined) {
        if (!Array.isArray(w.hoist.bays) || !w.hoist.bays.length) problems.push(`${at}.hoist.bays: list of bay indices`);
        else w.hoist.bays.forEach(b => count(b, `${at}.hoist.bays`, 0, (w.baysPerStorey ?? 80) - 1));
        if (w.baysPerStorey === undefined) problems.push(`${at}.hoist.bays needs baysPerStorey`);
      }
      if (w.hoist.arch !== undefined) oneOf(w.hoist.arch, ARCH_KINDS, `${at}.hoist.arch`);
    }
    if (w.glazing !== undefined) { oneOf(w.glazing, ['panes'], `${at}.glazing`); if (w.frames === false) problems.push(`${at}.glazing: panes are framed by the sheet between them; not with frames false`); }
    if (w.courses !== undefined) { if (!Array.isArray(w.courses) || !w.courses.length) problems.push(`${at}.courses: list of sill, head`); else { w.courses.forEach(k => oneOf(k, ['sill', 'head'], `${at}.courses`)); if (new Set(w.courses).size !== w.courses.length) problems.push(`${at}.courses: each line once`); } if (!['brick-bay-grid', 'ribbon-windows', 'plinth-shopfronts', 'french-window-ledge'].includes(w.system)) problems.push(`${at}.courses: needs windows (brick-bay-grid, ribbon-windows, plinth-shopfronts or french-window-ledge)`); }
    if (w.spandrels !== undefined) {
      const sp = w.spandrels;
      if (!sp || typeof sp !== 'object') problems.push(`${at}.spandrels: object {sill, head, colour}`);
      else {
        for (const k of Object.keys(sp)) if (!['sill', 'head', 'colour'].includes(k)) problems.push(`${at}.spandrels.${k}: unknown field (sill, head, colour)`);
        for (const k of ['sill', 'head'] as const) if (sp[k] !== undefined && !(typeof sp[k] === 'number' && sp[k]! >= 0 && sp[k]! <= 0.6)) problems.push(`${at}.spandrels.${k}: fraction of the storey 0..0.6`);
        if ((sp.sill ?? 0) + (sp.head ?? 0) <= 0 || (sp.sill ?? 0) + (sp.head ?? 0) > 0.85) problems.push(`${at}.spandrels: sill + head must leave a vision band (0 < sill + head <= 0.85)`);
        if (sp.colour !== undefined) colour(sp.colour, `${at}.spandrels.colour`);
      }
      if (w.system !== 'curtain-wall' || intent.layeredKit === false) problems.push(`${at}.spandrels: a layered curtain-wall group`);
    }
    if (w.floorBands !== undefined) {
      const fb = w.floorBands, F = FLOOR_BAND_LIMITS;
      if (!fb || typeof fb !== 'object') problems.push(`${at}.floorBands: object {share, lift, roof, colour}`);
      else {
        for (const k of Object.keys(fb)) if (!['share', 'lift', 'roof', 'colour'].includes(k)) problems.push(`${at}.floorBands.${k}: unknown field (share, lift, roof, colour)`);
        if (!(typeof fb.share === 'number' && fb.share >= F.minShare && fb.share <= F.maxShare)) problems.push(`${at}.floorBands.share: band height, fraction of a storey ${F.minShare}..${F.maxShare}`);
        if (fb.lift !== undefined && !(typeof fb.lift === 'number' && fb.lift >= F.minLift && fb.lift <= F.maxLift)) problems.push(`${at}.floorBands.lift: band centre over the storey line, fraction of a storey ${F.minLift}..${F.maxLift}`);
        if (fb.roof !== undefined && typeof fb.roof !== 'boolean') problems.push(`${at}.floorBands.roof: boolean`);
        if (fb.colour !== undefined) colour(fb.colour, `${at}.floorBands.colour`);
      }
      if (w.system !== 'curtain-wall' || intent.layeredKit === false) problems.push(`${at}.floorBands: a layered curtain-wall group`);
      if (w.spandrels !== undefined) problems.push(`${at}.floorBands: not with spandrels (one band system per group)`);
    }
    if (w.groundFactor !== undefined && !(typeof w.groundFactor === 'number' && w.groundFactor >= 0.3 && w.groundFactor <= 2.5)) problems.push(`${at}.groundFactor: number 0.3..2.5`);
    if (w.groundFactor !== undefined && (w.souterrain || w.ground === 'arcade' || w.alignWith !== undefined)) problems.push(`${at}.groundFactor: not with souterrain, an arcade ground or alignWith (they set the ground storey)`);
    if (w.shell !== undefined) count(w.shell, `${at}.shell`, 1, 20);
    if (w.storeyFactors !== undefined) {
      const sf = w.storeyFactors;
      if (!Array.isArray(sf) || w.storeys === undefined || sf.length !== w.storeys) problems.push(`${at}.storeyFactors: one relative height per storey, ground first (needs storeys; ${w.storeys ?? '?'} entries)`);
      else if (sf.some(v => !(typeof v === 'number' && v >= 0.3 && v <= 8))) problems.push(`${at}.storeyFactors: each 0.3..8`);
      else if (Math.max(...sf) / Math.min(...sf) > 3) problems.push(`${at}.storeyFactors: tallest storey more than 3x the lowest`);
      if (w.groundFactor !== undefined || w.souterrain || w.ground === 'arcade' || w.alignWith !== undefined || w.plinth?.factor !== undefined || w.houses) problems.push(`${at}.storeyFactors: not with groundFactor, souterrain, an arcade ground, alignWith, plinth.factor or houses (they set storey heights)`);
    }
    if (w.openBays !== undefined) {
      if (!Array.isArray(w.openBays) || !w.openBays.length) problems.push(`${at}.openBays: list of {storeys, bays}`);
      else {
        const seen = new Set<number>();
        w.openBays.forEach((e, k) => {
          const ek = `${at}.openBays[${k}]`;
          if (!e || typeof e !== 'object') { problems.push(`${ek}: object {storeys, bays}`); return; }
          for (const key of Object.keys(e)) if (!['storeys', 'bays'].includes(key)) problems.push(`${ek}.${key}: unknown field (storeys, bays)`);
          if (!Array.isArray(e.storeys) || !e.storeys.length) problems.push(`${ek}.storeys: list of upper storeys (1 = first floor)`);
          else e.storeys.forEach(s => { count(s, `${ek}.storeys`, 0, 39);
            if (s === 0 && (w.hoist || w.gateways || w.hallDoors || w.souterrain || w.garageDoors || w.garageBays || (w.ground !== undefined && w.ground !== 'system'))) problems.push(`${ek}.storeys: the ground storey (0) only on a "system" ground without hoist, gateways, hallDoors, souterrain, or garage doors`); if (seen.has(s)) problems.push(`${ek}.storeys: storey ${s} listed twice`); seen.add(s); if (w.blankStoreys?.includes(s)) problems.push(`${ek}.storeys: storey ${s} is a blank storey`); });
          if (!Array.isArray(e.bays) || !e.bays.length) problems.push(`${ek}.bays: list of bay indices`);
          else e.bays.forEach(b => count(b, `${ek}.bays`, 0, (w.baysPerStorey ?? 80) - 1));
        });
      }
      if (w.baysPerStorey === undefined) problems.push(`${at}.openBays needs baysPerStorey`);
      if (!['brick-bay-grid', 'ribbon-windows'].includes(w.system)) problems.push(`${at}.openBays: needs windows in a brick-bay-grid or ribbon-windows group`);
      if (w.balconies || w.hoist || w.tiltedBays || w.screen || w.columns) problems.push(`${at}.openBays: not with balconies, hoist, tiltedBays, screen or columns (they pattern the bays too)`);
    }
    if (w.loggias !== undefined) {
      const lg = w.loggias, at2 = `${at}.loggias`;
      if (!lg || typeof lg !== 'object') problems.push(`${at2}: object {storeys, bays, w, h, sill, deep, rail, lights, colour}`);
      else {
        for (const k of Object.keys(lg)) if (!['storeys', 'bays', 'w', 'h', 'sill', 'deep', 'rail', 'lights', 'colour', 'lining', 'back'].includes(k)) problems.push(`${at2}.${k}: unknown field (storeys, bays, w, h, sill, deep, rail, lights, colour, lining, back)`);
        problems.push(...loggiaLookProblems(lg, at2, true));
        if (!Array.isArray(lg.storeys) || !lg.storeys.length) problems.push(`${at2}.storeys: list of storeys (0 = ground)`); else lg.storeys.forEach(s => { count(s, `${at2}.storeys`, 0, 39); if (w.blankStoreys?.includes(s) || w.glazedStoreys?.includes(s)) problems.push(`${at2}.storeys: storey ${s} is also blank or glazed`); });
        if (lg.bays !== undefined) { if (!Array.isArray(lg.bays) || !lg.bays.length) problems.push(`${at2}.bays: list of bay indices`); else lg.bays.forEach(b => count(b, `${at2}.bays`, 0, (w.baysPerStorey ?? 80) - 1)); if (w.baysPerStorey === undefined) problems.push(`${at2}.bays needs baysPerStorey`); }
        const fr = (v: unknown, k: string, lo: number, hi: number) => { if (v !== undefined && !(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${at2}.${k}: fraction ${lo}..${hi}`); };
        fr(lg.w, 'w', 0.3, 0.95); fr(lg.h, 'h', 0.4, 0.95); fr(lg.sill, 'sill', 0, 0.4); fr(lg.deep, 'deep', 0.25, 0.8);
        if ((lg.h ?? 0.8) + (lg.sill ?? 0.03) > 0.97) problems.push(`${at2}: sill + h must leave a soffit (<= 0.97 of the storey)`);
        if (lg.rail !== undefined) oneOf(lg.rail, ['glass', 'bars', 'solid', 'none'], `${at2}.rail`);
        if (lg.lights !== undefined) count(lg.lights, `${at2}.lights`, 1, 6);
        if (lg.colour !== undefined) colour(lg.colour, `${at2}.colour`);
      }
      if (!['brick-bay-grid', 'ribbon-windows', 'blank'].includes(w.system)) problems.push(`${at}.loggias: needs a brick-bay-grid, ribbon-windows or blank group (a wall to cut the loggias into)`);
      if (w.screen || w.balconies?.storeys.some(s => lg?.storeys?.includes(s))) problems.push(`${at}.loggias: not with screen, or balconies on the same storeys`);
      if (lg?.storeys?.includes(0) && (w.hoist || w.gateways || w.hallDoors || w.souterrain || w.ground === 'arcade')) problems.push(`${at}.loggias: a ground loggia not with hoist, gateways, hallDoors, souterrain or an arcade (they claim the ground storey)`);
    }
    if (w.sideLight !== undefined) {
      const sl = w.sideLight, at2 = `${at}.sideLight`;
      if (!sl || typeof sl !== 'object' || Array.isArray(sl)) problems.push(`${at2}: object {side, w, low, high, colour, storeys}`);
      else {
        for (const k of Object.keys(sl)) if (!['side', 'w', 'low', 'high', 'colour', 'storeys'].includes(k)) problems.push(`${at2}.${k}: unknown field (side, w, low, high, colour, storeys)`);
        if (sl.side !== undefined) oneOf(sl.side, ['left', 'right'], `${at2}.side`);
        if (!(typeof sl.w === 'number' && sl.w >= 0.15 && sl.w <= 1)) problems.push(`${at2}.w: fraction 0.15..1 of the window width`);
        if (sl.low !== undefined && !(typeof sl.low === 'number' && sl.low >= 0 && sl.low <= 0.45)) problems.push(`${at2}.low: fraction 0..0.45 of the window height`);
        if (sl.high !== undefined && !(typeof sl.high === 'number' && sl.high >= 0.55 && sl.high <= 1)) problems.push(`${at2}.high: fraction 0.55..1 of the window height`);
        colour(sl.colour, `${at2}.colour`);
        if (sl.storeys !== undefined) { if (!Array.isArray(sl.storeys) || !sl.storeys.length) problems.push(`${at2}.storeys: list of storeys (0 = ground)`); else sl.storeys.forEach(q => count(q, `${at2}.storeys`, 0, 39)); }
      }
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.sideLight: brick-bay-grid windows only`);
      if (w.glazing === 'panes') problems.push(`${at}.sideLight: not with glazing panes (the ring stands on the glass)`);
    }
    if (w.windowHeads !== undefined) {
      problems.push(...windowHeadsProblems(w.windowHeads, `${at}.windowHeads`));
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.windowHeads: brick-bay-grid windows only`);
    }
    if (w.julietRails !== undefined) {
      problems.push(...julietRailsProblems(w.julietRails, `${at}.julietRails`));
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.julietRails: brick-bay-grid windows only`);
      if (!w.julietRails?.storeys && !w.bayWindows?.some(e => e?.pattern?.some(b => b?.rail))) problems.push(`${at}.julietRails: give storeys or mark bayWindows entries rail: true`);
    }
    if (w.bayWindows !== undefined) {
      const list = w.bayWindows, seenSt = new Set<number>();
      if (!Array.isArray(list) || !list.length || list.length > 8) problems.push(`${at}.bayWindows: 1..8 entries {storeys, pattern}`);
      else list.forEach((e, k) => {
        const at2 = `${at}.bayWindows[${k}]`;
        for (const key of Object.keys(e ?? {})) if (!['storeys', 'pattern'].includes(key)) problems.push(`${at2}.${key}: unknown field (storeys, pattern)`);
        // a stack of loggias or balconies in listed bays shares the storey when the pattern names every bay and leaves those bays empty (w 0)
        const apart = (bays: number[] | undefined) => Array.isArray(bays) && Array.isArray(e?.pattern) && e.pattern.length === w.baysPerStorey && bays.every(b => e.pattern[b]?.w === 0);
        if (!Array.isArray(e?.storeys) || !e.storeys.length) problems.push(`${at2}.storeys: list of storeys (0 = ground)`);
        else e.storeys.forEach(q => { count(q, `${at2}.storeys`, 0, 39); if (seenSt.has(q)) problems.push(`${at2}.storeys: storey ${q} in two entries`); seenSt.add(q);
          if (w.blankStoreys?.includes(q) || w.glazedStoreys?.includes(q) || (w.loggias?.storeys?.includes(q) && !apart(w.loggias.bays)) || w.plinth?.storeys?.includes(q) || (q === 0 && !w.plinth?.storeys && w.plinth) || w.windowGroup?.storeys?.includes(q) || w.storeyShapes?.some(x => x.storeys.includes(q)) || (w.balconies?.storeys?.includes(q) && !apart(w.balconies.bays))) problems.push(`${at2}.storeys: storey ${q} is also blank, glazed, a loggia, plinth, balcony, grouped or shaped storey`);
          if (q === 0 && (w.hoist || w.gateways || w.hallDoors || w.souterrain || w.garageDoors || w.garageBays || (w.ground !== undefined && w.ground !== 'system'))) problems.push(`${at2}.storeys: the ground storey (0) only on a "system" ground without hoist, gateways, hallDoors, souterrain or garage doors`); });
        if (!Array.isArray(e?.pattern) || !e.pattern.length || e.pattern.length > 80) problems.push(`${at2}.pattern: 1..80 bays {w, at, h, sill, light}`);
        else e.pattern.forEach((b, j) => {
          const pa = `${at2}.pattern[${j}]`;
          for (const key of Object.keys(b ?? {})) if (!['w', 'at', 'h', 'sill', 'light', 'door', 'rail'].includes(key)) problems.push(`${pa}.${key}: unknown field (w, at, h, sill, light, door, rail)`);
          bool(b?.rail, `${pa}.rail`);
          if (b?.rail && !w.julietRails) problems.push(`${pa}.rail needs the group's julietRails`);
          if (b?.rail && b?.door) problems.push(`${pa}.rail: not on a door leaf`);
          bool(b?.door, `${pa}.door`);
          if (!(typeof b?.w === 'number' && (b.w === 0 || (b.w >= 0.08 && b.w <= 2)))) problems.push(`${pa}.w: 0 (wall) or a fraction 0.08..2 of the bay`);
          if (b?.at !== undefined && !(typeof b.at === 'number' && b.at >= -1 && b.at <= 1)) problems.push(`${pa}.at: fraction -1..1 of the bay`);
          if (b?.h !== undefined && !(typeof b.h === 'number' && b.h >= 0.1 && b.h <= 0.95)) problems.push(`${pa}.h: fraction 0.1..0.95 of the storey`);
          if (b?.sill !== undefined && !(typeof b.sill === 'number' && b.sill >= 0 && b.sill <= 0.8)) problems.push(`${pa}.sill: fraction 0..0.8 of the storey`);
          if (b?.light !== undefined && !(typeof b.light === 'number' && (b.light === 0 || (b.light >= 0.15 && b.light <= 1)))) problems.push(`${pa}.light: 0 (none) or a fraction 0.15..1 of the window`);
          if (b?.light !== undefined && !w.sideLight) problems.push(`${pa}.light needs the group's sideLight`);
          if (typeof b?.w === 'number' && (b.h ?? 0) + (b.sill ?? 0) > 0.97) problems.push(`${pa}: sill + h must leave a head (<= 0.97 of the storey)`);
        });
      });
      if (w.system !== 'brick-bay-grid') problems.push(`${at}.bayWindows: brick-bay-grid windows only`);
      if (w.baysPerStorey === undefined) problems.push(`${at}.bayWindows needs baysPerStorey`);
      if (w.windowPattern || w.screen || w.hoist || w.tiltedBays || w.columns || w.arches || w.openBays) problems.push(`${at}.bayWindows: not with windowPattern, screen, hoist, tiltedBays, columns, arches or openBays (they pattern the bays too)`);
    }
    if (w.loggiaBands !== undefined) {
      const list = w.loggiaBands;
      if (!Array.isArray(list) || !list.length || list.length > 12) problems.push(`${at}.loggiaBands: 1..12 bands {storeys, bays, sill, head, deep, lights, rail, colour}`);
      else list.forEach((b, k) => {
        const at2 = `${at}.loggiaBands[${k}]`, pair = (v: unknown, key: string, max: number) => {
          if (!Array.isArray(v) || v.length !== 2 || !v.every(x => Number.isInteger(x) && x >= 0 && x <= max) || v[1] < v[0]) problems.push(`${at2}.${key}: [first, last] integers 0..${max}, first <= last`); };
        for (const key of Object.keys(b ?? {})) if (!['storeys', 'bays', 'sill', 'head', 'deep', 'lights', 'rail', 'colour', 'back', 'open', 'lip', 'lining'].includes(key)) problems.push(`${at2}.${key}: unknown field (storeys, bays, sill, head, deep, lights, rail, colour, back, open, lip, lining)`);
        problems.push(...loggiaLookProblems({lining: b?.lining}, at2, false));
        if (b?.open !== undefined) {
          const o = b.open as Record<string, unknown>;
          if (!o || typeof o !== 'object' || Array.isArray(o)) problems.push(`${at2}.open: object {posts, postW, every}`);
          else {
            for (const key of Object.keys(o)) if (!['posts', 'postW', 'every'].includes(key)) problems.push(`${at2}.open.${key}: unknown field (posts, postW, every)`);
            if (o.every !== undefined) { count(o.every, `${at2}.open.every`, 1, 12); if (o.posts !== 1) problems.push(`${at2}.open.every: only with posts 1 (posts on bay joints)`); }
            if (o.posts !== undefined) count(o.posts, `${at2}.open.posts`, 0, 4);
            if (o.postW !== undefined && !(typeof o.postW === 'number' && o.postW >= 0.03 && o.postW <= 0.3)) problems.push(`${at2}.open.postW: fraction 0.03..0.3 of the bay pitch`);
            if (b.back !== undefined) problems.push(`${at2}.open: not with back (an open void has no back wall windows)`);
          }
        }
        if (b?.lip !== undefined) {
          const l = b.lip as Record<string, unknown>;
          if (!l || typeof l !== 'object' || Array.isArray(l)) problems.push(`${at2}.lip: object {h, out}`);
          else {
            for (const key of Object.keys(l)) if (!['h', 'out'].includes(key)) problems.push(`${at2}.lip.${key}: unknown field (h, out)`);
            for (const key of ['h', 'out']) if (!(typeof l[key] === 'number' && (l[key] as number) >= 0.05 && (l[key] as number) <= 0.6)) problems.push(`${at2}.lip.${key}: fraction 0.05..0.6 of the band's last storey`);
          }
        }
        if (b?.back !== undefined) {
          if (!Array.isArray(b.back) || !b.back.length || b.back.length > 4) problems.push(`${at2}.back: 1..4 rows {sill, h, every, w}`);
          else b.back.forEach((r, q) => {
            const at3 = `${at2}.back[${q}]`, bf = (v: unknown, key: string, lo: number, hi: number) => { if (!(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${at3}.${key}: fraction ${lo}..${hi}`); };
            for (const key of Object.keys(r ?? {})) if (!['sill', 'h', 'every', 'w'].includes(key)) problems.push(`${at3}.${key}: unknown field (sill, h, every, w)`);
            bf(r?.sill, 'sill', 0, 0.9); bf(r?.h, 'h', 0.1, 1); bf(r?.w, 'w', 0.15, 0.95); count(r?.every, `${at3}.every`, 1, 12);
            if ((r?.sill ?? 0) + (r?.h ?? 0) > 1.001) problems.push(`${at3}: sill + h must stay within the band (<= 1)`);
          });
        }
        pair(b?.storeys, 'storeys', 39); pair(b?.bays, 'bays', (w.baysPerStorey ?? 80) - 1);
        const fr = (v: unknown, key: string, lo: number, hi: number) => { if (v !== undefined && !(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${at2}.${key}: fraction ${lo}..${hi}`); };
        fr(b?.sill, 'sill', 0, 0.5); fr(b?.head, 'head', 0.4, 0.97); fr(b?.deep, 'deep', 0.25, 0.8);
        if (b?.storeys?.[0] === b?.storeys?.[1] && (b?.sill ?? 0.03) + 0.3 > (b?.head ?? 0.85)) problems.push(`${at2}: a one-storey band needs head - sill >= 0.3`);
        if (b?.lights !== undefined) count(b.lights, `${at2}.lights`, 1, 24);
        if (b?.rail !== undefined) oneOf(b.rail, ['glass', 'bars', 'solid', 'none'], `${at2}.rail`);
        if (b?.colour !== undefined) colour(b.colour, `${at2}.colour`);
        if (Array.isArray(b?.storeys) && Array.isArray(b?.bays)) list.slice(0, k).forEach((o, j) => {
          if (Array.isArray(o?.storeys) && Array.isArray(o?.bays) && o.storeys[0] <= b.storeys[1] && b.storeys[0] <= o.storeys[1] && o.bays[0] <= b.bays[1] && b.bays[0] <= o.bays[1]) problems.push(`${at2}: overlaps loggiaBands[${j}]`); });
      });
      if (w.baysPerStorey === undefined) problems.push(`${at}.loggiaBands needs baysPerStorey`);
      if (!['brick-bay-grid', 'ribbon-windows', 'blank'].includes(w.system)) problems.push(`${at}.loggiaBands: needs a brick-bay-grid, ribbon-windows or blank group (a wall to cut them into)`);
      if (w.houses) problems.push(`${at}.loggiaBands: not with houses (row segments)`);
    }
    if (w.groundPiers !== undefined) {
      const gp = w.groundPiers, at2 = `${at}.groundPiers`;
      if (gp?.h !== undefined && !(typeof gp.h === 'number' && gp.h >= 0.4 && gp.h <= 1)) problems.push(`${at2}.h: fraction of the ground storey 0.4..1`);
      for (const key of Object.keys(gp ?? {})) if (!['every', 'first', 'w', 'h', 'colour', 'plinth'].includes(key)) problems.push(`${at2}.${key}: unknown field (every, first, w, colour, plinth)`);
      if (!(Number.isInteger(gp?.every) && gp.every >= 1 && gp.every <= 40)) problems.push(`${at2}.every: whole number of bays 1..40`);
      if (gp?.first !== undefined && !(Number.isInteger(gp.first) && gp.first >= 0 && gp.first <= 80)) problems.push(`${at2}.first: bay edge 0..80`);
      if (!(typeof gp?.w === 'number' && gp.w >= 0.03 && gp.w <= 0.6)) problems.push(`${at2}.w: fraction 0.03..0.6 of the bay`);
      if (!(typeof gp?.colour === 'string' && /^#[0-9a-f]{6}$/i.test(gp.colour))) problems.push(`${at2}.colour: #rrggbb`);
      if (gp?.plinth !== undefined) {
        for (const key of Object.keys(gp.plinth ?? {})) if (!['h', 'colour'].includes(key)) problems.push(`${at2}.plinth.${key}: unknown field (h, colour)`);
        if (!(typeof gp.plinth?.h === 'number' && gp.plinth.h >= 0.05 && gp.plinth.h <= 0.6)) problems.push(`${at2}.plinth.h: fraction 0.05..0.6 of the ground storey`);
        if (!(typeof gp.plinth?.colour === 'string' && /^#[0-9a-f]{6}$/i.test(gp.plinth.colour))) problems.push(`${at2}.plinth.colour: #rrggbb`);
      }
      if (w.baysPerStorey === undefined) problems.push(`${at2} needs baysPerStorey`);
      if (w.piers) problems.push(`${at2}: not with piers (full-height piers on every bay)`);
    }
    if (w.ribbonStoreys !== undefined) problems.push(...ribbonStoreysProblems(w, at));
    if (w.plinth !== undefined) {
      const pl = w.plinth, at2 = `${at}.plinth`;
      if (!pl || typeof pl !== 'object') problems.push(`${at2}: object {storeys, bays, lights, sill, h, pier, transom, factor}`);
      else {
        for (const k of Object.keys(pl)) if (!['storeys', 'bays', 'lights', 'sill', 'h', 'pier', 'transom', 'factor'].includes(k)) problems.push(`${at2}.${k}: unknown field (storeys, bays, lights, sill, h, pier, transom, factor)`);
        count(pl.lights, `${at2}.lights`, 1, 8);
        const st = pl.storeys ?? [0];
        if (!Array.isArray(st) || !st.length) problems.push(`${at2}.storeys: list of storeys (0 = ground)`);
        else { st.forEach(s => { count(s, `${at2}.storeys`, 0, 2); if (w.loggias?.storeys?.includes(s) || w.blankStoreys?.includes(s) || w.glazedStoreys?.includes(s)) problems.push(`${at2}.storeys: storey ${s} is also a loggia, blank or glazed storey`); }); if (new Set(st).size !== st.length) problems.push(`${at2}.storeys: each storey once`); }
        if (pl.bays !== undefined) { if (!Array.isArray(pl.bays) || !pl.bays.length) problems.push(`${at2}.bays: list of bay indices`); else pl.bays.forEach(b => count(b, `${at2}.bays`, 0, (w.baysPerStorey ?? 80) - 1)); if (w.baysPerStorey === undefined) problems.push(`${at2}.bays needs baysPerStorey`); }
        const fr = (v: unknown, k: string, lo: number, hi: number) => { if (v !== undefined && !(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${at2}.${k}: number ${lo}..${hi}`); };
        fr(pl.sill, 'sill', 0, 0.5); fr(pl.h, 'h', 0.3, 0.96); fr(pl.pier, 'pier', 0.02, 0.5); fr(pl.transom, 'transom', 0, 0.95); fr(pl.factor, 'factor', 0.6, 2.5);
        if ((pl.sill ?? 0.04) + (pl.h ?? 0.84) > 0.97) problems.push(`${at2}: sill + h must leave a head (<= 0.97 of the storey)`);
        if (pl.factor !== undefined && st.includes?.(0) && (w.groundFactor !== undefined || w.souterrain)) problems.push(`${at2}.factor: on the ground storey not with groundFactor or souterrain (both set its height)`);
        if (pl.factor !== undefined && w.alignWith !== undefined) problems.push(`${at2}.factor: not with alignWith (that group sets the storey lines)`);
        if (st.includes?.(0) && (w.hoist || w.gateways || w.hallDoors || w.souterrain || (w.ground !== undefined && w.ground !== 'system'))) problems.push(`${at2}: a ground plinth not with hoist, gateways, hallDoors, souterrain or a ground other than "system" (they claim the ground storey)`);
      }
      if (['curtain-wall', 'glazed-hall', 'glazed-columns'].includes(w.system) || w.screen) problems.push(`${at}.plinth: under a wall with a face (not curtain-wall, glazed-hall, glazed-columns or screen)`);
    }
    if (w.meshScreen !== undefined) {
      const ms = w.meshScreen;
      if (!ms || typeof ms !== 'object') problems.push(`${at}.meshScreen: object {storeys, colour, from, to, joint}`);
      else {
        for (const k of Object.keys(ms)) if (!['storeys', 'colour', 'from', 'to', 'joint'].includes(k)) problems.push(`${at}.meshScreen.${k}: unknown field (storeys, colour, from, to, joint)`);
        if (!Array.isArray(ms.storeys) || !ms.storeys.length) problems.push(`${at}.meshScreen.storeys: list of storeys (0 = ground)`); else ms.storeys.forEach(s => count(s, `${at}.meshScreen.storeys`, 0, 39));
        colour(ms.colour, `${at}.meshScreen.colour`);
        const from = ms.from ?? 0.15, to = ms.to ?? 0.92;
        if (!(typeof from === 'number' && typeof to === 'number' && from >= 0 && to <= 1 && to - from >= 0.2)) problems.push(`${at}.meshScreen: 0 <= from < to <= 1, at least 0.2 of the storey`);
        if (ms.joint !== undefined && !(typeof ms.joint === 'number' && ms.joint >= 0.02 && ms.joint <= 0.3)) problems.push(`${at}.meshScreen.joint: metres 0.02..0.3`);
      }
      if (intent.layeredKit === false) problems.push(`${at}.meshScreen: layered kit only`);
      if (w.system === 'curtain-wall' || w.system === 'glazed-hall' || w.screen) problems.push(`${at}.meshScreen: over a wall with punched openings (not a curtain wall, glazed hall or brick screen)`);
    }
    if (w.souterrain !== undefined && w.souterrain !== true && w.souterrain !== false && w.souterrain !== 'single') problems.push(`${at}.souterrain: true, false or "single"`);
    if (w.souterrain && (w.system !== 'brick-bay-grid' || (w.ground !== undefined && w.ground !== 'system'))) problems.push(`${at}.souterrain: a brick-bay-grid with ground "system"`);
    if (w.souterrain && (w.hoist || w.gateways || w.hallDoors || w.entrance || w.garageDoors || w.garageBays)) problems.push(`${at}.souterrain: not with hoist, gateways, hallDoors, entrance or garage doors (they claim the ground storey)`);
    problems.push(...stoneDressingsProblems(w.dressings, at, w.storeys));
    problems.push(...claddingProblems(w.cladding, at, w.system, w.wallSplit));
    if (w.cladding && w.houses) problems.push(`${at}.cladding: not with houses (each house has its own wall slot)`);
    problems.push(...wallFamilyProblems(w.wallFamily, at, w));
    bool(w.sills, `${at}.sills`); bool(w.frames, `${at}.frames`); bool(w.deepBars, `${at}.deepBars`); bool(w.curve, `${at}.curve`);
    if (w.wallMaterial !== undefined) oneOf(w.wallMaterial, GROUP_WALL_MATERIALS, `${at}.wallMaterial`);
    bool(w.screen, `${at}.screen`); bool(w.pilasters, `${at}.pilasters`); bool(w.lantern, `${at}.lantern`);
    if (w.brickStoreys !== undefined) {
      const seen = new Set<number>();
      if (!Array.isArray(w.brickStoreys) || !w.brickStoreys.length || w.brickStoreys.length > 4) problems.push(`${at}.brickStoreys: list of 1-4 {storeys, brick}`);
      else w.brickStoreys.forEach((b, k) => {
        const bt = `${at}.brickStoreys[${k}]`;
        for (const key of Object.keys(b ?? {})) if (!['storeys', 'brick'].includes(key)) problems.push(`${bt}.${key}: unknown field (storeys, brick)`);
        if (!Array.isArray(b?.storeys) || !b.storeys.length) problems.push(`${bt}.storeys: list of storeys (0 = ground)`);
        else b.storeys.forEach(s => { count(s, `${bt}.storeys`, 0, 39); if (seen.has(s) || w.stoneStoreys?.includes(s)) problems.push(`${bt}.storeys: storey ${s} is already faced`); seen.add(s); });
        if (typeof b?.brick !== 'string' || !/^#[0-9a-f]{6}$/i.test(b.brick)) problems.push(`${bt}.brick: #rrggbb`);
      });
    }
    if (w.stoneStoreys !== undefined) { if (!Array.isArray(w.stoneStoreys) || !w.stoneStoreys.length) problems.push(`${at}.stoneStoreys: list of storeys (0 = ground)`); else w.stoneStoreys.forEach(s => count(s, `${at}.stoneStoreys`, 0, 39)); if (w.stringCourses) problems.push(`${at}.stoneStoreys: not with stringCourses (the course would sit 5 mm off the facing)`); }
    if (w.mansard !== undefined) {
      const m = w.mansard as {storeys?: unknown; colour?: unknown};
      for (const k of Object.keys(m ?? {})) if (!['storeys', 'colour'].includes(k)) problems.push(`${at}.mansard.${k}: unknown field (storeys, colour)`);
      if (!Array.isArray(m?.storeys) || !m.storeys.length) problems.push(`${at}.mansard.storeys: list of storeys (1 and up)`); else m.storeys.forEach(s => count(s, `${at}.mansard.storeys`, 1, 39));
      if (m?.colour !== undefined && !(typeof m.colour === 'string' && /^#[0-9a-f]{6}$/i.test(m.colour))) problems.push(`${at}.mansard.colour: #rrggbb`);
      if (Array.isArray(m?.storeys) && w.stoneStoreys?.some(s => (m.storeys as number[]).includes(s))) problems.push(`${at}.mansard: a storey is mansard or stone, not both`);
    }
    if (w.screen && w.system !== 'brick-bay-grid') problems.push(`${at}.screen: the screen lattice follows a brick-bay-grid`);
    if (w.screen && (w.hoist || w.tiltedBays)) problems.push(`${at}.screen: not with hoist or tiltedBays`);
    if (intent.layeredKit !== false && w.system === 'curtain-wall' && (w.ground === 'blank' || w.blankStoreys?.length)) problems.push(`${at}: a layered curtain wall is a glass skin, so it has no blank ground or blank storeys (use ground "mesh-plinth", or another group)`);
    if (w.ground === 'mesh-plinth' && (intent.layeredKit === false || w.system !== 'curtain-wall')) problems.push(`${at}.ground: "mesh-plinth" is the plinth panel of a layered curtain wall`);
    const tiltSeen = new Set<number>();
    for (const [ti, t] of (w.tiltedBays === undefined ? [] : Array.isArray(w.tiltedBays) ? w.tiltedBays : [w.tiltedBays]).entries()) {
      if (Array.isArray(w.tiltedBays)) { if (t.storeys === undefined) problems.push(`${at}.tiltedBays[${ti}]: a list entry names its storeys`); else for (const st of t.storeys) { if (tiltSeen.has(st)) problems.push(`${at}.tiltedBays: storey ${st} in two entries`); tiltSeen.add(st); } }
      for (const k of Object.keys(t)) if (!['every', 'first', 'bays', 'storeys', 'out', 'colour'].includes(k)) problems.push(`${at}.tiltedBays.${k}: unknown field (every, first, bays, storeys, out, colour)`);
      if (t.out !== undefined && !(typeof t.out === 'number' && t.out >= 0.3 && t.out <= 1.2)) problems.push(`${at}.tiltedBays.out: 0.3..1.2 m`);
      if (t.colour !== undefined && !(typeof t.colour === 'string' && /^#[0-9a-fA-F]{6}$/.test(t.colour))) problems.push(`${at}.tiltedBays.colour: #rrggbb`);
      if ((t.every === undefined) === (t.bays === undefined)) problems.push(`${at}.tiltedBays: give every (with first) or bays`);
      if (t.every !== undefined) count(t.every, `${at}.tiltedBays.every`, 1, 12);
      if (t.first !== undefined) count(t.first, `${at}.tiltedBays.first`, 0, Math.max(0, (t.every ?? 1) - 1));
      if (t.bays !== undefined) { if (!Array.isArray(t.bays) || !t.bays.length) problems.push(`${at}.tiltedBays.bays: list of bay indices`); else t.bays.forEach(b => count(b, `${at}.tiltedBays.bays`, 0, (w.baysPerStorey ?? 80) - 1)); if (w.baysPerStorey === undefined) problems.push(`${at}.tiltedBays.bays needs baysPerStorey`); }
      if (t.storeys !== undefined) { if (!Array.isArray(t.storeys) || !t.storeys.length) problems.push(`${at}.tiltedBays.storeys: list of storeys (0 = ground)`); else t.storeys.forEach(s => count(s, `${at}.tiltedBays.storeys`, 0, 39)); }
      if (w.hoist) problems.push(`${at}.tiltedBays: not with hoist (both are per-bay cycles)`);
      if (w.system === 'blank') problems.push(`${at}.tiltedBays: a blank wall has no windows`);
    }
    if (w.nameBoards !== undefined) {
      if (!Array.isArray(w.nameBoards) || !w.nameBoards.length) problems.push(`${at}.nameBoards: list of names (one per hoist bay, "" to skip)`);
      else w.nameBoards.forEach((n, k) => { if (typeof n !== 'string' || (n !== '' && !SIGN_TEXT.test(n)) || n.length > 24) problems.push(`${at}.nameBoards[${k}]: up to 24 of A-Z a-z 0-9 & ' - . space`); });
      if (!w.hoist) problems.push(`${at}.nameBoards: boards hang over the hoist-bay portals; add hoist`);
    }
    for (const [k, v] of Object.entries(w.palette ?? {})) { if (!['brick', 'frame', 'stone', 'glass', 'arch', 'plinth', 'garage'].includes(k)) problems.push(`${at}.palette.${k}: only brick, frame, stone, glass, arch, plinth, garage per group`); else colour(v, `${at}.palette.${k}`); }
    if (w.palette?.garage !== undefined && !w.garageBays && !w.garageDoors) problems.push(`${at}.palette.garage: the garage door colour needs garageBays or garageDoors`);
    if (w.palette?.plinth !== undefined && w.ground !== 'mesh-plinth') problems.push(`${at}.palette.plinth: the plinth panel colour needs ground "mesh-plinth"`);
    if (w.palette?.arch !== undefined && !w.arches && !w.hoist) problems.push(`${at}.palette.arch: the arch ring colour needs arches or hoist`);
    if (w.windowShape !== undefined) {
      const s = w.windowShape;
      for (const k of Object.keys(s ?? {})) if (!['w', 'h', 'sill'].includes(k)) problems.push(`${at}.windowShape.${k}: unknown field (w, h, sill: fractions of bay / storey)`);
      const frac = (v: unknown, k: string, lo: number, hi: number) => { if (typeof v !== 'number' || !(v >= lo && v <= hi)) problems.push(`${at}.windowShape.${k}: fraction ${lo}..${hi}`); };
      frac(s?.w, 'w', 0.08, 0.98); frac(s?.h, 'h', 0.08, 0.98); frac(s?.sill, 'sill', 0, 0.9);
      if (typeof s?.h === 'number' && typeof s?.sill === 'number' && s.h + s.sill > 0.98) problems.push(`${at}.windowShape: sill + h must leave a head (<= 0.98 of the storey)`);
      if (!['brick-bay-grid', 'ribbon-windows', 'plinth-shopfronts', 'glazed-columns', 'french-window-ledge'].includes(w.system)) problems.push(`${at}.windowShape: only brick-bay-grid, ribbon-windows, plinth-shopfronts, glazed-columns, french-window-ledge windows take a measured shape`);
      if (w.screen) problems.push(`${at}.windowShape: not with screen (glass-block perforations)`);
    }
    if (w.windowGroup !== undefined) {
      const g = w.windowGroup;
      if (!g || typeof g !== 'object' || Array.isArray(g)) problems.push(`${at}.windowGroup: an object {count, gap, storeys}`);
      else {
        for (const k of Object.keys(g)) if (!['count', 'gap', 'storeys'].includes(k)) problems.push(`${at}.windowGroup.${k}: unknown field (count, gap, storeys)`);
        count(g.count, `${at}.windowGroup.count`, 2, 4);
        if (g.gap !== undefined && !(typeof g.gap === 'number' && g.gap >= 0.02 && g.gap <= 0.3)) problems.push(`${at}.windowGroup.gap: fraction 0.02..0.3 of the bay`);
        if (g.storeys !== undefined) { if (!Array.isArray(g.storeys) || !g.storeys.length) problems.push(`${at}.windowGroup.storeys: list of storeys (0 = ground)`); else g.storeys.forEach(s => count(s, `${at}.windowGroup.storeys`, 0, 39)); }
      }
      if (!['brick-bay-grid', 'plinth-shopfronts'].includes(w.system)) problems.push(`${at}.windowGroup: only brick-bay-grid and plinth-shopfronts windows are grouped`);
      if (w.screen) problems.push(`${at}.windowGroup: not with screen (glass-block perforations)`);
    }
    if (w.storeyShapes !== undefined) {
      const list = w.storeyShapes, seen = new Set<number>();
      if (!Array.isArray(list) || list.length < 1 || list.length > 8) problems.push(`${at}.storeyShapes: 1..8 entries {storeys, w, h, sill}`);
      else list.forEach((e, k) => {
        const where = `${at}.storeyShapes[${k}]`;
        if (!e || typeof e !== 'object' || Array.isArray(e)) { problems.push(`${where}: an object {storeys, w, h, sill}`); return; }
        for (const key of Object.keys(e)) if (!['storeys', 'w', 'h', 'sill'].includes(key)) problems.push(`${where}.${key}: unknown field (storeys, w, h, sill)`);
        if (!Array.isArray(e.storeys) || !e.storeys.length) problems.push(`${where}.storeys: list of upper storeys (1 = first floor)`);
        else e.storeys.forEach(s => { count(s, `${where}.storeys`, 1, 39); if (seen.has(s)) problems.push(`${where}.storeys: storey ${s} in two entries`); seen.add(s); });
        const frac = (v: unknown, n: string, lo: number, hi: number) => { if (!(typeof v === 'number' && v >= lo && v <= hi)) problems.push(`${where}.${n}: fraction ${lo}..${hi}`); };
        frac(e.w, 'w', 0.08, 0.98); frac(e.h, 'h', 0.08, 0.98); frac(e.sill, 'sill', 0, 0.9);
        if (typeof e.h === 'number' && typeof e.sill === 'number' && e.h + e.sill > 0.98) problems.push(`${where}: sill + h must leave a head (<= 0.98 of the storey)`);
      });
      if (!['brick-bay-grid', 'plinth-shopfronts'].includes(w.system)) problems.push(`${at}.storeyShapes: only brick-bay-grid and plinth-shopfronts windows take a shape per storey`);
      if (w.screen) problems.push(`${at}.storeyShapes: not with screen (glass-block perforations)`);
    }
    if (w.windowPattern !== undefined) {
      const p = w.windowPattern;
      if (!Array.isArray(p) || p.length < 1 || p.length > 8) problems.push(`${at}.windowPattern: 1..8 widths (fractions of the bay)`);
      else p.forEach((v, i) => { if (typeof v !== 'number' || !(v >= 0.06 && v <= 0.99)) problems.push(`${at}.windowPattern[${i}]: fraction 0.06..0.99 of the bay`); });
      if (!['brick-bay-grid', 'plinth-shopfronts', 'french-window-ledge'].includes(w.system)) problems.push(`${at}.windowPattern: only brick-bay-grid, plinth-shopfronts and french-window-ledge windows take per-bay widths`);
      if (w.screen) problems.push(`${at}.windowPattern: not with screen (glass-block perforations)`);
      if (w.hoist || w.columns || w.tiltedBays) problems.push(`${at}.windowPattern: not with hoist, columns or tiltedBays (those keep their own per-bay rows)`);
    }
    if (w.system === 'glazed-hall') {
      const h = w.hall;
      if (!h) problems.push(`${at}.hall: glazed-hall needs hall {base, lights, rows}`);
      else {
        for (const k of Object.keys(h)) if (!['base', 'lights', 'rows'].includes(k)) problems.push(`${at}.hall.${k}: unknown field (base, lights, rows)`);
        if (typeof h.base !== 'number' || !(h.base >= 0.05 && h.base <= 0.8)) problems.push(`${at}.hall.base: fraction 0.05..0.8 of the eaves height`);
        count(h.lights, `${at}.hall.lights`, 1, 60); count(h.rows, `${at}.hall.rows`, 1, 40);
      }
      if (intent.layeredKit === false) problems.push(`${at}: a glazed hall's wall is its glass skin (layered kit only)`);
    } else if (w.hall !== undefined) problems.push(`${at}.hall: only system glazed-hall`);
    if (w.system === 'glazed-columns') {
      const c = w.columns;
      if (!c) problems.push(`${at}.columns: glazed-columns needs columns {bays, share?, from?, slabs?}`);
      else {
        for (const k of Object.keys(c)) if (!['bays', 'share', 'from', 'slabs', 'glass'].includes(k)) problems.push(`${at}.columns.${k}: unknown field (bays, share, from, slabs, glass)`);
        if (c.glass !== undefined) colour(c.glass, `${at}.columns.glass`);
        if (!Array.isArray(c.bays) || !c.bays.length) problems.push(`${at}.columns.bays: list of bay indices`);
        else c.bays.forEach(b => count(b, `${at}.columns.bays`, 0, (w.baysPerStorey ?? 80) - 1));
        if (w.baysPerStorey === undefined) problems.push(`${at}.columns.bays needs baysPerStorey`);
        if (c.share !== undefined && (typeof c.share !== 'number' || !(c.share >= 0.3 && c.share <= 1))) problems.push(`${at}.columns.share: fraction 0.3..1`);
        if (c.from !== undefined) count(c.from, `${at}.columns.from`, 0, 39);
        bool(c.slabs, `${at}.columns.slabs`);
      }
    } else if (w.columns !== undefined) problems.push(`${at}.columns: only system glazed-columns`);
    if (['glazed-hall', 'glazed-columns', 'french-window-ledge'].includes(w.system) && (w.balconies || w.hoist || w.tiltedBays || w.screen || w.gateways || w.blankStoreys)) problems.push(`${at}: ${w.system} takes no balconies, hoist, tiltedBays, screen, gateways or blankStoreys`);
    if (w.wallSplit !== undefined) {
      const s = w.wallSplit;
      for (const k of Object.keys(s ?? {})) if (!['at', 'brick'].includes(k)) problems.push(`${at}.wallSplit.${k}: unknown field (at, brick)`);
      if (typeof s?.at !== 'number' || !(s.at >= 0.1 && s.at <= 0.9)) problems.push(`${at}.wallSplit.at: fraction 0.1..0.9 of the main panel`);
      colour(s?.brick, `${at}.wallSplit.brick`);
      if (w.system === 'curtain-wall' || w.screen) problems.push(`${at}.wallSplit: only on a wall with a brick face (not curtain-wall or screen)`);
    }
    if (w.houses !== undefined) {
      const hs = w.houses;
      if (!Array.isArray(hs) || hs.length < 2 || hs.length > 24) problems.push(`${at}.houses: a row of 2..24 houses`);
      else {
        const total = hs.reduce((a, h) => a + (typeof h?.w === 'number' ? h.w : 0), 0);
        hs.forEach((h, k) => {
          const hat = `${at}.houses[${k}]`;
          const houseKeys = ['w', 'bays', 'storeys', 'crown', 'brick', 'windowShape', 'ownEaves', 'frame', 'dress', 'balconies', 'loggias', ...HOUSE_COMPONENT_KEYS];
          for (const key of Object.keys(h ?? {})) if (!houseKeys.includes(key)) problems.push(`${hat}.${key}: unknown field (${houseKeys.join(', ')})`);
          // per-house components: the group's rules for the field of the same name, on a stand-in wall of the house's bays and storeys
          if (h && hasHouseComponents(h)) {
            if (h.ground !== undefined) oneOf(h.ground, HOUSE_GROUNDS, `${hat}.ground`);
            try { validateLargeIntent({...intent, measured: undefined, walls: [houseAsWall(w, h)]}); }
            catch (e) { for (const line of (e as Error).message.split('\n').slice(1)) problems.push(line.replace(/^ - walls\[0\]/, hat).replace(/^ - /, `${hat}: `)); }
          }
          // the house's own balconies / loggias: storeys from 1, bays within the house (needs the house's `bays`)
          for (const kind of ['balconies', 'loggias'] as const) {
            const b = h?.[kind] as {storeys?: unknown; bays?: unknown; rail?: unknown} | undefined;
            if (b === undefined) continue;
            const allowed = kind === 'balconies' ? ['storeys', 'bays', 'rail', 'edge', 'pane'] : ['storeys', 'bays', 'w', 'h', 'sill', 'deep', 'rail', 'lights', 'colour', 'lining', 'back'];
            if (kind === 'loggias') { problems.push(...loggiaLookProblems(b as {lining?: unknown; back?: unknown}, `${hat}.loggias`, true)); const lc = (b as {colour?: unknown}).colour; if (lc !== undefined) colour(lc, `${hat}.loggias.colour`); }
            for (const ck of ['edge', 'pane'] as const) { const v = (b as Record<string, unknown>)?.[ck]; if (kind === 'balconies' && v !== undefined && !(ck === 'pane' && (v === 'glass' || v === 'clearGlass'))) colour(v, `${hat}.balconies.${ck}`); }
            for (const key of Object.keys(b ?? {})) if (!allowed.includes(key)) problems.push(`${hat}.${kind}.${key}: unknown field (${allowed.join(', ')})`);
            if (!Array.isArray(b?.storeys) || !b.storeys.length || b.storeys.some(q => !Number.isInteger(q) || q < 1 || q > 39)) problems.push(`${hat}.${kind}.storeys: list of storeys (1 = first floor)`);
            if (b?.bays !== undefined) {
              if (h.bays === undefined) problems.push(`${hat}.${kind}.bays needs the house's bays`);
              else if (!Array.isArray(b.bays) || !b.bays.length || b.bays.some(q => !Number.isInteger(q) || q < 0 || q >= h.bays!)) problems.push(`${hat}.${kind}.bays: bay indices within the house (0..${h.bays - 1})`);
            }
            if (b?.rail !== undefined) oneOf(b.rail, kind === 'balconies' ? ['glass', 'bars', 'solid'] : ['glass', 'bars', 'solid', 'none'], `${hat}.${kind}.rail`);
          }
          if (h?.frame !== undefined) colour(h.frame, `${hat}.frame`);
          if (h?.dress !== undefined) {
            const d = h.dress as Record<string, unknown>;
            if (d && typeof d === 'object' && !Array.isArray(d)) for (const key of Object.keys(d)) if (!(LARGE_HOUSE_DRESS_KEYS as readonly string[]).includes(key)) problems.push(`${hat}.dress.${key}: not per house (one of ${LARGE_HOUSE_DRESS_KEYS.join(', ')}; quoins, oriels, voussoirs and corbels belong to the group)`);
            problems.push(...stoneDressingsProblems(h.dress, hat, typeof h.storeys === 'number' ? h.storeys : typeof w.storeys === 'number' ? w.storeys : undefined).map(m => m.replace(`${hat}.dressings`, `${hat}.dress`)));
          }
          if (typeof h?.w !== 'number' || !(h.w > 0) || (total > 0 && h.w / total < 0.02)) problems.push(`${hat}.w: a positive share of the panel, at least 2 % of the row`);
          if (h?.bays !== undefined) count(h.bays, `${hat}.bays`, 1, 30);
          if (h?.storeys !== undefined) count(h.storeys, `${hat}.storeys`, 1, 12);
          if (h?.crown !== undefined) oneOf(h.crown, LARGE_HOUSE_CROWNS, `${hat}.crown`);
          if (h?.brick !== undefined) colour(h.brick, `${hat}.brick`);
          bool(h?.ownEaves, `${hat}.ownEaves`);
          if (h?.windowShape !== undefined) {
            const s = h.windowShape, frac = (v: unknown, key: string, lo: number, hi: number) => { if (typeof v !== 'number' || !(v >= lo && v <= hi)) problems.push(`${hat}.windowShape.${key}: fraction ${lo}..${hi}`); };
            for (const key of Object.keys(s ?? {})) if (!['w', 'h', 'sill'].includes(key)) problems.push(`${hat}.windowShape.${key}: unknown field (w, h, sill)`);
            frac(s?.w, 'w', 0.08, 0.98); frac(s?.h, 'h', 0.08, 0.98); frac(s?.sill, 'sill', 0, 0.9);
            if (typeof s?.h === 'number' && typeof s?.sill === 'number' && s.h + s.sill > 0.98) problems.push(`${hat}.windowShape: sill + h must leave a head (<= 0.98 of the storey)`);
          }
        });
      }
      if (!['brick-bay-grid', 'plinth-shopfronts'].includes(w.system)) problems.push(`${at}.houses: only brick-bay-grid or plinth-shopfronts rows (a brick face with punched windows)`);
      const clash = (['wallSplit', 'curve', 'columns', 'hall', 'screen', 'meshScreen', 'spandrels', 'alignWith', 'windowPattern', 'tiltedBays', 'openBays', 'hoist', 'gateways', 'hallDoors', 'garageBays', 'garageDoors', 'piers'] as const).filter(k => w[k] !== undefined && w[k] !== false);
      if (clash.length) problems.push(`${at}.houses: not with ${clash.join(', ')} (they lay one bay rhythm across the panel)`);
      if (w.balconies?.bays || w.balconies?.every !== undefined || w.plinth?.bays || w.loggias?.bays) problems.push(`${at}.houses: balconies, plinth and loggias run every bay of a row (no bay lists)`);
    }
    problems.push(...residentialGroundProblems(w.residential, `${at}.residential`));
    if (w.residential !== undefined && w.ground !== 'residential' && !w.houses?.some(h => h?.ground === 'residential')) problems.push(`${at}.residential: needs ground "residential" (on the group or a house)`);
    {
      const rowBays = w.houses?.every(h => Number.isInteger(h?.bays)) ? w.houses.reduce((a, h) => a + h.bays!, 0) : w.houses ? undefined : w.baysPerStorey;
      for (const key of ['renderPanels', 'accentPanels'] as const) if (w[key] !== undefined) {
        problems.push(...facePanelsProblems(w[key], `${at}.${key}`, rowBays));
        if (rowBays === undefined) problems.push(`${at}.${key} needs baysPerStorey (or every house's bays)`);
      }
    }
    if (w.hand !== undefined) { if (!Array.isArray(w.hand)) problems.push(`${at}.hand: list of field paths`); else for (const k of w.hand) if (typeof k !== 'string' || !WALL_KEYS.includes(k.split('.')[0])) problems.push(`${at}.hand: ${JSON.stringify(k)} is not a wall-group field`); }
  });
  if (problems.length) throw new Error(`Invalid large intent ${intent?.id ?? '?'}:\n - ${problems.join('\n - ')}`);
  return intent;
}

/** Either kind: canal houses go through `validateIntent`, large buildings through `validateLargeIntent`. */
export function validateBuildingIntent(input: unknown): BuildingIntent {
  return (input as {kind?: string})?.kind === 'large' ? validateLargeIntent(input) : validateIntent(input);
}
