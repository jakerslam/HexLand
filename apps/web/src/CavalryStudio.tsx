import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

const gaits=['Idle','Walk','Trot','Canter','Gallop'] as const;
const coats={Chestnut:'#a5572d',Bay:'#78401f',Black:'#343039',Gray:'#999398',White:'#ddd1b9'};
type Gait=typeof gaits[number];
type Coat=keyof typeof coats;

export function CavalryStudio({onBack}:{onBack:()=>void}){
 const host=useRef<HTMLDivElement>(null);
 const [gait,setGait]=useState<Gait>('Idle'),[coat,setCoat]=useState<Coat>('Chestnut'),[playing,setPlaying]=useState(true),[showRider,setShowRider]=useState(true),[error,setError]=useState('');
 const settings=useRef({gait,coat,playing,showRider});settings.current={gait,coat,playing,showRider};
 useEffect(()=>{
  const element=host.current;if(!element)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#b4c6c6');
  const camera=new THREE.PerspectiveCamera(38,1,.1,50);camera.position.set(3.4,2.6,4.9);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));element.appendChild(renderer.domElement);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.45,0);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight('#fff1d2','#657481',2.1));
  const sun=new THREE.DirectionalLight('#fff0d0',2.5);sun.position.set(3,6,4);scene.add(sun);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(200,64),new THREE.MeshStandardMaterial({color:'#75865b',roughness:1}));
  floor.rotation.x=-Math.PI/2;scene.add(floor);
  let disposed=false,model:THREE.Object3D|undefined,mixer:THREE.AnimationMixer|undefined,clips:THREE.AnimationClip[]=[],rider:THREE.Object3D|undefined,riderMixer:THREE.AnimationMixer|undefined,riderClips:THREE.AnimationClip[]=[],active='',frame=0,last=performance.now();
  const resize=()=>{const w=element.clientWidth,h=element.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(element);resize();
  new GLTFLoader().load('/assets/cavalry/horse.glb',gltf=>{
   if(disposed){disposeModel(gltf.scene);return;}
   model=gltf.scene;scene.add(model);clips=gltf.animations;mixer=new THREE.AnimationMixer(model);
  },undefined,()=>{if(!disposed)setError('The horse asset could not be loaded.');});
  new GLTFLoader().load('/assets/cavalry/rider.glb',gltf=>{
   if(disposed){disposeModel(gltf.scene);return;}
   rider=gltf.scene;scene.add(rider);riderClips=gltf.animations;riderMixer=new THREE.AnimationMixer(rider);
  },undefined,()=>{if(!disposed)setError('The rider asset could not be loaded.');});
  let previousCoat:Coat|undefined;
  const draw=()=>{
   if(disposed)return;
   frame=requestAnimationFrame(draw);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
   const current=settings.current;
   if(model&&previousCoat!==current.coat){
    model.traverse(object=>{if(!(object instanceof THREE.Mesh))return;for(const mat of Array.isArray(object.material)?object.material:[object.material])if(mat instanceof THREE.MeshStandardMaterial&&mat.name.includes('chestnut')){mat.map=null;mat.color.set(coats[current.coat]);}});
    previousCoat=current.coat;
   }
   if(mixer&&active!==current.gait){
    const clip=clips.find(c=>c.name==='Horse_'+current.gait);
    if(clip){const next=mixer.clipAction(clip);next.reset().play();if(active){const old=clips.find(c=>c.name==='Horse_'+active);if(old&&old!==clip)mixer.clipAction(old).crossFadeTo(next,.22,false);}}
    active=current.gait;
   }
   if(current.playing)mixer?.update(dt);
   if(rider){
    rider.visible=current.showRider;
    const horseClip=clips.find(c=>c.name==='Horse_'+current.gait),riderClip=riderClips.find(c=>c.name==='Rider_'+current.gait);
    if(mixer&&riderMixer&&horseClip&&riderClip){
     for(const clip of riderClips)if(clip!==riderClip)riderMixer.clipAction(clip).stop();
     const action=riderMixer.clipAction(riderClip);action.play();
     action.time=mixer.clipAction(horseClip).time/horseClip.duration*riderClip.duration;
     riderMixer.update(0);
    }
   }
   controls.update();renderer.render(scene,camera);
  };draw();
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixer?.stopAllAction();riderMixer?.stopAllAction();if(rider){riderMixer?.uncacheRoot(rider);disposeModel(rider);}if(model){mixer?.uncacheRoot(model);disposeModel(model);}floor.geometry.dispose();floor.material.dispose();renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main style={{height:'100dvh',display:'grid',gridTemplateRows:'auto 1fr',background:'#27332c',color:'#f4ead6'}}>
  <header style={{display:'flex',gap:16,alignItems:'center',padding:12,flexWrap:'wrap'}}>
   <button onClick={onBack}>‹ Main Menu</button><b>Cavalry Studio · Horse</b>
   <label>Gait <select aria-label="Gait" value={gait} onChange={e=>setGait(e.target.value as Gait)}>{gaits.map(g=><option key={g}>{g}</option>)}</select></label>
   <label>Coat <select aria-label="Coat" value={coat} onChange={e=>setCoat(e.target.value as Coat)}>{Object.keys(coats).map(c=><option key={c}>{c}</option>)}</select></label>
   <label><input type="checkbox" checked={showRider} onChange={e=>setShowRider(e.target.checked)}/> Rider</label>
   <button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button>
  </header>
  <div ref={host} style={{minHeight:0,position:'relative',overflow:'hidden'}}>{error&&<p role="alert">{error}</p>}</div>
 </main>;
}
function disposeModel(root:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
