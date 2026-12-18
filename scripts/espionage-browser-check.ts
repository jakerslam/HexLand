import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:12,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';
 const ck=game.citiesKnights!,deck=ck.decks.politics;
 ck.hands.p1!.push(deck.splice(deck.findIndex(c=>c.type==='espionage'),1)[0]!);
 ck.hands.p2!.push(ck.decks.trade.pop()!,ck.decks.science.pop()!);
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
  await page.getByRole('button',{name:'Load Game'}).click();
  await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.getByRole('button',{name:'Cities and Knights'}).click();
  await page.getByRole('button',{name:'Cards',exact:true}).click();
  await page.getByRole('button',{name:/Espionage/}).click();
  await page.locator('.ck-panel select').first().selectOption('0');
  await page.getByRole('button',{name:'Play card'}).click();
  await page.getByRole('heading',{name:'Required decision'}).waitFor();
  const options=page.locator('.ck-list button');
  assert.equal(await options.count(),2);
  mkdirSync('docs/evidence/espionage',{recursive:true});
  await page.screenshot({path:'docs/evidence/espionage/committed-choice.png'});
  await options.first().click();
  await page.getByRole('heading',{name:'Required decision'}).waitFor({state:'hidden'});
 }finally{await browser.close();}
}
void main();
