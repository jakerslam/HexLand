import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:73,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';
 const ck=game.citiesKnights!,deck=ck.decks.politics;
 const card=deck.splice(deck.findIndex(c=>c.type==='encouragement'),1)[0]!;
 ck.hands.p1!.push(card);
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   await page.evaluate(async ({game})=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
     const request=indexedDB.open('hexlands-games',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
     request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    await new Promise<void>((resolve,reject)=>{
     const tx=db.transaction('saves','readwrite');
     tx.objectStore('saves').put({id:'progress-test',name:'Progress test',updatedAt:Date.now(),game});
     tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });
    db.close();
   },{game});
   await page.reload();
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Cities and Knights'}).click();
   const panel=ui.getByRole('dialog',{name:'Cities and Knights'});
   await panel.getByRole('button',{name:'Cards',exact:true}).click();
   await panel.getByRole('button',{name:/Encouragement/}).click();
   assert.equal(await panel.getByRole('combobox').count(),0);
   await panel.getByRole('button',{name:'Play card'}).click();
   assert.equal(await panel.getByRole('button',{name:/Encouragement/}).count(),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
