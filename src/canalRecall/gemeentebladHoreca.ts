// Wave 3A (fresher shop tenants, TODO "Fresher shop tenants" #1):
// Amsterdam Gemeenteblad "(Nieuw)" exploitatievergunning horecabedrijf notices
// from repository.overheid.nl/sru (public domain: names may be drawn).
//
// "(Nieuw)" notices name the incoming business and exact ground-floor address unit
// (e.g. Poyito, Kinkerstraat 142-H, 2026-12-18) months before the DSO horeca
// licence register updates. Pure module: used by scripts/retail-ground/fetch-gemeenteblad.ts,
// scripts/retail-ground/staleness.ts, and unit tests.

import { looseSameName, parseGroundAddress } from './retailStaleness.js';

export type GemeentebladKind = 'aanvraag' | 'besluit';
export type GemeentebladStatus =
  | 'Aanvraag'
  | 'Verleend'
  | 'Ingetrokken'
  | 'Geweigerd'
  | 'Buiten behandeling'
  | 'Geen aanvraag of dubbel'
  | 'Other';

export type GemeentebladSruEntry = {
  id: string;
  /** YYYY-MM-DD publication / modification date. */
  date: string;
  title: string;
  xmlUrl: string;
  kind: GemeentebladKind;
  status: GemeentebladStatus;
  /** True when the notice title explicitly marks a new permit "(Nieuw)". */
  nieuw: boolean;
  /** [lng, lat] in WGS84 when the SRU metadata includes locatiepunt. */
  at: [number, number] | null;
};

export type GemeentebladNotice = {
  id: string;
  /** YYYY-MM-DD publication date. */
  date: string;
  kind: GemeentebladKind;
  status: GemeentebladStatus;
  /** Cleaned display business name (without trailing "/ Operator B.V."). */
  name: string;
  /** Verbatim business name from the notice XML. */
  rawName: string;
  /** Street + housenumber (e.g. "Kinkerstraat 142-H"). */
  address: string;
  postcode: string;
  city: string;
  stadsdeel?: string;
  soortBedrijf?: string;
  soortInrichting?: string;
  kenmerk?: string;
  at: [number, number] | null;
  front: boolean;
  tags?: Record<string, string>;
};

const ACTIVE_STATUSES: ReadonlySet<string> = new Set(['Verleend', 'Aanvraag']);
const NEGATIVE_STATUSES: ReadonlySet<string> = new Set([
  'Ingetrokken',
  'Geweigerd',
  'Buiten behandeling',
  'Geen aanvraag of dubbel',
]);

export function isActiveGemeentebladStatus(status?: string | null): boolean {
  return !!status && ACTIVE_STATUSES.has(status);
}

export function isNegativeGemeentebladStatus(status?: string | null): boolean {
  return !!status && NEGATIVE_STATUSES.has(status);
}

/** Decode standard XML entities and numeric character references. */
export function decodeXmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function classifyTitle(title: string): { kind: GemeentebladKind; status: GemeentebladStatus; nieuw: boolean } {
  const head = title.split(/\s+-\s+/)[0] ?? title;
  const kind: GemeentebladKind = /^\s*Besluit\b/i.test(head) ? 'besluit' : 'aanvraag';
  const nieuw = /\(Nieuw\)/i.test(head);
  let status: GemeentebladStatus = kind === 'aanvraag' ? 'Aanvraag' : 'Other';
  if (kind === 'besluit') {
    if (/\bVerleend\b/i.test(head)) status = 'Verleend';
    else if (/\bIngetrokken\b/i.test(head)) status = 'Ingetrokken';
    else if (/\bGeweigerd\b/i.test(head)) status = 'Geweigerd';
    else if (/\bBuiten behandeling\b/i.test(head)) status = 'Buiten behandeling';
    else if (/\bGeen aanvraag of dubbel\b/i.test(head)) status = 'Geen aanvraag of dubbel';
  }
  return { kind, status, nieuw };
}

/**
 * Parse a `repository.overheid.nl/sru` searchRetrieveResponse XML payload into
 * typed SRU entries plus the total number of matching records.
 */
export function parseGemeentebladSru(xml: string): { total: number; entries: GemeentebladSruEntry[] } {
  const total = Number(/<sru:numberOfRecords>(\d+)<\/sru:numberOfRecords>/.exec(xml)?.[1] ?? 0);
  const entries: GemeentebladSruEntry[] = [];
  for (const m of xml.matchAll(/<sru:record>([\s\S]*?)<\/sru:record>/g)) {
    const rec = m[1];
    const id = decodeXmlEntities(/<dcterms:identifier>([\s\S]*?)<\/dcterms:identifier>/.exec(rec)?.[1]?.trim() ?? '');
    const date = (
      /<dcterms:modified>([\s\S]*?)<\/dcterms:modified>/.exec(rec)?.[1]
      ?? /<dcterms:date>([\s\S]*?)<\/dcterms:date>/.exec(rec)?.[1]
      ?? ''
    ).trim().slice(0, 10);
    const title = decodeXmlEntities(/<dcterms:title>([\s\S]*?)<\/dcterms:title>/.exec(rec)?.[1]?.trim() ?? '');
    const xmlUrl = decodeXmlEntities(
      /<gzd:itemUrl[^>]*manifestation="xml"[^>]*>([\s\S]*?)<\/gzd:itemUrl>/.exec(rec)?.[1]?.trim()
      ?? /<gzd:url>([\s\S]*?)<\/gzd:url>/.exec(rec)?.[1]?.trim()
      ?? '',
    );
    if (!id || !title || !xmlUrl) continue;
    const pt = /<overheidwetgeving:locatiepunt>([\s\S]*?)<\/overheidwetgeving:locatiepunt>/.exec(rec)?.[1]?.trim();
    let at: [number, number] | null = null;
    if (pt) {
      const nums = pt.split(/\s+/).map(Number);
      if (nums.length === 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1])) {
        // locatiepunt is "lat lng"; convert to [lng, lat].
        at = [Math.round(nums[1] * 1e6) / 1e6, Math.round(nums[0] * 1e6) / 1e6];
      }
    }
    const { kind, status, nieuw } = classifyTitle(title);
    entries.push({ id, date, title, xmlUrl, kind, status, nieuw, at });
  }
  return { total, entries };
}

/**
 * Strip a trailing corporate operator suffix after "/" (e.g.
 * "Starbucks (Amsterdam Zuid Station) / SSP Nederland B.V." -> "Starbucks (Amsterdam Zuid Station)").
 * Leaves standalone legal entity names intact so retailStaleness's `nameable` check can still filter them.
 */
export function cleanGemeentebladName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const slash = /^(.+?)\s*\/\s*([^/]+)$/.exec(trimmed);
  if (slash && /\b(b\.?\s?v\.?|n\.?\s?v\.?|v\.?o\.?f\.?|holding|beheer|nederland|group|horeca)\b/i.test(slash[2])) {
    return slash[1].trim();
  }
  return trimmed;
}

const NON_FRONT_RE = /\b(hotel|additionele horeca|buurtcentrum|sportkantine|kantine|kantoor|verzorging|ziekenhuis|school|museum|theater|bioscoop|boot|vaartuig|discotheek|nachtclub|zaalverhuur alleen|slijterij zonder)\b/i;

/** Map Gemeenteblad `Soort bedrijf` and `Soort inrichting` to street-front eligibility and OSM-style tags. */
export function gemeentebladTags(
  soortBedrijf: string | undefined,
  soortInrichting: string | undefined,
  name: string,
): { front: boolean; tags?: Record<string, string> } {
  const combined = `${soortInrichting ?? ''} | ${soortBedrijf ?? ''}`.trim();
  if (NON_FRONT_RE.test(combined)) return { front: false };
  const spec = (soortInrichting ?? '').trim().toLowerCase();
  const cat = (soortBedrijf ?? '').trim().toLowerCase();
  const pick = (base: Record<string, string>) => ({ front: true, tags: { ...base, name } });

  if (/\bcoffeeshop\b/.test(spec) || /\bcoffeeshop\b/.test(cat)) return pick({ shop: 'cannabis' });
  if (/\bijssalon\b/.test(spec)) return pick({ amenity: 'ice_cream' });
  if (/\bbroodjeszaak\b/.test(spec)) return pick({ amenity: 'fast_food', cuisine: 'sandwich' });
  if (/\b(fastfood|snackbar|cafetaria|grillroom|afhaal|shoarma|kiosk|takeaway)\b/.test(spec)) return pick({ amenity: 'fast_food' });
  if (/\bpizzeria\b/.test(spec)) return pick({ amenity: 'restaurant', cuisine: 'pizza' });
  if (/\b(restaurant|eethuis|eetcaf[eé]|bistro|brasserie|trattoria)\b/.test(spec)) return pick({ amenity: 'restaurant' });
  if (/\b(koffiehuis|lunchroom|dagzaak|bakkerij|patisserie|traiteur|deli|theehuis)\b/.test(spec)) return pick({ amenity: 'cafe' });
  if (/\b(caf[eé]|bar|pub|proeflokaal|wijnbar|bierlokaal|lounge)\b/.test(spec)) return pick({ amenity: 'bar' });

  // Fallback to Soort bedrijf when Soort inrichting is generic or empty.
  if (/\brestaurant\b/.test(cat)) return pick({ amenity: 'restaurant' });
  if (/\bfastfood\b/.test(cat)) return pick({ amenity: 'fast_food' });
  if (/\balcoholvrij\b/.test(cat)) return pick({ amenity: 'cafe' });
  if (/\balcohol\s*verstrekkend\b|\bcaf[eé]\b/.test(cat)) return pick({ amenity: 'bar' });
  return { front: true };
}

/**
 * Parse the "<Kind> (Nieuw) exploitatievergunning voor bedrijf <Name> - <Address> - <Postcode> - <City>"
 * paragraph line. Handles empty postcodes ("- - AMSTERDAM"), trailing empty cities ("1381LX -"),
 * and hyphens inside business names or house numbers ("Kinkerstraat 142-H").
 */
export function parseBedrijfLine(line: string): { rawName: string; address: string; postcode: string; city: string } | null {
  const m = /^\s*(?:Aanvraag|Besluit)\s+\(Nieuw\)\s+exploitatievergunning\s+voor\s+bedrijf\s+(.+?)\s*$/i.exec(line);
  if (!m) return null;
  let body = m[1].trim();
  // Normalize empty dash slots (" - - " -> " -  - ", trailing " -" -> " - ").
  body = body.replace(/\s+-\s*$/, ' - ').replace(/ - (?=- )/g, ' -  ');
  const parts = body.split(/ - /).map(s => s.trim());
  if (parts.length < 2) return null;

  let city = '';
  let postcode = '';
  let address = '';
  let nameParts: string[] = [];

  if (parts.length >= 4) {
    city = parts[parts.length - 1];
    const maybePc = parts[parts.length - 2];
    if (maybePc === '' || /^\d{4}\s?[A-Z]{2}$/i.test(maybePc)) {
      postcode = maybePc.replace(/\s+/g, '').toUpperCase();
      address = parts[parts.length - 3];
      nameParts = parts.slice(0, parts.length - 3);
    } else {
      address = parts[parts.length - 2];
      nameParts = parts.slice(0, parts.length - 2);
    }
  } else if (parts.length === 3) {
    // Either [name, address, city] or [name, address, postcode]
    const last = parts[2];
    if (/^\d{4}\s?[A-Z]{2}$/i.test(last)) {
      postcode = last.replace(/\s+/g, '').toUpperCase();
      address = parts[1];
      nameParts = [parts[0]];
    } else {
      city = last;
      address = parts[1];
      nameParts = [parts[0]];
    }
  } else {
    nameParts = [parts[0]];
    address = parts[1];
  }

  const rawName = nameParts.join(' - ').trim();
  if (!rawName || !address) return null;
  return { rawName, address, postcode, city };
}

/**
 * Parse a single Gemeenteblad notice XML document (`<officiele-publicatie>`).
 * Returns null if the XML is not a `(Nieuw)` exploitatievergunning notice or lacks name/address.
 */
export function parseGemeentebladNoticeXml(
  xml: string,
  meta: { id: string; date: string; at?: [number, number] | null; title?: string; kind?: GemeentebladKind; status?: GemeentebladStatus },
): GemeentebladNotice | null {
  const docTitle = decodeXmlEntities(
    /<gemeenteblad>[\s\S]*?<kop>[\s\S]*?<titel>([\s\S]*?)<\/titel>/.exec(xml)?.[1]?.trim()
    ?? meta.title
    ?? '',
  );
  const classified = classifyTitle(docTitle);
  const kind = meta.kind ?? classified.kind;
  const status = meta.status ?? classified.status;

  const als = [...xml.matchAll(/<al>([\s\S]*?)<\/al>/g)]
    .map(m => decodeXmlEntities(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  let parsed: { rawName: string; address: string; postcode: string; city: string } | null = null;
  let stadsdeel: string | undefined;
  let soortBedrijf: string | undefined;
  let soortInrichting: string | undefined;
  let kenmerk: string | undefined;

  for (const al of als) {
    if (!parsed && /\(Nieuw\)\s+exploitatievergunning\s+voor\s+bedrijf\b/i.test(al)) {
      parsed = parseBedrijfLine(al);
    } else if (/^Stadsdeel:/i.test(al)) {
      stadsdeel = al.replace(/^Stadsdeel:\s*/i, '').trim() || undefined;
    } else if (/^Soort bedrijf:/i.test(al)) {
      soortBedrijf = al.replace(/^Soort bedrijf:\s*/i, '').trim() || undefined;
    } else if (/^Soort inrichting:/i.test(al)) {
      soortInrichting = al.replace(/^Soort inrichting:\s*/i, '').trim() || undefined;
    } else if (/^Kenmerk gemeente:/i.test(al)) {
      kenmerk = al.replace(/^Kenmerk gemeente:\s*/i, '').trim() || undefined;
    }
  }

  if (!parsed) return null;
  const name = cleanGemeentebladName(parsed.rawName);
  const { front, tags } = gemeentebladTags(soortBedrijf, soortInrichting, name);

  return {
    id: meta.id,
    date: meta.date,
    kind,
    status,
    name,
    rawName: parsed.rawName,
    address: parsed.address,
    postcode: parsed.postcode,
    city: parsed.city,
    ...(stadsdeel ? { stadsdeel } : {}),
    ...(soortBedrijf ? { soortBedrijf } : {}),
    ...(soortInrichting ? { soortInrichting } : {}),
    ...(kenmerk ? { kenmerk } : {}),
    at: meta.at ?? null,
    front,
    ...(tags ? { tags } : {}),
  };
}

/**
 * Resolve the lifecycle of `(Nieuw)` notices for the same application/business:
 * - A `Besluit Verleend` supersedes an earlier `Aanvraag` for the same kenmerk or address+business.
 * - A negative `Besluit` (`Ingetrokken`, `Geweigerd`, `Buiten behandeling`, `Geen aanvraag of dubbel`)
 *   cancels an earlier `Aanvraag` for the same kenmerk or address+business so withdrawn applications
 *   never become active successors.
 */
export function resolveGemeentebladNotices(notices: readonly GemeentebladNotice[]): GemeentebladNotice[] {
  const groups: GemeentebladNotice[][] = [];
  for (const n of notices) {
    const ga = parseGroundAddress(n.address);
    const hit = groups.find(g => {
      const ref = g[0];
      if (n.kenmerk && ref.kenmerk && n.kenmerk === ref.kenmerk) return true;
      const rga = parseGroundAddress(ref.address);
      if (ga && rga && ga.street === rga.street && ga.nr === rga.nr && ga.letter === rga.letter && looseSameName(n.name, ref.name)) {
        return true;
      }
      return false;
    });
    if (hit) hit.push(n);
    else groups.push([n]);
  }

  const active: GemeentebladNotice[] = [];
  for (const g of groups) {
    g.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'besluit' ? 1 : 0) - (b.kind === 'besluit' ? 1 : 0));
    const latest = g[g.length - 1];
    if (isActiveGemeentebladStatus(latest.status)) {
      // Carry coordinates forward from an earlier notice in the same group if the latest lacks them.
      const at = latest.at ?? g.find(x => x.at)?.at ?? null;
      active.push({ ...latest, at });
    }
  }
  return active.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}
