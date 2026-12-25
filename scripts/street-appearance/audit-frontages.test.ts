import test from 'node:test';
// Re-recorded 2026-10-14 with bake-frontages.ts: 57a49cee retired the Jan Evertsen profile but left its street paths and tile 8412/5384 (re-keyed in 870a8bed) in the survey; every remaining cohort's frontages are byte-identical after the rebake.
// Re-recorded again the same day after fix-bag-ground-outliers.ts re-measured pands with a failed 3DBAG ground in tiles 8414/5383, 8414/5384, 8415/5384; profiles.json unchanged.
// Re-recorded again 2026-10-14 after the terrain rule's reach test (bag3dCityJson.ts GROUND_REACH_M) restored split-level pands in tiles 8414/5383 and 8415/5384; frontages and profiles.json unchanged, only the tile hashes.
// Re-recorded 2026-10-28 after the facade touch LOD (#92, threeBuilding* sources) and landmark installs (signature-landmarks.json) changed admission inputs; frontages byte-identical, only the four input hashes moved.
// Re-recorded 2026-10-29 after #94 (generic stair-glass removed from facadeExtras.ts; Beurs and Bijenkorf in signature-landmarks.json); frontages byte-identical, only input hashes moved.
// Re-recorded 2026-10-29 after #95 (four Noord landmarks rebuilt; one halo feature now under a landmark footprint, features 360 -> 359); every cohort byte-identical.
// Re-recorded 2026-10-29 after #99 (Stationsplein paviljoens added, Beurs and Centraal rebuilt in signature-landmarks.json); frontages byte-identical, only input hashes moved.
// Re-recorded 2026-10-29 after #100 follow-up (threeBuildingsBrowser.ts span/tile draw ranges); frontages byte-identical, only input hashes moved.
// Re-recorded 2026-10-30 after #117 (modern facades in bayLook.ts/genericFacades.ts); frontages byte-identical, only input hashes moved.
// Re-recorded 2026-11-10 with bake-frontages.ts after b712de6b5 (#123 Oosterdok walls: signature-landmarks.json suppressOsmIds feed the admission input hashes) went unrecorded for 11 days; test:street-appearance was not in check:canal. Frontages and profiles.json byte-identical, only the 20 survey hashes and the manifest's survey hash moved.
// Re-recorded 2026-11-13 after F1 S6c (threeBuilding* sources, shader facades flag off) and the G3/W1 merges; frontages byte-identical, only the survey and manifest input hashes moved.
// Re-recorded 2026-11-13 (round 124) after F1 S6d (register wall material in threeBuildingMesh/Features, flag off) and wall variety on; frontages byte-identical, only input hashes moved.
// Re-recorded 2026-11-13 (round 129) after the equatorial-metre placement fix (buildingProjectionScale.ts in the building path); frontages byte-identical, only the survey and manifest input hashes moved.
// Re-recorded 2026-12-11 (round 44) after the shop lanes (71d88dfeee host pui paint, shop-interiors round 2) touched threeBuildingFeatures.ts and threeBuildingMesh.ts; frontages and profiles byte-identical, only the two admission input hashes and the manifest's survey hash moved.
// Re-recorded 2026-12-17 (CI on main) after the 12-13/14 storefront and landmark merges moved the admission inputs; frontages and profiles byte-identical, only input hashes moved.
// Re-recorded 2026-12-17 evening after the day's merges moved the admission inputs again; only input hashes moved.
// Source hashes updated by hand 2026-12-22 after fill-bag-years.ts gave the facts tiles their missing building years; every cohort reproduces, so nothing was re-baked (a fresh bake would drop one house).
// Re-recorded 2026-12-22 after the building tiles gained roofParts (outlines, heights and years unchanged): only the tiles' source hashes moved, every assignment kept.
// Re-recorded 2026-12-18 after the overnight ground/rail and sign-wall merges; only input hashes moved.
// Re-recorded 2026-12-22 after the split outlines, the torn-down buildings and the opened passages (five building tiles); every cohort still reproduces, only their input hashes moved.
// Re-recorded 2026-12-22 late after the measured heights of mapped outlines (scripts/settle-osm-pieces.ts); every cohort still reproduces, only the building tiles' hashes moved.
import assert from 'node:assert/strict';
import { auditFrontages } from './audit-frontages.ts';
import { assessStreetAppearanceSourceAdmission } from './survey-admission.ts';
test('installed baked street cohorts reproduce from current surveyed inputs and survive streamed subsets',async()=>{
 const audit=await auditFrontages();
 assert.ok(audit.features>0&&audit.maskedRuns>0,'audit must replay actual installed geometry');
 assert.ok(audit.profiles.length>0&&audit.profiles.every(profile=>profile.reproduces),'all profile cohorts must reproduce');
 assert.deepEqual(audit.splitPaletteChanges,[],'streaming must preserve admitted building palette');
 assert.deepEqual(audit.localStreetMaskChanges,[],'compact street geometry must preserve full source visibility');
 // Input-hash drift alone only reports (David 2026-12-18): 17 re-records in a row moved hashes with every cohort
 // byte-identical, so it reddened CI after most building merges without catching anything. The cohort checks above
 // still fail hard; re-record with bake-frontages.ts when the warning shows.
 const admission=assessStreetAppearanceSourceAdmission({...audit,admissionMismatches:[]});
 if(audit.admissionMismatches.length)console.warn(`street-appearance admission inputs moved (report only; cohorts reproduce): ${audit.admissionMismatches.join(', ')}`);
 assert.equal(admission.readyForVisualReview,true,admission.failures.join('; '));
});
