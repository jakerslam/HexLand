import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {createBanditActor,BANDIT_ASSETS,SACK_ASSETS,BANDIT_CLIPS,SACK_SOCKETS,type BanditAsset,type SackAsset,type BanditClip,createBanditCargo,createKnightArrival} from '@hexlands/renderer';

export function BanditCharacterStudio({onBack}:{onBack:()=>void}){
 const [role,setRole]=useState<BanditAsset>('robber'),[sack,setSack]=useState<SackAsset>('sack-full');
 const [socket,setSocket]=useState<keyof typeof SACK_SOCKETS>('right'),[clip,setClip]=useState<BanditClip>('Idle');
 const [loop,setLoop]=useState(true),[playing,setPlaying]=useState(true),[speed,setSpeed]=useState(1),[angle,setAngle]=useState(30),[night,setNight]=useState(false);
 const [copies,setCopies]=useState(1),[sequence,setSequence]=useState('None');
 const [scrub,setScrub]=useState(0),[error,setError]=useState('');
 const metrics=useRef<HTMLOutputElement>(null);
 const host=useRef<HTMLDivElement>(null),config=useRef({clip,playing,speed,angle,night,sequence,loop});
 const seek=useRef<number|null>(null),restart=useRef(0),capture=useRef<(()=>void)|null>(null);
 config.current={clip,playing,speed,angle,night,sequence,loop};
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),cargo=createBanditCargo(scene),knight=createKnightArrival(scene),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,30);camera.up.set(0,0,1);
  const sky=new THREE.HemisphereLight('#fff1d2','#947660',2);scene.add(sky);
  const sun=new THREE.DirectionalLight('#fff0d0',2.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(.65,.67,.06,48),new THREE.MeshStandardMaterial({color:'#87945c',roughness:1}));
  floor.rotation.x=Math.PI/2;floor.position.z=-.031;floor.receiveShadow=true;scene.add(floor);
  const actors=Array.from({length:copies},(_,i)=>{
   const actor=createBanditActor(role,sack,socket),width=Math.ceil(Math.sqrt(copies));
   actor.group.position.set((i%width-(width-1)/2)*.55,(Math.floor(i/width)-(Math.ceil(copies/width)-1)/2)*.55,0);
   scene.add(actor.group);return actor;
  });
  const extent=Math.ceil(Math.sqrt(copies));floor.scale.x=extent;floor.scale.z=extent;
  renderer.shadowMap.enabled=copies<=4;
  const intervals:number[]=[];let measured=0,updateMs=0,renderMs=0;
  let frame=0,last=performance.now(),elapsed=0,seen=0,dead=false,lastSequence='None',sequenceTime=0,sequenceFired=false,lastLoop=true;
  setError('');void Promise.all(actors.map(a=>a.ready)).then(()=>{if(!dead&&actors.some(a=>a.group.userData.loadFailed))setError('Character could not be loaded.');else if(!dead&&metrics.current)metrics.current.dataset.ready='true';});
  capture.current=()=>{const a=document.createElement('a');a.download='bandit-inspection.png';a.href=renderer.domElement.toDataURL();a.click();};
  const draw=(now:number)=>{
   const c=config.current,rawDt=(now-last)/1000,dt=Math.min(.05,rawDt);last=now;
   if(seen!==restart.current){elapsed=0;seen=restart.current;seek.current=0;}
   if(c.playing)elapsed=(elapsed+dt*c.speed)%1;
   if(seek.current!==null){elapsed=seek.current;for(const actor of actors)actor.seek(elapsed);seek.current=null;}
   if(c.sequence!==lastSequence){
    lastSequence=c.sequence;sequenceTime=0;sequenceFired=false;
    actors.forEach((actor,i)=>{const width=Math.ceil(Math.sqrt(copies));actor.group.position.x=(i%width-(width-1)/2)*.55;});
   }
   if(c.loop!==lastLoop){lastLoop=c.loop;actors.forEach(actor=>actor.setLoop(c.loop));}
   if(c.playing)sequenceTime=(sequenceTime+dt*c.speed/3)%1;
   const sequenceActive=c.sequence!=='None'&&copies===1;
   const updateStart=performance.now();
   for(const actor of actors){
    let gesture:BanditClip=c.clip,moving=false;
    if(sequenceActive){
     const t=sequenceTime;
     actor.group.position.x=THREE.MathUtils.lerp(-.38,.38,THREE.MathUtils.smoothstep(t,.22,.78));
     moving=t>=.22&&t<.78;
     gesture=t<.12?(c.sequence==='Eviction'?'Surprise':'Lift'):t<.22?'Lift':t<.78?'Run':t<.92?'Place':'Idle';
     if(c.sequence==='Theft'&&t>.38&&t<.57)gesture='Rummage';
     if(t>.15&&!sequenceFired){
      sequenceFired=true;
      if(c.sequence==='Theft')cargo.start(new THREE.Vector3(-.3,0,.14),new THREE.Vector3(.3,0,.25),now);
      if(c.sequence==='Eviction')knight.start(new THREE.Vector3(-.3,0,0),now);
     }
     if(t<.05)sequenceFired=false;
    }
    actor.update(c.playing?dt*c.speed:0,moving,!c.playing,false,gesture);
   }
   cargo.update(now,!c.playing);knight.update(now,dt,!c.playing);
   updateMs=performance.now()-updateStart;
   const w=el.clientWidth||1,h=el.clientHeight||1,aspect=w/h,scale=(sequenceActive?.64:.34)*extent;
   if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
   camera.left=-scale*aspect;camera.right=scale*aspect;camera.top=scale;camera.bottom=-scale;camera.updateProjectionMatrix();
   const a=c.angle*Math.PI/180;camera.position.set(Math.sin(a)*2,-Math.cos(a)*2,1.35);camera.lookAt(0,0,.17);
   scene.background=new THREE.Color(c.night?'#28364c':'#83b8c5');sun.position.set(2,-3,4);sun.intensity=c.night?.65:2.5;sky.intensity=c.night?.8:2;
   const renderStart=performance.now();renderer.render(scene,camera);renderMs=performance.now()-renderStart;
   if(rawDt>0){intervals.push(rawDt*1000);if(intervals.length>120)intervals.shift();}
   if(now-measured>1000&&metrics.current&&intervals.length){
    const sorted=intervals.slice().sort((a,b)=>a-b),pct=(p:number)=>Number(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]!.toFixed(1));
    const data={copies,fps:Math.round(1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length)),p50:pct(.5),p95:pct(.95),p99:pct(.99),updateMs:Number(updateMs.toFixed(2)),renderMs:Number(renderMs.toFixed(2)),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
    metrics.current.textContent=JSON.stringify(data,null,1);metrics.current.dataset.metrics=JSON.stringify(data);measured=now;
   }
   frame=requestAnimationFrame(draw);
  };frame=requestAnimationFrame(draw);
  return()=>{dead=true;cancelAnimationFrame(frame);actors.forEach(a=>a.dispose());cargo.dispose();knight.dispose();floor.geometry.dispose();floor.material.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();capture.current=null;};
 },[role,sack,socket,copies]);
 return <main className="ck-studio bandit-character-studio"><header><button onClick={onBack}>‹ Hideout Studio</button><h2>Bandit Character Studio</h2></header>
 <div className="ck-studio-body"><aside>
 <label>Sequence<select aria-label="Sequence" value={sequence} onChange={e=>setSequence(e.target.value)}>{['None','Relocation','Theft','Eviction'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Copies<select aria-label="Copies" value={copies} onChange={e=>setCopies(+e.target.value)}>{[1,4,10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Character<select aria-label="Character" value={role} onChange={e=>setRole(e.target.value as BanditAsset)}>{BANDIT_ASSETS.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Sack<select aria-label="Sack" value={sack} onChange={e=>setSack(e.target.value as SackAsset)}>{SACK_ASSETS.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Attachment<select aria-label="Attachment" value={socket} onChange={e=>setSocket(e.target.value as keyof typeof SACK_SOCKETS)}>{Object.keys(SACK_SOCKETS).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Animation<select aria-label="Animation" value={clip} onChange={e=>{setClip(e.target.value as BanditClip);restart.current++;}}>{BANDIT_CLIPS.map(x=><option key={x}>{x}</option>)}</select></label>
 <button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button> <button onClick={()=>{restart.current++;setScrub(0);}}>Restart</button>
 <label>Speed<input type="range" min=".25" max="2" step=".25" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label>
 <label>Scrub<input type="range" min="0" max="1" step=".01" value={scrub} onChange={e=>{setPlaying(false);setScrub(+e.target.value);seek.current=+e.target.value;}}/></label>
 <label>Rotate<input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(+e.target.value)}/></label>
 <label><input type="checkbox" checked={loop} onChange={e=>setLoop(e.target.checked)}/> Loop</label>
 <label><input type="checkbox" checked={night} onChange={e=>setNight(e.target.checked)}/> Night</label>
 <button onClick={()=>capture.current?.()}>Save image</button><details><summary>Performance</summary><output ref={metrics} style={{whiteSpace:'pre-wrap',fontSize:10}}/></details>{error&&<p role="alert">{error}</p>}
 </aside><section ref={host} className="ck-studio-world" aria-label="Bandit character preview"/></div></main>;
}
