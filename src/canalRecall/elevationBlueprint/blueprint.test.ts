import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {analyseSoup, materialSlotCoverage} from '../landmarks/glbQuality.ts';
import {geometryAudit} from '../landmarks/geometryAudit.ts';
import {loadSoup} from '../../../scripts/audit-glb-quality.ts';
import {loadMaterialSoup} from '../../../scripts/landmarks/material-soup.ts';
import {compileElevationBlueprint} from './compile.ts';
import type {ElevationBlueprint} from './types.ts';

function fakeFacts(pandId: string, x0: number, x1: number, depth = 11, eaves = 13.2): BuildingFacts {
  const baseX = 120000, baseY = 486500;
  const ring = [
    [baseX + x0, baseY],
    [baseX + x1, baseY],
    [baseX + x1, baseY + depth],
    [baseX + x0, baseY + depth],
  ];
  return {
    pandId,
    buildingId: `NL.IMBAG.Pand.${pandId}`,
    attributes: {b3_h_maaiveld: 1.0, oorspronkelijkbouwjaar: 1898},
    bagFootprintRD: [ring],
    surveyFootprintPolygonsRD: [[ring]],
    heights: {
      groundNAP: 1.0,
      roofMinM: eaves,
      roofMaxM: eaves + 2.5,
      ridgeM: eaves + 2.5,
      dak50pM: eaves + 1.2,
      dak70pM: eaves + 2.0,
    },
    fronts: [{
      endpointsRD: [[baseX + x0, baseY], [baseX + x1, baseY]],
      outwardNormalRD: [0, -1],
      widthM: x1 - x0,
      eavesM: eaves,
      topM: eaves + 2.5,
      topProfile: [
        {u: 0, heightM: eaves},
        {u: 0.5, heightM: eaves + 2.5},
        {u: 1, heightM: eaves},
      ],
    }],
  } as unknown as BuildingFacts;
}

const SAMPLE_BLUEPRINT: ElevationBlueprint = {
  schemaVersion: 1,
  kind: 'elevation-blueprint',
  face: 'test-row-1-5',
  street: 'Teststraat',
  stripDate: '2026-05-01',
  series: [
    {
      id: 'oud-west-pair',
      eavesM: 13.0,
      palette: {
        wall: '#784e3d',
        wallMaterial: 'brick',
        frame: '#ebe6dc',
        sash: '#f2eee6',
        stone: '#cfc5b4',
        band: '#d5cbb9',
        arch: '#a86544',
        cornice: '#2d3135',
        door: '#293d35',
        glass: '#47555f',
        roof: '#494d54',
        roofMaterial: 'slate',
      },
      storeyRows: [
        {y0: 0.95, y1: 2.95, bays: [0.2, 0.5, 0.8], width: 0.19, bayKind: {0: 'door'}, bayY: {0: [0.0, 2.95]}, head: 'segmental', archRing: {colour: '#a86544', keystone: true}, panes: [2, 1], transomAt: 0.72},
        {y0: 4.15, y1: 6.1, bays: [0.2, 0.5, 0.8], width: 0.19, head: 'segmental', archRing: {colour: '#a86544', keystone: true}, panes: [2, 1], transomAt: 0.72},
        {y0: 7.35, y1: 9.2, bays: [0.2, 0.5, 0.8], width: 0.19, head: 'segmental', archRing: {colour: '#a86544', keystone: true}, panes: [2, 1], transomAt: 0.72},
        {y0: 10.4, y1: 12.1, bays: [0.2, 0.5, 0.8], width: 0.18, head: 'flat', panes: [2, 1]},
      ],
      bands: [
        {y0: 3.32, y1: 3.5, colour: '#cfc5b4'},
        {y0: 6.55, y1: 6.72, colour: '#cfc5b4'},
      ],
      balconies: [{t0: 0.34, t1: 0.96, floorY: 6.55, depthM: 0.85, rail: 'iron'}],
      cornice: {style: 'profiled', y0: 12.68, y1: 13.0, projM: 0.42, consoles: 6, stopAtCrowns: true},
      crowns: [{
        kind: 'stepped',
        t0: 0.25,
        t1: 0.75,
        riseM: 2.1,
        coping: {h: 0.12, outM: 0.08, colour: '#cfc5b4'},
        openings: [{t0: 0.41, t1: 0.59, y0: 13.2, y1: 14.4, head: 'round', kind: 'window', panes: [2, 1]}],
      }],
      roof: {form: 'mansard', ridgeAboveEavesM: 2.3, material: 'slate'},
    },
  ],
  plots: [
    {pandId: '0363100012000001', address: 'Teststraat 1', series: 'oud-west-pair', mirror: false},
    {pandId: '0363100012000002', address: 'Teststraat 3', series: 'oud-west-pair', mirror: true},
    {
      pandId: '0363100012000003',
      address: 'Teststraat 5',
      series: 'oud-west-pair',
      mirror: false,
      cornerWrap: {
        side: 'right',
        storeyRows: [
          {y0: 4.15, y1: 6.1, bays: [0.25, 0.5, 0.75], width: 0.16, head: 'segmental', panes: [2, 1]},
          {y0: 7.35, y1: 9.2, bays: [0.25, 0.5, 0.75], width: 0.16, head: 'segmental', panes: [2, 1]},
        ],
      },
      retail: {
        y1: 3.55,
        puiColour: '#283034',
        puiMaterial: 'paint',
        plinthH: 0.45,
        plinthColour: '#3d3f42',
        capBand: {h: 0.2, colour: '#cfc5b4'},
        openings: [
          {t0: 0.04, t1: 0.19, y0: 0.0, y1: 2.65, kind: 'residential-door', head: 'flat'},
          {t0: 0.23, t1: 0.72, y0: 0.52, y1: 2.85, kind: 'shop-window', recessM: 0.24, panes: [2, 1], transomAt: 0.76},
          {t0: 0.76, t1: 0.95, y0: 0.0, y1: 2.85, kind: 'shop-door', recessM: 0.24},
        ],
        signSlot: {kind: 'fascia-band', t0: 0.21, t1: 0.96, y0: 2.95, y1: 3.38},
        awning: {t0: 0.22, t1: 0.96, y: 2.94, projM: 0.85, dropM: 0.45, colour: '#2d473d', style: 'straight'},
        tenant: {
          name: 'Bakkerij De Kroon',
          signText: 'DE KROON',
          goods: 'bakery',
          brandColour: '#8c3b2b',
          brandTextColour: '#f7f2e8',
        },
      },
    },
  ],
};

test('ElevationBlueprint compiles cleanly in Mode A & Mode B and passes GLB quality gates', async () => {
  const facts = new Map<string, BuildingFacts>([
    ['0363100012000001', fakeFacts('0363100012000001', 0, 5.6)],
    ['0363100012000002', fakeFacts('0363100012000002', 5.6, 11.2)],
    ['0363100012000003', fakeFacts('0363100012000003', 11.2, 17.4)],
  ]);

  const resA = await compileElevationBlueprint(SAMPLE_BLUEPRINT, facts, {retailMode: 'A'});
  const resB = await compileElevationBlueprint(SAMPLE_BLUEPRINT, facts, {retailMode: 'B'});

  assert.equal(resA.pands.length, 3);
  assert.equal(resA.groundFloors.length, 1);
  assert.equal(resA.groundFloors[0].draw.openings.length, 3);
  assert.ok(resA.report.triangles.chunk > 200, 'has geometry');
  assert.ok(resA.report.triangles.chunk / 3 < 3000, `tri budget per house ok (${Math.round(resA.report.triangles.chunk / 3)})`);
  assert.ok(resA.report.triangles.partyWallDropped > 0, 'party walls trimmed');
  assert.notEqual(resA.glb.length, resB.glb.length, 'Mode B differs from Mode A (blade sign / high-contrast slot)');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-test-'));
  try {
    const fA = path.join(tmp, 'a.glb');
    fs.writeFileSync(fA, resA.glb);
    const soup = await loadSoup(fA);
    const q = analyseSoup(soup);
    const ms = await loadMaterialSoup(fA);
    const g = geometryAudit(ms);
    const slots = materialSlotCoverage(ms);

    console.log(`[blueprint.test] tris=${resA.report.triangles.chunk} (${Math.round(resA.report.triangles.chunk / 3)}/house) bytes=${resA.glb.length} qPass=${q.pass} findings=${q.findings.map(f => `${f.kind}:${f.severity}`).join(',')} zf=${g.zfight.area}/${g.zfight.tightArea} openings=${g.openings.issues.length} slots=${slots.coverage}`);
    assert.equal(slots.coverage, 1, `100% material slots required, got ${slots.coverage}`);
    assert.ok(g.zfight.area < 0.25, `coplanar zfight should be near 0, got ${g.zfight.area}`);
    assert.ok(g.zfight.tightArea < 0.25, `tight zfight should be near 0, got ${g.zfight.tightArea}`);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});
