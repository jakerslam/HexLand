import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.GEO_EVIDENCE??'/tmp/hex-geology-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const errors=[],checks=[];
const jobs=[
 ...['Mountain range','Clay hills'].flatMap(scene=>[
  ...['original','continuous','connected'].map(mode=>({scene,mode,tilt:48,angle:'strategic'})),
  ...['original','connected'].map(mode=>({scene,mode,tilt:68,angle:'low-angle'}))
 ]),
];
const nameOf=j=>j.scene.toLowerCase().replaceAll(' ','-')+'-'+j.mode+'-'+j.angle;
try{
 const inspector=await browser.newPage();
 for(const job of jobs){
  const name=nameOf(job);
  if(process.env.GEO_SHOTS&&!process.env.GEO_SHOTS.split(',').includes(name))continue;
  const page=await browser.newPage({viewport:{width:1100,height:720}});
  try{
   await page.addInitScript(()=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,graphicsQuality:'low'}));
    localStorage.setItem('hexlands-music-restored-v1','1');
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(t=>setTimeout(()=>cb(t),100));
   });
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500));});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:47862/',{waitUntil:'domcontentloaded'});
   await page.getByText('Studio & tools').click({timeout:90000});
   await page.getByRole('button',{name:'Art Studio',exact:true}).click();
   await page.getByRole('button',{name:'Terrain Studio',exact:true}).click();
   await page.locator('.terrain-studio aside select').first().waitFor({state:'attached',timeout:90000});
   await page.evaluate(({scene,mode,tilt})=>{
    const label=name=>[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.firstChild?.textContent?.trim()===name);
    const select=(name,value)=>{const el=label(name)?.querySelector('select');if(!el)throw Error('Missing '+name);el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));};
    select('Formation renderer',mode);
    const input=[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.textContent.startsWith('Camera tilt'))?.querySelector('input');
    if(!input)throw Error('Missing camera tilt');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,String(tilt));
    input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
    select('Scene',scene);
   },job);
   await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:240000});
   await page.waitForTimeout(6000);
   let valid=false;
   for(let attempt=0;attempt<5;attempt++){
    const png=await page.locator('.terrain-stage').screenshot({timeout:180000});
    const coverage=await inspector.evaluate(async ({data,clay})=>{
     const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
     const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
     const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
     const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let hits=0,total=0;
     for(let i=0;i<pixels.length;i+=64){const r=pixels[i],g=pixels[i+1],b=pixels[i+2];total++;
      if(clay?r>g*1.18&&g>b*1.15&&r>80:Math.max(r,g,b)-Math.min(r,g,b)<24&&r>40&&r<185)hits++;
     }return hits/total;
    },{data:png.toString('base64'),clay:job.scene==='Clay hills'});
    if(coverage>.12){writeFileSync(out+'/'+name+'.png',png);checks.push({name,coverage});console.log(name,coverage);valid=true;break;}
    await page.waitForTimeout(5000);
   }
   if(!valid)errors.push('Terrain never became visible: '+name);
  }finally{await page.close();}
 }
 writeFileSync(out+'/checks.json',JSON.stringify({checks,errors},null,2));
 if(errors.length)process.exitCode=1;
}finally{await browser.close();}
