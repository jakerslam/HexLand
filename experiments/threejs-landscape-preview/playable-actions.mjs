import {chromium} from 'playwright';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {createHash} from 'node:crypto';import {dispatch} from '../../packages/engine/src/index.ts';import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const out=resolve(process.env.HEX_CAPTURE_OUT??'/tmp/hexland-playable-landscape');mkdirSync(out,{recursive:true});
const [seed='123',flag='0',tag='action',motion='full',view='desktop']=process.argv.slice(2);
const fixture=JSON.parse(readFileSync(resolve(out,'fixture-'+seed+'.json'),'utf8'));const sha=g=>createHash('sha256').update(JSON.stringify(g)).digest('hex');
const reduced=motion==='reduced';const mobile=view==='mobile';
const config={staticMenu:true,graphicsQuality:'low',waterQuality:'low',adaptiveResolution:false,soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed',paintover:true,environment:{lightingScene:'midday',weatherMode:'clear',dynamicSun:false,dynamicWind:false,reducedMotion:reduced}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--no-zygote','--no-sandbox','--disable-dev-shm-usage']});
const errors=[];try{
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:800,height:600},deviceScaleFactor:.5,isMobile:mobile,hasTouch:mobile,reducedMotion:reduced?'reduce':'no-preference'});
 // Software WebGL can block the UI thread during a redraw. Preserve each state assertion; allow locator responsiveness to be observed separately.
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(({game,config})=>{localStorage.setItem('hexlands-save',JSON.stringify(game));localStorage.setItem('hexlands-settings',JSON.stringify(config));},{game:fixture.game,config});
 const t=Date.now();await page.goto((process.env.HEXLAND_URL??'http://127.0.0.1:4180/')+'?boardProbe&landscapeBlendPreview='+flag,{waitUntil:'domcontentloaded',timeout:60000});
 await page.getByRole('button',{name:'Load Game'}).click({timeout:60000});await page.getByRole('button',{name:'Load',exact:true}).first().click({timeout:60000});
 await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:100000});await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:30000}).catch(()=>{});console.log('ready',Date.now()-t);
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')));const state=await read();assert.equal(state.turnStep,'awaitRoll');
 await page.evaluate(()=>{window.__samples=[];window.__flightEvents=[];window.__observing=true;window.__rollAt=0;window.__lastHud='';window.__lastPhase='';const sample=()=>{const at=performance.now(),hud=document.querySelector('[data-resource-hud="wheat"] b')?.textContent??'',dice=document.querySelector('.dice-result-bottom')?.className??'';if(hud!==window.__lastHud){window.__samples.push({at,hud});window.__lastHud=hud}if(dice!==window.__lastPhase){window.__samples.push({at,dice});window.__lastPhase=dice}for(const e of document.querySelectorAll('[data-resource-flight]')){const id=e.getAttribute('data-resource-flight'),ready=e.classList.contains('flight-ready');const key=id+':'+ready;if(!window.__flightEvents.some(x=>x.key===key)){const css=getComputedStyle(e);window.__flightEvents.push({key,id,at,ready,label:e.getAttribute('aria-label'),classes:e.className,animation:css.animationName,duration:css.animationDuration});}}};new MutationObserver(sample).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class']});sample();});
 const roll=page.getByRole('button',{name:/Roll dice/i});await roll.evaluate(el=>{window.__rollAt=performance.now();el.click()});console.log('roll click');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hexlands-save')).turnStep==='actions',undefined,{timeout:30000});
 const rolled=await read();assert.deepEqual(rolled.lastRoll,fixture.roll);assert.deepEqual(rolled.players.map(p=>p.resources),fixture.expected.players.map(p=>p.resources));assert.equal(sha(rolled.world),sha(fixture.expected.world));assert.equal(sha(rolled),sha(fixture.expected));
 await page.waitForFunction(n=>document.querySelector('[data-resource-hud="wheat"] b')?.textContent===String(n),rolled.players[rolled.activePlayerIndex].resources.wheat,{timeout:20000});
 const observed=await page.evaluate(()=>({rollAt:window.__rollAt,events:window.__flightEvents,samples:window.__samples}));
 console.log('roll evidence',JSON.stringify(observed));
 // Roll again while actions: the actual UI handler refuses a second command.
 await roll.evaluate(el=>el.click());const repeated=await read();assert.equal(sha(repeated),sha(rolled));
 await page.getByRole('button',{name:'Build',exact:true}).evaluate(el=>el.click());
 await page.getByRole('button',{name:/Build Road ·/i}).evaluate(el=>el.click());
 const probe=()=>page.locator('.world-view canvas').evaluate(c=>{const detail={};c.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));return detail.targets?.filter(t=>{const e=document.elementFromPoint(t.x,t.y);return e===c;})??[]});
 let targets=[];for(let i=0;i<12;i++){targets=await probe();if(targets.length)break;await page.waitForTimeout(300);}
 console.log('targets',JSON.stringify(targets.slice(0,5)));const legal=targets.find(t=>fixture.actions.some(a=>a.type==='buildRoad'&&a.connectionId===t.id));assert.ok(legal,'no visible legal road target');
 const command=fixture.actions.find(a=>a.connectionId===legal.id);const expected=dispatch(rolled,command);assert.ok(expected.ok);
 await page.evaluate(()=>{window.__placementAt=performance.now()});if(mobile)await page.touchscreen.tap(legal.x,legal.y);else await page.mouse.click(legal.x,legal.y);
 await page.waitForFunction(id=>Boolean(JSON.parse(localStorage.getItem('hexlands-save')).roads[id]),legal.id,{timeout:30000});
 const placed=await read();assert.deepEqual(placed.roads,expected.state.roads);assert.deepEqual(placed.players.map(p=>p.resources),expected.state.players.map(p=>p.resources));assert.equal(sha(placed.world),sha(rolled.world));assert.equal(sha(placed),sha(expected.state));
 await page.waitForTimeout(1700);const all=await page.evaluate(()=>({rollAt:window.__rollAt,placementAt:window.__placementAt,events:window.__flightEvents,samples:window.__samples,dimensions:[innerWidth,innerHeight,document.documentElement.scrollWidth]}));
 assert.equal(all.dimensions[0],all.dimensions[2]);
 if(!reduced){assert.ok(all.events.some(e=>e.ready&&e.label==='Wheat resource card'&&e.animation==='resource-card-flight'));for(const label of ['Wood resource card','Brick resource card'])assert.ok(all.events.some(e=>e.ready&&e.label===label&&e.animation==='resource-spend-flight'));}
 else{assert.ok(all.events.filter(e=>e.ready).every(e=>e.animation==='none'||parseFloat(e.duration)<=.01));}
 const stats=await page.locator('.renderer-diagnostics').innerText({timeout:5000}).catch(()=>null);
 const result={seed,flag,tag,motion,view,roll:rolled.lastRoll,stateHash:sha(state),worldHash:sha(state.world),rolledHash:sha(rolled),placedHash:sha(placed),road:legal.id,expectedHash:sha(expected.state),observed:all,stats,errors};
 writeFileSync(resolve(out,tag+'.json'),JSON.stringify(result,null,2));console.log('placement confirmed',JSON.stringify(result).slice(0,5000));assert.deepEqual(errors,[]);
}finally{await browser.close();}
