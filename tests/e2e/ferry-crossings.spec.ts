import { test, expect } from '@playwright/test';
import { setHiddenSelect } from './helpers';

test('cycling boards an IJ ferry, is kept off the bank, and docks at any pier', async ({ page }, testInfo) => {
  test.setTimeout(180000);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/');
  await expect.poll(()=>page.evaluate(()=>!!(window as any).canalRecallGame)).toBe(true);
  if (process.env.PW_REQUIRE_SWIFTSHADER) {
    const renderer = await page.evaluate(()=>{
      const map=(window as any).canalRecallGame.vectorMap.map ?? (window as any).canalRecallGame.vectorMap.cameraMap;
      const gl=map.getCanvas().getContext('webgl2');
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
    });
    console.log(`Renderer: ${renderer}`);
    expect(renderer).toContain('SwiftShader');
  }
  await setHiddenSelect(page,'travel-mode','car');
  await setHiddenSelect(page,'view-mode','chase');
  await page.evaluate(()=>{
    const g=(window as any).canalRecallGame;
    g._launchPoiRoute({id:'ferry-test-south',name:'South test',lat:52.3741,lng:4.8950},
      {id:'ferry-test-noord',name:'Noord test',lat:52.3836,lng:4.9033},{explicitDestination:true});
  });
  await expect.poll(()=>page.evaluate(()=>!!(window as any).canalRecallGame.player),{timeout:90000}).toBe(true);
  await page.evaluate(()=>{(window as any).canalRecallGame.state=4;});
  const touch = testInfo.project.name === 'iphone' ? await page.context().newCDPSession(page) : null;
  const forward = async (held: boolean) => {
    if (!touch) { if (held) await page.keyboard.down('ArrowUp'); else await page.keyboard.up('ArrowUp'); return; }
    if (!held) { await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); return; }
    const c = await page.evaluate(()=>{
      const g=(window as any).canalRecallGame;
      g.player.controlMode='relative'; g.input.setPadMode('relative');
      const d=g.input._dpad, v=g.input._viewport, r=g.canvas.getBoundingClientRect();
      return {x:r.left+d.cx*r.width/v.width,y:r.top+d.cy*r.height/v.height,delta:(window as any).CanalRecallUi.stickRadius(d)*r.height/v.height};
    });
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x,y:c.y}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x,y:c.y-c.delta}]});
  };
  // Every pier must have rendered water within boarding reach. The water mask
  // is rendered, so visit each pier with the camera before probing it.
  const piers = await page.evaluate(()=>{
    const g=(window as any).canalRecallGame;
    g._updateCanalQuiz=()=>{}; g._updateBridgeQuiz=()=>{};
    const seen=new Map();
    for (const s of g.track.segments) if (s.type==='ferry-access') seen.set(s.ferryTerminal.id, s.ferryTerminal);
    return [...seen.values()].map((t:any)=>({id:t.id,name:t.name}));
  });
  const shores: Array<{name:string,distance:number|null}> = [];
  for (const pier of piers) {
    await page.evaluate((id)=>{
      const g=(window as any).canalRecallGame, p=g.player;
      const t=g.track.segments.find((s:any)=>s.ferryTerminal?.id===id).ferryTerminal;
      // Stand at the pier end facing the water, as a boarding rider does.
      p.x=t.x; p.y=t.y; p.angle=Math.atan2(t.y-t.land.y,t.x-t.land.x); p.speed=0; p.vx=0; p.vy=0;
    }, pier.id);
    // The mask follows the chase camera and tile loading; give each pier time.
    const probe = () => page.evaluate((id)=>{
      const g=(window as any).canalRecallGame;
      const t=g.track.segments.find((s:any)=>s.ferryTerminal?.id===id).ferryTerminal;
      const w=(window as any).CanalRecallFerry.nearestWater(t,(x:number,y:number)=>g.vectorMap.isWater(x,y,g.osmLoader));
      return {name:t.name,distance:w?w.distance:null};
    }, pier.id);
    let shore = await probe();
    for (let attempt = 0; shore.distance === null && attempt < 20; attempt++) {
      await page.waitForTimeout(300);
      shore = await probe();
    }
    shores.push(shore);
  }
  console.log(JSON.stringify({project:testInfo.project.name,shores}));
  expect(shores.filter(s=>s.distance===null), 'piers without water in boarding reach').toEqual([]);

  // Ride to the Centraal F3 pier and turn towards the water, as a player does.
  await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    const t=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink.from;
    p.x=t.land.x; p.y=t.land.y; p.angle=Math.atan2(t.y-t.land.y,t.x-t.land.x); p.speed=0; p.vx=0; p.vy=0;
  });
  await expect.poll(()=>page.evaluate(()=>{
    const g=(window as any).canalRecallGame;
    const t=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink.from;
    return !!(window as any).CanalRecallFerry.nearestWater(t,(x:number,y:number)=>g.vectorMap.isWater(x,y,g.osmLoader));
  }),{timeout:8000}).toBe(true);
  const inventory = await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    const links = g.track.segments.filter((s:any)=>s.ferryLink).map((s:any)=>s.ferryLink);
    const f3 = links.find((l:any)=>l.ref==='F3');
    if (!f3) return { refs: links.map((l:any)=>l.ref), boarded: false };
    g.quizPromptName = ''; g._prompt.style.display = 'none'; g.quizCurrentName = '';
    const p = g.player, t = f3.from;
    const shore=(window as any).CanalRecallFerry.nearestWater(t,(x:number,y:number)=>g.vectorMap.isWater(x,y,g.osmLoader));
    p.x=t.x; p.y=t.y; p.angle=shore.angle ?? Math.atan2(t.y-t.land.y,t.x-t.land.x);
    p.speed=20; p.vx=Math.cos(p.angle)*20; p.vy=Math.sin(p.angle)*20;
    return {refs:links.map((l:any)=>l.ref), boarded:true, accessLength:Math.hypot(t.x-t.land.x,t.y-t.land.y), shoreDistance:shore.distance};
  });
  expect(inventory.boarded, JSON.stringify(inventory)).toBe(true);
  await forward(true);
  await expect.poll(()=>page.evaluate(()=>!!(window as any).canalRecallGame.player.ferryOrigin)).toBe(true);
  await forward(false);
  await expect.poll(()=>page.evaluate(()=>!!(window as any).canalRecallGame.vectorMap._playerFerry?.ready)).toBe(true);
  const boarded = await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    return {water:g.vectorMap.isWater(p.x,p.y,g.osmLoader), bike:g.vectorMap._playerBike.visible, ferry:g.vectorMap._playerFerry.visible,
      quiz:g._prompt.style.display};
  });
  expect(boarded).toMatchObject({water:true,bike:false,ferry:true});
  await page.waitForTimeout(900); // let the chase camera settle on the launched vessel
  await page.screenshot({path:testInfo.outputPath('ferry-boarding.png')});
  // Put the vessel in the middle of its real GTFS crossing for visual review.
  await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    const link=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink;
    p.x=(link.from.x+link.to.x)/2; p.y=(link.from.y+link.to.y)/2;
    p.angle=Math.atan2(link.to.y-link.from.y,link.to.x-link.from.x);
    p.speed=0;p.vx=0;p.vy=0; p.ferryDeparted=true;
    g.camera.x=p.x;g.camera.y=p.y;
  });
  await page.waitForTimeout(700);
  const state=await page.evaluate(()=>{
    const g=(window as any).canalRecallGame;
    return {ferry:g.vectorMap._playerFerry.visible,bike:g.vectorMap._playerBike.visible,mode:g.travelMode};
  });
  expect(state).toEqual({ferry:true,bike:false,mode:'car'});
  await page.screenshot({path:testInfo.outputPath('ferry-live-crossing.png')});
  // Sail the remaining crossing using the actual controller and keyboard.
  await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    const target=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink.to;
    p.angle=Math.atan2(target.y-p.y,target.x-p.x);
    // Where it docks, caught on the frame: the bike rides on up the road while the key is still down.
    p.ferryLanding=null;
    const watch=()=>{ if (p.ferryLanding) (window as any).__docked={x:p.ferryLanding.x,y:p.ferryLanding.y}; else requestAnimationFrame(watch); };
    watch();
  });
  await forward(true);
  await expect.poll(()=>page.evaluate(()=>!(window as any).canalRecallGame.player.ferryOrigin),{timeout:18000}).toBe(true);
  await forward(false);
  const sailing = await page.evaluate(()=>{
    const g=(window as any).canalRecallGame;
    const link=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink;
    const at=(window as any).__docked, distance=Math.hypot(at.x-link.to.x,at.y-link.to.y);
    return {distance,dockedOnBike:!g.vectorMap._playerFerry.visible};
  });
  expect(sailing.distance).toBeLessThan(60);
  const result = await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    const runtime=(window as any).CanalRecallFerryTravel;
    const links=g.track.segments.filter((s:any)=>s.ferryLink).map((s:any)=>s.ferryLink);
    const f3=links.find((l:any)=>l.ref==='F3'), unrelated=links.find((l:any)=>l.ref==='F2').to;
    p.ferryOrigin=f3.from;p.ferryDeparted=true;p.isBoat=true;p.ferryUnarmed=undefined;
    // Force a landing on a bank far from every pier, with a land mask
    // supplied only for this constraint probe; then at another line's pier,
    // which any vessel may dock at (feedback 50ea10bf). The crossing
    // screenshot uses real water.
    const water=g.vectorMap.isWater;g.vectorMap.isWater=()=>false;
    p.x=(f3.from.x+f3.to.x)/2;p.y=(f3.from.y+f3.to.y)/2;
    const previous={x:p.x-8,y:p.y-8};runtime.afterMove(g,previous);
    const rejected=p.x===previous.x&&p.y===previous.y&&!!p.ferryOrigin;
    p.x=unrelated.x;p.y=unrelated.y;runtime.afterMove(g,{x:p.x-8,y:p.y-8});
    const otherLine=!p.ferryOrigin&&Math.hypot(p.x-unrelated.land.x,p.y-unrelated.land.y)<.01;
    g.vectorMap.isWater=water;
    p.ferryOrigin=f3.from;p.ferryDeparted=true;p.isBoat=true;p.ferryUnarmed=undefined;
    const t=f3.to, dx=t.land.x-t.x,dy=t.land.y-t.y;
    p.x=t.x;p.y=t.y;
    runtime.afterMove(g,{x:t.x-dx*.1,y:t.y-dy*.1});
    const docked=!p.ferryOrigin&&!p.isBoat;
    const onLand=Math.hypot(p.x-t.land.x,p.y-t.land.y)<.01;
    const route=g.track.findRoute(f3.from.land,f3.to.land);
    return {rejected,otherLine,docked,onLand,routePoints:route.length,accessLengths:links.map((l:any)=>({ref:l.ref,from:Math.hypot(l.from.x-l.from.land.x,l.from.y-l.from.land.y),to:Math.hypot(l.to.x-l.to.land.x,l.to.y-l.to.land.y)}))};
  });
  expect(result.rejected).toBe(true);
  expect(result.otherLine).toBe(true);
  expect(result.docked).toBe(true);
  expect(result.onLand).toBe(true);
  expect(result.routePoints).toBeGreaterThan(2);
  await page.waitForTimeout(300);
  await page.screenshot({path:testInfo.outputPath('ferry-live-docked.png')});
  console.log(JSON.stringify({project:testInfo.project.name,...inventory,...result}));
});

test('deterministic ferry link starts at the Centraal F3 land access facing the water', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto('/canal-drive/?ferry=F3');
  await expect.poll(()=>page.evaluate(()=>!!(window as any).canalRecallGame?.player),{timeout:90000}).toBe(true);
  const state=await page.evaluate(()=>{
    const g=(window as any).canalRecallGame, p=g.player;
    const link=g.track.segments.find((s:any)=>s.ferryLink?.ref==='F3').ferryLink;
    return {mode:g.travelMode,view:g.viewMode,destination:g.routeTo.name,
      from:g.routeFrom.name,distance:Math.hypot(p.x-link.from.land.x,p.y-link.from.land.y),
      facingWater:Math.cos(p.angle)*(link.from.x-link.from.land.x)+Math.sin(p.angle)*(link.from.y-link.from.land.y)>0};
  });
  expect(state).toMatchObject({mode:'car',view:'chase',destination:'Buiksloterweg ferry terminal',from:'Centraal Station ferry terminal',facingWater:true});
  expect(state.distance).toBeLessThan(1);
  console.log(JSON.stringify(state));
});
