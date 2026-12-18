import {chromium} from 'playwright';
import assert from 'node:assert/strict';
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
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
  const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
  await ui.getByRole('button',{name:'Load Game',exact:true}).click({timeout:90000});
  await ui.getByRole('button',{name:'Load',exact:true}).click();
  await ui.getByRole('button',{name:'Inspect ships'}).click({timeout:90000});
  await ui.getByRole('button',{name:/ship:4.*movement/}).click();
  await ui.getByRole('heading',{name:'Ship manifest'}).waitFor();
  assert.match(await ui.locator('.ck-popup-details').innerText(),/settler/);
  assert.match(await ui.locator('.ck-popup-details').innerText(),/2 \/ 2 spaces/);
  await ui.getByRole('button',{name:'Select ship',exact:true}).click();
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}

}
void main();
