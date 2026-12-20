import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import os from 'node:os';

const browser=await chromium.launch({headless:false,
 executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 args:['--enable-gpu','--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
 // The production renderer supersamples desktop by 1.25. Match the native
 // 1280x800 render target while retaining the same scene and visual settings.
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.8,configurable:true}));
 const start=Date.now();
 await page.goto('http://127.0.0.1:47939/standard-preview.html?mode=classic&seed=123&setup=interactive',{waitUntil:'networkidle'});
 await page.locator('canvas').first().waitFor();
 await page.waitForTimeout(5000);
 const startupMs=Date.now()-start;
 const metrics=await page.evaluate(async()=>{
  const canvas=document.querySelector('canvas'),gl=canvas?.getContext('webgl2');
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null;
  const frames=[];let last=0;
  await new Promise(resolve=>{function frame(t){if(last)frames.push(t-last);last=t;
   if(frames.length>=300)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
  frames.sort((a,b)=>a-b);
  const pct=p=>frames[Math.floor((frames.length-1)*p)];
  return {gpu,visibility:document.visibilityState,frames:frames.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),
   canvas:[canvas?.width,canvas?.height],jsHeap:performance.memory?.usedJSHeapSize??null};
 });
 if(!metrics.gpu||/swiftshader|llvmpipe|software/i.test(metrics.gpu))throw Error('Hardware GPU required');
 writeFileSync('experiments/engine-evaluation/results/standard-unreal/three-classic-profile.json',
  JSON.stringify({host:{cpu:os.cpus()[0]?.model,arch:os.arch(),memory:os.totalmem()},startupMs,...metrics,
   method:'Visible Chrome, 1280x800 render target, seed 123 initial setup, approximate camera match; RAF frame intervals in ms.'},null,2)+'\n');
}finally{await browser.close();}
