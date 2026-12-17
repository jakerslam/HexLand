import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
const mobile=process.env.MOBILE==='1',base=process.env.HEXLAND_URL??'http://127.0.0.1:4175/';
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},hasTouch:mobile,isMobile:mobile});
const errors=[],steps=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,autoRoll:false,aiTurnSpeed:'fast'})));
const read=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('hexlands-games');r.onerror=reject;r.onsuccess=()=>{const q=r.result.transaction('saves').objectStore('saves').getAll();q.onerror=reject;q.onsuccess=()=>resolve(q.result.sort((a,b)=>b.updatedAt-a.updatedAt)[0]?.game);};
}));
const targets=()=>page.evaluate(()=>{
 const canvas=document.querySelector('.world-view canvas');if(!canvas)return [];
 const detail={targets:[]};canvas.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));
 return detail.targets.filter(p=>p.x>8&&p.y>8&&p.x<innerWidth-8&&p.y<innerHeight-8&&document.elementFromPoint(p.x,p.y)===canvas);
});
try{
 await page.goto(base+(base.includes('?')?'&':'?')+'boardProbe=1');
 await page.getByRole('button',{name:'New Game'}).click({force:true,timeout:90000});
 await page.getByText('Seafarers',{exact:true}).click({force:true});
 await page.getByRole('button',{name:/Start Game/}).click({force:true});
 await page.locator('.world-view canvas').waitFor({timeout:90000});
 for(let i=0;i<2;i++){
  let choices=[];for(let j=0;j<80&&!choices.length;j++){choices=await targets();if(!choices.length)await page.waitForTimeout(500);}
  if(!choices.length)throw Error('No unobstructed legal placement target at setup step '+i);
  const target=choices[Math.floor(choices.length/2)],before=await read();
  await page.mouse.click(target.x,target.y);
  let after;
  for(let j=0;j<120;j++){
   after=await read();
   const placed=i===0?after?.structures[target.id]:after?.roads[target.id];
   if(placed?.ownerId==='p1')break;
   await page.waitForTimeout(250);
  }
  if(!(i===0?after?.structures[target.id]:after?.roads[target.id]))throw Error('Clicked target was not placed: '+target.id);
  steps.push({action:i===0?'settlement':'road',id:target.id});
 }
}catch(e){errors.push(String(e));process.exitCode=1;}
finally{
 const out=process.env.HEX_EVIDENCE_DIR??'docs/assets/seafarers-validation';
 mkdirSync(out,{recursive:true});
 writeFileSync(out+'/browser-'+(mobile?'mobile':'desktop')+'.json',JSON.stringify({steps,errors},null,2)+'\n');
 await browser.close();
}
