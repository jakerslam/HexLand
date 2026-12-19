import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';

const output=process.env.LIVING_WORLD_EVIDENCE??'/tmp/hexland-living-world';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
const reports=[];
async function measure(page){
 return page.evaluate(()=>new Promise(resolve=>{
  const frames=[];let previous;
  function tick(time){
   if(previous!==undefined)frames.push(time-previous);
   previous=time;
   if(frames.length<90){requestAnimationFrame(tick);return;}
   const sorted=[...frames].sort((a,b)=>a-b),mean=frames.reduce((a,b)=>a+b,0)/frames.length;
   resolve({frames:frames.length,fps:Math.round(1000/mean*10)/10,p50:sorted[45],p95:sorted[85],p99:sorted[89]});
  }
  requestAnimationFrame(tick);
 }));
}
try{
 for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]]){
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,soundEffects:false,graphicsQuality:'low'})));
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4191/');
  await page.getByRole('button',{name:'New Game'}).click({timeout:90000});
  await page.getByRole('button',{name:/Start Game/}).click({timeout:90000});
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  const gameplay=await measure(page);
  await page.getByRole('button',{name:'Settings'}).click();
  await page.getByRole('button',{name:'Enter ambient view'}).click();
  await page.getByRole('button',{name:'Save view'}).click();
  await page.getByRole('button',{name:'Gentle orbit'}).click();
  const ambient=await measure(page);
  await page.getByRole('button',{name:'Stop orbit'}).click();
  await page.getByRole('button',{name:'Saved view'}).click();
  await page.screenshot({path:output+'/ambient-'+name+'.png'});
  await page.getByRole('button',{name:'Return to game'}).click();
  reports.push({name,viewport,graphics:'low',gameplay,ambient,errors});
  await page.close();
 }
 writeFileSync(output+'/report.json',JSON.stringify({method:'Headless Chromium, 90 animation frames per measurement. Mobile is viewport emulation.',reports},null,2));
 console.log(JSON.stringify(reports));
 if(reports.some(report=>report.errors.length))process.exitCode=1;
}finally{await browser.close();}
