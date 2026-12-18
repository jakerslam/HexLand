import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:23,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';game.players[0]!.victoryPoints=2;game.players[1]!.victoryPoints=3;
 game.players[1]!.resources.wood=2;
 const ck=game.citiesKnights!,deck=ck.decks.trade;
 ck.hands.p1!.push(deck.splice(deck.findIndex(c=>c.type==='guildDues'),1)[0]!);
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
  await page.getByRole('button',{name:/Guild Dues/}).click();
  await page.locator('.ck-panel select').first().selectOption('0');
  await page.getByRole('button',{name:'Play card'}).click();
  await page.getByText('Choose 2 goods to take.').waitFor();
  const wood=page.locator('.ck-good').filter({hasText:'wood'}).locator('input');
  await wood.fill('2');
  assert.equal(await page.getByRole('button',{name:'Take goods'}).isEnabled(),true);
  mkdirSync('docs/evidence/guild-dues',{recursive:true});
  await page.screenshot({path:'docs/evidence/guild-dues/committed-choice.png'});
  await page.getByRole('button',{name:'Take goods'}).click();
  await page.getByRole('heading',{name:'Required decision'}).waitFor({state:'hidden'});
 }finally{await browser.close();}
}
void main();
