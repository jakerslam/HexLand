import {chromium} from 'playwright';
import {createGame,createCitiesScenario,dispatch,commandRejectionReason,type GameState,type GameCommand} from '@hexlands/engine';
import {mkdirSync,writeFileSync} from 'node:fs';
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out='docs/visuals/alpha';mkdirSync(out,{recursive:true});
 const results:unknown[]=[];
 function baseline(ruleset:'classic'|'seafarers'):GameState{
  let s=createGame({seed:42851,ruleset,players:['A','B','C'].map(name=>({name,controller:'human'}))});
  while(s.phase==='setup'){
   const playerId=s.players[s.activePlayerIndex]!.id;
   const c:GameCommand|undefined=s.pendingSetupSettlementNodeId
    ?Object.keys(s.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(s,c))
    :Object.keys(s.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(s,c));
   if(!c)throw new Error('Setup stalled');const r=dispatch(s,c);if(!r.ok)throw new Error(r.reason);s=r.state;
  }
  s.turnStep='actions';return s;
 }
 const cities=createCitiesScenario('Successful defense');
 // Add persistent pieces to free intersections on each player's roads for the stress scene.
 for(const p of cities.players){
  const edges=Object.values(cities.roads).filter(r=>r.ownerId===p.id);
  for(const road of edges){
   const e=cities.world.connections[road.connectionId]!,nodeId=[e.fromNodeId,e.toNodeId].find(n=>!cities.structures[n]&&!Object.values(cities.citiesKnights!.knights).some(k=>k.nodeId===n));
   if(!nodeId)continue;
   const id='stress:'+p.id+':'+nodeId;cities.citiesKnights!.knights[id]={id,ownerId:p.id,nodeId,strength:1,active:true,createdTurn:0};
  }
 }
 for(const s of Object.values(cities.structures).filter(s=>s.level===2))cities.citiesKnights!.walls.push(s.nodeId);
 for(const [name,game] of [['classic',baseline('classic')],['seafarers',baseline('seafarers')],['citiesKnights',cities]] as const){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const start=Date.now();
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   const w=window as unknown as {ckDraw:{calls:number;triangles:number}};w.ckDraw={calls:0,triangles:0};
   for(const prototype of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'] as const){
     const proto=prototype as unknown as Record<string,(...a:number[])=>void>;
     if(!Object.prototype.hasOwnProperty.call(proto,method))continue;
     const original=proto[method];if(!original)continue;
     proto[method]=function(...a:number[]){w.ckDraw.calls++;if(a[0]===4)w.ckDraw.triangles+=Math.floor((a[method.includes('Arrays')?2:1]??0)/3)*(method.includes('Instanced')?(a.at(-1)??1):1);return original.apply(this,a);};
    }
   }
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4219/');
  await page.getByRole('button',{name:'Load Game'}).click({noWaitAfter:true});
  await page.getByRole('button',{name:'Load',exact:true}).click({noWaitAfter:true});
  await page.locator('canvas:visible').first().waitFor({timeout:60000});await page.waitForTimeout(3000);
  const initializationMs=Date.now()-start;
  const sample=await page.evaluate(`new Promise(resolve => {
   const initial = {...window.ckDraw}, frames = []; let previous = 0, start = 0;
   function frame(now) {
    if (!start) start = now;
    if (previous) frames.push(now - previous);
    previous = now;
    if (now - start >= 5000) resolve({frames, calls: window.ckDraw.calls - initial.calls, triangles: window.ckDraw.triangles - initial.triangles, heap: performance.memory?.usedJSHeapSize});
    else requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
  })`) as {frames:number[];calls:number;triangles:number;heap?:number};
  const sorted=sample.frames.sort((a,b)=>a-b),pct=(n:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))];
  results.push({mode:name,initializationMs,frames:sorted.length,fps:1000/(sorted.reduce((a,b)=>a+b,0)/sorted.length),p50:pct(.5),p95:pct(.95),p99:pct(.99),callsPerFrame:sample.calls/sorted.length,trianglesPerFrame:sample.triangles/sorted.length,jsHeapBytes:sample.heap});
  await page.close();
 }
 writeFileSync(out+'/performance.json',JSON.stringify({method:'Headless Chrome using its default WebGL backend; short samples, backend not verified',viewport:[1280,800],quality:'low',sampleSeconds:5,results},null,2)+'\n');
 await browser.close();
}
void main();
