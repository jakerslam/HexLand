import {chromium} from 'playwright';
import {createGame} from '../packages/engine/src/index.ts';
import assert from 'node:assert/strict';

const game=createGame({seed:42851});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({game})=>{
  localStorage.setItem('hexlands-save',JSON.stringify(game));
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',music:false,soundEffects:false,ambienceEnabled:false}));
 },{game});
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4399/',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByRole('button',{name:'Load Game'}).click({timeout:120000});
 await page.getByRole('button',{name:'Load',exact:true}).click();
 await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:120000});
 await page.getByRole('button',{name:'Settings'}).click({force:true});
 await page.getByRole('button',{name:'Enter ambient view'}).click({force:true});
 const save=async()=>{
  await page.getByRole('button',{name:'Save view'}).click({force:true});
  return page.evaluate(()=>JSON.parse(Object.entries(localStorage).find(([key])=>key.startsWith('hexland-viewpoint-'))[1]));
 };
 const initial=await save();
 await page.getByRole('button',{name:'World tour'}).click({force:true});
 await page.waitForTimeout(1300);
 const moving=await save();
 await page.getByRole('button',{name:'Stop tour'}).click({force:true});
 const stopped=await save();
 await page.waitForTimeout(700);
 const later=await save();
 assert.notDeepEqual(moving,initial,'tour moves the camera');
 assert.deepEqual(later,stopped,'stopped tour leaves the camera fixed');
 const canvas=await page.locator('.world-view canvas').boundingBox();
 await page.mouse.move(canvas.x+canvas.width/2,canvas.y+canvas.height/2);
 await page.mouse.wheel(0,-120);
 await page.waitForTimeout(1500);
 const zoomed=await save();
 assert.ok(zoomed.zoom>stopped.zoom,'wheel zoom settles toward the requested level');
 assert.deepEqual(errors,[]);
 console.log('Ambient tour, interruption and wheel zoom passed');
}finally{await browser.close();}
