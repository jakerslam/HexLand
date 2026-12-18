import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createExplorationScenario} from '@hexlands/engine';
import {stepExpeditionAI} from '@hexlands/ai';

async function main(){
let state=createExplorationScenario('landHo',42,['p1','p2','p3']);
for(let i=0;i<150&&state.phase!=='tradeBuild';i++){
 const result=stepExpeditionAI(state);if(result.error)throw Error(result.error);state=result.state;
}
assert.equal(state.phase,'tradeBuild');assert.equal(state.activePlayerId,'p1');

const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({state})=>{
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   const open=indexedDB.open('hexlands-games',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('saves',{keyPath:'id'});
   open.onsuccess=()=>{const tx=open.result.transaction('saves','readwrite');tx.objectStore('saves').put({
    id:'ship-check',name:'Ship check',updatedAt:1,expedition:state,
    expeditionProfiles:[{name:'Player',color:'#4685ca',controller:'human'},{name:'AI 2',color:'#ca7546',controller:'ai'},{name:'AI 3',color:'#64a269',controller:'ai'}]
   });};
  },{state});
  const url=new URL(process.env.HEX_URL??'http://127.0.0.1:4188/');url.searchParams.set('boardProbe','1');await page.goto(url.href);
  const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
  await ui.getByRole('button',{name:'Load Game',exact:true}).click({timeout:90000});
  await ui.getByRole('button',{name:'Load',exact:true}).click();
  await ui.getByRole('button',{name:'Inspect ships'}).click({timeout:90000});
  if(mobile)await ui.getByRole('button',{name:/ship:4.*movement/}).click();
  else {
   const canvas=ui.locator('.world-view canvas');
   let point:{x:number;y:number}|undefined;
   for(let i=0;i<120&&!point;i++){
    point=await canvas.evaluate(element=>{
     const detail:{ships?:{id:string;x:number;y:number}[]}={};
     element.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));
     const ship=detail.ships?.find(s=>s.id==='ship:4'&&document.elementFromPoint(s.x,s.y)===element);
     if(!ship)return undefined;
     const rect=element.getBoundingClientRect();return {x:ship.x-rect.left,y:ship.y-rect.top};
    });
    if(!point)await page.waitForTimeout(500);
   }
   assert.ok(point,'Owned ship must be visible and unobstructed');
   await canvas.click({position:point});
  }
  await ui.getByRole('heading',{name:'Ship manifest'}).waitFor();
  assert.match(await ui.locator('.ck-popup-details').innerText(),/settler/);
  assert.match(await ui.locator('.ck-popup-details').innerText(),/2 \/ 2 spaces/);
  if(process.env.HEX_CAPTURE_EVIDENCE==='1'){
   const dir='docs/evidence/expedition-ship-manifest';mkdirSync(dir,{recursive:true});
   await page.screenshot({path:dir+'/'+(mobile?'mobile':'desktop')+'.png'});
  }
  await ui.getByRole('button',{name:'Select ship',exact:true}).click();
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}

}
void main();
