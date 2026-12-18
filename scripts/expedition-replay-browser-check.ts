import {chromium} from 'playwright';
import {createExplorationScenario,dispatchExpedition,expeditionSetupTargets,type ExpeditionReplay} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const replay:ExpeditionReplay={scenario:'landHo',seed:91,players:['p1','p2','p3'],commands:[]};
 const initial=createExplorationScenario(replay.scenario,replay.seed,replay.players);
 const step=initial.setup!.queue[initial.setup!.index]!;
 const targets=expeditionSetupTargets(initial);
 const command={type:'setupPlace' as const,playerId:step.playerId,kind:step.kind,targetId:targets[0]!};
 const result=dispatchExpedition(initial,command);
 if(!result.ok)throw Error(result.reason);
 replay.commands.push(command);
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   await page.evaluate(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false})));
   await page.reload();
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Settings',exact:true}).click();
   await ui.locator('input[type=file]').setInputFiles({name:'expedition.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replay))});
   await ui.getByText('Expedition replay',{exact:true}).waitFor();
   await ui.getByRole('button',{name:'Next',exact:true}).click();
   await ui.getByText(/Command 1 \/ 1/).waitFor();
   await ui.getByRole('button',{name:'Previous'}).click();
   await ui.getByText(/Command 0 \/ 1/).waitFor();
   await ui.getByRole('button',{name:'Close',exact:true}).click();
   await ui.getByRole('button',{name:'New Game'}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
