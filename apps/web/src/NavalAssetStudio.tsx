import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {loadSeafarersAsset} from '@hexlands/renderer';

const ASSETS=['merchant','warship','pirate','fortress','village','beacon','citadel','observatory','shipyard','aqueduct'] as const;
const wonders=new Set<string>(ASSETS.slice(5));
export function NavalAssetStudio({onCapture}:{onCapture:(capture:(()=>string)|null)=>void}){
 const [asset,setAsset]=useState<string>('merchant'),[stage,setStage]=useState(1),[wire,setWire]=useState(false),[line,setLine]=useState(false);
 const host=useRef<HTMLDivElement>(null),[error,setError]=useState('');
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let live=true,dragging=false,lastX=0,model:THREE.Group|undefined;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,50),pivot=new THREE.Group();
  camera.up.set(0,0,1);camera.position.set(1.7,-2.3,1.8);camera.lookAt(0,0,.22);scene.add(pivot);
  scene.add(new THREE.HemisphereLight(0xffefd6,0x777e94,2.1));
  const sun=new THREE.DirectionalLight(0xffe6bb,2.5);sun.position.set(-3,-4,6);scene.add(sun);
  const grid=new THREE.GridHelper(1.5,12,0x85adbf,0x85adbf);grid.rotation.x=Math.PI/2;grid.visible=line;scene.add(grid);
  const render=()=>renderer.render(scene,camera);
  onCapture(()=>{render();return renderer.domElement.toDataURL('image/png');});
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.left=-.85*w/h;camera.right=.85*w/h;camera.top=.85;camera.bottom=-.85;camera.updateProjectionMatrix();render();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  setError('');
  void loadSeafarersAsset(wonders.has(asset)?asset+'-'+stage:asset).then(loaded=>{
   if(!live)return;model=loaded;
   if(wire)model.traverse(obj=>{if(obj instanceof THREE.Mesh){const materials=Array.isArray(obj.material)?obj.material:[obj.material];obj.material=materials.map(m=>{const copy=m.clone();if(copy instanceof THREE.MeshStandardMaterial)copy.wireframe=true;return copy;});}});
   pivot.add(model);render();
  }).catch(()=>{if(live)setError('Asset could not be loaded.');});
  const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(dragging){pivot.rotation.z+=(e.clientX-lastX)*.012;lastX=e.clientX;render();}};
  const up=()=>{dragging=false;};
  const canvas=renderer.domElement;canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  return()=>{live=false;onCapture(null);observer.disconnect();if(wire&&model)model.traverse(obj=>{if(obj instanceof THREE.Mesh)for(const m of Array.isArray(obj.material)?obj.material:[obj.material])m.dispose();});grid.geometry.dispose();for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.dispose();renderer.dispose();canvas.remove();};
 },[asset,stage,wire,line]);
 return <div style={{width:'100%',height:'100%',minHeight:240,position:'relative'}}>
  <div ref={host} style={{width:'100%',height:'100%',minHeight:240,touchAction:'none'}} role="img" aria-label="Naval asset preview. Drag to rotate."/>
  <div style={{position:'absolute',top:12,right:12,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
   <select aria-label="Naval asset" value={asset} onChange={e=>setAsset(e.target.value)}>{ASSETS.map(a=><option key={a} value={a}>{a}</option>)}</select>
   {wonders.has(asset)&&<select aria-label="Construction stage" value={stage} onChange={e=>setStage(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>Stage {n}</option>)}</select>}
   <label><input type="checkbox" checked={wire} onChange={e=>setWire(e.target.checked)}/> Wireframe</label>
   <label><input type="checkbox" checked={line} onChange={e=>setLine(e.target.checked)}/> Waterline grid</label>
  </div>{error&&<p>{error}</p>}
 </div>;
}
