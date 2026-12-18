import {chromium} from 'playwright';
import {createGame,createExplorationScenario,type GameState,type ExpeditionState} from '@hexlands/engine';
import {playAiTurn,stepExpeditionAI} from '@hexlands/ai';
import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';

const modes=['classic','seafarers','citiesKnights','tradersBarbarians','explorersPirates'] as const;
type Mode=typeof modes[number];
function fixture(mode:Mode){
 const start=performance.now();let steps=0,aiMs=0;
 if(mode==='explorersPirates'){
  let expedition=createExplorationScenario('explorersPirates',52004,['p1','p2','p3']);
  while(expedition.phase!=='finished'&&expedition.turnNumber<35&&steps<3000){
   const tick=performance.now(),result=stepExpeditionAI(expedition);aiMs+=performance.now()-tick;
   if(result.error)throw Error(result.error);expedition=result.state;steps++;
  }
  if(expedition.phase==='finished')throw Error('Expedition fixture finished too early');
  return {save:{id:mode,name:mode,updatedAt:1,expedition,expeditionProfiles:expedition.players.map((_,i)=>({name:'Player '+(i+1),color:['#3977bd','#c45e3b','#a28a42'][i],controller:'human'}))},steps,aiMs,fixtureMs:performance.now()-start};
 }
 let game:GameState=createGame({seed:52000+modes.indexOf(mode),ruleset:mode,players:['A','B','C'].map(name=>({name,controller:'ai',strategy:'strong'}))});
 while(game.phase!=='finished'&&game.round<15&&steps<1000){
  const tick=performance.now();game=playAiTurn(game,12);aiMs+=performance.now()-tick;steps++;
 }
 if(game.phase==='finished'||steps>=1000)throw Error('Could not create developed fixture for '+mode);
 game.players.forEach(p=>{p.controller='human';});
 return {save:{id:mode,name:mode,updatedAt:1,game},steps,aiMs,fixtureMs:performance.now()-start};
}
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_PROFILE_OUTPUT??'docs/benchmarks/standard-developed-browser';mkdirSync(out,{recursive:true});
 const results=[];
 try{
  for(const mode of modes){
   const data=fixture(mode),serializeStart=performance.now();JSON.stringify(data.save);
   const saveSerializationMs=performance.now()-serializeStart;
   const page=await browser.newPage({viewport:{width:1280,height:800}});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed'}));
    const c={calls:0,triangles:0};(window as unknown as {profileCounters:typeof c}).profileCounters=c;
    for(const prototype of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
     for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'] as const){
      const proto=prototype as unknown as Record<string,(...args:number[])=>void>;
      if(!Object.prototype.hasOwnProperty.call(proto,method))continue;
      const original=proto[method];if(!original)continue;
      proto[method]=function(...args:number[]){
       c.calls++;
       if(args[0]===4)c.triangles+=Math.floor((args[method.includes('Arrays')?2:1]??0)/3)*(method.includes('Instanced')?(args.at(-1)??1):1);
       return original.apply(this,args);
      };
     }
    }
   });
   const url=process.env.HEX_URL??'http://127.0.0.1:4299/';
   await page.route('**/seed-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture</title>'}));
   await page.goto(new URL('seed-fixture',url).href);
   await page.evaluate(async save=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
     const request=indexedDB.open('hexlands-games',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
     request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    await new Promise<void>((resolve,reject)=>{
     const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(save);
     tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });db.close();
   },data.save);
   const start=Date.now();await page.goto(url);
   await page.getByRole('button',{name:'Load Game'}).click();
   await page.getByRole('button',{name:'Load',exact:true}).click();
   await page.locator('canvas:visible').first().waitFor({timeout:60000});
   await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:60000});
   const firstCanvasMs=Date.now()-start;
   await page.waitForTimeout(1500);
   const sample=await page.evaluate(`new Promise(resolve=>{
    const c=window.profileCounters,before={...c},frames=[];let previous=0,start=0;
    function frame(now){
     if(!start)start=now;if(previous)frames.push(now-previous);previous=now;
     if(now-start>=5000){
      const gl=document.querySelector('canvas')?.getContext('webgl2');
      const ext=gl?.getExtension('WEBGL_debug_renderer_info');
      const resources=performance.getEntriesByType('resource');
      resolve({frames,calls:c.calls-before.calls,triangles:c.triangles-before.triangles,
       heap:performance.memory?.usedJSHeapSize,transferBytes:resources.reduce((n,r)=>n+(r.transferSize||0),0),
       backend:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'});
     }else requestAnimationFrame(frame);
    }requestAnimationFrame(frame);
   })`) as {frames:number[];calls:number;triangles:number;heap?:number;transferBytes:number;backend:string};
   if(errors.length)throw Error(errors.join('; '));
   const sorted=sample.frames.sort((a,b)=>a-b),pct=(p:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))];
   results.push({mode,firstCanvasMs,transferBytes:sample.transferBytes,frames:sorted.length,
    fps:1000/(sorted.reduce((a,b)=>a+b,0)/sorted.length),p50:pct(.5),p95:pct(.95),p99:pct(.99),
    callsPerFrame:sample.calls/sorted.length,trianglesPerFrame:sample.triangles/sorted.length,
    jsHeapBytes:sample.heap,backend:sample.backend,aiSteps:data.steps,aiTotalMs:data.aiMs,
    aiMeanMs:data.aiMs/data.steps,saveSerializationMs,fixtureMs:data.fixtureMs,errors});
   writeFileSync(out+'/results.json',JSON.stringify({method:'Production preview, headless Chromium, developed seeded saves, low quality, 1280x800, five-second RAF sample. WebGL calls instrumented. No physical device or GPU timing.',results},null,2)+'\n');
   console.log(mode+' profiled');await page.close();
  }
 }finally{await browser.close();}
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
