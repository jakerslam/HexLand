import {chromium} from 'playwright';
import {createGame,currentPlayer} from '../packages/engine/src/index.ts';
import {playAiTurn} from '../packages/ai/src/index.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const results=[];await mkdir('docs/visuals/characters/gameplay',{recursive:true});
try{
 for(const ruleset of (process.env.RULESETS?.split(',')??['classic','seafarers','citiesKnights'])){
  let game=createGame({seed:42851,ruleset,players:[1,2,3,4].map(n=>({name:'Player '+n,controller:'ai',strategy:'easy'}))});
  for(let i=0;i<1000&&!(game.phase==='playing'&&currentPlayer(game).id==='p1'&&game.turnStep==='awaitRoll');i++){
   const next=playAiTurn(game,12);if(next===game)throw Error('Fixture stalled '+ruleset);game=next;
  }
  assert.equal(game.phase,'playing');assert.equal(currentPlayer(game).id,'p1');
  game.players[0].controller='human';game.turnStep='moveRobber';game.robberResumeStep='actions';
  if(game.citiesKnights)game.citiesKnights.firstInvasion=true;
  const context=await browser.newContext({viewport:{width:1100,height:800},...(process.env.RECORD?{recordVideo:{dir:'docs/visuals/characters/gameplay/recordings',size:{width:960,height:700}}}:{})}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed'}));
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4198',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Load Game'}).click();await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:120000});
  await page.waitForTimeout(1200);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')??'null'));
  const before=await read();assert.equal(before.turnStep,'moveRobber');
  await page.screenshot({path:'docs/visuals/characters/gameplay/'+ruleset+'-board.png',timeout:120000});
  let moved=false,dragged=false;
  if(ruleset==='classic'){
   await page.mouse.move(770,510);await page.mouse.down();
   await page.mouse.move(650,370,{steps:12});await page.mouse.up();
   await page.waitForTimeout(1000);
   const dialog=page.getByRole('dialog',{name:'Choose an opponent to rob'});
   if(await dialog.count())await dialog.getByRole('button').first().click();
   await page.waitForTimeout(700);
   dragged=(await read()).robberTileId!==before.robberTileId;moved=dragged;
  }
  for(const [x,y] of (moved?[]:[[387,485],[387,570],[550,485],[550,570],[630,620],[710,400],[795,350],[305,445],[650,370],[530,320],[750,320],[530,440],[750,440]])){
   await page.mouse.click(x,y);await page.waitForTimeout(900);
   const dialog=page.getByRole('dialog',{name:'Choose an opponent to rob'});
   if(await dialog.count())await dialog.getByRole('button').first().click();
   await page.waitForTimeout(700);
   const after=await read();if(after.robberTileId!==before.robberTileId){moved=true;break;}
  }
  const after=await read();assert.ok(moved,'No board click relocated robber in '+ruleset);assert.deepEqual(errors,[]);
  results.push({ruleset,from:before.robberTileId,to:after.robberTileId,dragged,errors});
  await context.close();
 }
 await writeFile('docs/visuals/characters/gameplay/gameplay-validation'+(process.env.RULESETS?'-'+process.env.RULESETS.replaceAll(',','-'):'')+'.json',JSON.stringify({method:'Seeded save fixtures in desktop Chrome. Board clicks dispatch normal commands. Fixtures set the moveRobber step directly.',results},null,2)+'\n');
}finally{await browser.close();}
