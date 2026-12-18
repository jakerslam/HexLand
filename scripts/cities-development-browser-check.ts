import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {sampleTerrainHeight} from '@hexlands/world';
import {fittedWorldView} from '../packages/renderer/src/cameraFit';
import {buildingVisualRotation} from '../packages/renderer/src/terrain/buildingFootprint';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence';mkdirSync(out,{recursive:true});
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:'p1',level:2};
 game.citiesKnights!.commodities.p1!.cloth=5;game.citiesKnights!.commodityBank.cloth-=5;
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const record=process.env.HEX_RECORD_UPGRADE==='1'&&!mobile;
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,...(record?{recordVideo:{dir:'/tmp/hex-upgrade-video',size:viewport}}:{})});
   const video=page.video();
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   await ui.getByRole('button',{name:'Trade development'}).waitFor();
   await ui.getByRole('button',{name:'Trade development'}).scrollIntoViewIfNeeded();
   await page.screenshot({path:out+'/ck-build-'+name+'.png'});
   await ui.getByRole('button',{name:'Trade development'}).click();
   await ui.getByRole('dialog',{name:'Trade development'}).waitFor();
   if(!mobile){
    const close=ui.getByRole('button',{name:'Close upgrade popup'});
    assert.equal(await close.evaluate(el=>document.activeElement===el),true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await ui.getByRole('button',{name:'Upgrade to Market'}).evaluate(el=>document.activeElement===el),true);
    await page.keyboard.press('Tab');
    assert.equal(await close.evaluate(el=>document.activeElement===el),true);
   }
   assert.equal(await ui.getByText('Current benefits').count(),1);
   assert.equal(await ui.getByText('After upgrade').count(),1);
   const size=await (mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frames()[1]!:page).evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);assert.equal(size[0],size[1]);
   await page.screenshot({path:out+'/ck-upgrade-'+name+'.png'});
   if(record)await page.waitForTimeout(1000);
   await ui.getByRole('button',{name:'Upgrade to Market'}).click();
   await ui.getByRole('status').getByText(/Market completed · Level 1/).waitFor();
   await ui.getByRole('button',{name:'Upgrade to Trading House'}).waitFor();
   await page.screenshot({path:out+'/ck-upgrade-completed-'+name+'.png'});
   if(record)await page.waitForTimeout(1200);
   await ui.getByRole('button',{name:'Close upgrade popup'}).click();
   await page.waitForTimeout(1200);
   await page.screenshot({path:out+'/ck-development-world-'+name+'.png'});
   if(!mobile){
    const fit=fittedWorldView(game.world,viewport.width,viewport.height,24,0);
    const camera=new THREE.OrthographicCamera(-8.5*viewport.width/viewport.height,8.5*viewport.width/viewport.height,8.5,-8.5,.1,100);
    const tilt=24*Math.PI/180;
    camera.up.set(0,0,1);
    camera.position.set(fit.x,fit.y-Math.sin(tilt)*30,Math.cos(tilt)*30);
    camera.lookAt(fit.x,fit.y,0);camera.zoom=fit.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const angle=buildingVisualRotation(game.world.seed,node.id);
    const x=node.x+Math.cos(angle)*.49,y=node.y+Math.sin(angle)*.49;
    const point=new THREE.Vector3(x,y,sampleTerrainHeight(game.world,x,y)+.07).project(camera);
    await page.mouse.click((point.x+1)*viewport.width/2,(1-point.y)*viewport.height/2);
    await ui.getByRole('dialog',{name:'Trade development'}).waitFor({timeout:10000});
    await ui.getByRole('button',{name:'Close upgrade popup'}).click();
   }
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   const trade=ui.getByRole('button',{name:'Trade development'});
   await trade.waitFor();
   assert.match(await trade.innerText(),/Market[\s\S]*Lv 1[\s\S]*Trading House/);
   await trade.click();
   await ui.getByRole('button',{name:'Upgrade to Trading House'}).waitFor();
   await ui.getByRole('button',{name:'Close upgrade popup'}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   await ui.getByRole('button',{name:/^City wall/}).click();
   await ui.getByRole('dialog',{name:'City wall'}).waitFor();
   assert.equal(await ui.getByRole('button',{name:'Fortify city'}).isDisabled(),true);
   await ui.getByText('You need two brick.',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
   if(video)await video.saveAs('docs/visuals/cities-knights/build-interface/upgrade-interaction.webm');
  }
 }finally{await browser.close();}
}
void main();
