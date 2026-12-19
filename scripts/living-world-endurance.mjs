import {chromium} from 'playwright';
import {createGame} from '../packages/engine/src/index.ts';
import {playAiTurn} from '../packages/ai/src/index.ts';
import {mkdirSync,writeFileSync} from 'node:fs';

const minutes=Number(process.env.AMBIENT_MINUTES??30);
const transitionCycles=Math.max(0,Math.min(20,Math.floor(Number(process.env.AMBIENT_TRANSITION_CYCLES??0)||0)));
if(!Number.isFinite(minutes)||minutes<=0)throw Error('AMBIENT_MINUTES must be positive');
const output=process.env.LIVING_WORLD_EVIDENCE??'/tmp/hexland-world-endurance';
mkdirSync(output,{recursive:true});
let game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers',
 players:[1,2,3].map(n=>({name:'Player '+n,controller:'ai',strategy:'strong'}))});
for(let i=0;i<100&&Object.keys(game.structures).length<8;i++){
 const next=playAiTurn(game,12);if(next===game)break;game=next;
}
game.players[0].controller='human';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
const errors=[],samples=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>errors.push(e.message));
 if(process.env.AMBIENT_RENDER_PROBE==='1')await page.addInitScript(()=>{
  // Opt-in WebGL counters for local profiling. Counts API submissions, including
  // shadow passes. The probe adds overhead and is disabled for normal runs.
  const probe={drawCalls:0,triangles:0,buffers:0,textures:0,frames:[]};window.__worldRenderProbe=probe;
  for(const proto of [globalThis.WebGLRenderingContext?.prototype,globalThis.WebGL2RenderingContext?.prototype]){
   if(!proto)continue;
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','createBuffer','deleteBuffer','createTexture','deleteTexture']){
    if(!Object.hasOwn(proto,name))continue;
    const original=proto[name];if(typeof original!=='function')continue;
    proto[name]=function(...args){
     if(name.startsWith('draw')){
      probe.drawCalls++;
      const elements=name.startsWith('drawArrays')?args[2]:args[1];
      const instances=name.endsWith('Instanced')?args[name.startsWith('drawArrays')?3:4]:1;
      if(args[0]===this.TRIANGLES)probe.triangles+=Math.floor(elements/3)*instances;
     }else if(name==='createBuffer')probe.buffers++;
     else if(name==='deleteBuffer')probe.buffers=Math.max(0,probe.buffers-1);
     else if(name==='createTexture')probe.textures++;
     else if(name==='deleteTexture')probe.textures=Math.max(0,probe.textures-1);
     return original.apply(this,args);
    };
   }
  }
  function frame(){probe.frames.push({drawCalls:probe.drawCalls,triangles:probe.triangles});if(probe.frames.length>600)probe.frames.shift();probe.drawCalls=0;probe.triangles=0;requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
 });
 if(process.env.AMBIENT_AUDIO_PROBE==='1')await page.addInitScript(()=>{
  const active=new Set(),contexts=new Set(),sources=new Set();
  window.__worldAudioProbe={snapshot:()=>({playingMedia:active.size,contexts:contexts.size,runningContexts:[...contexts].filter(c=>c.state==='running').length,startedSources:sources.size})};
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
   if(!this.__worldAudioObserved){
    this.__worldAudioObserved=true;
    for(const event of ['pause','ended','error','emptied'])this.addEventListener(event,()=>active.delete(this));
    this.addEventListener('playing',()=>active.add(this));
   }
   return play.apply(this,args);
  };
  const AudioContextClass=window.AudioContext;
  if(AudioContextClass)window.AudioContext=class extends AudioContextClass{
   constructor(...args){super(...args);contexts.add(this);}
   createBufferSource(){
    const source=super.createBufferSource(),start=source.start,stop=source.stop;
    source.start=function(...args){sources.add(source);return start.apply(source,args);};
    source.stop=function(...args){sources.delete(source);return stop.apply(source,args);};
    source.addEventListener('ended',()=>sources.delete(source),{once:true});
    return source;
   }
  };
 });
 await page.addInitScript(({game,audioProbe})=>{
  localStorage.setItem('hexlands-save',JSON.stringify(game));
  localStorage.setItem('hexlands-settings',JSON.stringify({graphicsQuality:'low',staticMenu:true,music:false,soundEffects:false,ambienceEnabled:audioProbe,weatherAudioEnabled:audioProbe}));
 },{game,audioProbe:process.env.AMBIENT_AUDIO_PROBE==='1'});
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4191/',{waitUntil:'domcontentloaded',timeout:120000});
 await page.locator('.menu-loading-screen').waitFor({state:'hidden',timeout:120000});
 await page.getByRole('button',{name:'Load Game'}).click({force:true,timeout:120000});
 await page.getByRole('button',{name:'Load',exact:true}).click({force:true,timeout:120000});
 await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
 await page.getByRole('button',{name:'Settings'}).click({force:true,timeout:120000});
 await page.getByRole('button',{name:'Enter ambient view'}).evaluate(button=>button.click());
 const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
 await page.evaluate(()=>{
  if(window.__worldRenderProbe){window.__worldRenderProbe.frames.length=0;window.__worldRenderProbe.drawCalls=0;window.__worldRenderProbe.triangles=0;}
  window.__ambientFrames={last:0,intervals:[]};
  function tick(t){const f=window.__ambientFrames;if(f.last)f.intervals.push(t-f.last);f.last=t;requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
 });
 const started=Date.now(),duration=minutes*60000;
 const visualSamples=[];
 const sampleVisual=async()=>{
  if(process.env.AMBIENT_VISUAL_SAMPLES!=='1')return;
  const elapsed=Date.now()-started;
  if(visualSamples.length>=3||elapsed<duration*visualSamples.length/2)return;
  const name='ambient-'+visualSamples.length+'.jpg';
  await page.screenshot({path:output+'/'+name,type:'jpeg',quality:82,timeout:120000});
  visualSamples.push({name,seconds:(Date.now()-started)/1000});
 };
 await sampleVisual();
 do{
  await page.waitForTimeout(Math.min(30000,Math.max(1000,duration-(Date.now()-started))));
  await sampleVisual();
  const intervals=await page.evaluate(()=>window.__ambientFrames.intervals.splice(0));
  const sorted=intervals.slice().sort((a,b)=>a-b),pct=n=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))]??null;
  const {metrics}=await cdp.send('Performance.getMetrics');
  const dom=await cdp.send('Memory.getDOMCounters');
  const renderProbe=process.env.AMBIENT_RENDER_PROBE==='1'?await page.evaluate(()=>{
   const p=window.__worldRenderProbe;if(!p)return null;
   const frames=p.frames.splice(0),n=frames.length||1,drawCalls=frames.reduce((s,f)=>s+f.drawCalls,0)/n,triangles=frames.reduce((s,f)=>s+f.triangles,0)/n;
   return {drawCalls,triangles,buffers:p.buffers,textures:p.textures,frames:frames.length};
  }):undefined;
  const audioProbe=process.env.AMBIENT_AUDIO_PROBE==='1'?await page.evaluate(()=>window.__worldAudioProbe?.snapshot()):undefined;
  samples.push({audioProbe,seconds:(Date.now()-started)/1000,frames:intervals.length,
   fps:intervals.length?1000*intervals.length/intervals.reduce((a,b)=>a+b,0):null,
   p50:pct(.5),p95:pct(.95),p99:pct(.99),heapBytes:metrics.find(m=>m.name==='JSHeapUsedSize')?.value,
   taskDuration:metrics.find(m=>m.name==='TaskDuration')?.value,scriptDuration:metrics.find(m=>m.name==='ScriptDuration')?.value,renderProbe,dom});
  writeFileSync(output+'/report.json',JSON.stringify({method:'Headless Chromium, software graphics, low preset; optional audio node counts do not measure listening quality or physical hardware',minutes,visualSamples,samples,errors},null,2));
 }while(Date.now()-started<duration);
 const transitions=[];
 const snapshot=()=>page.evaluate(()=>({
  audio:window.__worldAudioProbe?.snapshot(),
  render:window.__worldRenderProbe?{buffers:window.__worldRenderProbe.buffers,textures:window.__worldRenderProbe.textures}:undefined
 }));
 for(let cycle=0;cycle<transitionCycles;cycle++){
  const ambient=await snapshot();
  await page.getByRole('button',{name:'Return to game'}).evaluate(button=>button.click());
  await page.getByRole('button',{name:'Settings'}).evaluate(button=>button.click());
  await page.getByRole('button',{name:'Enter ambient view'}).evaluate(button=>button.click());
  await page.getByRole('button',{name:'Return to game'}).waitFor({state:'visible',timeout:120000});
  transitions.push({cycle,ambient});
 }
 await page.getByRole('button',{name:'Return to game'}).evaluate(button=>button.click());
 await page.waitForTimeout(1800);
 const returned=await snapshot();
 writeFileSync(output+'/lifecycle.json',JSON.stringify({transitionCycles,transitions,returned,errors},null,2));
 console.log('Ambient endurance completed',samples.length,'samples and',transitions.length,'transition cycles');
 if(errors.length)process.exitCode=1;
}finally{await browser.close();}
