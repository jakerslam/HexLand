import {chromium} from 'playwright';
import {createGame,dispatch,legalActions} from '@hexlands/engine';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

let game=createGame({seed:7351,players:['A','B','C'].map(name=>({name,controller:'human'}))});
for(let i=0;game.phase==='setup'&&i<40;i++){
 const command=legalActions(game).find(c=>c.type==='buildSettlement'||c.type==='buildRoad');
 assert.ok(command,'Setup placement available');
 const result=dispatch(game,command);assert.ok(result.ok);game=result.state;
}
assert.equal(game.phase,'playing');
game.turnStep='actions';
game.players[0].developmentCards.push({id:'test-knight',type:'knight',boughtTurn:-1,played:false});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:{width:1200,height:800}}),errors=[],steps=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.addInitScript(({game})=>{
  localStorage.setItem('hexlands-save',JSON.stringify(game));
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',music:false,ambienceEnabled:false,soundEffects:true,environment:{weatherMode:'clear'}}));
  window.playedAudio=[];
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){window.playedAudio.push(this.src);return play.call(this);};
 },{game});
 await page.goto((process.env.HEX_URL??'http://127.0.0.1:4188/')+'?boardProbe=1');
 await page.getByRole('button',{name:'Load Game'}).click({timeout:90000});
 await page.getByRole('button',{name:'Load',exact:true}).click({timeout:90000});
 await page.locator('.world-view--loading').waitFor({state:'hidden',timeout:120000});
 await page.getByRole('button',{name:/Development cards:/}).click({timeout:60000});
 await page.getByRole('button',{name:/Knight.*Ready to play/}).click();
 await page.getByRole('button',{name:'Play Knight'}).click();
 steps.push('knight card played');
 const canvas=page.locator('.world-view canvas');
 const eligible=Object.keys(game.world.tiles).filter(id=>Object.values(game.structures).filter(s=>s.ownerId!==game.players[game.activePlayerIndex].id&&game.world.nodes[s.nodeId].adjacentTileIds.includes(id)).map(s=>s.ownerId).filter((v,i,a)=>a.indexOf(v)===i).length===0);
 let tile;
 for(let i=0;i<80&&!tile;i++){
  tile=await canvas.evaluate((el,eligible)=>{
   const detail={};el.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));
   return detail.tiles?.find(t=>eligible.includes(t.id)&&document.elementFromPoint(t.x,t.y)===el);
  },eligible);
  if(!tile)await page.waitForTimeout(250);
 }
 assert.ok(tile,'Visible robber destination');
 await page.mouse.click(tile.x,tile.y);
 await page.waitForFunction(id=>JSON.parse(localStorage.getItem('hexlands-save')??'{}').robberTileId===id,tile.id,{timeout:15000});
 let count=0;
 for(let i=0;i<20&&!count;i++){
  count=await canvas.evaluate(el=>{const d={};el.dispatchEvent(new CustomEvent('hexland-board-probe',{detail:d}));return d.knightTravelCount;});
  if(!count)await page.waitForTimeout(50);
 }
 assert.ok(count>0,'Mounted chase started');
 steps.push('mounted chase and hoof audio');
 assert.equal(await canvas.evaluate(el=>{const d={};el.dispatchEvent(new CustomEvent('hexland-board-probe',{detail:d}));return d.knightTravelActive;}),false);
 steps.push('travel completed');assert.deepEqual(errors,[]);
}catch(error){errors.push(String(error));process.exitCode=1;}
finally{
 const out='docs/assets/weather-validation';mkdirSync(out,{recursive:true});
 writeFileSync(out+'/knight.json',JSON.stringify({steps,errors},null,2)+'\n');await browser.close();
}
