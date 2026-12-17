import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const mobile=process.env.MOBILE==='1',mode=process.env.GAME_MODE??'Seafarers',preset=process.env.PRESET??'integrated';
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});
const errors=[],started=Date.now();page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,autoRoll:true,aiTurnSpeed:'fast'}));
 // Limit presentation frames in software-rendered CI; the real game loop remains active.
 const frame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=callback=>window.setTimeout(()=>frame(callback),160);
});
let result;
try{
 await page.goto(process.env.HEXLAND_URL??'http://127.0.0.1:4175/');
 await page.getByRole('button',{name:'New Game'}).click({force:true,timeout:90000});
 await page.getByText(mode,{exact:true}).click({force:true});
 if(mode==='Seafarers')await page.getByLabel('Seafarers scenario').selectOption(preset);
 await page.getByRole('switch',{name:/Player 1:/}).click({force:true});
 await page.getByRole('button',{name:/Start Game/}).click({force:true});
 await page.locator('.world-view canvas').waitFor({timeout:90000});
 let game,lastProgress=0;
 const readGame=()=>page.evaluate(()=>new Promise(resolve=>{
  const r=indexedDB.open('hexlands-games');r.onerror=()=>resolve(null);r.onsuccess=()=>{const q=r.result.transaction('saves').objectStore('saves').getAll();q.onsuccess=()=>resolve(q.result.sort((a,b)=>b.updatedAt-a.updatedAt)[0]?.game??null);};
 }));
 while(Date.now()-started<900000){
  game=await readGame();if(game&&game.round!==lastProgress){lastProgress=game.round;if(lastProgress%10===0)console.log('Round',lastProgress,game.phase,game.turnStep);}if(game?.phase==='finished')break;
  await page.waitForTimeout(3000);
 }
 if(game?.phase!=='finished')throw Error('Match did not finish within 15 minutes');
 result={mode,preset,mobile,phase:game.phase,round:game.round,winnerId:game.winnerId,events:game.events.length,elapsedMs:Date.now()-started,errors};
 await page.screenshot({path:'docs/assets/seafarers-validation/match-'+mode.toLowerCase()+'-'+preset+(mobile?'-mobile':'')+'.png',timeout:90000});
}catch(e){result={mode,preset,mobile,errors,error:String(e),elapsedMs:Date.now()-started};process.exitCode=1;}
finally{
 mkdirSync('docs/assets/seafarers-validation',{recursive:true});
 writeFileSync('docs/assets/seafarers-validation/match-'+mode.toLowerCase()+'-'+preset+(mobile?'-mobile':'')+'.json',JSON.stringify(result,null,2)+'\n');
 await browser.close();
}
