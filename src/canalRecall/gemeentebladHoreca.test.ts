// Wave 3A: Gemeenteblad "(Nieuw)" exploitatievergunning parser & lifecycle unit tests.
// `node --import tsx --test src/canalRecall/gemeentebladHoreca.test.ts`
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cleanGemeentebladName,
  decodeXmlEntities,
  gemeentebladTags,
  isActiveGemeentebladStatus,
  isNegativeGemeentebladStatus,
  parseBedrijfLine,
  parseGemeentebladNoticeXml,
  parseGemeentebladSru,
  resolveGemeentebladNotices,
  type GemeentebladNotice,
} from './gemeentebladHoreca.js';

const SAMPLE_SRU = `<?xml version="1.0" encoding="UTF-8"?>
<sru:searchRetrieveResponse xmlns:sru="http://docs.oasis-open.org/ns/search-ws/sruResponse" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:overheidwetgeving="http://standaarden.overheid.nl/wetgeving/" xmlns:gzd="http://standaarden.overheid.nl/sru">
  <sru:numberOfRecords>3</sru:numberOfRecords>
  <sru:records>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589761</dcterms:identifier>
          <dcterms:title>Aanvraag (Nieuw) exploitatievergunning horecabedrijf - Kinkerstraat 142-H in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
          <overheidwetgeving:locatiepunt>52.3665209512887 4.8691731183936</overheidwetgeving:locatiepunt>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589761/1/xml/gmb-2026-589761.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589861</dcterms:identifier>
          <dcterms:title>Besluit (Nieuw) exploitatievergunning horecabedrijf Verleend - Leidsekruisstraat 24 in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
          <overheidwetgeving:locatiepunt>52.3635506286699 4.88484352847294</overheidwetgeving:locatiepunt>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589861/1/xml/gmb-2026-589861.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589999</dcterms:identifier>
          <dcterms:title>Besluit (Nieuw) exploitatievergunning horecabedrijf Ingetrokken - Overtoom 10 in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589999/1/xml/gmb-2026-589999.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
  </sru:records>
</sru:searchRetrieveResponse>`;

test('parseGemeentebladSru extracts id, date, status, nieuw flag, xmlUrl, and [lng, lat]', () => {
  const res = parseGemeentebladSru(SAMPLE_SRU);
  assert.equal(res.total, 3);
  assert.equal(res.entries.length, 3);
  assert.equal(res.entries[0].id, 'gmb-2026-589761');
  assert.equal(res.entries[0].kind, 'aanvraag');
  assert.equal(res.entries[0].status, 'Aanvraag');
  assert.equal(res.entries[0].nieuw, true);
  assert.deepEqual(res.entries[0].at, [4.869173, 52.366521]);

  assert.equal(res.entries[1].kind, 'besluit');
  assert.equal(res.entries[1].status, 'Verleend');

  assert.equal(res.entries[2].kind, 'besluit');
  assert.equal(res.entries[2].status, 'Ingetrokken');
  assert.equal(res.entries[2].at, null);
  assert.equal(isActiveGemeentebladStatus(res.entries[0].status), true);
  assert.equal(isActiveGemeentebladStatus(res.entries[1].status), true);
  assert.equal(isNegativeGemeentebladStatus(res.entries[2].status), true);
});

test('parseBedrijfLine handles standard, empty postcode, empty city, and hyphenated business names', () => {
  assert.deepEqual(
    parseBedrijfLine('Aanvraag (Nieuw) exploitatievergunning voor bedrijf Poyito - Kinkerstraat 142-H - 1053EG - Amsterdam'),
    { rawName: 'Poyito', address: 'Kinkerstraat 142-H', postcode: '1053EG', city: 'Amsterdam' },
  );
  assert.deepEqual(
    parseBedrijfLine('Besluit (Nieuw) exploitatievergunning voor bedrijf Marktbar Amstel 1 - Waterlooplein 14 - - AMSTERDAM'),
    { rawName: 'Marktbar Amstel 1', address: 'Waterlooplein 14', postcode: '', city: 'AMSTERDAM' },
  );
  assert.deepEqual(
    parseBedrijfLine('Aanvraag (Nieuw) exploitatievergunning voor bedrijf The Ballpark Boat House B.V. - Ossenmarkt 12a - 1381LX - '),
    { rawName: 'The Ballpark Boat House B.V.', address: 'Ossenmarkt 12a', postcode: '1381LX', city: '' },
  );
  assert.deepEqual(
    parseBedrijfLine('Besluit (Nieuw) exploitatievergunning voor bedrijf Bar - Bistro De Kroeg - Overtoom 455-H - 1054KH - Amsterdam'),
    { rawName: 'Bar - Bistro De Kroeg', address: 'Overtoom 455-H', postcode: '1054KH', city: 'Amsterdam' },
  );
  // Non-(Nieuw) lines are ignored.
  assert.equal(parseBedrijfLine('Besluit (Verlenging) exploitatievergunning voor bedrijf Foo - Dam 1 - 1012JS - Amsterdam'), null);
});

test('cleanGemeentebladName strips trailing corporate operator suffix after slash', () => {
  assert.equal(cleanGemeentebladName('Starbucks (Amsterdam Zuid Station) / SSP Nederland B.V.'), 'Starbucks (Amsterdam Zuid Station)');
  assert.equal(cleanGemeentebladName('Novotel Nederland B.V.'), 'Novotel Nederland B.V.');
  assert.equal(cleanGemeentebladName('Poyito'), 'Poyito');
});

test('parseGemeentebladNoticeXml parses Poyito (Kinkerstraat 142-H) and XML entities', () => {
  const xml = `<officiele-publicatie><gemeenteblad>
    <kop><titel>Aanvraag (Nieuw) exploitatievergunning horecabedrijf - Kinkerstraat 142-H in Amsterdam</titel></kop>
    <zakelijke-mededeling><zakelijke-mededeling-tekst><tekst>
      <al>Stadsdeel: West</al>
      <al>Aanvraag (Nieuw) exploitatievergunning voor bedrijf Poyito - Kinkerstraat 142-H - 1053EG - Amsterdam</al>
      <al>Soort bedrijf: Alcoholvrij bedrijf - buiten Centrum</al>
      <al>Soort inrichting: Fastfood</al>
      <al>Kenmerk gemeente: Z/26/3286873</al>
    </tekst></zakelijke-mededeling-tekst></zakelijke-mededeling>
  </gemeenteblad></officiele-publicatie>`;
  const n = parseGemeentebladNoticeXml(xml, { id: 'gmb-2026-589761', date: '2026-12-18', at: [4.869173, 52.366521] });
  assert.ok(n);
  assert.equal(n.name, 'Poyito');
  assert.equal(n.address, 'Kinkerstraat 142-H');
  assert.equal(n.postcode, '1053EG');
  assert.equal(n.kind, 'aanvraag');
  assert.equal(n.status, 'Aanvraag');
  assert.equal(n.kenmerk, 'Z/26/3286873');
  assert.equal(n.front, true);
  assert.deepEqual(n.tags, { amenity: 'fast_food', name: 'Poyito' });

  // Entities and non-front hotel/buurtcentrum filtering.
  assert.equal(decodeXmlEntities('Caf&eacute; &amp; Bar &#39;t IJ'), 'Caf&eacute; & Bar \'t IJ');
  assert.equal(gemeentebladTags('Alcohol verstrekkend bedrijf', 'Hotel (Horeca V)', 'Novotel').front, false);
  assert.equal(gemeentebladTags('Alcoholvrij bedrijf', 'buurtcentrum', 'Mensa Mensa').front, false);
  assert.deepEqual(gemeentebladTags('Alcoholvrij', 'IJssalon', 'Gelato').tags, { amenity: 'ice_cream', name: 'Gelato' });
  assert.deepEqual(gemeentebladTags('Coffeeshop', 'Coffeeshop', 'Boerejongens').tags, { shop: 'cannabis', name: 'Boerejongens' });
});

test('resolveGemeentebladNotices upgrades Aanvraag to Verleend and drops withdrawn applications', () => {
  const mk = (over: Partial<GemeentebladNotice>): GemeentebladNotice => ({
    id: 'gmb-1', date: '2026-10-01', kind: 'aanvraag', status: 'Aanvraag',
    name: 'Poyito', rawName: 'Poyito', address: 'Kinkerstraat 142-H', postcode: '1053EG', city: 'Amsterdam',
    kenmerk: 'Z/26/1', at: [4.869173, 52.366521], front: true, tags: { amenity: 'fast_food', name: 'Poyito' },
    ...over,
  });
  const resolved = resolveGemeentebladNotices([
    // Upgraded from Aanvraag -> Besluit Verleend (carries coordinates forward when Besluit lacks them)
    mk({ id: 'gmb-1', date: '2026-10-01', kind: 'aanvraag', status: 'Aanvraag', kenmerk: 'Z/26/1', at: [4.869173, 52.366521] }),
    mk({ id: 'gmb-2', date: '2026-11-15', kind: 'besluit', status: 'Verleend', kenmerk: 'Z/26/1', at: null }),
    // Withdrawn application: should be dropped completely
    mk({ id: 'gmb-3', date: '2026-10-10', name: 'Ghost Bar', address: 'Overtoom 10-H', kenmerk: 'Z/26/2' }),
    mk({ id: 'gmb-4', date: '2026-11-20', kind: 'besluit', status: 'Ingetrokken', name: 'Ghost Bar', address: 'Overtoom 10-H', kenmerk: 'Z/26/2' }),
    // Standalone active Aanvraag: kept
    mk({ id: 'gmb-5', date: '2026-12-18', name: 'Koz Fresh Deli', address: 'Overtoom 455-H', kenmerk: 'Z/26/3' }),
  ]);
  assert.deepEqual(resolved.map(r => [r.id, r.name, r.status]), [
    ['gmb-5', 'Koz Fresh Deli', 'Aanvraag'],
    ['gmb-2', 'Poyito', 'Verleend'],
  ]);
  assert.deepEqual(resolved[1].at, [4.869173, 52.366521]);
});
