import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';

async function main(){
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[
  {name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}
 ]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:'p1',level:2};
 const other=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable&&Math.hypot(n.x-node.x,n.y-node.y)>2)!;
 game.structures[other.id]={id:'s:'+other.id,nodeId:other.id,ownerId:'p1',level:2};
 const ck=game.citiesKnights!;
 ck.improvements.p1!.trade=2;ck.commodities.p1!.cloth=12;ck.commodityBank.cloth=0;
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
  await page.getByRole('button',{name:'Build',exact:true}).click();
  await page.getByRole('button',{name:'Trade development'}).click();
  await page.getByText('New on this upgrade').waitFor();
  await page.getByText('Exchange two identical commodities for one other good.').first().waitFor();
  await page.getByRole('button',{name:'Upgrade to Merchant Guild'}).click();
  await page.getByRole('status').getByText(/Merchant Guild completed.*Exchange two identical commodities/).waitFor();
  await page.getByText('Establish a metropolis on an available city.').waitFor();
  const location=page.getByRole('combobox',{name:'Metropolis location'});
  await location.click();
  const choices=page.getByRole('option');
  assert.equal(await choices.count(),2);
  const chosen=await choices.nth(1).innerText();
  await choices.nth(1).click();
  assert.equal(await location.innerText(),chosen);
  await page.getByRole('button',{name:'Upgrade to Bank'}).click();
  await page.getByRole('status').getByText(/Bank completed.*Your metropolis is established/).waitFor();
  await page.waitForFunction(id=>{
   const saved=JSON.parse(localStorage.getItem('hexlands-save')??'null');
   return saved?.citiesKnights?.metropolises?.trade?.nodeId===id;
  },other.id);
  await page.getByRole('button',{name:'Upgrade to Commercial Center'}).click();
  await page.getByRole('status').getByText(/Commercial Center completed · Level 5/).waitFor();
  await page.getByText('Maximum level reached.').waitFor();
  assert.equal(await page.getByRole('button',{name:/Upgrade to/}).count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
 }finally{await browser.close();}
}
void main();
