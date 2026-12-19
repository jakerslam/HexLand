import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.GEO_EVIDENCE??'/tmp/hex-geology-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const errors=[],checks=[];
try{
 const inspector=await browser.newPage();
 const page=await browser.newPage({viewport:{width:1100,height:720}});
 await page.addInitScript(()=>{
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,graphicsQuality:'low'}));
  localStorage.setItem('hexlands-music-restored-v1','1');
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=cb=>raf(t=>setTimeout(()=>cb(t),100));
 });
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47862/',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click({timeout:90000});
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Terrain Studio',exact:true}).click();
 await page.locator('.terrain-studio aside select').first().waitFor({state:'attached',timeout:90000});
 const select=async(label,value)=>page.evaluate(({label,value})=>{
  const el=[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.firstChild?.textContent?.trim()===label)?.querySelector('select');
  if(!el)throw Error('Missing '+label);
  el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
 },{label,value});
 const tilt=async value=>page.evaluate(value=>{
  const el=[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.textContent.startsWith('Camera tilt'))?.querySelector('input');
  if(!el)throw Error('Missing camera tilt');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(value));
  el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
 },value);
 const settle=async()=>{
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:240000});
  await page.waitForTimeout(4000);
 };
 const shot=async name=>{
  if(process.env.GEO_SHOTS&&!process.env.GEO_SHOTS.split(',').includes(name))return;
  await settle();
  for(let attempt=0;attempt<16;attempt++){
   const png=await page.locator('.terrain-stage').screenshot({timeout:180000});
   const coverage=await inspector.evaluate(async ({data,clay})=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let hits=0,total=0;
    for(let i=0;i<pixels.length;i+=64){const r=pixels[i],g=pixels[i+1],b=pixels[i+2];total++;
     if(clay?r>g*1.18&&g>b*1.15&&r>80:Math.max(r,g,b)-Math.min(r,g,b)<24&&r>40&&r<185)hits++;
    }return hits/total;
   },{data:png.toString('base64'),clay:name.startsWith('clay')});
   if(coverage>.12){writeFileSync(out+'/'+name+'.png',png);console.log(name,coverage);return;}
   await page.waitForTimeout(5000);
  }
  throw Error('Terrain never became visible: '+name);
 };
 const requested=process.env.GEO_SHOTS?.split(',');
 for(const scene of ['Mountain range','Clay hills']){
  const prefix=scene.toLowerCase().replaceAll(' ','-');
  const jobs=[
   ...['original','continuous','connected'].map(mode=>({mode,angle:48,suffix:'strategic'})),
   ...['original','connected'].map(mode=>({mode,angle:68,suffix:'low-angle'}))
  ].filter(j=>!requested||requested.includes(prefix+'-'+j.mode+'-'+j.suffix));
  if(!jobs.length)continue;
  await select('Scene',scene);
  for(const job of jobs){
   await tilt(job.angle);
   await select('Formation renderer',job.mode);
   await shot(prefix+'-'+job.mode+'-'+job.suffix);
  }
 }
 if(!requested)for(const scene of ['Single mountain hex','Two mountain hexes','Three mountain hexes','Mountain to clay','Classic board']){
  await select('Scene',scene);await settle();
  checks.push({scene,canvas:await page.locator('.world-view canvas').count()});console.log(scene);
 }
 writeFileSync(out+'/checks.json',JSON.stringify({checks,errors},null,2));
 if(errors.length)process.exitCode=1;
}finally{await browser.close();}
