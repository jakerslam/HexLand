// Capture the exact development fixture currently loaded by -HexProfileFixture.
import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
const fixture=readFileSync('experiments/engine-evaluation/unreal/Saved/HexLandSessions/profile-fixture.json');
const state=JSON.parse(fixture).map.state;
const mode=state.rulesetId==='hexland-cities-knights'?'citiesKnights':process.env.HEX_COMPARE_MODE??'citiesKnights';
const prefix='experiments/engine-evaluation/results/standard-unreal/three-'+mode+'-developed-comparison';
const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 args:['--enable-gpu','--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.8,configurable:true}));
 await page.goto('http://127.0.0.1:47939/standard-preview.html?fixture=profile&camera=matched&mode='+mode,{waitUntil:'networkidle',timeout:120000});
 await page.locator('canvas').first().waitFor({timeout:120000});
 await page.waitForTimeout(4000);
 const details=await page.evaluate(()=>{
  const gl=document.querySelector('canvas')?.getContext('webgl2');
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   camera:window.__hexCamera?.(),stats:window.__hexStats};
 });
 const {gpu,camera,stats}=details;
 if(stats)delete stats.recentFrameTimes;
 if(!gpu||/swiftshader|llvmpipe|software/i.test(gpu))throw Error('Hardware WebGL required: '+gpu);
 await page.screenshot({path:prefix+'.png'});
 writeFileSync(prefix+'.json',JSON.stringify({seed:state.seed,ruleset:state.rulesetId,
  fixtureSha256:createHash('sha256').update(fixture).digest('hex'),viewport:[1280,800],
  gpu,actualThreeCamera:camera,renderStats:stats,host:os.cpus()[0]?.model,projection:'Approximate strategic camera match, native perspective and Three orthographic',
  threeCamera:{x:.3,y:0,zoom:1,rotation:-Math.PI/2,tilt:Math.PI/2-55*Math.PI/180}},null,2)+'\n');
}finally{await browser.close();}
