// Places where the AHN DTM measured a building site that has since been paved over (pure data, no DOM).
//
// AHN4 flew Amsterdam while Stationsplein was being rebuilt for the bike garage under the Open Havenfront
// (opened 2023): its DTM has the excavation, 2 m under today's square, and the 2 m field drew it as a sunken
// patch with pale outlines in the paving (issue #53). build-ground-height.ts blanks these rings before its hole
// fill, so the field carries today's pavement level over them from their rims. Add a ring only with the evidence
// (the orthophoto shows paving where the DTM is sunken) and say where it came from.
//
// The same blanking serves a raised structure a landmark model draws itself: the DTM keeps a broad outdoor stair as
// ground, and the 2 m field smooths it into a soft hump that swallows the modelled treads (EYE, feedback d1423818).

export interface StaleRelief {
  id: string;
  label: string;
  /** Why the DTM is wrong here, with the evidence. */
  evidence: string;
  /** Ring in RD New (EPSG:28992) metres. */
  rd: [number, number][];
  /**
   * Today's ground inside the ring, m NAP, when a hole would fill wrongly: a site beside water fills from the water
   * side (the hole's rim is half canal), so it is set to the street level measured around it instead.
   */
  levelNAP?: number;
  /** The survey left the ground under a building out: set it as well (only with `levelNAP`, and never over water). */
  covered?: true;
  /**
   * The edge of a retaining wall: the field's smoothing turns a wall 1 m high into a bank 5 m wide, so the samples inside the ring take
   * `levelNAP` after the smoothing. Publish with `splice-ground-tile.ts --sharp` (no rebuild needed).
   */
  sharp?: true;
}

/** Sets the samples of a height grid (row 0 south, cell centres) inside the `sharp` rings; `origin` its south-west corner in RD. Returns how many. */
export function applySharpRelief(data: Float32Array, width: number, height: number, origin: readonly [number, number], stepM: number, rings: readonly StaleRelief[] = STALE_RELIEF): number {
  let set = 0;
  for (const s of rings) {
    if (!s.sharp || s.levelNAP === undefined) continue;
    const xs = s.rd.map(p => p[0]), ys = s.rd.map(p => p[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - origin[0]) / stepM)), i1 = Math.min(width - 1, Math.ceil((Math.max(...xs) - origin[0]) / stepM));
    const j0 = Math.max(0, Math.floor((Math.min(...ys) - origin[1]) / stepM)), j1 = Math.min(height - 1, Math.ceil((Math.max(...ys) - origin[1]) / stepM));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = origin[0] + (i + 0.5) * stepM, y = origin[1] + (j + 0.5) * stepM;
      let yes = false;
      for (let a = 0, b = s.rd.length - 1; a < s.rd.length; b = a++) {
        const [xi, yi] = s.rd[a], [xj, yj] = s.rd[b];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) yes = !yes;
      }
      if (yes) { data[j * width + i] = s.levelNAP; set++; }
    }
  }
  return set;
}

export const STALE_RELIEF: readonly StaleRelief[] = [
  {
    id: 'stationsplein-west-garage-works',
    label: 'Stationsplein west, by the Open Havenfront (bike-garage works)',
    evidence: 'AHN dtm_05m 1.0 m NAP over a 45 × 60 m block reaching the quay (with the shaft on its south side), the square around it 2.8–3.3 m NAP; the PDOK 8 cm orthophoto shows level paving and tram tracks there',
    rd: [[121752, 487930], [121775, 487943], [121795, 487938], [121800, 487893], [121781, 487879], [121752, 487886]],
  },
  {
    // Feedback a524acc9 (2026-10-25, from the NDSM ferry): "bumpy ground swallowing that building". The 3DBAG/BAG
    // pands here (0363100012252793/95/96/97/98, bouwjaar 2025) are 7-10 storey blocks on a parking plinth.
    id: 'ndsm-oost-buiksloterham-kop-works',
    label: 'Buiksloterham, the NDSM-oost block west of the Johan van Hasseltkanaal (2021-2025 building site)',
    evidence: 'AHN dtm_05m 1.5-3.3 m NAP sand fill and spoil heaps over a 130 x 150 m block (relief +1.5 to +3 m over the road and quay around it); Gemeente Amsterdam panoramas 2021-01-22 / 2021-02-17 show sand heaps, cranes and an excavator there, 2025-06-30 (TMX recordings at 4.8978,52.3934) the finished blocks on level paving at street level; the PDOK orthophoto shows the blocks, courtyards and paved streets',
    // Set, not blanked: half its rim is the IJ and the canal. 1.11 m NAP is the median relief 8 m outside the ring on
    // land (scene -0.26 m; quartiles -0.39 / -0.10), the street and quay level the 2025 panoramas show the blocks on.
    levelNAP: 1.11,
    rd: [[121618, 489708], [121628, 489710], [121672, 489690], [121712, 489684], [121722, 489664], [121746, 489630], [121746, 489595], [121736, 489574], [121712, 489556], [121690, 489550], [121670, 489554], [121638, 489568], [121624, 489584], [121614, 489620], [121614, 489672]],
  },
  {
    id: 'eye-filmmuseum-stair',
    label: 'EYE Filmmuseum, the outdoor stair from the IJ promenade up to the terrace (modelled by the eye-filmmuseum landmark)',
    evidence: 'AHN dtm_05m measures the stair as ground, 0.2 m to 3.0 m over the plaza along the mapped stair (OSM w1207014127, BAG 0363100012237838 level 0); the 2 m field smoothed it into a hump 2 m beyond the treads that buried the modelled steps. The ring is the stair outline (convex hull) grown 3 m.',
    rd: [[121911.5, 488583.9], [121912.4, 488586], [121918.3, 488592.1], [121920.4, 488593], [121923.2, 488592], [121928, 488590.4], [121930.1, 488589.5], [121945.7, 488556.7], [121946.6, 488554.5], [121945.7, 488552.4], [121944.1, 488551.3], [121942, 488550.4], [121934.4, 488553.5], [121932.3, 488554.4], [121912.4, 488581.7]],
  },
  {
    id: 'volewijkshof-shops',
    label: 'Volewijkshof, under the shops along the Mosveld and the passage up to the car park',
    evidence: 'AHN dtm_05m has the street on both sides (0.8 m NAP) and the car park on the roof (5.5 m NAP) and nothing between, so the hole fill laid a slope of 6 to 15 m through the shops; Gemeente Amsterdam panoramas (2025-06-30, recording_2025-06-30_10-32-24_00386, _07-34-08_00492) show level paving up to the walls',
    levelNAP: 0.82, covered: true,
    rd: [[122712.2, 489375.5], [122796.6, 489321.6], [122848.4, 489283.5], [122847.9, 489277.5], [122879.3, 489258.2], [122882.3, 489262.2], [122885.1, 489270.5], [122858.6, 489290.2], [122810.8, 489325.2], [122813.3, 489329.4], [122805.6, 489334.8], [122801.7, 489331.9], [122755.1, 489359.6], [122723.0, 489379.1], [122719.3, 489383.5]],
  },
  {
    id: 'volewijkshof-square',
    label: 'Volewijkshof, the square before its glass front',
    evidence: 'as volewijkshof-shops',
    levelNAP: 0.82, covered: true,
    rd: [[122722.5, 489381.4], [122735.1, 489405.1], [122733.1, 489408.2], [122725.5, 489410.1], [122712.8, 489386.6], [122717.3, 489381.5]],
  },
  {
    id: 'volewijkshof-wingerdweg',
    label: 'Volewijkshof, the pavement along the wall of the exit ramp on the Wingerdweg',
    evidence: 'as volewijkshof-shops',
    levelNAP: 0.82, covered: true,
    rd: [[122884.2, 489273.7], [122895.5, 489292.0], [122898.0, 489291.6], [122904.7, 489288.1], [122892.1, 489267.2], [122882.9, 489265.7]],
  },
  {
    // David, 2 Jan 2027, on his photo of these houses: "Do we model the elevation in the city well enough that this house displays correctly from behind"
    id: 'marnixstraat-291-pavement',
    label: 'Marnixstraat 291-293, the raised pavement up to its railing',
    evidence: 'AHN dtm_05m has the pavement at 1.4 to 1.5 m NAP up to a wall with an iron railing and the yard behind it at 0.1 to 0.5; the 2 m field laid a bank 5 m wide through both. Gemeente Amsterdam panoramas TMX7316010203-001540_pano_0000_000209 and _000210 show the wall. The wall itself is part of the landmark model marnixstraat-291-295; the ring runs 0.6 m past it, so the pavement does not sink towards it',
    levelNAP: 1.4, sharp: true,
    rd: [[120234.1, 487514.4], [120232.5, 487509.9], [120231.1, 487506], [120229.4, 487501.4], [120222.5, 487502.5], [120227.5, 487515.6]],
  },
  {
    id: 'marnixstraat-291-yard',
    label: 'Marnixstraat 291-293, the sunken yard between the railing and the fronts',
    evidence: 'as marnixstraat-291-pavement: 0.1 to 0.2 m NAP before 291, 0.5 before 293, one level between them',
    levelNAP: 0.28, sharp: true,
    rd: [[120234.1, 487514.4], [120232.5, 487509.9], [120231.1, 487506], [120229.4, 487501.4], [120232.3, 487502.7], [120235.8, 487512.6]],
  },
];
