import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync} from 'node:fs';

async function main(){
 const game=createGame({seed:42851,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';
 const nodes=Object.values(game.world.nodes).filter(n=>n.buildable);
 const score=(n:typeof nodes[number])=>Math.abs(n.x)+Math.abs(n.y)+n.adjacentTileIds.reduce((sum,id)=>sum+(['forest','farmland','mountain'].includes(game.world.tiles[id]!.terrainId)?8:0),0);
 const center=nodes.sort((a,b)=>score(a)-score(b))[0]!;
 game.structures[center.id]={id:'s:'+center.id,nodeId:center.id,ownerId:game.players[0]!.id,level:1,cityRuins:true};
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/visuals/cities-knights/pillaged-city';mkdirSync(out,{recursive:true});
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await page.waitForTimeout(4000);
   await page.screenshot({path:out+'/board-'+name+'.png'});
   if(!mobile){
    await page.mouse.move(viewport.width/2,viewport.height/2);
    await page.mouse.wheel(0,-1400);
    await page.waitForTimeout(2000);
    await page.screenshot({path:out+'/detail-desktop.png'});
   }
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
