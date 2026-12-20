// Hardware-only Three.js benchmark for the current isolated native profile fixture.
import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
const fixture=readFileSync('experiments/engine-evaluation/unreal/Saved/HexLandSessions/profile-fixture.json');
const state=JSON.parse(fixture).map.state;
const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 args:['--enable-gpu','--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.8,configurable:true}));
 const start=Date.now();
 await page.goto('http://127.0.0.1:47939/standard-preview.html?fixture=profile&camera=matched',{waitUntil:'networkidle',timeout:120000});
 await page.locator('canvas').first().waitFor({timeout:120000});
 await page.waitForTimeout(5000);
 const startupMs=Date.now()-start;
 const sample=await page.evaluate(async()=>{
  const gl=document.querySelector('canvas')?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
  const gpu=ext?gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL):null;
  const frames=[];let last=0;
  await new Promise(resolve=>{function frame(t){if(last)frames.push(t-last);last=t;
   if(frames.length>=300)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
  frames.sort((a,b)=>a-b);
  const pct=p=>frames[Math.floor((frames.length-1)*p)];
  return {gpu,frames:frames.length,frameMs:{mean:frames.reduce((a,b)=>a+b,0)/frames.length,p50:pct(.5),p95:pct(.95),p99:pct(.99)},
   visibility:document.visibilityState,canvas:[gl?.canvas.width,gl?.canvas.height],camera:window.__hexCamera?.(),
   rendererStats:window.__hexStats,jsHeap:performance.memory?.usedJSHeapSize??null};
 });
 if(sample.rendererStats)delete sample.rendererStats.recentFrameTimes;
 if(!sample.gpu||/swiftshader|llvmpipe|software/i.test(sample.gpu))throw Error('Hardware GPU required');
 writeFileSync('experiments/engine-evaluation/results/standard-unreal/three-developed-profile.json',
  JSON.stringify({host:{cpu:os.cpus()[0]?.model,arch:os.arch(),memoryBytes:os.totalmem()},seed:state.seed,ruleset:state.rulesetId,
   fixtureSha256:createHash('sha256').update(fixture).digest('hex'),startupMs,...sample,
   method:'Visible Chrome Metal, 1280x800 viewport, 300 RAF intervals after warmup, approximate strategic camera match.'},null,2)+'\n');
}finally{await browser.close();}
