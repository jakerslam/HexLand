import {chromium} from 'playwright';
import {createGame,dispatch,legalActions} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const initial=createGame({seed:92});
 const command=legalActions(initial)[0]!;
 const result=dispatch(initial,command);
 if(!result.ok)throw new Error(result.reason);
 const game=result.state;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   await page.evaluate(async ({initial,game})=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
     const request=indexedDB.open('hexlands-games',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
     request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    await new Promise<void>((resolve,reject)=>{
     const tx=db.transaction('saves','readwrite');
     tx.objectStore('saves').put({id:'replay-test',name:'Replay test',updatedAt:Date.now(),game,replayInitial:initial,replayPartial:false});
     tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });db.close();
   },{initial,game});
   await page.reload();
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Replay',exact:true}).click();
   await ui.getByRole('button',{name:'Next',exact:true}).click();
   await ui.getByText('Command 1 / 1 · Round 1').waitFor();
   await ui.getByRole('button',{name:'Previous'}).click();
   await ui.getByText('Command 0 / 1 · Round 1').waitFor();
   await ui.getByRole('button',{name:'Play',exact:true}).click();
   await ui.getByText('Command 1 / 1 · Round 1').waitFor();
   await ui.getByRole('button',{name:'Close',exact:true}).click();
   await ui.getByRole('heading',{name:'Load Game'}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
