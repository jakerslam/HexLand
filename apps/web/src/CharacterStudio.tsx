import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CHARACTER_ASSETS,CHARACTER_SCALE_DEFAULTS,characterAsset,characterPresentationScale,type CharacterScaleMode,type ScaleRatios} from '@hexlands/content';
import {createCharacterPreview,type PreviewMotion} from '@hexlands/renderer';
import './cities-knights.css';

const LINEUPS={
 Combined:['farmer','builder','bandit-guard','pirate-crew','merchant-leader','knight-1','knight-2','knight-3','robber','barbarian-leader','pirate-captain'],
 Standard:['farmer','builder','bandit-guard','bandit-scout','barbarian-warrior','barbarian-crew','pirate-crew'],
 Significant:['merchant-leader','knight-1','knight-2','knight-3','robber','barbarian-leader','pirate-captain'],
} as const;
const REFERENCES:Record<string,{url:string;height:number}>={
 Village:{url:'/assets/buildings/hexland-village.glb',height:3.2},
 City:{url:'/assets/buildings/hexland-city.glb',height:4.5},
 Horse:{url:'/assets/cavalry/horse.glb',height:1.8},
 Wagon:{url:'/assets/cities-knights/models/covered-wagon.glb',height:2.1},
 Hideout:{url:'/assets/hideouts/forest.glb',height:2.8},
};
type Layout=keyof typeof LINEUPS|'Single'|'Stress';
type Actor=Awaited<ReturnType<typeof createCharacterPreview>>;
type Stage={scene:THREE.Scene;camera:THREE.OrthographicCamera;controls:OrbitControls;actors:{actor:Actor;id:string;point:THREE.Vector3}[];stage:THREE.Group;reference:THREE.Group;selection:THREE.Mesh;renderer:THREE.WebGLRenderer;sun:THREE.DirectionalLight;ambient:THREE.HemisphereLight;dead:boolean;generation:number;refGeneration:number;fitZoom:number;};
export function CharacterStudio({onBack}:{onBack:()=>void}){
 const [layout,setLayout]=useState<Layout>('Combined'),[single,setSingle]=useState('robber'),[count,setCount]=useState(25);
 const [categoryFilter,setCategoryFilter]=useState('All'),[familyFilter,setFamilyFilter]=useState('All'),[roleFilter,setRoleFilter]=useState('All');
 const [population,setPopulation]=useState<'Standard'|'Significant'|'Mixed'>('Mixed');
 const [mode,setMode]=useState<CharacterScaleMode>('strategic'),[ratios,setRatios]=useState<ScaleRatios>({...CHARACTER_SCALE_DEFAULTS});
 const [motion,setMotion]=useState<PreviewMotion>('Idle'),[playing,setPlaying]=useState(true),[speed,setSpeed]=useState(1),[loop,setLoop]=useState(true);
 const [night,setNight]=useState(false),[reference,setReference]=useState('None'),[selected,setSelected]=useState('robber');
 const [error,setError]=useState(''),[ready,setReady]=useState(false),[scrub,setScrub]=useState(0);
 const host=useRef<HTMLElement>(null),stageRef=useRef<Stage|null>(null),metrics=useRef<HTMLOutputElement>(null);
 const config=useRef({mode,ratios,motion,playing,speed,loop,night,selected});
 const seek=useRef<number|null>(null),restart=useRef(0),capture=useRef<(()=>void)|null>(null),labels=useRef<HTMLDivElement>(null);
 config.current={mode,ratios,motion,playing,speed,loop,night,selected};
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,200);
  camera.position.set(12,13,17);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.8,0);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.48;controls.minZoom=.3;controls.maxZoom=8;controls.update();
  const ambient=new THREE.HemisphereLight('#fff2d8','#74684e',2),sun=new THREE.DirectionalLight('#fff0d5',2.4);
  sun.position.set(7,13,8);sun.castShadow=true;sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-16;sun.shadow.camera.right=16;sun.shadow.camera.top=16;sun.shadow.camera.bottom=-16;sun.shadow.normalBias=.025;scene.add(ambient,sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#87965f',roughness:1}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const grid=new THREE.GridHelper(100,100,'#778655','#82905b');grid.position.y=.004;(grid.material as THREE.Material).transparent=true;(grid.material as THREE.Material).opacity=.24;scene.add(grid);
  const stage=new THREE.Group(),ref=new THREE.Group();scene.add(stage,ref);
  const selection=new THREE.Mesh(new THREE.RingGeometry(.37,.43,36),new THREE.MeshBasicMaterial({color:'#f9d477',side:THREE.DoubleSide}));
  selection.rotation.x=-Math.PI/2;selection.position.y=.018;scene.add(selection);
  const s:Stage={scene,camera,controls,actors:[],stage,reference:ref,selection,renderer,sun,ambient,dead:false,generation:0,refGeneration:0,fitZoom:1};stageRef.current=s;
  const resize=()=>{const w=el.clientWidth||1,h=el.clientHeight||1,aspect=w/h,half=8;
   camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h);};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const pick=(e:PointerEvent)=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);
   const hit=ray.intersectObjects(s.actors.map(a=>a.actor.root),true)[0];let object:THREE.Object3D|null=hit?.object??null;
   while(object&&!object.userData.characterId)object=object.parent;
   if(object)setSelected(object.userData.characterId as string);
  };
  let downX=0,downY=0;
  const down=(e:PointerEvent)=>{downX=e.clientX;downY=e.clientY;};
  const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-downX,e.clientY-downY)<5)pick(e);};
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
  capture.current=()=>{const a=document.createElement('a');a.download='hexland-character-lineup.png';a.href=renderer.domElement.toDataURL();a.click();};
  let frame=0,last=performance.now(),elapsed=0,previousMotion:PreviewMotion='Idle',previousRestart=restart.current,previousPlaying=true,intervals:number[]=[],measured=last,lastActorCount=-1,renderedFrames=0;
  const draw=(now:number)=>{
   if(s.dead)return;
   if(now-last<33){frame=requestAnimationFrame(draw);return;}
   const dt=Math.min(.1,Math.max(0,(now-last)/1000));if(lastActorCount!==s.actors.length){intervals.length=0;lastActorCount=s.actors.length;measured=now;}
   if(now>last){intervals.push(now-last);if(intervals.length>180)intervals.shift();}last=now;
   const c=config.current;renderer.shadowMap.enabled=s.actors.length<=12;
   if(previousMotion!==c.motion||previousRestart!==restart.current){elapsed=0;s.actors.forEach(a=>a.actor.setMotion(c.motion));previousMotion=c.motion;previousRestart=restart.current;}
   if(seek.current!==null){const fraction=seek.current;seek.current=null;s.actors.forEach(a=>a.actor.seek(fraction));elapsed=fraction*1.5;}
   if(c.playing){elapsed+=dt*c.speed;s.actors.forEach(a=>a.actor.update(dt*c.speed,c.loop));}
   previousPlaying=c.playing;
   let selectedActor:Stage['actors'][number]|undefined;
   for(const a of s.actors){const def=characterAsset(a.id),scale=characterPresentationScale(def,c.mode,c.ratios);
    a.actor.root.scale.setScalar(scale);a.actor.root.position.copy(a.point);a.actor.setLod(s.actors.length>25?2:s.actors.length>12?1:0);
    if(a.id===c.selected&&!selectedActor)selectedActor=a;
   }
   selection.visible=!!selectedActor;if(selectedActor){selection.position.x=selectedActor.point.x;selection.position.z=selectedActor.point.z;selection.scale.setScalar(characterPresentationScale(characterAsset(selectedActor.id),c.mode,c.ratios)*(selectedActor.id.startsWith('knight')?2:1));}
   (scene.background as THREE.Color|null)?.set(c.night?'#26364b':'#86b7c1');if(!scene.background)scene.background=new THREE.Color(c.night?'#26364b':'#86b7c1');ambient.intensity=c.night?.85:2;sun.intensity=c.night?.65:2.4;
   controls.update();renderer.shadowMap.needsUpdate=(renderedFrames++%3===0);renderer.render(scene,camera);
   if(labels.current){const w=el.clientWidth,h=el.clientHeight;
    s.actors.forEach((a,i)=>{const label=labels.current?.children[i] as HTMLElement|undefined;if(!label)return;
     const p=new THREE.Vector3(a.point.x,(characterAsset(a.id).presentation==='mounted'?2.7:1.75)*characterPresentationScale(characterAsset(a.id),c.mode,c.ratios)+.18,a.point.z).project(camera);
     label.style.left=((p.x+1)*w/2)+'px';label.style.top=((-p.y+1)*h/2)+'px';label.style.display=Math.abs(p.x)>1||Math.abs(p.y)>1?'none':'';
     label.classList.toggle('selected',a.id===c.selected);
    });
   }
   if(now-measured>1000&&metrics.current&&intervals.length){const sorted=intervals.slice().sort((a,b)=>a-b),pct=(p:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]!.toFixed(1);
    metrics.current.textContent=JSON.stringify({actors:s.actors.length,fps:Math.round(1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length)),p50:pct(.5),p95:pct(.95),p99:pct(.99),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},null,2);measured=now;
   }
   frame=requestAnimationFrame(draw);
  };frame=requestAnimationFrame(draw);
  return()=>{s.dead=true;s.generation++;s.refGeneration++;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();s.actors.forEach(a=>a.actor.dispose());s.reference.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});floor.geometry.dispose();floor.material.dispose();grid.geometry.dispose();(grid.material as THREE.Material).dispose();selection.geometry.dispose();(selection.material as THREE.Material).dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();stageRef.current=null;capture.current=null;};
 },[]);
 useEffect(()=>{
  const s=stageRef.current;if(!s)return;
  const generation=++s.generation;s.actors.forEach(a=>a.actor.dispose());s.actors=[];labels.current?.replaceChildren();setReady(false);setError('');
  const ids:readonly string[]=layout==='Single'?[single]:layout==='Stress'?Array.from({length:count},(_,i)=>population==='Standard'?'farmer':population==='Significant'?['robber','knight-1','barbarian-leader'][i%3]!:i%5===0?'knight-1':'farmer'):LINEUPS[layout];
  const width=layout==='Single'?1:Math.ceil(Math.sqrt(ids.length*1.2)),rows=Math.ceil(ids.length/width),spacing=4.3,depth=6.5;
  const radius=Math.max(4,width*spacing*.52,rows*depth*.42+2);
  s.fitZoom=layout==='Single'?4:Math.min(2,7.5/radius);s.camera.zoom=s.fitZoom;s.camera.updateProjectionMatrix();s.controls.target.set(0,.8,0);if(layout==='Single')s.camera.position.set(radius*1.2,radius*.9,radius*1.6);else s.camera.position.set(0,radius*1.7,radius*1.2);s.controls.update();
  let canceled=false;
  void Promise.all(ids.map(async(id,i)=>{
   const actor=await createCharacterPreview(characterAsset(id));
   if(canceled||s.dead||generation!==s.generation){actor.dispose();return;}
   const point=new THREE.Vector3((i%width-(width-1)/2)*spacing,0,(Math.floor(i/width)-(rows-1)/2)*depth);
   actor.root.userData.characterId=id;actor.setMotion(config.current.motion);s.stage.add(actor.root);s.actors.push({actor,id,point});
  })).then(()=>{if(!canceled&&!s.dead){if(layout!=='Stress'&&labels.current){labels.current.replaceChildren(...s.actors.map(a=>{const label=document.createElement('span');label.textContent=characterAsset(a.id).label;return label;}));}setReady(true);}}).catch(()=>{if(!canceled&&!s.dead)setError('A character model could not be loaded.');});
  return()=>{canceled=true;};
 },[layout,single,count,population]);
 useEffect(()=>{
  const s=stageRef.current;if(!s)return;const generation=++s.refGeneration;
  s.reference.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
  s.reference.clear();
  const referenceX=layout==='Single'?-4:-(Math.ceil(Math.sqrt((layout==='Stress'?count:LINEUPS[layout].length)*1.2))*2.15+3);
  const targetX=reference==='None'?0:referenceX*.34,shift=targetX-s.controls.target.x;
  s.controls.target.x=targetX;s.camera.position.x+=shift;
  s.camera.zoom=s.fitZoom*(reference==='None'?1:.72);s.camera.updateProjectionMatrix();
  if(reference==='None')return;
  const spec=REFERENCES[reference];if(!spec)return;let canceled=false;
  void new GLTFLoader().loadAsync(spec.url).then(file=>{
   if(canceled||s.dead||s.refGeneration!==generation){file.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});return;}
   const bounds=new THREE.Box3().setFromObject(file.scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=spec.height/Math.max(size.y,.001);
   const holder=new THREE.Group();holder.add(file.scene);file.scene.position.set(-center.x,-bounds.min.y,-center.z);holder.scale.setScalar(scale);holder.position.set(referenceX,0,0);s.reference.add(holder);
  }).catch(()=>{});
  return()=>{canceled=true;};
 },[reference,layout,count]);
 const changeLayout=(value:Layout)=>{if(value==='Single')setSingle(selected);setMotion('Idle');setLayout(value);if(value!=='Single'&&value!=='Stress')setSelected(LINEUPS[value][0]!);};
 const restartMotion=()=>{restart.current++;seek.current=0;setScrub(0);};
 const changeRatio=(key:keyof ScaleRatios,value:number)=>setRatios(r=>({...r,[key]:value}));
 const details=characterAsset(selected);
 const choices=CHARACTER_ASSETS.filter(a=>(categoryFilter==='All'||a.category===categoryFilter)&&(familyFilter==='All'||a.family===familyFilter)&&(roleFilter==='All'||a.role===roleFilter));
 const filter=(kind:'category'|'family'|'role',value:string)=>{
  if(kind==='category'){setCategoryFilter(value);setFamilyFilter('All');setRoleFilter('All');}
  if(kind==='family'){setFamilyFilter(value);setRoleFilter('All');}
  if(kind==='role')setRoleFilter(value);
  const first=CHARACTER_ASSETS.find(a=>(kind==='category'?value==='All'||a.category===value:categoryFilter==='All'||a.category===categoryFilter)
   &&(kind==='family'?value==='All'||a.family===value:kind==='category'||familyFilter==='All'||a.family===familyFilter)
   &&(kind==='role'?value==='All'||a.role===value:true));
  if(first){setSelected(first.id);setMotion('Idle');if(layout==='Single')setSingle(first.id);}
 };
 return <main className="ck-studio character-studio">
  <header><button onClick={onBack}>‹ Art Studio</button><h2>Character Studio</h2><span>{ready?'Production models':'Loading models…'}</span></header>
  <div className="ck-studio-body"><aside>
   <label>Scene<select aria-label="Scene" value={layout} onChange={e=>changeLayout(e.target.value as Layout)}>{['Combined','Standard','Significant','Single','Stress'].map(x=><option key={x}>{x}</option>)}</select></label>
   <details><summary>Browse filters</summary>
   {(['category','family','role'] as const).map(key=><label key={key}>{key}<select aria-label={'Filter '+key} value={key==='category'?categoryFilter:key==='family'?familyFilter:roleFilter} onChange={e=>filter(key,e.target.value)}>
    {['All',...new Set(CHARACTER_ASSETS.map(a=>a[key]))].map(v=><option key={v}>{v}</option>)}</select></label>)}</details>
   <label>Character<select aria-label="Character"  value={selected} onChange={e=>{setSelected(e.target.value);setMotion('Idle');if(layout==='Single')setSingle(e.target.value);}}>{choices.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
   <small>{details.category} · {details.role} · {details.skeleton}</small>
   {layout!=='Single'&&<button onClick={()=>{setSingle(selected);setLayout('Single');}}>Inspect selected</button>}
   {layout==='Stress'&&<label>Population type<select aria-label="Population type" value={population} onChange={e=>setPopulation(e.target.value as typeof population)}>{['Standard','Significant','Mixed'].map(x=><option key={x}>{x}</option>)}</select></label>}
   {layout==='Stress'&&<label>Population<select aria-label="Population" value={count} onChange={e=>setCount(+e.target.value)}>{[1,5,10,25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>}
   <label>Scale<select aria-label="Scale" value={mode} onChange={e=>setMode(e.target.value as CharacterScaleMode)}><option value="strategic">Strategic</option><option value="physical">Physical</option></select></label>
   {(['civilian','soldier','hero','boss'] as const).map(k=><label key={k}>{k} · {ratios[k].toFixed(2)}×<input type="range" min=".4" max="2.2" step=".05" value={ratios[k]} onChange={e=>changeRatio(k,+e.target.value)}/></label>)}
   <button onClick={()=>setRatios({...CHARACTER_SCALE_DEFAULTS})}>Reset ratios</button>
   <label>Motion<select aria-label="Motion" value={motion} onChange={e=>{setMotion(e.target.value as PreviewMotion);restartMotion();}}>{['Idle','Walk','Run',...(details.presentation==='bandit'?['Lift','Place','Rummage','Surprise']:[])].map(x=><option key={x}>{x}</option>)}</select></label>
   <div><button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button> <button onClick={restartMotion}>Restart</button></div>
   <label>Playback speed<input type="range" min=".25" max="2" step=".25" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label>
   <label>Timeline<input type="range" min="0" max="1" step=".01" value={scrub} onChange={e=>{setPlaying(false);setScrub(+e.target.value);seek.current=+e.target.value;}}/></label>
   <label><input aria-label="Loop" type="checkbox" checked={loop} onChange={e=>setLoop(e.target.checked)}/> Loop</label>
   <label><input aria-label="Night" type="checkbox" checked={night} onChange={e=>setNight(e.target.checked)}/> Night</label>
   <label>Reference<select aria-label="Reference" value={reference} onChange={e=>setReference(e.target.value)}>{['None',...Object.keys(REFERENCES)].map(x=><option key={x}>{x}</option>)}</select></label>
   <button onClick={()=>capture.current?.()}>Save image</button>
   <details><summary>Performance</summary><output ref={metrics} style={{whiteSpace:'pre-wrap',fontSize:11}}/></details>
   {error&&<p role="alert">{error}</p>}
  </aside><section ref={host} className="ck-studio-world" aria-label="Character lineup viewport"><div ref={labels} className="character-lineup-labels"/></section></div>
 </main>;
}
