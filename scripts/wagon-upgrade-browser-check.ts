import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:50123,ruleset:'tradersBarbarians',tradersScenario:'tradersTrade',players:[
  {name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}
 ]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 Object.assign(game.players[0]!.resources,{wood:8,wool:8,ore:8});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
  await page.getByRole('button',{name:'Load Game'}).click();
  await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.getByRole('button',{name:'Wagon and trade'}).click();
  await page.getByText('4 movement · Drive off on 7+', {exact:true}).waitFor();
  await page.getByText('5 movement · Drive off on 6+', {exact:true}).waitFor();
  await page.getByRole('button',{name:'Upgrade wagon'}).click();
  await page.getByText('6 movement · Drive off on 5+', {exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  await page.close();
 }finally{await browser.close();}
}
void main();
