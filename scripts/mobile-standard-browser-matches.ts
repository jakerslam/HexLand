import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const modes=['Classic','Seafarers','Cities & Knights','Traders & Barbarians','Explorers & Pirates'];
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_MATCH_OUTPUT??'docs/benchmarks/mobile-standard-browser';
 mkdirSync(out,{recursive:true});
 const results:{mode:string;seconds:number;seed:number;result:string;errors:string[]}[]=[];
 try{
  for(const mode of modes.filter(m=>!process.env.HEX_MODE||m===process.env.HEX_MODE)){
   const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
   await page.addInitScript(({seed})=>{
    const randomValues=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=((array:Uint32Array)=>array instanceof Uint32Array&&array.length===1?(array[0]=seed,array):randomValues(array)) as typeof crypto.getRandomValues;
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,aiTurnSpeed:'fast',graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed'}));
    const original=window.setTimeout.bind(window);
    // Only accelerate the presentation delay between AI turns.
    window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===140||delay===250?0:delay,...args)) as typeof window.setTimeout;
   },{seed:51000+modes.indexOf(mode)});
   const start=Date.now();
   try{
    await page.goto(process.env.HEX_URL??'http://127.0.0.1:4298/');
    const ui=await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
    await ui.getByRole('button',{name:'New Game'}).click();
    await ui.getByRole('button',{name:new RegExp('^'+mode)}).click();
    if(mode==='Explorers & Pirates'){
     await ui.getByRole('combobox',{name:'Explorers & Pirates scenario'}).click();
     await ui.getByRole('option',{name:'Explorers & Pirates',exact:true}).click();
    }
    const seats=ui.getByRole('switch',{name:/Player \d+:/});
    for(let i=0;i<await seats.count();i++)if(await seats.nth(i).getAttribute('aria-checked')==='true')await seats.nth(i).click();
    await ui.getByRole('button',{name:/Start Game/}).click();
    const result=mode==='Explorers & Pirates'?ui.getByRole('dialog',{name:'Game results'}):ui.locator('.victory-screen');
    await result.waitFor({timeout:900000});
    const details=await result.innerText();
    assert.match(details,/victor|wins|winner/i);
    assert.deepEqual(errors,[]);
    await page.waitForFunction(async seed=>{
     const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('hexlands-games',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
     });
     try{
      const saves=await new Promise<Array<{game?:{seed:number};expedition?:{randomSeed:number}}>>((resolve,reject)=>{
       const request=db.transaction('saves').objectStore('saves').getAll();
       request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      return saves.some(save=>(save.game?.seed??save.expedition?.randomSeed)===seed);
     }finally{db.close();}
    },51000+modes.indexOf(mode),{timeout:15000});
    const slug=mode.toLowerCase().replace(/[^a-z]+/g,'-').replace(/-$/,'');
    await page.screenshot({path:out+'/'+slug+'.png'});
    await result.getByRole('button',{name:/Main [Mm]enu/}).click();
    await ui.getByRole('button',{name:'New Game'}).waitFor();
    results.push({mode,seed:51000+modes.indexOf(mode),seconds:Math.round((Date.now()-start)/1000),result:details,errors});
    writeFileSync(out+'/results.json',JSON.stringify({method:'Chromium mobile landscape emulation, actual UI, all-AI matches with AI delays accelerated. Not a physical device or performance measurement.',results},null,2)+'\n');
    console.log(mode+' completed');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
