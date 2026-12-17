import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import * as THREE from 'three';
import {worldSolarLighting} from '@hexlands/world';
import {MONUMENTS,loadMonument,disposeMonument,animateMonument,loadSeafarersAsset,WorldView,type MonumentId,type MonumentLod} from '@hexlands/renderer';
import {createGame} from '@hexlands/engine';

type ScenePreset='gallery'|'harbor'|'highland'|'valley'|'civilization';
const colors=['#376db6','#b34f3b','#7859a8','#d08a31'];
const ids=Object.keys(MONUMENTS) as MonumentId[];
export function MonumentStudio({onCapture}:{onCapture:(capture:(()=>string)|null)=>void}){
 const [id,setId]=useState<MonumentId>('beacon'),[stage,setStage]=useState(4),[owner,setOwner]=useState(colors[0]!),
 [lod,setLod]=useState<MonumentLod>('detail'),[scene,setScene]=useState<ScenePreset>('gallery'),
 [hour,setHour]=useState(14),[wind,setWind]=useState(70),[zoom,setZoom]=useState(1),
 [playing,setPlaying]=useState(true),[legacy,setLegacy]=useState(false),[wire,setWire]=useState(false),[quality,setQuality]=useState<'low'|'high'>('high');
 const [inspector,setInspector]=useState<HTMLElement|null>(null);
 useEffect(()=>{setInspector(document.getElementById('monument-inspector'));},[]);
 const gallery=scene==='gallery';
 const world=useMemo(()=>{
  if(gallery)return null;
  // Read-only art fixture. Gameplay and saved games still use engine dispatch.
  const game=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'wonders',worldClock:{startMinute:hour*60,mode:'frozen'}});
  const player=game.players[0]!;player.color=owner;
  const terrain=scene==='harbor'?'lake':scene==='highland'?'mountain':scene==='valley'?'farmland':null;
  const candidates=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.buildable&&n.adjacentTileIds.some(t=>game.world.tiles[t]?.terrainId!=='lake'));
  const used:typeof candidates=[];
  const list=scene==='civilization'?ids:[id];
  for(const wonder of list){
   const score=(n:typeof candidates[number])=>(terrain&&n.adjacentTileIds.some(t=>game.world.tiles[t]?.terrainId===terrain)?100:0)+
    (used.length?Math.min(...used.map(u=>Math.hypot(u.x-n.x,u.y-n.y))): -Math.hypot(n.x,n.y)*.3);
   const node=candidates.filter(n=>!used.includes(n)).sort((a,b)=>score(b)-score(a))[0];
   if(!node)continue;
   used.push(node);game.expansion!.wonders![wonder]={ownerId:player.id,level:stage,nodeId:node.id};
   game.structures[node.id]={id:node.id,nodeId:node.id,ownerId:player.id,level:1};
  }
  return game;
 },[gallery,scene,id,stage,owner,hour]);
 const host=useRef<HTMLDivElement>(null),settings=useRef({id,stage,owner,lod,scene,hour,wind,zoom,playing,legacy,wire,quality});
 settings.current={id,stage,owner,lod,scene,hour,wind,zoom,playing,legacy,wire,quality};
 const [loadedKey,setLoadedKey]=useState('');
 const [stats,setStats]=useState({triangles:0,calls:0,materials:0,load:0}),[error,setError]=useState('');
 useEffect(()=>{
  const el=host.current;if(!gallery||!el)return;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.append(renderer.domElement);
  const world=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,50);
  world.background=new THREE.Color('#81b8c7');camera.up.set(0,0,1);
  const hemi=new THREE.HemisphereLight(0xffffff,0x8b785c,1.2),sun=new THREE.DirectionalLight(0xffffff,2);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-3;sun.shadow.camera.right=3;sun.shadow.camera.top=3;sun.shadow.camera.bottom=-3;world.add(hemi,sun);
  const floor=new THREE.Group();world.add(floor);
  const floorGeo=new THREE.CylinderGeometry(1.9,1.92,.13,6);floorGeo.rotateX(Math.PI/2);
  const floorMat=new THREE.MeshStandardMaterial({color:'#91aa63',roughness:1});
  const ground=new THREE.Mesh(floorGeo,floorMat);ground.position.z=-.075;ground.receiveShadow=true;floor.add(ground);
  const waterGeo=new THREE.PlaneGeometry(20,20),waterMat=new THREE.MeshStandardMaterial({color:'#4d9da9',roughness:.65});
  const water=new THREE.Mesh(waterGeo,waterMat);water.position.z=-.17;water.receiveShadow=true;world.add(water);
  const modelRoot=new THREE.Group();world.add(modelRoot);
  let models:THREE.Group[]=[],wireMats:THREE.Material[]=[],key='',request=0,angle=-.65,drag=false,lastX=0,frame=0,time=0,last=performance.now(),report=0,revealAt=-Infinity,previousStage=0;
  const clear=()=>{for(const m of models){modelRoot.remove(m);disposeMonument(m);}models=[];for(const m of wireMats)m.dispose();wireMats=[];};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);const aspect=w/h;camera.left=-aspect;camera.right=aspect;camera.top=1;camera.bottom=-1;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const down=(e:PointerEvent)=>{drag=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(drag){angle+=(e.clientX-lastX)*.008;lastX=e.clientX;}};
  const up=()=>{drag=false;};const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  const render=()=>{
   frame=requestAnimationFrame(render);const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;const s=settings.current;
   if(s.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches)time+=dt;
   const nextKey=[s.id,s.stage,s.owner,s.lod,s.scene,s.legacy,s.wire].join(':');
   if(nextKey!==key){
    key=nextKey;const token=++request,started=performance.now();setError('');setLoadedKey('');
    const list=s.scene==='civilization'?ids:[s.id];
    void Promise.all(list.map(item=>s.legacy?loadSeafarersAsset(item+'-'+s.stage):loadMonument(item,s.stage,s.owner,s.lod))).then(loaded=>{
     if(token!==request){loaded.forEach(disposeMonument);return;}
     clear();models=loaded;revealAt=previousStage&&previousStage<s.stage?performance.now():-Infinity;previousStage=s.stage;
     loaded.forEach((model,i)=>{
      if(s.scene==='civilization'){const a=i*Math.PI*2/5;model.position.set(Math.cos(a)*.95,Math.sin(a)*.95,0);model.scale.multiplyScalar(.8);}
      if(s.wire)model.traverse(o=>{if(o instanceof THREE.Mesh){const clone=(m:THREE.Material)=>{const c=m.clone();if(c instanceof THREE.MeshStandardMaterial)c.wireframe=true;wireMats.push(c);return c;};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);}});
      modelRoot.add(model);
     });
     setLoadedKey(nextKey);setStats(prev=>({...prev,load:performance.now()-started}));
    }).catch(()=>{if(token===request)setError('Could not load the selected asset.');});
   }
   floor.visible=s.scene!=='gallery';water.visible=s.scene==='harbor';
   floorMat.color.set(s.scene==='highland'?'#8d9475':s.scene==='valley'?'#b3a36a':'#91aa63');
   const light=worldSolarLighting(s.hour/24,'dayNight');
   sun.position.set(light.sunDirection.x*8,light.sunDirection.y*8,light.sunDirection.z*8);
   sun.color.set(light.sunColor);sun.intensity=light.sunIntensity*2;hemi.intensity=light.ambientIntensity*2;
   world.background=new THREE.Color(s.hour<6||s.hour>19?'#293b59':'#81b8c7');
   for(const m of models){
    animateMonument(m,time,Math.max(0,1-light.sunIntensity/1.65),s.wind/100);
    const progress=s.playing?Math.min(1,(now-revealAt)/750):1;
    m.position.z=-.10*(1-THREE.MathUtils.smoothstep(progress,0,1));
   }
   const distance=s.scene==='civilization'?4:2.1,scale=(s.scene==='civilization'?1.9:s.id==='beacon'?.84:.69)/s.zoom;
   const aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.left=-scale*aspect;camera.right=scale*aspect;camera.top=scale;camera.bottom=-scale;
   camera.position.set(Math.sin(angle)*distance,-Math.cos(angle)*distance,distance*.78);camera.lookAt(0,0,s.scene==='civilization'?.05:.285);camera.updateProjectionMatrix();
   renderer.shadowMap.enabled=s.quality==='high';renderer.render(world,camera);
   if(now-report>800){report=now;const materials=new Set<THREE.Material>();modelRoot.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
    setStats(prev=>({...prev,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,materials:materials.size}));}
  };
  onCapture(()=>{renderer.render(world,camera);return canvas.toDataURL('image/png');});render();
  return()=>{request++;cancelAnimationFrame(frame);observer.disconnect();onCapture(null);clear();floorGeo.dispose();floorMat.dispose();waterGeo.dispose();waterMat.dispose();sun.shadow.map?.dispose();renderer.dispose();canvas.remove();};
 },[gallery]);
 const controls=<div className="monument-controls"><div className="studio-panel-kicker">WONDERS STUDIO</div><h2>Monument inspector</h2>
   <label>Wonder<select value={id} onChange={e=>setId(e.target.value as MonumentId)}>{ids.map(x=><option key={x} value={x}>{MONUMENTS[x].name}</option>)}</select></label>
   <label>Stage<select value={stage} onChange={e=>setStage(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
   <label>Scene<select value={scene} onChange={e=>setScene(e.target.value as ScenePreset)}>{(['gallery','harbor','highland','valley','civilization'] as const).map(x=><option key={x}>{x}</option>)}</select></label>
   {gallery&&<label>LOD<select value={lod} onChange={e=>setLod(e.target.value as MonumentLod)}><option value="detail">Detail</option><option value="distant">Distant</option></select></label>}
   <label>Ownership<select value={owner} onChange={e=>setOwner(e.target.value)}>{colors.map((c,i)=><option key={c} value={c}>Player {i+1}</option>)}</select></label>
   <label>Time of day {hour}:00<input type="range" min="0" max="23" value={hour} onChange={e=>setHour(+e.target.value)}/></label>
   <label>Wind {wind}%<input type="range" min="0" max="100" value={wind} onChange={e=>setWind(+e.target.value)}/></label>
   {gallery?<label>Zoom<input type="range" min=".5" max="2" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>:<small>Right-drag to pan · + / − to zoom</small>}
   {gallery&&<label><input type="checkbox" checked={legacy} onChange={e=>setLegacy(e.target.checked)}/> Previous model</label>}
   <label><input type="checkbox" checked={playing} onChange={e=>setPlaying(e.target.checked)}/> Animation</label>
   {gallery&&<label><input type="checkbox" checked={wire} onChange={e=>setWire(e.target.checked)}/> Wireframe</label>}
   <label>Quality<select value={quality} onChange={e=>setQuality(e.target.value as 'low'|'high')}><option>low</option><option>high</option></select></label>
   <small>{stats.triangles.toLocaleString()} triangles · {stats.calls} calls · {stats.materials} materials · {stats.load.toFixed(0)} ms load</small>
   {error&&<p role="alert">{error}</p>}
  </div>;
 return <>{gallery?<div ref={host} className="monument-canvas" data-ready={loadedKey=== [id,stage,owner,lod,scene,legacy,wire].join(':')?"true":"false"} role="img" aria-label="Monument preview, drag to rotate"/>:
  world&&<div className="monument-canvas"><WorldView state={world} mode="inspect" showIndicators={false} showRobber={false} showPlacementOptions={false} showPortIndicators={false} worldLighting="dayNight" animationPaused={!playing} environmentOptions={{dynamicSun:false,dynamicWind:false,minWind:wind/100,maxWind:wind/100}} forestOptions={{cameraTilt:32,cameraRotation:15}} onPick={()=>{}} onCapture={onCapture}/></div>}
  {inspector?createPortal(controls,inspector):null}
 </>;
}
