import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {createCombustionEffects,createWreckageLibrary,createSailWear,createWaterDisturbances,loadSeafarersAsset,sampleOceanWave} from '@hexlands/renderer';

const scenes=['Merchant vessel','Warship','Pirate vessel','Fortress','Vessel loss','Survivor withdrawal','Fortress damage','Fortress conquest','Wreckage','Fire and smoke','Water disturbance','Fleet stress','Multiple vessel loss'] as const;
type SceneName=typeof scenes[number];
type Settings={count:number;stage:number;quality:'Low'|'High';scene:SceneName;time:number;playing:boolean;speed:number;wind:number;amplitude:number;night:boolean;reduced:boolean};
export function NavalCombatStudio({onBack}:{onBack:()=>void}){
 const host=useRef<HTMLDivElement>(null),canvasRef=useRef<HTMLCanvasElement|null>(null);
 const [scene,setScene]=useState<SceneName>('Vessel loss'),[time,setTime]=useState(0),[playing,setPlaying]=useState(true),[speed,setSpeed]=useState(1);
 const [count,setCount]=useState(5),[stage,setStage]=useState(1),[quality,setQuality]=useState<'Low'|'High'>('High');
 const [wind,setWind]=useState(45),[amplitude,setAmplitude]=useState(.65),[night,setNight]=useState(false),[reduced,setReduced]=useState(false);
 const [stats,setStats]=useState('Loading scene'),[recording,setRecording]=useState(false);
 const settings=useRef<Settings>({count,stage,quality,scene,time,playing,speed,wind,amplitude,night,reduced});
 settings.current={count,stage,quality,scene,time,playing,speed,wind,amplitude,night,reduced};
 const clock=useRef(0),recorder=useRef<MediaRecorder|null>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.05,80);
  camera.up.set(0,0,1);camera.position.set(1.65,-2.05,1.35);
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  el.appendChild(renderer.domElement);canvasRef.current=renderer.domElement;
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,.12);controls.enableDamping=true;
  const ambient=new THREE.HemisphereLight('#fff0d2','#74869d',2);world.add(ambient);
  const sun=new THREE.DirectionalLight('#fff0d3',2.1);sun.position.set(3,-2,6);world.add(sun);
  const waterGeometry=new THREE.PlaneGeometry(36,36,72,72),waterMaterial=new THREE.MeshStandardMaterial({color:'#397c91',roughness:.29,metalness:.13});
  const water=new THREE.Mesh(waterGeometry,waterMaterial);water.position.z=-.16;world.add(water);
  const disturbances=createWaterDisturbances(),splash=disturbances.spawn();world.add(splash.group);
  const rubble=new THREE.Group(),stoneGeometry=new THREE.DodecahedronGeometry(1),stoneMaterial=new THREE.MeshStandardMaterial({color:'#897b68'});
  for(let i=0;i<12;i++){const stone=new THREE.Mesh(stoneGeometry,stoneMaterial);stone.position.set(Math.cos(i*2.4)*.18,Math.sin(i*2.4)*.18,-.10);stone.scale.set(.036,.025,.027);stone.rotation.z=i;rubble.add(stone);}
  world.add(rubble);
  const effects=createCombustionEffects(),fire=effects.spawn();world.add(fire.group);
  const wreckage=createWreckageLibrary(),debris=new THREE.Group();let pieces=wreckage.createPieces(2,8);
  debris.add(...pieces);world.add(debris);
  const fleet=new THREE.Group();world.add(fleet);
  const fleetEffects:ReturnType<typeof effects.spawn>[]=[];
  let fleetReady=false;
  const models=new Map<string,THREE.Group>();let disposed=false,wear:ReturnType<typeof createSailWear>|undefined;
  void wreckage.ready.then(ready=>{if(!ready||disposed)return;debris.clear();pieces=wreckage.createPieces(2,8);debris.add(...pieces);});
  for(const name of ['merchant','warship','pirate','fortress']){
   void loadSeafarersAsset(name).then(model=>{
    if(disposed)return;
    models.set(name,model);world.add(model);model.visible=false;
    if(name==='warship'){
     wear=createSailWear(model);
     for(let i=0;i<50;i++){const copy=model.clone(true);copy.visible=false;fleet.add(copy);}
     for(let i=0;i<10;i++){const effect=effects.spawn();fleet.add(effect.group);fleetEffects.push(effect);}
     fleetReady=true;
    }
   }).catch(()=>{});
  }
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let frame=0,last=performance.now(),report=last,lastWater='',lastFleet='';
  const draw=()=>{
   if(disposed)return;
   frame=requestAnimationFrame(draw);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
   const s=settings.current;if(s.playing&&!s.reduced)clock.current=(clock.current+dt*s.speed)%8;
   const fleetKey=fleet.visible||s.scene==='Fleet stress'||s.scene==='Multiple vessel loss'?s.scene+' '+s.count:'';
   if(fleetKey!==lastFleet){
    const distance=fleetKey?Math.max(1,Math.sqrt(s.count)/2):1;
    camera.position.set(1.65*distance,-2.05*distance,1.35*distance);controls.target.set(0,0,.12);lastFleet=fleetKey;
   }
   const t=clock.current,angle=s.wind*Math.PI/180;
   const sinking=s.scene==='Vessel loss',flood=sinking?THREE.MathUtils.smoothstep(t,.7,3):0;
   for(const [name,model] of models){
    const selected=s.scene==='Merchant vessel'?'merchant':s.scene==='Pirate vessel'?'pirate':s.scene.startsWith('Fortress')?'fortress':s.scene==='Wreckage'||s.scene==='Fire and smoke'||s.scene==='Water disturbance'||s.scene==='Fleet stress'||s.scene==='Multiple vessel loss'?'':'warship';
    model.visible=name===selected&&flood<.99;
    model.position.set(0,0,-.12-flood*flood*.9);model.rotation.set(flood*.55,flood*.6,0);
    if(s.scene==='Survivor withdrawal'){model.position.x=Math.sin(t/8*Math.PI*2)*.22;model.rotation.z=Math.sin(t/8*Math.PI*2)*.08;}
   }
   wear?.setDamage(flood);
   fleet.visible=s.scene==='Fleet stress'||s.scene==='Multiple vessel loss';
   if(fleetReady&&fleet.visible){
    const columns=Math.ceil(Math.sqrt(s.count));
    for(let i=0;i<50;i++){
     const ship=fleet.children[i]!,x=(i%columns-(columns-1)/2)*1.15,y=(Math.floor(i/columns)-(Math.ceil(s.count/columns)-1)/2)*1.15;
     ship.visible=i<s.count;
     const loss=s.scene==='Multiple vessel loss'?THREE.MathUtils.smoothstep(t-(i%3)*.12,.7,3):0;
     ship.position.set(x,y,-.12-loss*loss*.9);ship.rotation.set(loss*.5,loss*.4,0);
    }
    for(const [i,effect] of fleetEffects.entries()){
     const x=(i%columns-(columns-1)/2)*1.15,y=(Math.floor(i/columns)-(Math.ceil(s.count/columns)-1)/2)*1.15;
     effect.group.visible=s.scene==='Multiple vessel loss'&&i<s.count&&t<3.2;
     effect.group.position.set(x,y,0);effects.update(effect,t,angle);
    }
   }
   const showFire=sinking||s.scene==='Fire and smoke'||s.scene==='Fortress damage'||s.scene==='Fortress conquest';
   fire.group.visible=showFire&&t<3.2;fire.group.position.set(0,0,s.scene.startsWith('Fortress')?.25:0);
   effects.update(fire,t,angle);
   splash.group.position.set(0,0,-.12);disturbances.update(splash,sinking?t-.7:s.scene==='Water disturbance'?t%2.4:-1);
   rubble.visible=s.scene==='Fortress damage'||s.scene==='Fortress conquest';
   for(const [i,stone] of rubble.children.entries())stone.visible=i<4*(s.scene==='Fortress conquest'?3:s.stage);
   const pixelRatio=s.quality==='Low'?1:Math.min(devicePixelRatio,1.5);
   if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
   debris.visible=sinking||s.scene==='Wreckage';debris.scale.setScalar(1-THREE.MathUtils.smoothstep(t,6,8));
   for(const [i,piece] of pieces.entries()){
    const a=i*2.399,r=.15+Math.min(t/3,1)*.5,x=Math.cos(a)*r+Math.cos(angle)*t*.025,y=Math.sin(a)*r+Math.sin(angle)*t*.025;
    piece.visible=s.scene==='Wreckage'||t>1.4;
    const wave=sampleOceanWave(x,y,t,{amplitude:s.amplitude,wavelength:1,speed:1,steepness:.45,direction:angle,count:3});
    piece.position.set(x,y,-.12+wave.height);piece.rotation.set(wave.slopeY,-wave.slopeX,a+t*.1);
   }
   const waterKey=[t,s.wind,s.amplitude].join(':');
   if(waterKey!==lastWater){
    const pos=waterGeometry.attributes.position!;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,sampleOceanWave(x,y,t,{amplitude:s.amplitude,wavelength:1,speed:1,steepness:.45,direction:angle,count:3}).height);}
    pos.needsUpdate=true;waterGeometry.computeVertexNormals();lastWater=waterKey;
   }
   world.background=new THREE.Color(s.night?'#263b55':'#a5c2c8');sun.intensity=s.night?.45:2.1;ambient.intensity=s.night?.8:2;
   controls.update();renderer.render(world,camera);
   if(now-report>500){setStats('Phase '+(t<.65?'Resolution':t<2.6?'Withdrawal':'Aftermath')+' · '+renderer.info.render.calls+' calls · '+renderer.info.render.triangles+' triangles · '+dt.toFixed(3)+' s/frame');report=now;}
  };draw();
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();wear?.dispose();effects.dispose();wreckage.dispose();disturbances.dispose();stoneGeometry.dispose();stoneMaterial.dispose();waterGeometry.dispose();waterMaterial.dispose();renderer.dispose();renderer.domElement.remove();canvasRef.current=null;};
 },[]);
 const scrub=(v:number)=>{clock.current=v;setTime(v);};
 useEffect(()=>{if(!playing)return;const timer=window.setInterval(()=>setTime(clock.current),100);return()=>window.clearInterval(timer);},[playing]);
 const record=()=>{
  if(recording){recorder.current?.stop();return;}
  const canvas=canvasRef.current;if(!canvas||typeof MediaRecorder==='undefined')return;
  const stream=canvas.captureStream(30),rec=new MediaRecorder(stream),chunks:BlobPart[]=[];
  recorder.current=rec;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onstop=()=>{const url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType})),a=document.createElement('a');a.href=url;a.download='hexland-naval-preview.webm';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);stream.getTracks().forEach(t=>t.stop());setRecording(false);};
  rec.start();setRecording(true);
 };
 return <main style={{height:'100dvh',display:'grid',gridTemplateRows:'auto 1fr auto',background:'#27332c',color:'#f4ead6'}}>
  <header style={{display:'flex',gap:12,padding:12,alignItems:'center',flexWrap:'wrap'}}>
   <button onClick={onBack}>‹ Art Studio</button><b>Naval Combat Studio</b>
   <label>Scene <select aria-label="Scene" value={scene} onChange={e=>{setScene(e.target.value as SceneName);scrub(0);}}>{scenes.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Vessels <select aria-label="Vessel count" value={count} onChange={e=>setCount(+e.target.value)}>{[1,5,10,25,50].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Damage stage <select aria-label="Damage stage" value={stage} onChange={e=>setStage(+e.target.value)}>{[1,2,3].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Quality <select aria-label="Quality" value={quality} onChange={e=>setQuality(e.target.value as 'Low'|'High')}><option>Low</option><option>High</option></select></label>
   <button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button><button onClick={()=>scrub(0)}>Restart</button>
   <button onClick={record}>{recording?'Stop recording':'Record'}</button>
  </header>
  <div ref={host} style={{minHeight:0,overflow:'hidden'}}/>
  <footer style={{display:'flex',gap:12,padding:12,alignItems:'center',flexWrap:'wrap'}}>
   <label>Time <input aria-label="Timeline" type="range" min="0" max="7.99" step=".01" value={time} onChange={e=>scrub(+e.target.value)}/></label>
   <label>Speed <select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>{[.5,1,2].map(v=><option key={v} value={v}>{v}×</option>)}</select></label>
   <label>Wind <input aria-label="Wind direction" type="range" min="0" max="360" value={wind} onChange={e=>setWind(+e.target.value)}/></label>
   <label>Waves <input aria-label="Wave amplitude" type="range" min="0" max="2" step=".05" value={amplitude} onChange={e=>setAmplitude(+e.target.value)}/></label>
   <label><input type="checkbox" checked={night} onChange={e=>setNight(e.target.checked)}/> Night</label>
   <label><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Reduced motion</label>
   <small>{stats}</small>
  </footer>
 </main>;
}
