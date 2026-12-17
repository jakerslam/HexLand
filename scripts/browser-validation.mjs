import {chromium} from 'playwright';
import {createGame,currentPlayer} from '../packages/engine/src/index.ts';
import {playAiTurn} from '../packages/ai/src/index.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const mode=process.argv[2]??'mobile-turn';
const base=process.env.HEXLAND_URL??'http://127.0.0.1:4173/';
const output=process.env.HEXLAND_REPORT_DIR??'docs/assets/environment';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const save=(name,data)=>writeFileSync(output+'/'+name,JSON.stringify(data,null,2)+'\n');
const players=[1,2,3,4].map(n=>({name:'Player '+n,controller:'ai',strategy:'strong'}));
const errors=[];
try{
 const mobile=mode==='mobile-turn'||mode==='mobile-benchmark';
 const page=await browser.newPage(mobile?{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true}:{viewport:{width:960,height:720}});
 page.on('pageerror',error=>errors.push(error.message));
 if(mode==='full-match'||mode==='mobile-turn'||mode==='match-stability'){
  const ruleset=process.env.HEXLAND_RULESET==='seafarers'?'seafarers':'classic';
  let game=createGame({seed:42851,players,ruleset});
  if(mode==='mobile-turn'){
   for(let i=0;i<1000;i++){
    if(game.phase==='playing'&&game.turnStep==='awaitRoll'&&currentPlayer(game).id==='p1'&&Object.values(game.players[0].resources).some(n=>n>=4))break;
    const next=playAiTurn(game,12);if(next===game)throw Error('Fixture stalled');game=next;
   }
   assert.equal(game.phase,'playing');game.players[0].controller='human';
  }
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({aiTurnSpeed:'fast',graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed'}));
  },{game});
  await page.goto(base);await page.getByRole('button',{name:'Continue Game'}).click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')));
  if(mode==='mobile-turn'){
   await page.getByRole('button',{name:/Roll dice/}).click();await page.waitForTimeout(1800);
   const before=await read();assert.equal(before.turnStep,'actions');
   await page.getByRole('button',{name:'Trade resources'}).click();
   await page.getByRole('button',{name:/^Trade .* for /}).click();await page.waitForTimeout(700);
   assert.notDeepEqual((await read()).players[0].resources,before.players[0].resources);
   await page.getByRole('button',{name:'Next',exact:true}).click();
   await page.waitForFunction(round=>JSON.parse(localStorage.getItem('hexlands-save')).round>round,before.round,{timeout:60000});
   const dimensions=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
   assert.equal(dimensions[0],dimensions[1]);assert.deepEqual(errors,[]);
   save('browser-mobile-turn.json',{round:(await read()).round,dimensions,errors});
   await page.screenshot({path:output+'/mobile-trade-turn-390.png',scale:'css'});
  }else if(mode==='match-stability'){
   const c=await page.context().newCDPSession(page);await c.send('Performance.enable');
   const started=Date.now(),samples=[];let match=0;
   while(match<2&&Date.now()-started<900000){
    await page.waitForTimeout(10000);
    const state=await read();await c.send('HeapProfiler.collectGarbage');
    const {metrics}=await c.send('Performance.getMetrics'),dom=await c.send('Memory.getDOMCounters');
    samples.push({seconds:Math.round((Date.now()-started)/1000),match,round:state.round,phase:state.phase,heapBytes:metrics.find(m=>m.name==='JSHeapUsedSize')?.value,dom});
    if(state.phase==='finished'){
     match++;
     if(match<2){await page.getByRole('button',{name:'Rematch seed'}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hexlands-save')).phase!=='finished');}
    }
   }
   save('browser-match-stability.json',{seed:42851,ruleset,matches:match,method:'Two production-preview matches, explicit GC before each sample',samples,errors});
   assert.equal(match,2);assert.deepEqual(errors,[]);
  }else{
   const started=Date.now(),samples=[];let round=0;
   while(Date.now()-started<900000){
    await page.waitForTimeout(5000);const state=await read();
    if(state.round!==round){round=state.round;samples.push({seconds:Math.round((Date.now()-started)/1000),round,phase:state.phase});}
    if(state.phase==='finished'){
     await page.getByRole('dialog',{name:/victorious|Defeat/}).waitFor({timeout:10000});
     save(ruleset==='seafarers'?'browser-seafarers-match.json':'browser-full-match.json',{seed:state.seed,ruleset:state.rulesetId,round,winner:state.winnerId,elapsedSeconds:Math.round((Date.now()-started)/1000),samples,errors});
     await page.screenshot({path:output+(ruleset==='seafarers'?'/browser-seafarers-victory.png':'/browser-victory.png')});assert.deepEqual(errors,[]);break;
    }
   }
   assert.equal((await read()).phase,'finished');
  }
 }else if(mode==='environment-benchmark'){
  await page.goto(base);await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio'}).click();await page.getByRole('button',{name:'Environment Lab'}).click();
  const download=page.waitForEvent('download',{timeout:1200000});
  await page.getByRole('button',{name:'Run environment benchmark'}).click();
  await (await download).saveAs(output+'/environment-benchmark.json');assert.deepEqual(errors,[]);
 }else if(mode==='mobile-benchmark'){
  const c=await page.context().newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.goto(base);await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio'}).click();await page.getByRole('button',{name:'Environment Lab'}).click();
  const results=[];
  for(const quality of ['low','high'])for(const scene of ['Classic board 19','Classic board 37','Classic board 61']){
   const start=Date.now();await page.getByLabel('Graphics quality').selectOption(quality);await page.getByLabel('Scene').selectOption({label:scene});await page.getByLabel('Zoom',{exact:true}).fill('.75');await page.waitForTimeout(2500);
   const intervals=await page.evaluate(()=>new Promise(resolve=>{let prev=0,values=[],start=performance.now();function frame(t){if(prev)values.push(t-prev);prev=t;if(t-start>=4000)resolve(values);else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
   const sorted=intervals.slice().sort((a,b)=>a-b),pct=n=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))];
   results.push({quality,scene,frames:intervals.length,meanFps:1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length),p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),caseSeconds:(Date.now()-start)/1000});
  }
  save('mobile-cpu-benchmark.json',{seed:42851,viewport:[390,844],cpuThrottle:4,deviceScaleFactor:1,browser:'headless Chromium',warmupSeconds:2.5,measurementSeconds:4,results,errors});
 }else throw Error('Choose mobile-turn, full-match, environment-benchmark or mobile-benchmark');
 console.log(mode+' completed');
}finally{await browser.close();}
