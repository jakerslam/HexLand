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
 state.wallets.p1!.resources.wood=0;state.wallets.p1!.resources.brick=0;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(({state})=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
    const open=indexedDB.open('hexlands-games',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('saves',{keyPath:'id'});
    open.onsuccess=()=>open.result.transaction('saves','readwrite').objectStore('saves').put({
     id:'cost-check',name:'Cost check',updatedAt:1,expedition:state,
     expeditionProfiles:[{name:'Player',color:'#4685ca',controller:'human'},{name:'AI 2',color:'#ca7546',controller:'ai'},{name:'AI 3',color:'#64a269',controller:'ai'}]
    });
   },{state});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game',exact:true}).click({timeout:90000});
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Actions'}).click({timeout:90000});
   const cost=ui.getByLabel('Construction cost');
   await cost.waitFor();assert.match(await cost.innerText(),/Insufficient resources/);
   await ui.getByRole('button',{name:/^Build Harbor/}).click();
   await ui.getByRole('button',{name:'Actions',exact:true}).click();
   assert.match(await cost.innerText(),/owned/);
   assert.equal(await cost.getByRole('img').count(),2);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
