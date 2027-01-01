import {treeTypology,setTreeShaper,normalizedTreeName} from '../da-costa-block/tree-typology.js';
// `?treeShape=1` (lane T-shape #371): measured crown silhouettes with per-tree jitter; off, the typology is unchanged.
import {treeShaper,heightClassRange,measuredWidthRatio} from '../../../src/canalRecall/trees/treeShape.ts';
// `?treeStyle=clean|leafy|lush` (trees/treeModels.ts, default lush, `0` the old crowns): authored trees, a crown of leaf clumps on limbs, one model per kind of tree.
import {treeStyle,modelOf,modelMesh,modelScale,variantsOf,farModelsAhead} from '../../../src/canalRecall/trees/treeModels.ts';
// Near, far and speck models blended by distance, and how far trees stand (trees/treeReach.ts).
import {treeReachHere,reachScale,focalOf,STREET_FOCAL} from '../../../src/canalRecall/trees/treeReach.ts';
import {trainedRows} from '../../../src/canalRecall/trees/trainedRows.ts';
import {leafAtlas,LEAF_ALPHA_TEST} from '../../../src/canalRecall/trees/leafAtlas.ts';
// EZ-Tree's crowns, grown here (`?freePlants=0` or a touch device: our own models).
import {freePlantsOn,loadPicture,KEEP_NORMAL} from '../../../src/canalRecall/freePlants/pack.ts';
import {crownFoot,LIFT_DECL,LIFT_GLSL,LEAF_AT_GLSL,LEAF_NEAR_DECL,LEAF_NEAR} from '../../../src/canalRecall/trees/crownClearance.ts';
import {GROWN,grow,grownTree,grownShapeId,dropGrownShape,withLeaf,LEAF_GLSL} from '../../../src/canalRecall/freePlants/grownTrees.ts';
import {releasesPixels} from '../../../src/canalRecall/rendererShared/pixelRelease.ts';
setTreeShaper(treeShaper);
import {allotmentCanopyTrees,scopeAllotmentCrown} from './allotment-canopy.js';
import {ViewResidency,GridResidency} from '../../../src/canalRecall/viewResidency.ts';
import {foliageDisplayHex} from '../../../src/canalRecall/look/palette.ts';
import {softLeafEdges} from '../../../src/canalRecall/look/leafEdges.ts';
import {calmFoliage,treeCalmFlag} from '../../../src/canalRecall/look/calmTones.ts';
// `?realLook=trees` (look/realLook.ts, default off): crowns in the sampled species colour with a per-tree spread, smooth-shaded.
import {realLookOn,realFoliageHex} from '../../../src/canalRecall/look/realLook.ts';
import {roseBushInstances,roseBushVertexColours} from '../../../src/canalRecall/roseBeds.ts';
import roseGardens from './rose-garden-data.js';
// The view comes from the WorldCamera (engine/worldCameraOf.ts, P5 B6), not the CameraMap shim (#129: ~220 calls/s).
import {worldCameraOf} from '../../../src/canalRecall/engine/worldCameraOf.ts';
import {hitchBegin,hitchEnd} from '../../../src/canalRecall/engine/hitchRecorder.ts';
import {HookRing,hookMark,hookMarks,treesRedetailSwapFlag,treesHandoffCapFlag,treesSegCullFlag,treesReachFlag} from '../../../src/canalRecall/rendererShared/treeHook.ts';
import {InstanceCull} from '../../../src/canalRecall/rendererShared/instanceCull.ts';
import {trunkGeometry} from '../../../src/canalRecall/rendererShared/trunkGeometry.ts';
import {RebuildCoalescer,extrasRebuildSync} from '../../../src/canalRecall/rendererShared/rebuildCoalescer.ts';
import {treeRebuildGap} from '../../../src/canalRecall/engine/arrivalPace.ts';
import {isAerialView,eyeHeightM} from '../../../src/canalRecall/rendererShared/aerialView.ts';
import {treeKept} from '../../../src/canalRecall/engine/frameBudget.ts';
import {TreeInstanceCache,groupOf,treesIncrementalFlag} from '../../../src/canalRecall/rendererShared/treeInstances.ts';
import {TreeCellSet,BatchCull,compileCellSource,growBox,PLACE_PAD_M,DROP_PAD_M,FRUSTUM_PLACE_M,FRUSTUM_DROP_M,treesTilesFlag,treesAerialCellsFlag,PLACE_TREES_PER_SYNC,TREE_PLACE_MS,treeIdleBudgetMs} from '../../../src/canalRecall/rendererShared/treeCells.ts';
import {TreeGround} from '../../../src/canalRecall/rendererShared/treeGround.ts';
import {loadSliceOn} from '../../../src/canalRecall/engine/loadSlice.ts';
import {TREE_FADE_MS,treeFadeFlag,fadeClock,diffGroup,leavingArrays,patchTreeFadeMaterial,patchTreeBandMaterial,fadeGeometry,releaseFadeGeometry} from '../../../src/canalRecall/rendererShared/treeFade.ts';
// Trees on the water in the data are dropped at tile load (trees/wetTrees.ts, lane point-frame-20261201); `?wetTrees=1` keeps them.
import {WET_TREES_FILE,wetTreesKept,wetTreeIndex,dropWetTrees} from '../../../src/canalRecall/trees/wetTrees.ts';
import {TILE_SETS,TileBundleReader} from '../../../src/canalRecall/tileBundles.ts';
const {THREE} = window.CanalRecallThree;
const MIN_ZOOM = 15.5;
const BUDGET = 14;
// Rose bushes are ~0.7 m wide: draw them only once a bed reads as more than a speck.
const ROSE_MIN_ZOOM = 16.5;
// The crown geometry's detail step (faceted-detail at and above it).
const DETAIL_ZOOM = 18;
// Longest a handed-off set stays drawn while its replacement fills (handOff below); the air's rebuild gap is 1 s.
const HANDOFF_MAX_MS = 2500;
// Include crowns whose trunks sit just beyond the viewport (max proxy radius <24m).
function crownBounds(camera) {
  const bounds=camera.bounds(),lat=(bounds.getNorth()+bounds.getSouth())/2;
  const dy=24/111320,dx=dy/Math.max(.1,Math.cos(lat*Math.PI/180));
  return {west:bounds.getWest()-dx,east:bounds.getEast()+dx,south:bounds.getSouth()-dy,north:bounds.getNorth()+dy};
}
// A z15 tile key's lng/lat box.
function tileBox(key) {const [,x,y]=key.split('/').map(Number),n=32768,lat=v=>Math.atan(Math.sinh(Math.PI*(1-2*v/n)))*180/Math.PI;return {west:x/n*360-180,east:(x+1)/n*360-180,north:lat(y),south:lat(y+1)};}
const meets=(a,b)=>a.west<=b.east&&a.east>=b.west&&a.south<=b.north&&a.north>=b.south;
// `?treesGrid=1` turns the street-level build grid on (lane trees-street, cp3 §3 (b)); default off, as measured: on the
// pijp-kinker harness ride it built ~5x the trees (a turn-proof box is a square of the view's reach, 768 m) and cut only
// the 'view' rebuilds, a fifth of them, so tree-rebuild ms a minute rose ~2.5x. Off: the padded view box as before.
function treesGridFlag() {try{const v=new URLSearchParams(globalThis.location?.search??'').get('treesGrid');return v==='1'||v==='on'||v==='true';}catch(_){return false;}}
// `?treesLiftCheck=0`: every ground revision rebuilds, as before (no lift check).
function treesLiftCheckFlag() {try{const v=new URLSearchParams(globalThis.location?.search??'').get('treesLiftCheck');return !(v==='0'||v==='off'||v==='false');}catch(_){return true;}}
// `?treeShadowCap=0`: keep the full 450 m tree shadow reach even when SharedFrame caps shadow casters closer.
function treeShadowCapFlag() {try{const v=new URLSearchParams(globalThis.location?.search??'').get('treeShadowCap');return !(v==='0'||v==='off'||v==='false');}catch(_){return true;}}

// realLook trees: a crown's normals point out from its centre, so the 20/80-triangle icosahedron shades as a soft round
// crown instead of flat facets (same triangles, same draws).
function sphereNormals(geometry){const p=geometry.attributes.position,n=geometry.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l);}n.needsUpdate=true;return geometry;}
// One 20-triangle shrub; its upper faces take the instance (bed) bloom colour,
// the rest a foliage green, so a rose bush costs no extra flower geometry.
function roseBushGeometry() {
  const geometry=new THREE.IcosahedronGeometry(1,0);
  geometry.setAttribute('color',new THREE.BufferAttribute(roseBushVertexColours(geometry.attributes.position.array),3));
  return geometry;
}
function roseBushMaterial() {
  const material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.85,flatShading:true,vertexColors:true});
  // color.r masks bloom faces, color.g shades foliage (linear #4a7a3a).
  material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
    '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = mix(vec3(0.07,0.19,0.045)*color.g, instanceColor.rgb, color.r);\n#endif');};
  material.customProgramCacheKey=()=>'canal-rose-bush';
  return material;
}

// The darkest greens (some limes, oaks) go black under their own shade on a leafy crown: lifted part way. Purple leaves stay.
function freshGreen(c) {
  const o=c.getHSL({},THREE.SRGBColorSpace);
  return o.h>.15&&o.h<.5&&o.l<.42?c.setHSL(o.h,o.s,o.l+(.42-o.l)*.6,THREE.SRGBColorSpace):c;
}
// Where `bark` is 1 the vertex colour is the bark itself, so the species colour tints the leaves only. `foot`: trees/crownClearance.ts.
function barkColours(material,bothSides=false,foot=0) {
  material.onBeforeCompile=shader=>{if(bothSides)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin));shader.uniforms.crownFoot={value:foot};shader.fragmentShader=LEAF_NEAR_DECL+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>${LEAF_NEAR}`);shader.vertexShader='attribute float bark;\n'+LIFT_DECL+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>${LIFT_GLSL}`).replace('#include <project_vertex>',`#include <project_vertex>${LEAF_AT_GLSL}`).replace('#include <color_vertex>',`#include <color_vertex>${LEAF_GLSL(bothSides)}\n vColor.rgb = mix(vColor.rgb, color.rgb, bark);`);};
  material.customProgramCacheKey=()=>bothSides?'canal-tree-bark-both':'canal-tree-bark';
}

async function growAll() {for(const shape of GROWN){grow(shape);await new Promise(done=>setTimeout(done));}}

/** Stream real municipal tree positions; at most seven instanced draws for the visible canopy. */
// What is left of a modelled tree's typology (shapeOf), one record per archetype.
const archetypeRecords=new Map(),archetypeOnly=archetype=>archetypeRecords.get(archetype)||(archetypeRecords.set(archetype,{archetype}),archetypeRecords.get(archetype));
export class InventoryTrees {
  constructor(map, maplibregl, onReady = () => {}, options = {}) {
    this.map=map; this.camera=options.camera||worldCameraOf(map); this.maplibregl=maplibregl; this.onReady=onReady;
    this.enabled=false; this.allotmentCanopyEnabled=true; this.ready=false; this.generation=0;
    this.tiles=new Map(); this.pending=new Map(); this.meshes=[]; this.theme='clean';
    // `moveend` fires every riding frame (jumpTo); rebuild instances only when
    // the view leaves the padded area last built, or the inputs change.
    this.residency=new ViewResidency(.25,60);
    // At street level the build area is a box round the rider snapped to a 128 m grid with one cell of hysteresis
    // (viewResidency.ts GridResidency): one rebuild per grid crossing, none for a turn; the per-frame cull (this.culls)
    // still draws only what is on screen. From the air the padded view box above. Opt in with `?treesGrid=1` (off by default, measured worse).
    this.style=treeStyle();this.reach=treeReachHere();this.reachEdge=[...this.reach.bands[2]];this.focalNow=STREET_FOCAL;this.reachM=this.reach.reachM;this.lodEye=new THREE.Vector3();
    this.gridOn=treesGridFlag();this.grid=new GridResidency();
    // Tile arrivals, the ground hook and relief re-bases share one rebuild, in its own task after a frame (lane E6
    // #219, rendererShared/rebuildCoalescer.ts; `?extrasRebuild=sync` rebuilds at once). rebuild() itself stays synchronous.
    // `?arrivalPace=trees` (lane R4-E #248): from the air at most one rebuild a second (engine/arrivalPace.ts).
    // The mark's id is the reason (view, tile, tile-drop, ground, thin, setting; '+'-joined when several share a run).
    // A run asked for by ground revisions alone first checks the lifts it would change (groundUnchanged): none, no rebuild.
    this.liftCheckOn=treesLiftCheckFlag();this.treeShadowCap=treeShadowCapFlag();this.debugLiftSkips=0;this.debugTileSkips=0;
    try{this.dropRebuild=new URLSearchParams(location.search).get('treesDropRebuild')==='1';}catch(_){this.dropRebuild=false;}
    this.rebuilds=new RebuildCoalescer(reason=>{if(this.enabled&&this.ready){
      if(reason==='ground'&&this.liftCheckOn){hitchBegin();let same=false;try{same=this.groundUnchanged();}finally{hitchEnd('tree-rebuild',0,same?'ground-unchanged':'ground-check');}if(same){this.debugLiftSkips++;return;}}
      hitchBegin();try{this.rebuild();}finally{hitchEnd('tree-rebuild',0,reason);}}},undefined,extrasRebuildSync(),treeRebuildGap(this.camera));
    // Keep GPU geometry and shaders warm while streamed instance buffers change.
    this.geometries=new Map();this.materials=new Map();
    try{this.releaseShapes=releasesPixels()&&new URLSearchParams(location.search).get('treeShapes')!=='1';}catch(_){this.releaseShapes=false;}
    this.shapesReleased=false;
    // `?treesIncremental=1` (lane R4-F #249, rendererShared/treeInstances.ts): from the air a rebuild assembles per-tile
    // compiled instance arrays instead of walking every tree (`=all`: everywhere); off, the rebuild below is unchanged.
    this.incremental=treesIncrementalFlag();this.groundRevision=0;
    if(this.incremental!=='off'){this.instanceCache=new TreeInstanceCache();this.treeEmit=(tree,push)=>{const shape=this.shapeOf(tree);if(!shape.t)return null;this.appendTree(shape,0,push);return {archetype:shape.t.archetype,authored:tree.source==='allotment-prior'};};}
    // A root in the page's one three.js frame, lit by its rig (no frame: headless checks build instances only).
    this.sharedFrame=options.sharedFrame||null;
    // `?treeCull=twin` (diagnostic): the shadow twins without the culling, to tell the two halves apart in a pixel A/B.
    this.cullOn=!!this.sharedFrame;this.cullTwinOnly=new URLSearchParams(location.search).get('treeCull')==='twin';this.culls=[];this.clipFromLocal=new THREE.Matrix4();this.cullFrustum=new THREE.Frustum();
    this.scene=new THREE.Group();
    // `?treeFade` (lane P5 #332, rendererShared/treeFade.ts): trees a rebuild adds dissolve in, trees it drops dissolve
    // out on a leaving mesh; kept trees are untouched. Off (`=0`, or `?popFade=0`): the one-frame swap as before.
    this.fadeOn=!!this.sharedFrame&&treeFadeFlag();this.fadeNow={value:fadeClock()};this.leaving=[];this.fadeUntil=0;this.debugFade={rebuilds:0,entered:0,kept:0,left:0};
    // Street level by cell (lane trees-tiles, rendererShared/treeCells.ts; `?treesTiles=0`: the rebuild path below). Tiles
    // compile in idle slices, cells meeting the view are placed and evicted as it moves, ground revisions re-lift placed
    // cells in place: no whole rebuild for a view step, a tile or the ground. From the air the rebuild path as before.
    // From the air too (lane hitch-aerial-trees, `?treesAerialCells=0`: the air rebuilds as before): crossing the aerial
    // threshold then swaps no path (ride 3: "all the trees sometimes disappear at once" was that swap: the old set was
    // dropped a frame or more before the new one drew), and a tile, the ground or a view step from the air rebuilds nothing.
    // Any set still replaced whole (a reset, a swap with the flag off) is handed off: drawn until its replacement fills.
    this.tilesOn=!!this.sharedFrame&&treesTilesFlag();this.aerialCellsOn=treesAerialCellsFlag();this.handoff=null;this.debugHandoffs=0;this.cellsActive=false;this.cellSet=null;this.cellCulls=new Map();
    this.cellCache=new WeakMap();this.cellIds=0;this.cellQueue=[];this.cellJob=null;this.cellEvict=[];this.cellRelift=-1;this.cellGrounds=new TreeGround();this.cellGroundTimer=0;this.cellIdleHandle=0;this.cellKey=null;this.cellSig=null;this.cellSourcesVersion=0;
    this.cellEmit=(tree,push)=>{const shape=this.shapeOf(tree);if(!shape.t)return null;this.appendTree(shape,0,push);return {archetype:shape.t.archetype,authored:tree.source==='allotment-prior'};};
    this.roseEmit=(r,push)=>{const v=this.roseItem(r,false);v.color=new THREE.Color().set(v.color);push('rose-bush',v);return {archetype:'rose-bush',authored:false};};
    this.debugCells={syncs:0,placed:0,evicted:0,compiles:0,compileSlices:0,idleSlices:0,relifted:0,resets:0,capped:0,redetails:0};
    this.debugHook=new HookRing();this.debugHookSync=new HookRing();this.debugHookCull=new HookRing();this.debugHookMarks=hookMarks;this.redetailSwap=treesRedetailSwapFlag();this.segCull=treesSegCullFlag();this.reachOn=treesReachFlag();this.reachInv=new THREE.Matrix4();this.reachEye=new THREE.Vector4();this.handoffCap=treesHandoffCapFlag();this.placeSliceOn=loadSliceOn('trees');
    this.origin=maplibregl.MercatorCoordinate.fromLngLat([4.9,52.37],0);
    this.scale=this.origin.meterInMercatorCoordinateUnits();
    this.transform=new THREE.Matrix4().makeTranslation(this.origin.x,this.origin.y,this.origin.z).scale(new THREE.Vector3(this.scale,-this.scale,this.scale));
    this._unregister=this.sharedFrame?.register('trees',{
      root:this.scene,
      lateRoot:()=>this.scene,
      mercatorFromLocal:()=>this.transform.elements,
      onContextRestored:()=>{
        if(!this.shapesReleased)return;
        this.shapesReleased=false;
        this.releaseHandoff();this.disposeMeshes();this.flushFades();
        for(const geometry of new Set(this.geometries.values()))geometry.dispose();
        this.geometries.clear();
        if(this.enabled&&this.ready&&this.tiles.size){
          if(this.tilesOn)this.resetCells(this.cellBuildKey());
          else{this.residency.invalidate();this.rebuilds.request('restore');}
        }
        this.map.triggerRepaint?.();
      },
      beforeRender:ctx=>{
        // Each sub-step over HOOK_MARK_MS is marked `tree-rebuild` with a `hook-*` id (the recorder's bpTop names only
        // the layer); every hook's ms goes to a ring the perf harness reads (debugHook).
        const h0=performance.now();
        if(this.fadeOn)this.stepFades(h0);
        let h1=performance.now();hookMark('hook-fades',h0,h1);
        if(this.handoff&&h1>this.handoff.until){this.releaseHandoff();const h2=performance.now();hookMark('hook-handoff',h1,h2);h1=h2;}
        const live=this.enabled&&this.ready&&ctx.zoom>=MIN_ZOOM;
        // Street cells are placed against this frame's frustum, before the culls read the batches.
        const cells=live&&this.cellsActive&&!!this.cellSet;
        if(live&&(this.culls.length||cells)&&!this.cullTwinOnly){
          this.clipFromLocal.multiplyMatrices(ctx.clipFromWorld,ctx.worldFromMercator).multiply(this.transform);
          this.setFocal();const y0=performance.now();
          if(cells){this.cullFrustum.setFromProjectionMatrix(this.clipFromLocal);this.syncCells(this.cullFrustum.planes);}
          // Only the instances on screen are drawn (rendererShared/instanceCull.ts); the shadow twins keep every one.
          const eye=this.style?this.lodEyeAt():null;let c0=performance.now();const k0=c0;this.debugHookSync.push(y0,c0-y0);
          for(const c of this.culls){c.update(this.clipFromLocal,this.cullFrustum,undefined,eye);const c1=performance.now();if(c1-c0>4)hookMark(`hook-cull:${c.mesh?.userData?.groupKey??'?'}`,c0,c1);c0=c1;}
          this.debugHookCull.push(k0,c0-k0);
        }
        this.debugHook.push(h0,performance.now()-h0);
        return live&&(this.meshes.length>0||this.leaving.length>0||!!this.handoff);
      },
    },{order:options.sharedOrder??30});
    this.moveTimer=0;this.lastMoveAt=-Infinity;
    let throttleMove=true;try{throttleMove=new URLSearchParams(location.search).get('throttleTreeMove')!=='0';}catch(_){/* no location */}
    this.move=throttleMove?()=>{
      const now=performance.now(),elapsed=now-this.lastMoveAt;
      if(elapsed>=100){if(this.moveTimer){clearTimeout(this.moveTimer);this.moveTimer=0;}this.lastMoveAt=now;this.update();return;}
      if(!this.moveTimer)this.moveTimer=setTimeout(()=>{this.moveTimer=0;this.lastMoveAt=performance.now();this.update();},Math.max(16,100-elapsed));
    }:()=>this.update();
    map.on('moveend',this.move);
  }
  /** Leave the frame and free every geometry and material (what the legacy layer's onRemove did). */
  remove() {
    if(this.moveTimer){clearTimeout(this.moveTimer);this.moveTimer=0;}
    if(this.cellIdleHandle){try{(typeof cancelIdleCallback==='function'?cancelIdleCallback:clearTimeout)(this.cellIdleHandle);}catch(_){}this.cellIdleHandle=0;}
    clearTimeout(this.cellGroundTimer);this._unregister?.();this._unregister=null;
    this.generation++;this.enabled=false;this.ready=false;
    this.clear();this.flushFades();this.map.off('moveend',this.move);
    for(const geometry of new Set(this.geometries.values()))geometry.dispose();
    for(const material of this.materials.values())material.dispose();
    this.geometries.clear();this.materials.clear();this.crownFeet?.clear();this.leafMap?.dispose();this.leafMap=null;this.grownMap?.dispose();this.grownMap=null;
  }
  async load(root) {
    const generation=++this.generation;
    this.clear();this.ready=false;this.index=null;this.onReady(false);
    if (!root.endsWith('/amsterdam')) return;
    this.root=new URL(`${root}/municipal-trees/`,location.href);this.bundles=new TileBundleReader(this.root,TILE_SETS.trees);
    // While the lists come in: a tree a turn, so no frame waits for more than one.
    const leafPicture=this.leafPicture??(freePlantsOn('trees')&&this.style==='lush'?Promise.all([loadPicture(root,'trees'),growAll()]).then(([p])=>p):null);
    try {
      const wet=wetTreesKept(location.search)?null:fetch(new URL(WET_TREES_FILE,this.root)).then(r=>r.ok?r.json():null).catch(()=>null);
      const response=await fetch(new URL('index.json',this.root));
      if (!response.ok) return;
      const index=await response.json();
      this.wetTrees=wet?wetTreeIndex(await wet):null;
      if (generation!==this.generation) return;
      if (index.version!==1 || index.zoom!==15 || !Array.isArray(index.tiles) || !index.sourceUrl?.startsWith('https://maps.amsterdam.nl/')) throw Error('Invalid municipal tree index');
      this.leafPicture=await leafPicture;if(generation!==this.generation)return;
      this.index=index;this.meta=new Map(index.tiles.map(t=>[t.key,t]));
      if(this.style)void farModelsAhead(this.style,()=>new Promise(done=>setTimeout(done)));
      this.ready=true;this.onReady(true);
      if(this.tilesOn){this.queueCellSource(allotmentCanopyTrees,'canopy');this.queueCellSource(this.roseRecords(),'rose');}
      this.update();
    } catch (error) {console.warn('Municipal trees unavailable; retaining OSM trees.',error);}
  }
  // Own ground (`?ownGround=1`): trees stand on the relief under the trunk.
  // `fn([lng, lat])` → metres, or undefined while that relief is not resident.
  setGroundBase(fn) {this.groundBase=fn||null;this.refreshGroundBases();}
  // A ground revision asks for its own rebuild (checked against the built lifts first); it no longer also invalidates the
  // residency, which made the next moveend ask again as 'view'.
  refreshGroundBases() {this.groundRevision++;this.cellGrounds.revised();if(this.cellsActive){this.cellRelift=0;this.scheduleCellIdle();this.map.triggerRepaint();return;}if(this.enabled&&this.ready&&(this.meshes.length||this.rebuilds.pending))this.rebuilds.request('ground');this.map.triggerRepaint();}
  setAllotmentCanopyEnabled(value) {this.allotmentCanopyEnabled=!!value;this.residency.invalidate();if(this.enabled&&this.ready)this.rebuilds.request('setting');this.map.triggerRepaint();}
  setEnabled(value) {this.enabled=!!value;if(this.enabled)this.update();else this.clear();this.map.triggerRepaint();}
  setTheme(value) {
    this.theme=value;
    for(const mesh of this.meshes) {
      mesh.material.color.set(value==='cyberpunk'?(mesh.userData.wood?'#a066bd':'#cf86ed'):'#ffffff');
    }
    this.map.triggerRepaint();
  }
  clear() {
    for (const c of this.pending.values()) c.abort();
    this.pending.clear();this.tiles.clear();this.queue=[];this.residency.invalidate();this.grid.invalidate();this.rebuilds.cancel();this.releaseHandoff();this.disposeMeshes();this.flushFades();this.dropCells();this.cellQueue=[];this.cellJob=null;
  }
  disposeMeshes() {
    for(const m of this.meshes){this.scene.remove(m);m.dispose?.();if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}
    for(const c of this.culls)if(c.shadow){this.scene.remove(c.shadow);c.shadow.dispose?.();}
    this.meshes=[];this.culls=[];this.debugTrees=0;
    // Cell meshes were in the lists above: their batches go with them.
    if(this.cellCulls.size){this.cellCulls.clear();this.cellSet=null;this.cellKey=null;this.cellSig=null;}
  }
  // A whole set about to be replaced stays drawn (out of this.meshes / this.culls: no cull, no rebuild touches it) until
  // the replacement has its instances: the rebuild's end, or the cells' placement (syncCells). A second hand-off joins it.
  handOff() {
    const h=this.handoff??={meshes:[],at:0,until:0};
    for(const m of this.meshes)h.meshes.push(m);
    for(const c of this.culls)if(c.shadow)h.meshes.push(c.shadow);
    this.meshes=[];this.culls=[];this.cellCulls.clear();
    h.at=performance.now();h.until=h.at+HANDOFF_MAX_MS;this.debugHandoffs++;
  }
  releaseHandoff() {
    const h=this.handoff;if(!h)return;this.handoff=null;
    for(const m of h.meshes){this.scene.remove(m);m.dispose?.();if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}
    this.map.triggerRepaint();
  }
  // Leave cell mode: no batches, no queued compile, evictions or re-lift (the compiled sources stay cached by tile array).
  dropCells() {
    if(this.cellCulls.size){for(const c of this.cellCulls.values())this.removeCellMeshes(c,[c.mesh,c.shadow]);this.cellCulls.clear();}
    this.cellSet=null;this.cellKey=null;this.cellSig=null;this.cellEvict=[];this.cellRelift=-1;this.cellsActive=false;this.cellNeed=null;
  }
  // The start-of-ride flight holds the trees where it will land: its overview
  // is below MIN_ZOOM (nothing draws), and planning each frame of the flight
  // cleared the landing's trees, then rebuilt them as it touched down.
  setSuspended(value) {if(this.suspended===!!value)return;this.suspended=!!value;if(!this.suspended)this.update();}
  update() {
    if (!this.enabled || !this.ready || this.suspended) return;
    if (this.camera.zoom()<MIN_ZOOM) {this.clear();return;}
    const cells=this.tilesOn&&(this.aerialCellsOn||!this.aerial());
    if(cells!==this.cellsActive){this.handOff();if(cells){this.flushFades();this.rebuilds.cancel();this.residency.invalidate();this.grid.invalidate();this.cellsActive=true;}else{this.dropCells();this.residency.invalidate();}}
    const view=crownBounds(this.camera),c=this.camera.center(),buildKey=this.buildKey(),street=!cells&&this.gridMode();
    // The wanted tiles come from the area the next build covers: at street level the grid box, else the view box.
    const b=street?this.grid.wanted(c,view,buildKey):view;
    const tile=(lng,lat)=>[Math.floor((lng+180)/360*32768),Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*32768)];
    if(cells)this.setReach(c);
    const area=cells?this.reachBox(b,c):b;
    const [x0,y1]=tile(area.west,area.south),[x1,y0]=tile(area.east,area.north),[cx,cy]=tile(c.lng,c.lat);
    const wanted=[];
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const key=`15/${x}/${y}`;if(this.meta.has(key))wanted.push({key,d:(x-cx)**2+(y-cy)**2});}
    wanted.sort((a,b)=>a.d-b.d);const keys=new Set(wanted.slice(0,BUDGET).map(t=>t.key));
    // A dropped tile's trees stay in the built meshes until the next rebuild: they are real trees where they stand, and
    // no longer wanted only because the view moved off them (`?treesDropRebuild=1`: rebuild for every drop, as before).
    let dropped=false;
    for(const [key,trees] of this.tiles)if(!keys.has(key)){this.tiles.delete(key);if(cells){this.cellEvict.push(trees);this.scheduleCellIdle();}else if(this.dropRebuild){this.residency.invalidate();dropped=true;}}
    for(const [key,c] of this.pending)if(!keys.has(key)){c.abort();this.pending.delete(key);}
    this.queue=[...keys].filter(k=>!this.tiles.has(k)&&!this.pending.has(k));
    // The view boxes are read here, once per moveend; the frame's sync reuses them.
    if(cells){this.cellNeed=growBox(area,PLACE_PAD_M);this.cellKeepBox=growBox(area,DROP_PAD_M);this.syncCells();this.pump();return;}
    // A waiting rebuild builds for the latest area anyway: no second reason for it.
    if(dropped)this.rebuilds.request('tile-drop');
    else if(!this.rebuilds.pending&&(street?this.grid.needsRebuild(c,view,buildKey):this.residency.needsRebuild(view,buildKey)))this.rebuilds.request('view');
    this.pump();
  }
  // How far trees stand from this eye: a street's reach near the ground, past the view from the air. The last model thins out there.
  setReach(c) {
    if(!this.style)return;
    const k=reachScale(eyeHeightM(this.camera.zoom(),this.camera.pitch(),c.lat)),band=this.reach.bands[2];
    band[2]=this.reachEdge[2]*k;band[3]=this.reachM=this.reachEdge[3]*k;
  }
  // A longer lens shows a far tree larger: the simplest model starts as much farther off.
  setFocal() {
    const f=focalOf(this.clipFromLocal.elements);if(!this.style||Math.abs(f-this.focalNow)<.01)return;
    this.focalNow=f;const k=Math.max(1,f/STREET_FOCAL),b=this.reach.bands;
    for(const i of [0,1])b[2][i]=b[1][i+2]=this.reachEdge[i]*k;
  }
  // The view box, and in a street the whole circle trees stand in: the view box ends at the ground some 230 m ahead of a rider.
  reachBox(view,c) {
    if(!this.style||this.reachM>this.reachEdge[3]*1.5)return view;
    const box=growBox({west:c.lng,east:c.lng,south:c.lat,north:c.lat},this.reachM+48);
    return {west:Math.min(view.west,box.west),east:Math.max(view.east,box.east),south:Math.min(view.south,box.south),north:Math.max(view.north,box.north)};
  }
  buildKey() {const z=this.camera.zoom();return `${z>=18}|${z>=ROSE_MIN_ZOOM}|${this.allotmentCanopyEnabled}${this.thin?`|thin${this.thin.beyondM}/${this.thin.keep}`:''}`;}
  // Frame budget notch 3 (src/canalRecall/engine/frameBudget.ts treeKept): beyond thin.beyondM of the view centre keep
  // thin.keep of the trees (a stable hash each); null draws every tree. The change dissolves (treeFade.ts) on the rebuild.
  setThin(thin) {
    const next=thin&&thin.keep<1?{beyondM:thin.beyondM,keep:thin.keep}:null;
    if((next?.beyondM??null)===(this.thin?.beyondM??null)&&(next?.keep??null)===(this.thin?.keep??null))return;
    this.thin=next;this.residency.invalidate();if(this.enabled&&this.ready)this.rebuilds.request('thin');this.map.triggerRepaint();
  }
  thinKeep() {
    if(!this.thin)return null;let c=null;try{const v=this.camera.center();c=[v.lng,v.lat];}catch(_){return null;}
    const thin=this.thin;return (lng,lat)=>treeKept(lng,lat,c,thin);
  }
  pump() {
    const maxPending = (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches) ? 3 : 6;
    while(this.pending.size<maxPending&&this.queue?.length){const key=this.queue.shift();void this.fetchTile(key);}
  }
  async fetchTile(key) {
    const controller=new AbortController(),generation=this.generation;this.pending.set(key,controller);
    try {
      const data=await this.bundles.tile(key); // shared with the tiles beside it, so it is not aborted with this one
      if(controller.signal.aborted)return;
      if(data.version!==1||data.key!==key||!Array.isArray(data.trees))throw Error('Invalid municipal tree tile');
      data.trees=dropWetTrees(data.trees,this.wetTrees,key);
      for(const [tree,yaw] of trainedRows(data.trees))(this.rows??=new WeakMap()).set(tree,yaw);
      // With cells on, every tile compiles in idle slices on arrival, from the air too: landing finds it compiled.
      if(!controller.signal.aborted&&generation===this.generation&&this.tilesOn)this.queueCellSource(data.trees,'tile',key);
      if(!controller.signal.aborted&&generation===this.generation&&this.cellsActive)this.tiles.set(key,data.trees);
      else if(!controller.signal.aborted&&generation===this.generation){this.tiles.set(key,data.trees);const area=this.builtArea();if(!area||this.dropRebuild||this.anyTreeIn(data.trees,area))this.rebuilds.request('tile');else this.debugTileSkips++;}
    } catch(error){if(error.name!=='AbortError')console.warn(`Tree tile ${key} unavailable`,error);}
    finally{if(this.pending.get(key)===controller)this.pending.delete(key);this.pump();}
  }
  // A tree's scene position, typology and lobe colours depend only on the record and the allotment-canopy switch
  // (treeTypology, scopeAllotmentCrown and foliageDisplayHex are pure): kept per record, so a rebuild for a ground
  // revision or a residency step does not redo them for every resident tree (#129 hand-back 17: the trees' rebuild
  // was the 33-74 ms moveend and ground-bases frames at 4x). The colours are copied into the instance buffer.
  shapeOf(tree) {
    const variant=this.allotmentCanopyEnabled?1:0;
    let shapes=this.shapes?.get(tree);
    if(!shapes){(this.shapes??=new WeakMap()).set(tree,shapes=[]);}
    if(shapes[variant])return shapes[variant];
    const point=this.maplibregl.MercatorCoordinate.fromLngLat([tree.lng,tree.lat],0);
    const x=(point.x-this.origin.x)/this.scale,south=(point.y-this.origin.y)/this.scale;
    const native=treeTypology({...tree,position:[x,south]});const t=variant?scopeAllotmentCrown(tree,native):native;
    const crownHex=t?(realLookOn('trees')?realFoliageHex(t.foliage,tree.id??`${tree.lng},${tree.lat}`):foliageDisplayHex(t.foliage)):null;
    const model=t&&this.style?this.modelShape(tree,t,crownHex):null;
    // A modelled tree is drawn from its model alone: its old crown (some 25 small objects a tree) is not kept.
    if(model)return shapes[variant]={x,south,t:archetypeOnly(t.archetype),lobeColours:null,bark:null,model};
    const lobeColours=t?t.lobes.map(l=>new THREE.Color().set(treeCalmFlag()?calmFoliage(crownHex):crownHex).multiplyScalar([1,1.10,.86][l.tone])):null;
    return shapes[variant]={x,south,t,lobeColours,bark:t?new THREE.Color(t.bark):null,model:null};
  }
  // `?treeStyle`: the tree's authored model, its size (the tree's own measured height and crown width,
  // trees/treeSize.ts; without them a height inside the inventory class and the species' width) and its crown colour, or null for the old crown.
  modelShape(tree,t,crownHex) {
    const species=normalizedTreeName(tree.species),authored=tree.source==='allotment-prior',kind=modelOf(species,t.archetype);if(!kind)return null;
    let h=2166136261;for(const c of String(tree.id??`${tree.lng},${tree.lat}`))h=Math.imul(h^c.charCodeAt(0),16777619);
    h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;h>>>=0;
    const u=s=>((h>>>s)&255)/255,range=tree.height>0?heightClassRange(tree.heightClass):null;
    const sized=tree.h>0,height=sized?tree.h:range?t.height+(u(0)-.5)*.6*(range[1]-range[0]):t.height*(.93+.14*u(0));
    // A trained tree lies along its row; an allotment's own trees are wide for their height, as from the air.
    const row=kind==='trained'?this.rows?.get(tree):undefined,ratio=authored?.8:kind==='trained'||kind==='palm'?null:tree.w>0?tree.w/height:measuredWidthRatio(species,t.archetype),[side,up]=modelScale(kind,height,ratio,sized&&tree.w>0);
    const colour=freshGreen(new THREE.Color(crownHex)).multiplyScalar(.93+.16*u(23));colour.r=withLeaf(colour.r,species);
    return {kind:`${kind}-${h%variantsOf(kind)}`,side:side*(sized&&tree.w>0?1:.92+.16*u(8)),up,yaw:row??-u(16)*Math.PI*2,colour};
  }
  rebuild() {
    // In cell mode the coalescer still carries setting / thin requests: their inputs are in buildKey, so syncCells resets.
    if(this.cellsActive){this.syncCells();return;}
    if(this.incremental!=='off'&&(this.incremental==='all'||this.aerial()))return this.rebuildIncremental();
    // Replacing a handed-off set: the same trees stand where they stood, drawn at once (no dissolve), then it goes.
    if(this.handoff)this.fadePrev=null;else this.beginFade();this.disposeMeshes();
    const b=this.buildArea(),groups=new Map();let trees=0,authoredTrees=0;
    const archetypes=new Set();
    const append=(key,item)=>{if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);};
    const keep=this.thinKeep();
    // The ground height read under each built tree and rose (groundUnchanged compares a new revision against them).
    const gb=this.groundBase,lifts=gb?{base:gb,lng:[],lat:[],h:[]}:null;
    for(const tile of [...this.tiles.values(),...(this.allotmentCanopyEnabled?[allotmentCanopyTrees]:[])])for(const tree of tile){
      if(!Number.isFinite(tree.lng)||!Number.isFinite(tree.lat)||tree.lng<b.west||tree.lng>b.east||tree.lat<b.south||tree.lat>b.north)continue;
      if(keep&&!keep(tree.lng,tree.lat))continue;
      const shape=this.shapeOf(tree),{t}=shape;if(!t)continue;
      trees++;if(tree.source==='allotment-prior')authoredTrees++;archetypes.add(t.archetype);
      // A few centimetres into the relief, so a trunk never shows a gap on a slope.
      let z0=0;if(gb){const h=gb([tree.lng,tree.lat])??0;z0=h-.05;lifts.lng.push(tree.lng);lifts.lat.push(tree.lat);lifts.h.push(h);}
      this.appendTree(shape,z0,append);
    }
    // Mapped rose gardens: every visible bush in one instanced draw.
    let roses=0;
    if(this.camera.zoom()>=ROSE_MIN_ZOOM)for(const garden of roseGardens.gardens)for(const r of roseBushInstances(garden,b)){roses++;append('rose-bush',this.roseItem(r));if(lifts){lifts.lng.push(r.lng);lifts.lat.push(r.lat);lifts.h.push(gb([r.lng,r.lat])??0);}}
    this.lifts=lifts;
    const dummy=new THREE.Object3D(),scratch=new THREE.Color();
    for(const [key,items] of groups)this.addMesh(key,items.length,m=>{
      items.forEach((v,j)=>{
        dummy.position.set(...v.p);dummy.scale.set(...v.s);dummy.quaternion.identity();
        if(v.q)dummy.quaternion.copy(v.q);else if(v.rotation)dummy.rotation.z=v.rotation;
        dummy.updateMatrix();m.setMatrixAt(j,dummy.matrix);m.setColorAt(j,v.color?.isColor?v.color:scratch.set(v.color));
      });
    });
    this.debugRoses=roses;this.debugRoseTriangles=roses*20;
    this.endFade();
    this.debugTrees=trees;this.debugAuthoredTrees=authoredTrees;this.debugTiles=this.tiles.size;this.debugArchetypes=[...archetypes];this.debugDraws=this.meshes.length;this.setTheme(this.theme);
    this.releaseHandoff();
  }
  // The area the meshes were last built for (grid or padded view box), or null.
  builtArea() {return this.gridMode()?this.grid.builtArea:this.residency.builtArea;}
  // Does any tree of `trees` stand inside `b`? A tile arriving with none there changes nothing drawn.
  anyTreeIn(trees,b) {for(const t of trees)if(t.lng>=b.west&&t.lng<=b.east&&t.lat>=b.south&&t.lat<=b.north)return true;return false;}
  // Would a rebuild now change any lift? Against the last rebuild's record, on the same ground function: every built
  // tree and rose re-read against the height it was built at (1 mm). Ground cells install all round the ring,
  // most under no built tree; on the harness ride a third of the street rebuilds were ground revisions.
  groundUnchanged() {
    const l=this.lifts,gb=this.groundBase;if(!l||!gb||l.base!==gb)return false;
    for(let i=0;i<l.h.length;i++){const h=gb([l.lng[i],l.lat[i]])??0;if(Math.abs(h-l.h[i])>.001)return false;}
    return true;
  }
  // Street level with the grid on (the air keeps the padded view box). The grid box is larger than the view, so it needs
  // the per-frame cull to draw only what is on screen: no shared frame (the headless checks), no grid.
  gridMode() {return this.gridOn&&this.cullOn&&!this.aerial();}
  // The area a rebuild builds for, recorded as built.
  buildArea() {
    const view=crownBounds(this.camera),key=this.buildKey();
    if(this.gridMode()){this.residency.invalidate();const b=this.grid.built(this.camera.center(),view,key);this.debugGridReach=this.grid.builtReachCells*this.grid.cellM;return b;}
    this.grid.invalidate();return this.residency.built(view,key);
  }
  aerial() {try{const c=this.camera.center();return isAerialView(this.camera.zoom(),this.camera.pitch(),c.lat);}catch(_){return false;}}
  // One tree's instances (trunk, crown lobes, forks) at ground lift z0, as the rebuild appends them.
  appendTree({x,south,t,lobeColours,bark,model},z0,append) {
    if(model){const p=[x,-south,z0],s=[model.side,model.side,model.up];
      append(`tree-${model.kind}`,{p,s,rotation:model.yaw,color:model.colour});return;}
    append('wood',{p:[x,-south,z0+t.trunkHeight/2],s:[t.trunkWidth*2,t.trunkWidth*2,t.trunkHeight],color:bark});
    const co=Math.cos(t.rotation),si=Math.sin(t.rotation);
    for(let li=0;li<t.lobes.length;li++){const l=t.lobes[li];
      const dx=l.offset[0]*co-l.offset[2]*si,dz=l.offset[0]*si+l.offset[2]*co;
      // The map-to-scene south-axis flip also reverses crown yaw.
      append(`${t.crownGeometry}-${l.tone}`,{p:[x+dx,-(south+dz),z0+l.offset[1]],s:[l.scale[0],l.scale[2],l.scale[1]],rotation:-(t.rotation+(l.rotation??0)),color:lobeColours[li]});
      // A short fork connects each offset crown to the recorded trunk position.
      // All forks share the trunk draw call; no per-tree meshes or materials.
      if(t.crownGeometry==='faceted'&&t.archetype!=='fan-palm'&&Math.hypot(dx,dz)>.1){
        const from=new THREE.Vector3(x,-south,z0+t.trunkHeight*.72);
        const to=new THREE.Vector3(x+dx*.75,-(south+dz*.75),z0+l.offset[1]);
        const delta=to.clone().sub(from),length=delta.length(),seg=[from.x,from.y,from.z,to.x,to.y,to.z];
        append('wood',{p:from.add(to).multiplyScalar(.5).toArray(),s:[t.trunkWidth,t.trunkWidth,length],q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),delta.divideScalar(length)),color:bark,seg});
      }
    }
  }
  // One rose bush's instance (roseBeds.ts roseBushInstances record).
  roseItem(r,grounded=true) {
    const point=this.maplibregl.MercatorCoordinate.fromLngLat([r.lng,r.lat],0);
    const x=(point.x-this.origin.x)/this.scale,north=-(point.y-this.origin.y)/this.scale;
    const z0=grounded&&this.groundBase?(this.groundBase([r.lng,r.lat])??0):0;
    // An icosahedron sunk a third into the bed reads as a rounded shrub.
    return {p:[x,north,z0+r.height*.3],s:[r.radius,r.radius*.92,r.height*.7],rotation:r.rotation,color:r.bloom};
  }
  // The incremental rebuild (`?treesIncremental=1`): the same meshes, from per-tile compiled arrays.
  rebuildIncremental() {
    if(this.handoff)this.fadePrev=null;else this.beginFade();this.disposeMeshes();
    const b=this.buildArea();
    const sources=[...this.tiles.values(),...(this.allotmentCanopyEnabled?[allotmentCanopyTrees]:[])];
    const roseItems=[];
    if(this.camera.zoom()>=ROSE_MIN_ZOOM)for(const garden of roseGardens.gardens)for(const r of roseBushInstances(garden,b)){const v=this.roseItem(r);v.color=new THREE.Color().set(v.color);roseItems.push(v);}
    // The lift is cached per tree per ground revision; a new ground function is a new revision too.
    if(this.groundBase!==this.liftedBy){this.liftedBy=this.groundBase;this.groundRevision++;}
    const z0=this.groundBase?(lng,lat)=>(this.groundBase([lng,lat])??0)-.05:null;
    const a=this.instanceCache.assemble(sources,this.allotmentCanopyEnabled?'canopy':'native',this.treeEmit,b,z0,this.groundRevision,roseItems.length?[groupOf('rose-bush',roseItems)]:[],this.thinKeep());
    for(const g of a.groups)this.addMesh(g.key,g.count,m=>{m.instanceMatrix.array.set(g.matrices);m.instanceColor=new THREE.InstancedBufferAttribute(g.colours,3);});
    // The heights under the built trees and roses, for groundUnchanged (the assemble caches its own lifts per revision).
    const gb=this.groundBase,keep=this.thinKeep();let lifts=null;
    if(gb){lifts={base:gb,lng:[],lat:[],h:[]};
      for(const src of sources)for(const t of src){if(!(t.lng>=b.west&&t.lng<=b.east&&t.lat>=b.south&&t.lat<=b.north))continue;if(keep&&!keep(t.lng,t.lat))continue;lifts.lng.push(t.lng);lifts.lat.push(t.lat);lifts.h.push(gb([t.lng,t.lat])??0);}
      if(this.camera.zoom()>=ROSE_MIN_ZOOM)for(const garden of roseGardens.gardens)for(const r of roseBushInstances(garden,b)){lifts.lng.push(r.lng);lifts.lat.push(r.lat);lifts.h.push(gb([r.lng,r.lat])??0);}}
    this.lifts=lifts;
    this.assembleStats=a.stats;this.endFade();
    this.debugRoses=roseItems.length;this.debugRoseTriangles=roseItems.length*20;
    this.debugTrees=a.trees;this.debugAuthoredTrees=a.authoredTrees;this.debugTiles=this.tiles.size;this.debugArchetypes=a.archetypes;this.debugDraws=this.meshes.length;this.setTheme(this.theme);
    this.releaseHandoff();
  }
  // Lane P5 (#332): the previous build's full arrays per group, taken before its meshes go.
  beginFade() {
    if(!this.fadeOn){this.fadePrev=null;return;}
    const prev=new Map();
    for(const m of this.meshes){
      const c=this.culls.find(x=>x.mesh===m),full=c?.full();
      prev.set(m.userData.groupKey,{matrices:full?full.matrices:m.instanceMatrix.array,colours:full?full.colours:(m.instanceColor?.array??null),fades:full?(full.extras.treeFade??null):(m.geometry.attributes.treeFade?.array??null),count:full?full.matrices.length/16:m.count,geometryKey:m.userData.geometryKey,material:m.material,wood:m.userData.wood});
    }
    this.fadePrev=prev;this.fadeLeft=new Map();this.fadeT=fadeClock();this.fadeTally={entered:0,kept:0,left:0};
  }
  // Give `m` its own fade attribute: new trees enter now, kept ones keep any running fade-in.
  fadeMesh(m,key) {
    const prev=this.fadePrev.get(key)??null,d=diffGroup(prev,m.instanceMatrix.array,m.count,this.fadeT,TREE_FADE_MS);
    m.geometry=fadeGeometry(THREE,m.geometry,d.fades);
    this.fadeTally.entered+=d.entered;this.fadeTally.kept+=d.kept;
    if(prev)this.fadeLeft.set(key,d.leaving);
  }
  // Trees the new build dropped are drawn once more, dissolving out, then leave.
  endFade() {
    const prev=this.fadePrev;this.fadePrev=null;if(!prev)return;
    const now=this.fadeT;
    for(const [key,g] of prev){
      const leaving=this.fadeLeft.get(key)??[...Array(g.count).keys()].filter(i=>!(g.fades&&g.fades[i]<0));
      if(!leaving.length)continue;
      const a=leavingArrays(g,leaving,now),shared=this.geometries.get(g.geometryKey);if(!shared)continue;
      const m=new THREE.InstancedMesh(fadeGeometry(THREE,shared,a.fades),g.material,leaving.length);
      m.instanceMatrix.array.set(a.matrices);if(a.colours)m.instanceColor=new THREE.InstancedBufferAttribute(a.colours,3);
      m.frustumCulled=false;m.castShadow=false;m.receiveShadow=!!this.sharedFrame;m.userData.wood=g.wood;m.userData.leaving=true;
      this.scene.add(m);this.leaving.push({mesh:m,end:performance.now()+TREE_FADE_MS+50});
      this.fadeTally.left+=leaving.length;
    }
    const t=this.fadeTally;this.debugFade.rebuilds++;this.debugFade.entered+=t.entered;this.debugFade.kept+=t.kept;this.debugFade.left+=t.left;
    this.lastFade={dissolved:true,entered:t.entered,left:t.left,kept:t.kept};
    if(t.entered||t.left)this.fadeUntil=performance.now()+TREE_FADE_MS+50;
    this.map.triggerRepaint();
  }
  stepFades(now=performance.now()) {
    this.fadeNow.value=fadeClock(now);
    if(this.leaving.length){const keep=[];for(const l of this.leaving){if(now<l.end)keep.push(l);else this.dropLeaving(l.mesh);}this.leaving=keep;}
    if(this.leaving.length||now<this.fadeUntil)this.map.triggerRepaint();
  }
  dropLeaving(m){this.scene.remove(m);m.dispose?.();releaseFadeGeometry(m.geometry);}
  flushFades(){for(const l of this.leaving??[])this.dropLeaving(l.mesh);this.leaving=[];this.fadeUntil=0;}
  // ---- street level by cell (rendererShared/treeCells.ts) ----
  // The sources a cell build draws from, for the current inputs: each resident tile, the allotment canopy, the rose gardens.
  cellVariant() {return this.allotmentCanopyEnabled?'canopy':'native';}
  roseRecords() {return this._roseRecords??=roseGardens.gardens.flatMap(g=>roseBushInstances(g,{west:-180,east:180,south:-90,north:90}));}
  // Queue `trees` (a tile array, the canopy or the rose list) for an idle-slice compile, unless compiled for this variant.
  queueCellSource(trees,kind,key=null) {
    const v=this.cellVariant(),have=this.cellCache.get(trees)?.get(v);
    if(have){if(this.cellSet&&!this.cellSet.sources.has(have.id)){this.cellSet.addSource(have);this.cellSourcesVersion++;this.cellSig=null;}return;}
    if(this.cellQueue.some(q=>q.trees===trees)||this.cellJob?.trees===trees)return;
    this.cellQueue.push({trees,kind,key,variant:v});this.scheduleCellIdle();
  }
  // Each placed group's draw: a mesh at the batch's capacity, its fade attribute when dissolving is on.
  cellMesh(key,cap,fades,lod) {
    const {wood,geometryKey,geometry,material}=this.groupDrawing(key,lod);
    const m=new THREE.InstancedMesh(fades?fadeGeometry(THREE,geometry,fades):geometry,material,cap);
    m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3*cap),3);
    m.userData.wood=wood;m.userData.groupKey=key;m.userData.geometryKey=geometryKey;
    m.castShadow=true;m.receiveShadow=true;return m;
  }
  baseSphere(key) {const g=this.groupDrawing(key).geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;return {cx:s.center.x,cy:s.center.y,cz:s.center.z,r:s.radius};}
  removeCellMeshes(c,list) {
    for(const m of list){if(!m)continue;this.scene.remove(m);m.dispose?.();if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}
    this.meshes=this.meshes.filter(m=>!list.includes(m));this.culls=this.culls.filter(x=>x!==c);
  }
  // A draw for every new group batch, new meshes for a batch that outgrew its capacity.
  syncCellMeshes() {
    for(const [key,b] of this.cellSet.batches){
      let c=this.cellCulls.get(key);
      if(!c){const model=/^tree-/.test(key);c=new BatchCull(THREE,b,(cap,fades)=>this.cellMesh(key,cap,fades,model?'near':undefined),true,model?this.modelGeometry(key,'shadow'):this.groupDrawing(key).geometry,model?{shadowMaterial:this.groupDrawing(key,'shadow').material,bands:this.reach.bands,shadowM:()=>Math.min(this.reach.shadowM*this.reachM/this.reachEdge[3],this.treeShadowCap?(this.sharedFrame?.getShadowCasterM?.()??Infinity):Infinity),make:['far','speck'].map(l=>(cap,fades)=>this.cellMesh(key,cap,fades,l)),release:m=>{if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}}:null);c.bySegment=this.segCull;this.cellCulls.set(key,c);this.culls.push(c);this.meshes.push(c.mesh);this.scene.add(c.mesh);if(c.shadow)this.scene.add(c.shadow);continue;}
      const r=c.regrown();if(!r)continue;
      for(const m of r.old){this.scene.remove(m);m.dispose?.();if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}
      this.meshes=this.meshes.filter(m=>!r.old.includes(m));this.meshes.push(c.mesh);for(const m of r.now)this.scene.add(m);
    }
    const n=this.cellSet.counts(s=>s.kind==='rose');
    this.debugTrees=n.trees;this.debugRoses=n.roses;this.debugRoseTriangles=n.roses*20;this.debugCellsPlaced=n.cells;this.debugTiles=this.tiles.size;this.debugDraws=this.cellCulls.size;
  }
  // New inputs for every instance (zoom detail, canopy switch, thinning): every cell again, from the cached sources. The
  // one whole rebuild left at street level; marked as one.
  resetCells(key) {
    hitchBegin();
    try {
      // The placed set stays drawn until the new one is placed (syncCells): no empty frame.
      this.handOff();
      this.cellQueue=[];this.cellJob=null;this.cellRelift=-1;this.cellDetail=this.camera.zoom()>=DETAIL_ZOOM;
      this.cellSet=new TreeCellSet(this.fadeOn);this.cellKey=key;this.cellSig=null;this.debugCells.resets++;
      // The trees a reset puts back stand where they stood: no dissolve for them (only later arrivals fade in).
      this.cellResetAt=performance.now();
      for(const [k,trees] of this.tiles)this.queueCellSource(trees,'tile',k);
      if(this.allotmentCanopyEnabled)this.queueCellSource(allotmentCanopyTrees,'canopy');
      if(this.camera.zoom()>=ROSE_MIN_ZOOM)this.queueCellSource(this.roseRecords(),'rose');
    } finally {hitchEnd('tree-rebuild',0,'cells-reset');}
  }
  // The cells' inputs: buildKey without the crown detail step (that changes the geometry, not one instance: redetailCells).
  cellBuildKey() {const z=this.camera.zoom();return `${z>=ROSE_MIN_ZOOM}|${this.allotmentCanopyEnabled}${this.thin?`|thin${this.thin.beyondM}/${this.thin.keep}`:''}`;}
  // The zoom crossed the crown detail step: each batch's meshes again with the other crown geometry, same instances.
  // (A reset here re-placed every cell; the chase camera's speed pull-back crosses z18 often.)
  redetailCells() {
    this.cellDetail=this.camera.zoom()>=DETAIL_ZOOM;this.debugCells.redetails++;
    // Lane hitch-street-trees: only the crown batches change geometry, swapped on their meshes in place (BatchCull
    // swapGeometry): no mesh at capacity re-made, no instance buffer re-uploaded (ride 5: 229 and 153 ms hooks, 11.7 MB
    // uploaded). `?treesRedetailSwap=0`: every batch's meshes re-made, as before.
    if(this.redetailSwap){
      for(const [key,c] of this.cellCulls){
        if(c.far)continue;const d=this.groupDrawing(key);if(c.mesh.userData.geometryKey===d.geometryKey)continue;
        const fade=c.mesh.geometry.attributes.treeFade;
        const old=c.swapGeometry(fade?fadeGeometry(THREE,d.geometry,fade):d.geometry,d.geometry);
        c.mesh.userData.geometryKey=d.geometryKey;
        if(old?.userData?.treeFadeShared)releaseFadeGeometry(old,true);
      }
      this.map.triggerRepaint();return;
    }
    for(const c of this.cellCulls.values()){
      const old=c.rebuildMeshes();
      for(const m of old){this.scene.remove(m);m.dispose?.();if(m.geometry?.userData?.treeFadeShared)releaseFadeGeometry(m.geometry);}
      this.meshes=this.meshes.filter(m=>!old.includes(m));this.meshes.push(c.mesh);this.scene.add(c.mesh);if(c.shadow)this.scene.add(c.shadow);
    }
    this.cellSig=null;this.map.triggerRepaint();
  }
  // Diagnostics (lane tree-reach): placed cells / trees / instances by distance from the eye (the batches' frame).
  debugReach(bands=[150,300,500,800]) {
    if(!this.cellSet)return null;
    const inv=new THREE.Matrix4().copy(this.clipFromLocal).invert(),v=new THREE.Vector4(0,0,1,0).applyMatrix4(inv);
    if(!v.w)return null;const ex=v.x/v.w,ey=v.y/v.w;
    return {bands,eyeZ:Math.round(v.z/v.w),...this.cellSet.reach(ex,ey,bands)};
  }
  // Placed on ground that has not loaded, a tree takes its neighbour's height and is read again (rendererShared/treeGround.ts).
  cellGround() {let c=null;try{c=this.camera.center();}catch(_){/* no view yet */}return this.groundBase?this.cellGrounds.reader(this.groundBase,c):null;}
  watchCellGround() {
    const ms=this.cellGrounds.retryIn(performance.now());if(ms===null)return;
    this.cellGroundTimer=setTimeout(()=>{this.cellGrounds.fired();if(this.cellsActive&&this.cellSet){this.cellRelift=0;this.scheduleCellIdle();}},ms);
  }
  // Place the cells the view now needs, evict those it left. With `planes` (the frame's frustum, from beforeRender): every
  // frame, skipped when the clip matrix and the sources are unchanged. Without (moveend, an input change): the inputs are
  // checked (a reset) and a frame is asked for, which places.
  syncCells(planes=null) {
    if(!this.cellsActive)return;
    const key=this.cellBuildKey();if(key!==this.cellKey)this.resetCells(key);
    else if((this.camera.zoom()>=DETAIL_ZOOM)!==this.cellDetail){hitchBegin();try{this.redetailCells();}finally{hitchEnd('tree-rebuild',0,'cells-redetail');}}
    if(!planes){this.map.triggerRepaint();return;}
    const e=this.clipFromLocal.elements,last=this.cellClip??=new Float64Array(16);
    let same=this.cellSig===this.cellSourcesVersion&&!this.cellSet.leaving;
    for(let i=0;i<16;i++){if(last[i]!==e[i])same=false;last[i]=e[i];}
    if(same)return;
    this.cellSig=this.cellSourcesVersion;
    hitchBegin();
    try {
      if(!this.cellNeed){const area=this.reachBox(crownBounds(this.camera),this.camera.center());this.cellNeed=growBox(area,PLACE_PAD_M);this.cellKeepBox=growBox(area,DROP_PAD_M);}
      // No dissolve while a handed-off set is drawn: the placed trees replace it where they stood.
      const now=performance.now(),fade=this.fadeOn&&!this.handoff&&!(now-(this.cellResetAt??-1e9)<50)?fadeClock(now):null;
      if(this.cellSet.leaving)this.cellSet.sweepLeaving(now);
      // Placing runs every changed frame; the eviction pass (every placed cell) every eighth.
      const evict=(this.cellFrames=(this.cellFrames??0)+1)%8===0;
      // At most PLACE_TREES_PER_SYNC trees a frame, nearest first (from the air a climb or a turn brings whole tiles into
      // view); the rest on the next frames. Replacing a handed-off set too (lane hitch-street-trees: the handed-off set stays
      // drawn until every cell is placed; ride 5's first landing placed all at once, 73 + 63 ms; `?treesHandoffCap=0`: all at once).
      const s0=performance.now();
      // Lane tree-reach, opt-in (`?treesReach=1`; default off: every tree to the horizon): far cells thinned by the eye's distance (treeCells.ts REACH_BANDS).
      let reach=null;
      if(this.reachOn){const v=this.reachEye.set(0,0,1,0).applyMatrix4(this.reachInv.copy(this.clipFromLocal).invert());if(v.w)reach={ex:v.x/v.w,ey:v.y/v.w,ez:v.z/v.w};}
      const eye=this.style?this.lodEyeAt():null;
      // Lane load-stretch (`?loadSlice` trees, engine/loadSlice.ts): placing also stops after TREE_PLACE_MS (the first cell always goes).
      const capped=!(this.handoff&&!this.handoffCap);
      const res=this.cellSet.sync(this.cellNeed,this.cellKeepBox,this.cellGround(),this.thinKeep(),fade,now,TREE_FADE_MS,{planes,margins:[FRUSTUM_PLACE_M,FRUSTUM_DROP_M]},evict,capped?PLACE_TREES_PER_SYNC:Infinity,reach,capped&&this.placeSliceOn?s0+TREE_PLACE_MS:null,undefined,this.style&&eye?{x:eye.x,y:eye.y,m:this.reachM}:null);
      hookMark(evict?'cells-sync-evict':res.placed?'cells-sync-place':'cells-sync',s0,performance.now());
      this.debugCells.syncs++;this.debugCells.rebanded=this.cellSet.stats.rebanded;this.debugCells.placed+=res.placed;this.debugCells.evicted+=res.evicted;
      if(res.placed)this.watchCellGround();
      if(res.more){this.cellSig=null;this.debugCells.capped++;this.map.triggerRepaint();}
      if(res.placed||res.evicted){const m0=performance.now();this.syncCellMeshes();hookMark('cells-meshes',m0,performance.now());if(this.fadeOn){this.fadeUntil=Math.max(this.fadeUntil,now+TREE_FADE_MS+50);this.scheduleCellIdle();}this.map.triggerRepaint();}
      // The handed-off set goes once the cells hold the trees (every queued compile done, or 300 ms of compiles with some placed).
      const h=this.handoff;
      if(h&&!res.more&&(!this.cellJob&&!this.cellQueue.length||(this.cellSet.instances>0&&now-h.at>300)))this.releaseHandoff();
    } finally {hitchEnd('tree-rebuild',0,'cells');}
  }
  scheduleCellIdle() {
    if(this.cellIdleHandle)return;
    const run=deadline=>{this.cellIdleHandle=0;this.cellIdle(deadline);};
    this.cellIdleHandle=typeof requestIdleCallback==='function'?requestIdleCallback(run,{timeout:250}):setTimeout(()=>run(null),16);
  }
  // Trees the view wants are still loading, compiling or being placed (tests wait for this before a picture).
  busy() {return !!(this.enabled&&this.ready&&!this.suspended&&(this.pending.size||this.queue?.length||this.cellJob||this.cellQueue.length||this.handoff||this.rebuilds.pending||(this.cellsActive&&(this.cellSig!==this.cellSourcesVersion||this.cellRelift>=0||this.cellGrounds.waiting))));}
  // One idle slice of cell work, about a millisecond: dropped tiles evicted, then the nearest queued compile stepped,
  // then the ground re-lift, then dissolved cells swept. Reschedules itself while work remains.
  cellIdle(deadline) {
    if(!this.tilesOn||!this.enabled||!this.ready)return;
    const set=this.cellsActive?this.cellSet:null;
    // About a millisecond; three while nothing is placed yet (a first landing: no drawn trees to protect); more on a
    // machine with no idle time at all, or the street stays bare for minutes (treeIdleBudgetMs).
    const t0=performance.now(),coarseTouch=typeof window!=='undefined'&&!!window.matchMedia?.('(pointer: coarse)')?.matches;
    const rawBudget=treeIdleBudgetMs(deadline,!!set&&set.instances>0,t0-(this.cellIdleAt??t0));
    const budget=coarseTouch&&!!set&&set.instances>0?Math.min(rawBudget,2.5):rawBudget,left=()=>performance.now()-t0<budget;
    const compileBatch=coarseTouch?4:8;
    this.cellIdleAt=t0;
    this.debugCells.idleSlices++;
    hitchBegin();let changed=false;
    try {
      while(this.cellEvict.length&&left()){const trees=this.cellEvict.shift(),s=this.cellCache.get(trees)?.get(this.cellVariant());if(s&&set?.sources.has(s.id)){set.removeSource(s.id);this.cellSourcesVersion++;changed=true;}this.cellQueue=this.cellQueue.filter(q=>q.trees!==trees);if(this.cellJob?.trees===trees)this.cellJob=null;}
      while(left()&&(this.cellJob||this.cellQueue.length)){
        if(!this.cellJob){
          // The nearest tile first (the canopy and the roses, always wanted, go first too).
          const c=this.camera.center(),d=q=>{if(!q.key)return -1;const [,x,y]=q.key.split('/').map(Number);const cx=(c.lng+180)/360*32768,cy=(1-Math.asinh(Math.tan(c.lat*Math.PI/180))/Math.PI)/2*32768;return (x+.5-cx)**2+(y+.5-cy)**2;};
          this.cellQueue.sort((a,b)=>d(a)-d(b));
          const q=this.cellQueue.shift();if(q.variant!==this.cellVariant())continue;
          const isRose=q.kind==='rose';
          this.cellJob={...q,it:compileCellSource(++this.cellIds,q.trees,isRose?this.roseEmit:this.cellEmit,k=>this.baseSphere(k),isRose?0:-.05,compileBatch)};
        }
        const r=this.cellJob.it.next();this.debugCells.compileSlices++;
        if(r.done){
          const job=this.cellJob;this.cellJob=null;r.value.kind=job.kind;this.debugCells.compiles++;
          let byVariant=this.cellCache.get(job.trees);if(!byVariant)this.cellCache.set(job.trees,byVariant=new Map());byVariant.set(job.variant,r.value);
          if(set&&(job.kind!=='tile'||[...this.tiles.values()].includes(job.trees))){set.addSource(r.value);this.cellSourcesVersion++;changed=true;}
        }
      }
      if(set&&this.cellRelift>=0&&left()){
        const gb=this.cellGround();if(this.cellRelift===0)this.cellGrounds.begin();
        while(this.cellRelift>=0&&left()){const r=set.relift(gb,this.cellRelift,4);this.cellRelift=r.next;if(r.changed){this.debugCells.relifted+=r.changed;changed=true;}}
        if(this.cellRelift<0)this.watchCellGround();
      }
      if(set?.leaving&&set.sweepLeaving(performance.now()))changed=true;
      if(changed&&set)this.syncCellMeshes();
    } finally {hitchEnd('tree-rebuild',0,'cells-idle');}
    // New sources place their cells now, not at the next moveend (a stationary rider has none).
    if(changed&&set){this.cellSig=null;this.map.triggerRepaint();}
    if(this.cellEvict.length||this.cellJob||this.cellQueue.length||(set&&(this.cellRelift>=0||set.leaving)))this.scheduleCellIdle();
  }
  // One instanced draw for group `key` of `count` instances; `fill(mesh)` writes its matrices and colours.
  // Group `key`'s shared geometry and material (created once), and the geometry's key.
  // The eye in the batches' frame, from this frame's clip matrix.
  lodEyeAt() {const v=this.reachEye.set(0,0,1,0).applyMatrix4(this.reachInv.copy(this.clipFromLocal).invert());return v.w?this.lodEye.set(v.x/v.w,v.y/v.w,v.z/v.w):null;}
  leafTexture() {
    if(this.leafMap)return this.leafMap;
    const levels=leafAtlas(),t=new THREE.DataTexture(levels[0].data,levels[0].width,levels[0].height,THREE.RGBAFormat);
    t.mipmaps=levels;t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
    return this.leafMap=t;
  }
  // Null for the rarer kinds, the farthest trees and the shadows: our own model.
  grownMesh(key,lod) {return this.leafPicture?grownTree(key,lod):null;}
  // Far off the picture's small copies average the leaves away: a lower bar keeps the crown full.
  grownMaterial(lod) {
    this.grownMap??=Object.assign(new THREE.Texture(this.leafPicture),{flipY:false,anisotropy:4,needsUpdate:true});
    return new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.93,vertexColors:true,side:THREE.DoubleSide,map:this.grownMap,alphaTest:lod==='near'?.35:.2});
  }
  releaseGeometryArrays(g) {
    if(!this.releaseShapes||g.userData?.treeReleaseMarked)return g;
    g.userData.treeReleaseMarked=true;
    if(!g.boundingSphere)g.computeBoundingSphere();
    const self=this;
    for(const attr of [...Object.values(g.attributes||{}),...(g.index?[g.index]:[])]){
      if(!attr||attr.isInterleavedBufferAttribute)continue;
      attr.onUpload(function(){if(!this.array?.length)return;this.array=new this.array.constructor(0);self.shapesReleased=true;});
    }
    return g;
  }
  modelGeometry(key,lod) {
    const id=`${key}/${lod}`;let g=this.geometries.get(id);if(g)return g;
    const gs=this.leafPicture?grownShapeId(key,lod):null;
    const canon=gs?`grown:${gs.shape}/${gs.lod}`:id;
    g=this.geometries.get(canon);
    if(!g){const d=this.grownMesh(key,lod)??modelMesh(key,this.style??'clean',lod);g=new THREE.BufferGeometry();
      if(lod==='near'){
        const f=crownFoot(key.split('-')[1],{positions:d.positions,bark:d.bark});
        (this.crownFeet??=new Map()).set(gs?`grown:${gs.shape}`:key,f);
      }
      for(const [name,a] of [['position',d.positions],['normal',d.normals],['color',d.colours]])g.setAttribute(name,new THREE.BufferAttribute(a,3));
      g.setAttribute('bark',new THREE.BufferAttribute(d.bark,1));
      if(d.uvs)g.setAttribute('uv',new THREE.BufferAttribute(d.uvs,2));
      g.computeBoundingSphere();
      if(gs&&this.releaseShapes)dropGrownShape(gs.shape,gs.lod);
      this.releaseGeometryArrays(g);
      this.geometries.set(canon,g);}
    this.geometries.set(id,g);
    return g;
  }
  // All of a tree's models rise alike, by where the leaves of the nearest one begin.
  crownFootOf(key) {
    const gs=this.leafPicture?grownShapeId(key,'near'):null,fk=gs?`grown:${gs.shape}`:key;
    const map=(this.crownFeet??=new Map());
    if(map.has(fk))return map.get(fk);
    const g=this.modelGeometry(key,'near');
    if(map.has(fk))return map.get(fk);
    const f=crownFoot(key.split('-')[1],{positions:g.getAttribute('position').array,bark:g.getAttribute('bark').array});
    map.set(fk,f);return f;
  }
  groupDrawing(key,lod='far') {
    if(/^tree-/.test(key)){
      // One material a model: each knows between which distances it is drawn.
      const grown=!!(this.leafPicture&&grownShapeId(key,lod)),leaves=this.style==='lush'&&lod!=='shadow',foot=this.crownFootOf(key),name=`${grown?'grown':'tree'}-${lod}-${foot}`,band=this.reach.bands[['near','far','speck'].indexOf(lod)];
      if(!this.materials.has(name)){
        const mat=grown?this.grownMaterial(lod):new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.93,vertexColors:true,...(leaves?{map:this.leafTexture(),alphaTest:LEAF_ALPHA_TEST}:{})});
        barkColours(mat,grown,foot);if(band&&this.tilesOn)patchTreeBandMaterial(mat,{value:band});
        const faded=this.fadeOn?patchTreeFadeMaterial(mat,this.fadeNow,TREE_FADE_MS):mat;
        // The shadow's own material keeps its plain cut: three would cast a softened leaf with a bar of 0.5, thinner than the tree.
        this.materials.set(name,lod==='shadow'?faded:softLeafEdges(faded));
      }
      return {wood:false,geometryKey:`${key}/${lod}`,geometry:this.modelGeometry(key,lod),material:this.materials.get(name)};
    }
    const wood=key==='wood',cone=key.startsWith('cone-'),rose=key.startsWith('rose-');
    const geometryKey=wood?'wood':cone?'cone':rose?key:this.camera.zoom()>=18?'faceted-detail':'faceted';
    if(!this.geometries.has(geometryKey))this.geometries.set(geometryKey,this.releaseGeometryArrays(
      wood?trunkGeometry(THREE)
        :cone?new THREE.ConeGeometry(1,2,8).rotateX(Math.PI/2)
        :rose?roseBushGeometry()
        :realLookOn('trees')?sphereNormals(new THREE.IcosahedronGeometry(1,this.camera.zoom()>=18?1:0)):new THREE.IcosahedronGeometry(1,this.camera.zoom()>=18?1:0)));
    const materialKey=wood?'wood':rose?'rose':'foliage';
    if(!this.materials.has(materialKey)){const mat=rose?roseBushMaterial():new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.93,flatShading:!(materialKey==='foliage'&&realLookOn('trees'))});this.materials.set(materialKey,this.fadeOn?patchTreeFadeMaterial(mat,this.fadeNow,TREE_FADE_MS):mat);}
    return {wood,geometryKey,geometry:this.geometries.get(geometryKey),material:this.materials.get(materialKey)};
  }
  addMesh(key,count,fill) {
    const {wood,geometryKey,geometry,material}=this.groupDrawing(key);
    const m=new THREE.InstancedMesh(geometry,material,count);
    m.userData.wood=wood;m.userData.groupKey=key;m.userData.geometryKey=geometryKey;
    fill(m);
    if(this.fadePrev)this.fadeMesh(m,key);
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.frustumCulled=false;
    if(this.sharedFrame){m.castShadow=true;m.receiveShadow=true;}
    this.scene.add(m);this.meshes.push(m);
    if(this.cullOn){const c=new InstanceCull(THREE,m,{castShadow:m.castShadow});if(c.shadow)this.scene.add(c.shadow);this.culls.push(c);}
  }
}
