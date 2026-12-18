import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const viewport={width:1280,height:800};
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[
  {name:'You',controller:'human'},{name:'Rival',controller:'ai'},{name:'C',controller:'ai'}
 ]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:'p2',level:2};
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:viewport,isMobile:mobile,hasTouch:mobile});
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,contextualHints:false,worldLighting:'fixed'}));
  },{game});
  const url=new URL(process.env.HEX_URL??'http://127.0.0.1:4188/');url.searchParams.set('boardProbe','1');await page.goto(url.href);
  await page.getByRole('button',{name:'Load Game'}).click();
  await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:120000});
  const canvas=page.locator('.world-view canvas');
  await canvas.waitFor({timeout:120000});
  let target:{id:string;x:number;y:number}|undefined;
  for(let i=0;i<120&&!target;i++){
   target=await canvas.evaluate((el,id)=>{
    const detail:{structures?:{id:string;x:number;y:number}[]}={};
    el.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));
    return detail.structures?.find(t=>t.id===id&&document.elementFromPoint(t.x,t.y)===el);
   },node.id);
   if(!target)await page.waitForTimeout(250);
  }
  assert.ok(target,'Visible city target');
  await page.evaluate(()=>history.replaceState(null,'',location.pathname));
  if(mobile)await page.touchscreen.tap(target.x,target.y);else await page.mouse.click(target.x,target.y);
  const details=page.getByRole('dialog',{name:'City details'});
  await details.waitFor({timeout:10000});
  await details.getByText('Rival’s city').waitFor();
  const evidence=process.env.HEX_CITY_INSPECTION_EVIDENCE;
  if(evidence){await page.waitForTimeout(500);mkdirSync(evidence,{recursive:true});await page.screenshot({path:evidence+'/city-'+(mobile?'mobile':'desktop')+'.png'});}
  assert.equal(await details.getByRole('button',{name:/Build city wall/}).count(),0);
  await details.getByRole('button',{name:'Trade development'}).click();
  const track=page.getByRole('dialog',{name:'Trade development'});
  await track.getByText('Viewing another player’s development.').waitFor();
  assert.equal(await track.getByRole('button',{name:/Upgrade to/}).count(),0);
  assert.equal(await track.getByText(/in hand/).count(),0);
  await page.close();
  }
 }finally{await browser.close();}
}
void main();
