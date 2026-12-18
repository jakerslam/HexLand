import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

async function main(){
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence/shared-gameplay';
 mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const results:{mode:string;viewport:string;resources:number}[]=[];
 try{
  for(const [viewport,size,mobile] of [
   ['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]
  ] as const){
   for(const [mode,title] of [
    ['classic','Classic'],['seafarers','Seafarers'],['cities-knights','Cities & Knights'],
    ['traders-barbarians','Traders & Barbarians'],['explorers-pirates','Explorers & Pirates']
   ]){
    const page=await browser.newPage({viewport:size,isMobile:mobile,hasTouch:mobile});
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({
     staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low',worldLighting:'fixed'
    })));
    try{
     await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
     const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()
      ?page.frameLocator('#hexland-landscape-viewport'):page;
     await ui.getByRole('button',{name:'New Game'}).click({timeout:60000});
     await ui.getByRole('button',{name:new RegExp('^'+title)}).click();
     await ui.getByRole('button',{name:/Start Game/}).click();
     await ui.locator('.topbar .resource').first().waitFor({timeout:90000});
     const resources=await ui.locator('.topbar .resource').count();
     assert.ok(resources>=5);
     await ui.getByRole('button',{name:'Home',exact:true}).waitFor();
     await page.screenshot({path:out+'/'+mode+'-'+viewport+'.png'});
     await ui.getByRole('button',{name:'Home',exact:true}).click({timeout:60000});
     await ui.getByRole('button',{name:'New Game'}).waitFor({timeout:60000});
     assert.deepEqual(errors,[]);
     results.push({mode,viewport,resources});
    }finally{await page.close();}
   }
  }
 }finally{await browser.close();}
 writeFileSync(out+'/results.json',JSON.stringify(results,null,2)+'\n');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
