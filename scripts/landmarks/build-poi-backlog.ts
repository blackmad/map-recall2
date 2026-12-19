/** The live POI Destinations gate, with existing model/kit coverage and requested additions. */
import fs from 'node:fs';
import {CANAL_CITIES} from '../../src/canalRecall/game/cities';
import {isTeachableRouteDestination} from '../../src/canalRecall/game/routeSelection';
import {normaliseAnswer} from '../../src/canalRecall/answerPath';
import {SIGNATURE_MODELS} from '../../src/canalRecall/landmarks/signatureModels';
import {MANUAL_LANDMARKS} from '../../src/canalRecall/landmarks/manualModels';
import {KITS} from '../../src/canalRecall/landmarkKits';
import {mergeManualPoiFeatures} from '../../src/canalRecall/game/manualPoiCatalog';
import {PLACED_MODELS} from '../../src/canalRecall/landmarks/placedModels';
import {ORDINARY_BUILDINGS} from '../../src/canalRecall/landmarks/ordinaryModels';

const city=CANAL_CITIES.amsterdam;
const extract=mergeManualPoiFeatures(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/landmarks.json','utf8')));
const km=(a:{lat:number;lng:number},b:{lat:number;lng:number})=>Math.hypot((a.lat-b.lat)*111.32,(a.lng-b.lng)*111.32*Math.cos(a.lat*Math.PI/180));
const seen=new Set(city.curatedPois.map(p=>normaliseAnswer(p.name)));
const extras=extract.flatMap((f:any)=>{
  if(!f.center||!f.name||!isTeachableRouteDestination(f))return[];
  const key=normaliseAnswer(f.name),p={id:`lm-${f.id}`,name:f.name,lat:f.center[0],lng:f.center[1],prominence:f.prominenceScore||0,type:f.type||'landmark'};
  if(seen.has(key)||(!f.manualPoi&&km(p,city.center)>4))return[];
  seen.add(key);return[p];
}).sort((a:any,b:any)=>b.prominence-a.prominence);
const requests=["Silodam", "Embassy of the Free Mind", "OLVG West", "OLVG Oost", "A’DAM Tower", "Pontsteiger", "REM-eiland", "Paradiso", "Melkweg", "Amsterdam Centraal station complex", "RAI Amsterdam", "Amstel Hotel", "Rembrandt Tower", "Breitner Tower", "Mondriaan Tower", "De Piramides", "Valley", "Viñoly", "The Rock", "Symphony", "World Trade Center Amsterdam", "Westergasfabriek", "Zuiveringshal", "Machinegebouw", "Transformatorhuis", "Westergastheater", "Blauwe Theehuis", "Groot Melkhuis", "VondelCS", "Vondeltuin", "Kinderkookkafé", "Beest Boulders", "Monk Amsterdam", "Het Lab", "Beta Boulders", "Klimmuur Centraal", "Mountain Network Amsterdam", "Klimhal Amsterdam", "Beest Boulders Het Lab", "Amsterdam Sloterdijk station", "HNK Amsterdam Sloterdijk", "Amsta De Poort", "Podium Mozaïek", "Dorus Theus Brug", "MidWest", "Sea Palace", "Odessa", "Club Panama", "RAUM", "Lofi", "Tilla Tec", "The Eagle", "Parallel", "Toekomstmuziek", "Garage Noord", "RADION", "The Web", "Club Church", "De Trut", "Zevenlandenhuizen"];
// VondelCS was the AVROTROS-era name of the current IDFA pavilion, not
// another destination. Cached alias proof: docs/references/vondelcs/alias-coverage.json;
// https://www.grachtenfestival.nl/locatie/vondelparkpaviljoen (2014–2021).
// Sports aliases use the existing researched model names and operator identities;
// proof: docs/references/requested-model-aliases-20261007.json.
const requestedModelAliases:Record<string,string>={'vondelcs':'idfa-pavilion','mountain network amsterdam':'mountain-network','het lab':'beest-het-lab'};
const aliases:Record<string,string>={'central':'centraal-station','nemo':'nemo','palace':'palace-on-the-dam','rijksmuseum':'rijksmuseum','mint':'munttoren-amsterdam','westerkerk':'westerkerk'};
const equivalents:Record<string,string>={
  'national maritime museum':'scheepvaartmuseum','the national maritime museum':'scheepvaartmuseum','het scheepvaartmuseum':'scheepvaartmuseum',
  'the shipping house':'scheepvaarthuis','shipping house':'scheepvaarthuis',
  'co kathedrale basiliek van sint nicolaas':'sint nicolaas','sint franciscus xaveriuskerk':'krijtberg',
  'central station':'centraal','amsterdam centraal':'centraal','mint tower':'munttoren',
  'royal palace':'royal palace','palace on the dam':'royal palace','h art museum':'h art museum',
  'westergastheater':'theater de krakeling','zuiveringshal':'fabrique des lumieres',
};
const canon=(n:string)=>{
  const normalized=normaliseAnswer(n),alias=equivalents[normalized]||normalized;
  return alias.replace(/\b(amsterdam|museum|theater|theatre|cinema|koninklijk|national|royal|science)\b/g,'').replace(/\s+/g,' ').trim();
};
const kits=KITS.map(k=>({name:k.name,key:canon(k.name)}));
function coverage(p:any){
  const featureId=p.id.replace(/^lm-/,'');
  // Missing POI identities must not match an ordinary model's empty landmarkId.
  const aliasId=aliases[p.id];
  const model=SIGNATURE_MODELS.find(m=>(aliasId&&m.id===aliasId)||(featureId&&(m.landmarkId===featureId||m.relatedLandmarkIds?.includes(featureId)))||(!!canon(p.name)&&canon(m.name)===canon(p.name)));
  if(model)return {status:MANUAL_LANDMARKS.some(m=>m.id===model.id)?'manual-model':'catalogue-model',modelId:model.id};
  const kit=kits.find(k=>k.key&&k.key===canon(p.name));
  if(kit)return{status:'procedural-kit',kitName:kit.name};
  const source=extract.find((f:any)=>f.id===featureId||normaliseAnswer(f.name)===normaliseAnswer(p.name));
  const building=/museum|kerk|church|theat|bioscoop|cinema|synag|station|bibliotheek|library|gebouw|hotel|paleis|palace|school|toren|tower|winkel|store|embassy|silodam|huis|house/.test(normaliseAnswer(p.name));
  return{status:!building&&source?.type==='park'?'landscape':'pending'};
}
const destinations=[...city.curatedPois,...extras].map((p,i)=>({...p,queueRank:i+1,origin:'POI Destinations',...coverage(p)}));
for(const name of requests){
  const aliasModelId=requestedModelAliases[normaliseAnswer(name)];
  if(aliasModelId){
    const match=destinations.find(p=>(p as any).modelId===aliasModelId);
    if(!match)throw new Error(`Requested alias ${name} has no canonical destination ${aliasModelId}`);
    Object.assign(match,{requested:true,requestedAliases:[...((match as any).requestedAliases||[]),name]});
    continue;
  }
  const match=destinations.find(p=>canon(p.name)===canon(name));
  if(match){(match as any).requested=true;continue;}
  const spec=MANUAL_LANDMARKS.find(s=>canon(s.name)===canon(name)||s.id===normaliseAnswer(name).replaceAll(' ','-'));
  destinations.push({id:spec?.id||`requested-${normaliseAnswer(name).replaceAll(' ','-')}`,name,
    lat:spec?.surveyed?.anchor[1]||spec?.footprint?.centre[1]||null,lng:spec?.surveyed?.anchor[0]||spec?.footprint?.centre[0]||null,
    queueRank:destinations.length+1,origin:'User requested',...coverage({id:spec?.landmarkId||'',name}),requested:true} as any);
}
// Keep every completed original asset reviewable even when the teaching gate
// excludes its POI. Its origin distinguishes it from selectable game destinations.
for (const spec of MANUAL_LANDMARKS) {
  if (destinations.some(p => (p as any).modelId === spec.id)) continue;
  destinations.push({id:spec.id,name:spec.name,
    lat:spec.surveyed?.anchor[1]??spec.footprint?.centre[1]??null,
    lng:spec.surveyed?.anchor[0]??spec.footprint?.centre[0]??null,
    queueRank:destinations.length+1,origin:'Landmark catalogue',
    status:'manual-model',modelId:spec.id} as any);
}
// Police bureaus (OSM amenity=police matched to BAG pands by scripts/landmarks/police-stations-match.ts)
// become `kind: large` recipe candidates; publicBuilding lets landmark-queue.html filter them.
if(fs.existsSync('scripts/landmarks/police-stations.json')){
  const police=JSON.parse(fs.readFileSync('scripts/landmarks/police-stations.json','utf8')).stations as any[];
  for(const st of police){
    const key=normaliseAnswer(st.name),have=destinations.find(p=>normaliseAnswer(p.name)===key);
    if(have){Object.assign(have,{publicBuilding:'police',pandIds:st.pandIds});continue;}
    destinations.push({id:`police-${key.replaceAll(' ','-')}`,name:st.name,lat:st.osmLatLng[0],lng:st.osmLatLng[1],queueRank:destinations.length+1,
      origin:'Police bureaus',status:'pending',publicBuilding:'police',pandIds:st.pandIds,osm:st.osm,address:st.address,
      taskNote:'Large-tier recipe candidate (houses/<id>/intent.json, kind: large); see scripts/landmarks/police-stations.json.'} as any);
  }
}
// OBA libraries, civic offices, hospitals and schools (scripts/landmarks/{libraries,civic-offices,hospitals,schools}-match.ts): same tagging as the police bureaus.
for(const [file,key,tag,origin,note] of [
  ['libraries.json','libraries','library','OBA libraries','Large-tier recipe candidate; see scripts/landmarks/libraries.json.'],
  ['civic-offices.json','offices','civic','Civic offices','Large-tier recipe candidate; see scripts/landmarks/civic-offices.json.'],
  ['hospitals.json','hospitals','hospital','Hospitals','Large-tier recipe candidate (campus: entrance building and street wing); see scripts/landmarks/hospitals.json.'],
  ['schools.json','schools','school','Schools','Large-tier recipe candidate; see scripts/landmarks/schools.json.'],
] as const){
  const path=`scripts/landmarks/${file}`;
  if(!fs.existsSync(path))continue;
  for(const st of JSON.parse(fs.readFileSync(path,'utf8'))[key] as any[]){
    const nk=normaliseAnswer(st.name),have=destinations.find(p=>normaliseAnswer(p.name)===nk);
    if(have){Object.assign(have,{publicBuilding:tag,pandIds:st.pandIds});continue;}
    destinations.push({id:`${tag}-${nk.replaceAll(' ','-')}`,name:st.name,lat:st.osmLatLng[0],lng:st.osmLatLng[1],queueRank:destinations.length+1,
      origin,status:'pending',publicBuilding:tag,pandIds:st.pandIds,osm:st.osm,address:st.address,taskNote:note} as any);
  }
}
// Named buildings with a Dutch Wikipedia article that no other list held: mid-sized churches, guild houses, hofjes
// and gatehouses fall under the 4 km teaching gate and the large-building rule (scripts/landmarks/wikipedia-buildings.json,
// 2026-12-19). Already ordered by zone, then ride visibility; `identity: check-pand` must re-pick the pand first.
if(fs.existsSync('scripts/landmarks/wikipedia-buildings.json')){
  for(const b of JSON.parse(fs.readFileSync('scripts/landmarks/wikipedia-buildings.json','utf8')).buildings as any[]){
    const nk=normaliseAnswer(b.name);
    if(destinations.some(p=>normaliseAnswer(p.name)===nk||((p as any).pandIds??[]).some((id:string)=>b.pandIds.includes(String(id).slice(-16)))))continue;
    destinations.push({id:`wiki-${nk.replaceAll(' ','-')}`,name:b.name,lat:b.latLng[0],lng:b.latLng[1],queueRank:destinations.length+1,
      origin:'Wikipedia buildings',status:'pending',pandIds:b.pandIds,wikidata:b.wikidata,nlwiki:b.nlwiki,zone:b.zone,
      rideVisibility:b.rideVisibility,identity:b.identity,
      taskNote:b.identity==='check-pand'?`Confirm the pand first: ${b.note}`:`Identity confirmed against nl.wikipedia "${b.nlwiki}" and the BAG pand under its Wikidata point.`} as any);
  }
}
// A destination can describe a whole district, a complex or a small memorial.
// Keep its teaching identity while making the asset task explicit for reviewers.
const treatments:Record<string,{kind:string;note:string}>={
  'podium mozaiek':{kind:'building',note:'Model the former Pniëlkerk theatre building, preserving its venue identity and adjoining open spaces.'},
  'dorus theus brug':{kind:'landscape',note:'User-confirmed Erasmusgracht water parklet (Helofytenfilter Erasmusgracht): retain filter beds, wooden walks and open water. Use the sourced southern public access for the route pin; do not replace it with a road bridge.'},
  'red light district':{kind:'area',note:'Treat the streets and canals as an area; individual buildings have their own queue entries.'},
  'canal ring area of amsterdam':{kind:'area',note:'Treat the canal ensemble; there is no single building to replace.'},
  'amsterdam':{kind:'area',note:'City-wide identity; choose a specific mapped place before authoring geometry.'},
  'chinatown':{kind:'area',note:'Street ensemble; He Hua Temple is already modeled separately.'},
  'artis':{kind:'complex',note:'Preserve the zoo grounds, paths and mapped trees; model entrance and museum buildings individually.'},
  'begijnhof':{kind:'complex',note:'Preserve the open court; English Reformed Church is already modeled separately.'},
  'westergasfabriek':{kind:'complex',note:'Preserve the industrial campus; Gashouder is already modeled separately.'},
  'university of amsterdam':{kind:'complex',note:'Identify the represented campus or historic building before replacing its geometry.'},
  'universiteit van amsterdam':{kind:'complex',note:'Identify the represented campus or historic building before replacing its geometry.'},
  'homomonument':{kind:'memorial',note:'Model the three mapped pink granite triangles and waterside steps.'},
  'de schreeuw':{kind:'memorial',note:'Author the sculpture at its mapped position; retain the surrounding park.'},
  'de dokwerker':{kind:'memorial',note:'Author the statue and plinth at the mapped position.'},
  'auschwitz memorial':{kind:'memorial',note:'Preserve the ground-level memorial and surrounding park.'},
  'monument indie nederland':{kind:'memorial',note:'Model the mapped monument and landscaped setting.'},
  'equestrian statue of queen wilhelmina':{kind:'memorial',note:'Author the horse, rider and pedestal at the mapped position.'},
  'plaquette 7 mei 1945':{kind:'memorial',note:'Use a small mapped wall plaque rather than replacing the host building.'},
};
// Reviewed triage of the pending queue (duplicates of installed models, organisations
// without a building of their own, sculptures, areas). Requested venues stay open.
const triage=JSON.parse(fs.readFileSync('scripts/landmarks/backlog-triage.json','utf8')).treatments as Record<string,{kind:string;note:string}>;
for(const [name,task] of Object.entries(triage))treatments[normaliseAnswer(name)]??=task;
// Statues and sculptural monuments are not boxes: they go to their own queue
// for multi-image Gaussian splats / baked impostors (user, 2026-10-09), not to
// the building builders. Flat plaques and stones stay `memorial`. Membership
// is a reviewed name list; a lane may move an entry after looking at photos.
const SCULPTURES=['de schreeuw','de dokwerker','equestrian statue of queen wilhelmina','monument indie nederland','anne frank','living by numbers',
  'amsterdam memorial to the canadian liberators','de knoop','martin luther king','vondelmonument','rembrandtmonument','mama baranka moeder rots',
  'ravensbruck memorial','samen spelen samen leven','thorbecke statue','kunstenaarsverzet','mahatma gandhi','sarphatimonument',
  'monument voor gefusilleerde verzetstrijders','jewish ww2 resistance memorial','van buurenmonument','zigeunermonument hel en vuur',
  'annick van hardeveld','p w janssen','monument walraven van hall','tranen','waterdraagster','de hongerwinter','albert','levensboom',
  'nationaal monument slavernijverleden','koningin emma','simon carmiggelt','fusillade','multatuli','westerman monument','spanjemonument',
  '1936 1939 no pasaran'];
const sculptureNote='Sculpture: capture a multi-image Gaussian splat (Commons photos + panorama crops); render the splat near and a baked multi-view impostor far. Do not hand-build boxes.';
for(const name of SCULPTURES)if(!treatments[name])treatments[name]={kind:'sculpture',note:sculptureNote};
else treatments[name]={...treatments[name],kind:'sculpture'};
for(const p of destinations){const task=treatments[normaliseAnswer(p.name)];
  if(task)Object.assign(p,{treatment:task.kind,taskNote:task.note});
  else Object.assign(p,{treatment:p.status==='landscape'?'landscape':p.status==='pending'&&!['museum','cinema','library','music venue'].includes((p as any).type)?'review':'building'});
}
// Installed assets remain in the inventory when new source evidence invalidates
// their physical coverage. Show that failure beside the asset rather than
// treating its presence as architectural acceptance.
const workQueue=JSON.parse(fs.readFileSync('public/canal-drive/poi-work-queue.json','utf8'));
for(const task of workQueue.tasks??[]){
  if(task.status!=='source-scope-failure-rebuilding'||!task.modelId)continue;
  for(const destination of destinations){
    if((destination as any).modelId!==task.modelId)continue;
    Object.assign(destination,{acceptance:'withdrawn-physical-scope',
      workTaskId:task.id,taskNote:task.validation,scopeEvidence:task.researchEvidence});
  }
}
// Final status pass (2026-12-06). A queue name whose building a model already
// draws under another name (reviewed alias, or a shared BAG pand) counts as
// built; a model held from the game counts as built-but-held. Unbuilt small
// monuments (sculpture, memorial) leave the queue: the user ruled them too hard
// to do well. Areas, organisations without a building and duplicates stop
// showing as work.
const modelAliases=JSON.parse(fs.readFileSync('scripts/landmarks/backlog-model-aliases.json','utf8')).aliases as Record<string,string>;
const catalogue=JSON.parse(fs.readFileSync('src/canalRecall/landmarks/manualCatalogue.json','utf8'));
const heldIds=new Set<string>((Array.isArray(catalogue)?catalogue:Object.values(catalogue).find(Array.isArray) as any[]).filter((m:any)=>m.status==='held').map((m:any)=>m.id));
const placedIds=new Set<string>(PLACED_MODELS.map(m=>m.id));
const recipeIds=new Set<string>(ORDINARY_BUILDINGS.map(m=>m.id));
const pandModel=new Map<string,string>();
for(const m of PLACED_MODELS)for(const id of m.suppressOsmIds??[]){const pand=/Pand\.(\d{16})$/.exec(id)?.[1];if(pand&&!pandModel.has(pand))pandModel.set(pand,m.id);}
const aliasByName=new Map(Object.entries(modelAliases).map(([name,id])=>{
  if(!placedIds.has(id)&&!heldIds.has(id))throw new Error(`backlog-model-aliases: ${name} -> ${id} is not a model`);
  return [normaliseAnswer(name),id] as const;
}));
const dropped:string[]=[];
for(let i=destinations.length-1;i>=0;i--){
  const p=destinations[i] as any;
  if(p.status!=='pending')continue;
  const modelId=aliasByName.get(normaliseAnswer(p.name))??(p.pandIds??[]).map((id:string)=>pandModel.get(String(id).slice(-16))).find(Boolean);
  if(modelId){Object.assign(p,{status:heldIds.has(modelId)&&!placedIds.has(modelId)?'held-model':recipeIds.has(modelId)?'recipe-model':'manual-model',modelId});continue;}
  if(p.treatment==='sculpture'||p.treatment==='memorial'){dropped.push(p.name);destinations.splice(i,1);continue;}
  if(['skip','area','duplicate'].includes(p.treatment))p.status='no-building';
}
destinations.forEach((p,i)=>{p.queueRank=i+1;});
const counts=destinations.reduce((a:any,p)=>{a[p.status]=(a[p.status]||0)+1;return a;},{});
fs.writeFileSync('public/canal-drive/landmark-backlog.json',JSON.stringify({version:1,cityId:'amsterdam',
  generatedBy:'scripts/landmarks/build-poi-backlog.ts',rules:'Same teachable-card gate, 4 km city-centre radius, name deduplication and prominence order as game-route.js. Requested additions and completed original assets may lie outside this pool; their origin records this.',
  statusMeaning:{'manual-model':'Original flat-colour GLB placed in the live game','procedural-kit':'Existing authored procedural landmark geometry','catalogue-model':'Imported reference model in the development gallery; review live-game/licence status before calling complete','pending':'Needs a distinctive building or place treatment','landscape':'A park or outdoor place; landscape pass instead of a single building','recipe-model':'Drawn by a large-building recipe on its BAG pand','held-model':'Modelled, but held from the game until reviewed','no-building':'An area, organisation or duplicate with no building of its own to model'},
  droppedSmallMonuments:{note:'Unbuilt statues, memorials and plaques removed from the queue 2026-12-06 (too small to do well as boxes); the SCULPTURES list above keeps their names.',names:dropped.reverse()},
  discoverySources:[{title:'Arcam architecture guide',url:'https://arcam.nl/architectuur-gids/'},{title:'Amsterdam architectural styles',url:'https://www.iamsterdam.com/en/see-and-do/attractions-and-sights/amsterdams-architectural-style'}],counts,destinations},null,2)+'\n');
console.log(JSON.stringify({destinations:destinations.length,counts,next:destinations.filter(p=>p.status==='pending').slice(0,35).map(p=>p.name)},null,2));
