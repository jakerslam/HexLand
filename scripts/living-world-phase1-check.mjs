import {chromium} from 'playwright';
import {createGame} from '../packages/engine/src/index.ts';
import {playAiTurn} from '../packages/ai/src/index.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const output=process.env.LIVING_WORLD_EVIDENCE??'/tmp/hexland-world-phase1';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
const results=[];
try{
 for(const scenario of ['classic','rivers']){
  let game=createGame({seed:42851,ruleset:scenario==='rivers'?'tradersBarbarians':'classic',tradersScenario:'rivers',
   players:[1,2,3].map(n=>({name:'Player '+n,controller:'ai',strategy:'strong'}))});
  for(let i=0;i<100&&Object.keys(game.structures).length<8;i++){
   const next=playAiTurn(game,12);if(next===game)break;game=next;
  }
  game.players[0].controller='human';
  const page=await browser.newPage({viewport:{width:1100,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE\./i.test(m.text()))errors.push(m.text());});
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({graphicsQuality:'low',music:false,soundEffects:false,ambienceEnabled:false,aiTurnSpeed:'slow'}));
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4191/');
  await page.getByRole('button',{name:'Load Game'}).click({timeout:90000});
  await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  await page.getByRole('button',{name:'Settings'}).click();
  await page.locator('label').filter({hasText:'Lighting scene'}).locator('select').selectOption('night');
  await page.getByRole('button',{name:'Enter ambient view'}).click();
  await page.getByRole('button',{name:'World tour'}).click();
  await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Stop tour'}).click();
  const follow=page.getByLabel('Follow a character or vehicle');
  await follow.waitFor({state:'visible',timeout:90000});
  await follow.locator('option').filter({hasText:'Settlement resident'}).first().waitFor({state:'attached',timeout:90000});
  const resident=await follow.locator('option').filter({hasText:'Settlement resident'}).first().getAttribute('value');
  await follow.selectOption(resident);await page.waitForTimeout(500);
  assert.equal(await follow.inputValue(),resident);
  await follow.selectOption('');
  await page.screenshot({path:output+'/'+scenario+'-night.png'});
  await page.getByRole('button',{name:'Return to game'}).click();
  results.push({scenario,structures:Object.keys(game.structures).length,errors});
  await page.close();
 }
 writeFileSync(output+'/report.json',JSON.stringify(results,null,2));
 console.log(results);assert(results.every(r=>!r.errors.length));
}finally{await browser.close();}
