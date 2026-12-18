import {chromium} from 'playwright';
import {createGame,dispatch,commandRejectionReason,wagonDestinations,wagonDecisionPlayer,type GameState,type GameCommand} from '../packages/engine/src/index';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 let game:GameState=createGame({seed:42,ruleset:'tradersBarbarians',tradersScenario:process.env.HEX_CARAVANS?'caravans':'merchantTrains'});
 const apply=(command:GameCommand)=>{const result=dispatch(game,command);if(!result.ok)throw Error(result.reason);game=result.state;};
 while(game.phase==='setup'){
  const playerId=game.players[game.activePlayerIndex]!.id;
  const command=game.pendingSetupSettlementNodeId
   ?Object.keys(game.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(game,c))
   :Object.keys(game.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(game,c));
  if(!command)throw Error('Setup stalled');apply(command);
 }
 game.turnStep='actions';game.merchantTrains!.builtThisTurn=true;
 for(const p of game.players){p.controller='human';p.resources.wheat=2;}
 apply({type:'endTurn',playerId:game.players[game.activePlayerIndex]!.id});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4298/');
   await page.evaluate(async game=>{
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
     const r=indexedDB.open('hexlands-games',1);r.onupgradeneeded=()=>r.result.createObjectStore('saves',{keyPath:'id'});
     r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    await new Promise<void>((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put({id:'ballot',name:'Ballot',updatedAt:Date.now(),game});tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});db.close();
   },game);
   await page.reload();
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   for(let i=0;i<game.players.length;i++){
    await ui.getByRole('button',{name:'Submit bid'}).waitFor({timeout:60000});
    await ui.getByRole('button',{name:'+',exact:true}).first().click();
    await ui.getByRole('button',{name:'Submit bid'}).click();
   }
   for(let i=0;i<game.players.length;i++){
    await ui.getByRole('button',{name:'Assign votes'}).waitFor({timeout:60000});
    await ui.getByRole('button',{name:'Assign votes'}).click();
   }
   await ui.getByRole('dialog',{name:process.env.HEX_CARAVANS?'Caravan vote':'Merchant wagon vote'}).waitFor({state:'hidden'});
   if(process.env.HEX_EVIDENCE_DIR){
    mkdirSync(process.env.HEX_EVIDENCE_DIR,{recursive:true});
    await ui.locator('.cloud-transition').waitFor({state:'hidden',timeout:60000});
    await ui.locator('.world-view--loading').waitFor({state:'hidden',timeout:60000});
    await page.waitForTimeout(500);
    const bounds=await ui.locator('.game-shell').evaluate(el=>({
     scrollLeft:el.scrollLeft,scrollTop:el.scrollTop,
     top:el.querySelector('.topbar')!.getBoundingClientRect().toJSON(),
     game:el.getBoundingClientRect().toJSON()
    }));
    assert.equal(bounds.scrollLeft,0);assert.equal(bounds.scrollTop,0);
    assert.ok(bounds.top.left>=bounds.game.left-1&&bounds.top.right<=bounds.game.right+1);
    await page.screenshot({path:`${process.env.HEX_EVIDENCE_DIR}/${mobile?'mobile':'desktop'}.png`});
   }
   await page.close();
  }
 }finally{await browser.close();}
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
