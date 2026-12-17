import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='docs/assets/monuments-validation';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const timings={};
async function ready(){await page.locator('.monument-canvas[data-ready=true]').waitFor({timeout:60000});}
async function sample(){
 return page.evaluate(()=>new Promise(resolve=>{
  const frames=[];let last=performance.now(),start=last;
  function tick(now){frames.push(now-last);last=now;if(now-start<3000)requestAnimationFrame(tick);else{
   frames.sort((a,b)=>a-b);const percentile=p=>+frames[Math.min(frames.length-1,Math.floor(frames.length*p))].toFixed(2);
   resolve({frames:frames.length,averageFps:+(1000/(frames.reduce((a,b)=>a+b,0)/frames.length)).toFixed(1),p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:percentile(1)});
  }}requestAnimationFrame(tick);
 }));
}
try{
 await page.goto(process.env.HEX_URL||'http://127.0.0.1:4177');
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.locator('.studio-assets button').filter({hasText:'Wonders'}).first().click({timeout:60000});
 const controls=page.locator('.monument-controls'),select=controls.locator('select');
 await ready();
 for(const id of ['beacon','citadel','observatory','shipyard','aqueduct']){
  await select.nth(0).selectOption(id);await ready();
  await controls.getByLabel('Previous model').check();await ready();
  await page.locator('.monument-canvas').screenshot({path:`${out}/${id}-previous.png`});
  await controls.getByLabel('Previous model').uncheck();await ready();
  if(id==='beacon')await controls.locator('input[type=range]').nth(0).fill('22');
  await page.evaluate(()=>{
   const canvas=document.querySelector('.monument-canvas canvas'),stream=canvas.captureStream(24);
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   window.monumentRecording={recorder,stream,result:new Promise(resolve=>{recorder.onstop=()=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
   };})};recorder.start();
  });
  await page.waitForTimeout(3500);
  const data=await page.evaluate(async()=>{const r=window.monumentRecording;r.recorder.stop();r.stream.getTracks().forEach(t=>t.stop());return await r.result;});
  await writeFile(`${out}/${id}-motion.webm`,Buffer.from(data,'base64'));
  timings[id]=await sample();
  if(id==='beacon')await controls.locator('input[type=range]').nth(0).fill('14');
 }
 await select.nth(1).selectOption('3');await ready();
 await page.evaluate(()=>{
  const canvas=document.querySelector('.monument-canvas canvas'),stream=canvas.captureStream(24);
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  window.monumentRecording={recorder,stream,result:new Promise(resolve=>{recorder.onstop=()=>{
   const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
  };})};recorder.start();
 });
 await select.nth(1).selectOption('4');await ready();await page.waitForTimeout(1300);
 const transition=await page.evaluate(async()=>{const r=window.monumentRecording;r.recorder.stop();r.stream.getTracks().forEach(t=>t.stop());return await r.result;});
 await writeFile(`${out}/construction-transition.webm`,Buffer.from(transition,'base64'));
 await select.nth(2).selectOption('civilization');
 await page.locator('.monument-canvas .world-view:not(.world-view--loading)').waitFor({timeout:120000});
 await page.waitForTimeout(3000);timings.civilization=await sample();
 await page.locator('.monument-canvas').screenshot({path:`${out}/civilization-day.png`});
 for(const scene of ['harbor','highland','valley']){
  await select.nth(2).selectOption(scene);
  await page.locator('.monument-canvas .world-view:not(.world-view--loading)').waitFor({timeout:120000});
  await page.waitForTimeout(2500);
  await page.locator('.monument-canvas').screenshot({path:`${out}/world-${scene}.png`});
 }
 await select.nth(2).selectOption('gallery');await ready();
 await select.nth(3).selectOption('distant');await ready();
 await page.locator('.monument-canvas').screenshot({path:`${out}/aqueduct-distant.png`});
 timings.distant=await sample();
 await writeFile('docs/assets/monuments-validation/browser-timings.json',JSON.stringify({browser:await browser.version(),viewport:{width:1440,height:900},method:'requestAnimationFrame intervals over 3 seconds, headless Chrome, studio scenes',timings,errors},null,2)+'\n');
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('Motion recordings, previous-model comparisons and timings saved.');
}finally{await browser.close();}
