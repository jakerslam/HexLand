import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CITY_ARCHITECTURE_IDS,CITY_IMPROVEMENT_NAMES,DEVELOPMENT_TRACKS} from '@hexlands/content';

const url=(id:string)=>'/assets/cities-knights/models/'+id+'.glb';
const label=(id:string)=>{
 for(const track of DEVELOPMENT_TRACKS){
  const level=Number(id.split('-')[1]);
  if(id.startsWith(track+'-')&&level>=1&&level<=5)return CITY_IMPROVEMENT_NAMES[track][level-1]!;
 }
 return id.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
};
export function CitiesArchitectureStudio({onBack}:{onBack:()=>void}){
 const [id,setId]=useState('metropolis-trade'),[color,setColor]=useState('#397dbb');
 const [copies,setCopies]=useState(1),[metrics,setMetrics]=useState<Record<string,string|number>>({});
 const [city,setCity]=useState(true),[night,setNight]=useState(false),[playing,setPlaying]=useState(true),[error,setError]=useState('');
 const host=useRef<HTMLDivElement>(null);
 const settings=useRef({color,night,playing});settings.current={color,night,playing};
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let live=true,frame=0,dirty=true,lastColor='',lastNight=false;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#96bac6');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;
  el.appendChild(renderer.domElement);
  const camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,100);
  camera.position.set(5,4,6);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.5,0);controls.enableDamping=true;controls.update();controls.addEventListener('change',()=>{dirty=true;});
  const hemi=new THREE.HemisphereLight('#d5e8ff','#b89466',2);scene.add(hemi);
  const sun=new THREE.DirectionalLight('#fff0d6',3);sun.position.set(4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:'#91a865',roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const loaded:THREE.Object3D[]=[],mixers:THREE.AnimationMixer[]=[];const clock=new THREE.Clock();
  let frames=0,elapsed=0,ready=false,initMs=0;
  const started=performance.now(),frameTimes:number[]=[];
  const markReady=()=>{ready=true;initMs=performance.now()-started;frames=0;elapsed=0;frameTimes.length=0;};
  const arrange=(model:THREE.Object3D,animations:THREE.AnimationClip[])=>{
   const width=Math.ceil(Math.sqrt(copies)),gap=2.4;
   for(let i=0;i<copies;i++){
    const instance=i===0?model:cloneSkeleton(model);
    const holder=new THREE.Group();holder.position.set((i%width-(width-1)/2)*gap,0,(Math.floor(i/width)-(Math.ceil(copies/width)-1)/2)*gap);
    holder.add(instance);scene.add(holder);
    if(i===0)loaded.push(instance);
    if(animations.length){const mixer=new THREE.AnimationMixer(instance);for(const clip of animations)mixer.clipAction(clip).play();mixers.push(mixer);}
   }
   dirty=true;lastColor='';markReady();
  };
  const loader=new GLTFLoader();
  const dispose=(o:THREE.Object3D)=>{
   const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
   o.traverse(x=>{if(x instanceof THREE.Mesh){geometries.add(x.geometry);for(const m of Array.isArray(x.material)?x.material:[x.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);}}});
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  };
  const add=async(path:string,base=false)=>{
   try{
    const {scene:model,animations}=await loader.loadAsync(path);
    if(!live){dispose(model);return;}
    model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.name.toLowerCase().includes('ownership cloth'))m.userData.ownership=true;}});
    // The city source and the wall kit share the same footprint in runtime.
    if(base){const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
     const scale=1.1/Math.max(size.x,size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
    }else if(id==='city-walls'){model.scale.set(.9,.9*.68,.9);}
    else if(id.startsWith('metropolis-')){model.scale.setScalar(city?.60:1.8);if(city)model.position.set(-.39,0,-.24);}
    else {const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());model.scale.setScalar(2/Math.max(size.x,size.y,size.z));}
    if(base) {scene.add(model);loaded.push(model);dirty=true;lastColor='';}
    else arrange(model,animations);
   }catch{if(live)setError('Unable to load this model.');}
  };
  setError('');
  if(city&&copies===1&&(id==='city-walls'||id.startsWith('metropolis-')))void add('/assets/buildings/hexland-city.glb',true);
  if(id.startsWith('rider-tier-')){
   void (async()=>{
    try{
     const [horse,rider]=await Promise.all([loader.loadAsync(url('horse-batched')),loader.loadAsync(url(id))]);
     const model=new THREE.Group();model.add(horse.scene,rider.scene);
     if(!live){dispose(model);return;}
     const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
     const scale=1.8/Math.max(size.x,size.y,size.z);
     model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
     model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.name.toLowerCase().includes('ownership cloth'))m.userData.ownership=true;}});
     arrange(model,[...horse.animations.filter(c=>c.name.endsWith('_Idle')),...rider.animations.filter(c=>c.name.endsWith('_Idle'))]);
    }catch{if(live)setError('Unable to load this rider.');}
   })();
  }else void add(url(id));
  const resize=()=>{const w=el.clientWidth||1,h=el.clientHeight||1,aspect=w/h;const size=1.35*Math.max(1,Math.ceil(Math.sqrt(copies))*.95);camera.left=-size*aspect;camera.right=size*aspect;camera.top=size;camera.bottom=-size;camera.updateProjectionMatrix();renderer.setSize(w,h);dirty=true;};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const tick=()=>{
   if(!live)return;
   const s=settings.current;
   if(s.color!==lastColor||s.night!==lastNight){
    lastColor=s.color;lastNight=s.night;dirty=true;
    sun.intensity=s.night?1:3;hemi.intensity=s.night?.7:2;
    scene.background=new THREE.Color(s.night?'#263952':'#96bac6');
    for(const model of loaded)model.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.userData.ownership&&m instanceof THREE.MeshStandardMaterial)m.color.set(s.color);});
   }
   const frameDelta=clock.getDelta(),delta=Math.min(.1,frameDelta),updateStart=performance.now();
   if(s.playing&&mixers.length){for(const mixer of mixers)mixer.update(delta);dirty=true;}
   if(copies>1)dirty=true;
   controls.update();const updateMs=performance.now()-updateStart,renderStart=performance.now();
   if(dirty){renderer.render(scene,camera);dirty=false;}
   const renderMs=performance.now()-renderStart;
   if(ready){
    elapsed+=frameDelta;frames++;frameTimes.push(frameDelta*1000);if(frameTimes.length>240)frameTimes.shift();
    if(elapsed>=1){
     const sorted=[...frameTimes].sort((a,b)=>a-b),pct=(p:number)=>Number((sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]??0).toFixed(2));
     setMetrics({id,copies,fps:Math.round(frames/elapsed),p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),initMs:Math.round(initMs),updateMs:Number(updateMs.toFixed(2)),renderMs:Number(renderMs.toFixed(2)),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
     elapsed=0;frames=0;frameTimes.length=0;
    }
   }
   frame=requestAnimationFrame(tick);
  };tick();
  return()=>{live=false;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixers.forEach(m=>m.stopAllAction());loaded.forEach(dispose);ground.geometry.dispose();ground.material.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();};
 },[id,city,copies]);
 return <main className="ck-studio"><header><button onClick={onBack}>‹ Cities & Knights Studio</button><h2>Architecture Library</h2></header>
 <div className="ck-studio-body"><aside>
 <label>Asset<select value={id} onChange={e=>setId(e.target.value)}>{CITY_ARCHITECTURE_IDS.map(x=><option key={x} value={x}>{label(x)}</option>)}</select></label>
 <label>Copies<select value={copies} onChange={e=>setCopies(Number(e.target.value))}>{[1,5,10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Ownership color<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <label><span><input type="checkbox" checked={city} onChange={e=>setCity(e.target.checked)}/> Include city</span></label>
 <label><span><input type="checkbox" checked={night} onChange={e=>setNight(e.target.checked)}/> Night lighting</span></label>
 <label><span><input type="checkbox" checked={playing} onChange={e=>setPlaying(e.target.checked)}/> Play animation</span></label>
 <p>Drag to orbit. Scroll to zoom.</p><output data-asset={metrics.id} data-copies={metrics.copies} data-metrics={JSON.stringify(metrics)}>{metrics.fps??'…'} fps · {metrics.calls??0} calls · {Number(metrics.triangles??0).toLocaleString()} triangles</output>{error&&<p role="alert">{error}</p>}
 </aside><section className="ck-architecture-view" ref={host}/></div></main>;
}
