import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {BanditCharacterStudio} from './BanditCharacterStudio';
import {loadHideout,HIDEOUTS,relocationPhase,createBanditCargo,createKnightArrival,type HideoutId} from '@hexlands/renderer';

const ground:Record<HideoutId,string>={forest:'#628448',desert:'#d4ad6c',mountain:'#878d91',clay:'#b87650',farmland:'#c5a146',pasture:'#91aa58',gold:'#c99c3e'};
export function BanditStudio({asset,onCapture}:{asset:string;onCapture:(capture:(()=>string)|null)=>void}){
 const [characters,setCharacters]=useState(false);
 const id=(HIDEOUTS.find(x=>x===asset.toLowerCase())??'forest') as HideoutId;
 const host=useRef<HTMLDivElement>(null),settings=useRef({playing:true,wind:1,hour:14,zoom:1,angle:30,wire:false,terrain:true,component:'All',speed:1});
 const [playing,setPlaying]=useState(true),[wind,setWind]=useState(1),[hour,setHour]=useState(14),[zoom,setZoom]=useState(1),[angle,setAngle]=useState(30),[wire,setWire]=useState(false),[terrain,setTerrain]=useState(true),[component,setComponent]=useState('All'),[speed,setSpeed]=useState(1),[error,setError]=useState('');
 const effectRef=useRef<(kind:string)=>void>(()=>{});
 const action=useRef<{kind:string;start:number}|null>(null);
 const trigger=(kind:string)=>{action.current={kind,start:performance.now()};};
 const reset=useRef<()=>void>(()=>{}),captureRef=useRef(onCapture);captureRef.current=onCapture;
 settings.current={playing,wind,hour,zoom,angle,wire,terrain,component,speed};
 useEffect(()=>{
  const el=host.current;if(!el||characters)return;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const cargo=createBanditCargo(scene),knight=createKnightArrival(scene);
  const glow=new THREE.PointLight('#ff9b43',.06,1.1,2);glow.position.set(.06,-.05,.18);scene.add(glow);
  scene.background=new THREE.Color('#83b8c5');
  const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,50);camera.up.set(0,0,1);
  const ambient=new THREE.HemisphereLight('#e6f4ff','#9b7855',2);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#fff0cf',2.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-3;sun.shadow.camera.right=3;sun.shadow.camera.top=3;sun.shadow.camera.bottom=-3;sun.shadow.bias=-.0003;scene.add(sun);
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.22,1.22,.13,6),new THREE.MeshStandardMaterial({color:ground[id],roughness:1}));
  floor.rotation.x=Math.PI/2;floor.position.z=-.073;floor.receiveShadow=true;scene.add(floor);
  const ownedMaterials:THREE.Material[]=[];
  let camp:Awaited<ReturnType<typeof loadHideout>>|null=null,dead=false,frame=0,time=0,last=performance.now();
  setError('');
  void loadHideout(id).then(value=>{if(dead){value.dispose();return;}value.root.traverse(o=>{if(o instanceof THREE.Mesh){
   const copy=(m:THREE.Material)=>{const n=m.clone();ownedMaterials.push(n);return n;};
   o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
  }});camp=value;scene.add(value.root);}).catch(()=>{if(!dead)setError('Hideout asset could not be loaded.');});
  effectRef.current=kind=>{
   if(kind==='Theft')cargo.start(new THREE.Vector3(-.7,-.15,.15),new THREE.Vector3(0,0,.18),performance.now());
   if(kind==='Knight')knight.start(new THREE.Vector3(0,0,0),performance.now());
  };
  reset.current=()=>{time=0;action.current=null;camp?.setPacked(0);if(camp)camp.root.position.x=0;};
  captureRef.current(()=>renderer.domElement.toDataURL('image/png'));
  const render=(now:number)=>{
   const s=settings.current,dt=Math.min(.05,(now-last)/1000);last=now;if(s.playing)time+=dt*s.speed;
   const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
   if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
   const scale=1.12/s.zoom,aspect=w/h,a=s.angle*Math.PI/180;
   camera.left=-scale*aspect;camera.right=scale*aspect;camera.top=scale;camera.bottom=-scale;
   camera.position.set(Math.sin(a)*4,-Math.cos(a)*4,3.4);camera.lookAt(0,0,.12);camera.updateProjectionMatrix();
   const night=s.hour<6||s.hour>19;
   sun.position.set(Math.cos(s.hour/24*Math.PI*2)*5,Math.sin(s.hour/24*Math.PI*2)*5,6);
   sun.intensity=night?.6:2.5;ambient.intensity=night?.85:2;scene.background=new THREE.Color(night?'#28364c':'#83b8c5');floor.visible=s.terrain;
   camp?.update(time,s.wind,true,night?1:0);
   const test=action.current;
   if(test){
    const elapsed=now-test.start;
    if(test.kind==='Relocate'){
     const phase=relocationPhase(elapsed,2000);
     camp?.setPacked(phase.departure-phase.arrival);
     if(camp)camp.root.position.x=-.35+.7*THREE.MathUtils.smoothstep(elapsed/2000,.25,.75);
    }
    if(test.kind==='Blocked')glow.intensity=.06+Math.max(0,Math.sin(Math.min(1,elapsed/1800)*Math.PI))*.65;
    if(elapsed>2400){camp?.setPacked(0);glow.intensity=.06;action.current=null;}
   }
   cargo.update(now,!s.playing);knight.update(now,dt,!s.playing);
   if(camp)camp.root.traverse(o=>{
    if(o instanceof THREE.Mesh){
     const mats=Array.isArray(o.material)?o.material:[o.material];
     for(const m of mats)if(m instanceof THREE.MeshStandardMaterial)m.wireframe=s.wire;
    }
    if(o.name.startsWith('Actor_'))o.visible=s.component==='All'||s.component==='Characters';
    if(o.name==='FlamePivot')o.visible=s.component==='All'||s.component==='Fire';
    if(o.name.startsWith('Static'))o.visible=s.component==='All'||(s.component==='Fire'&&o.name.toLowerCase().includes('fire'));
   });
   renderer.render(scene,camera);frame=requestAnimationFrame(render);
  };
  frame=requestAnimationFrame(render);
  return()=>{dead=true;cargo.dispose();knight.dispose();cancelAnimationFrame(frame);captureRef.current(null);camp?.dispose();ownedMaterials.forEach(m=>m.dispose());floor.geometry.dispose();floor.material.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();};
 },[id,characters]);
 if(characters)return <BanditCharacterStudio onBack={()=>setCharacters(false)}/>;
 return <div className="bandit-studio" style={{height:'100%',display:'flex',flexDirection:'column',minHeight:0}}>
  <div ref={host} style={{flex:1,minHeight:180,overflow:'hidden'}} aria-label="Bandit hideout preview"/>
  {error&&<p role="alert">{error}</p>}
  <div style={{display:'flex',flexWrap:'wrap',gap:12,padding:10,alignItems:'center'}}>
   <button onClick={()=>setCharacters(true)}>Character library</button>
   <button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button>
   <button onClick={()=>reset.current()}>Reset</button>
   <button onClick={()=>trigger('Relocate')}>Relocate</button>
   <button onClick={()=>{trigger('Blocked');}}>Blocked</button>
   <button onClick={()=>{trigger('Theft');effectRef.current('Theft');}}>Theft</button>
   <button onClick={()=>{trigger('Knight');effectRef.current('Knight');}}>Knight</button>
   <label>Wind <input type="range" min="0" max="2" step=".1" value={wind} onChange={e=>setWind(+e.target.value)}/></label>
   <label>Hour <input type="range" min="0" max="24" value={hour} onChange={e=>setHour(+e.target.value)}/></label>
   <label>Zoom <input type="range" min=".6" max="2" step=".1" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
   <label>Rotate <input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(+e.target.value)}/></label>
   <label>Speed <input type="range" min=".25" max="2" step=".25" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label>
   <label><input type="checkbox" checked={wire} onChange={e=>setWire(e.target.checked)}/> Wireframe</label>
   <label><input type="checkbox" checked={terrain} onChange={e=>setTerrain(e.target.checked)}/> Ground</label>
   <select aria-label="Component" value={component} onChange={e=>setComponent(e.target.value)}>{['All','Characters','Fire'].map(x=><option key={x}>{x}</option>)}</select>
  </div>
 </div>;
}
