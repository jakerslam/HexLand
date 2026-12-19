import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {portableScene} from './fixture';

type SceneData=ReturnType<typeof portableScene>;
type Surface={vertices:number[][];triangles:number[][]};
const colors:Record<string,string>={mountain:'#75818a',clay:'#bf7950',forest:'#487245',farmland:'#bd9a43',pasture:'#94b75e',lake:'#438ea4',desert:'#d3b47b'};
function surface(data:Surface,color:string){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(data.vertices.flat(),3));
 g.setIndex(data.triangles.flat());g.computeVertexNormals();
 return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.9,side:THREE.DoubleSide}));
}
export async function startPortable(host:HTMLElement,radius:number,backend:'webgl'|'webgpu',onStats:(s:Record<string,unknown>)=>void){
 const start=performance.now(),data:SceneData=portableScene(radius);
 // The portable scene uses stock materials, making both backends comparable.
 let renderer:THREE.WebGLRenderer|any;
 if(backend==='webgpu'){
  const {WebGPURenderer}=await import('three/webgpu');
  renderer=new WebGPURenderer({antialias:true});await renderer.init();renderer.info.autoReset=false;
 }else renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);renderer.setSize(host.clientWidth,host.clientHeight);
 host.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#88b9c9');
 const camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,150);camera.up.set(0,0,1);
 camera.position.set(10,-13,15).multiplyScalar(Math.max(1,radius/3));camera.lookAt(0,0,0);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,0,0);
 const ambient=new THREE.HemisphereLight('#fff3dd','#777b82',1.5);ambient.position.set(0,0,1);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#fff1d1',2.1);sun.position.set(-4,-6,10);scene.add(sun);
 const byId=new Map(data.tiles.map(t=>[t.id,t]));
 for(const m of data.meshes){
  const tile=byId.get(m.tileId)!;scene.add(surface(m,colors[tile.terrain]!));
 }
 const ocean=new THREE.Mesh(new THREE.PlaneGeometry(radius*8,radius*8),new THREE.MeshStandardMaterial({color:'#438ea4',roughness:.35}));
 ocean.position.z=-.07;scene.add(ocean);
 for(const river of data.rivers)scene.add(surface(river,'#397f91'));
 for(const road of data.roads){
  const a=new THREE.Vector3(...road.from as [number,number,number]),b=new THREE.Vector3(...road.to as [number,number,number]);
  const delta=b.clone().sub(a),mesh=new THREE.Mesh(new THREE.BoxGeometry(delta.length(),road.bridge?.24:.12,road.bridge?.12:.035),new THREE.MeshStandardMaterial({color:road.bridge?'#8b765b':'#a9987b'}));
  mesh.position.copy(a).lerp(b,.5);mesh.position.z+=road.bridge?.15:.035;
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),delta.normalize());scene.add(mesh);
 }
 const treeSites:{x:number;y:number;z:number;s:number}[]=[];
 for(const tile of data.tiles.filter(t=>t.terrain==='forest')){
  const mesh=data.meshes.find(m=>m.tileId===tile.id)!;
  for(let i=0;i<13;i++){
   const a=i*2.399+tile.q*.7,r=.68*Math.sqrt((i+.5)/13),x=tile.center.x+Math.cos(a)*r,y=tile.center.y+Math.sin(a)*r;
   const nearest=mesh.vertices.reduce((best,v)=>Math.hypot(v[0]!-x,v[1]!-y)<Math.hypot(best[0]!-x,best[1]!-y)?v:best);
   treeSites.push({x,y,z:nearest[2]!,s:.75+(i%4)*.12});
  }
 }
 const trees=new THREE.InstancedMesh(new THREE.ConeGeometry(.14,.48,7).rotateX(Math.PI/2).translate(0,0,.24),new THREE.MeshStandardMaterial({color:'#37633e'}),treeSites.length);
 const dummy=new THREE.Object3D();treeSites.forEach((t,i)=>{dummy.position.set(t.x,t.y,t.z);dummy.scale.setScalar(t.s);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);});scene.add(trees);
 const loader=new GLTFLoader(),cache=new Map<string,Promise<THREE.Group>>();
 const model=(url:string)=>{let p=cache.get(url);if(!p){p=loader.loadAsync(url).then(g=>g.scene);cache.set(url,p);}return p;};
 const animated:THREE.Group[]=[];
 const instances=[...data.structures.map(s=>({...s,size:s.asset==='city'?1.05:.72})),...data.instances];
 await Promise.all(instances.map(async item=>{
  const asset=item.asset as keyof typeof data.assets,object=cloneSkeleton(await model(data.assets[asset]));
  object.rotation.x=Math.PI/2;const wrapper=new THREE.Group();wrapper.add(object);wrapper.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(wrapper),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  const scale=item.size/Math.max(size.x,size.y,size.z,.001);
  object.position.set(-center.x,-center.y,-box.min.z);wrapper.scale.setScalar(scale);
  wrapper.position.set(item.x,item.y,item.z+.03);scene.add(wrapper);
  if(asset==='ship'||asset==='farmer')animated.push(wrapper);
 }));
 const rainGeometry=new THREE.BufferGeometry();
 const rainPoints=new Float32Array(600*6);
 for(let i=0;i<600;i++){
  const x=((i*73)%211)/211*radius*5-radius*2.5,y=((i*137)%223)/223*radius*5-radius*2.5,z=((i*83)%197)/197*5;
  rainPoints.set([x,y,z,x-.025,y,z-.16],i*6);
 }
 rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPoints,3));
 const rain=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:'#c4dce0',transparent:true,opacity:.36}));
 rain.visible=false;scene.add(rain);
 const resize=()=>{
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),span=radius*2.2;
  camera.left=-span*w/h;camera.right=span*w/h;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();renderer.setSize(w,h);
 };
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame=0,last=0,frames:number[]=[],reportAt=performance.now(),alive=true;
 const initMs=performance.now()-start;
 const render=()=>{
  if(!alive)return;
  const now=performance.now();rain.position.z=-(now*.003%1)*.12;animated.forEach((o,i)=>{o.rotation.z=Math.sin(now*.0006+i)*.025;});if(last)frames.push(now-last);last=now;controls.update();if(backend==='webgpu')renderer.info.reset();renderer.render(scene,camera);
  if(now-reportAt>2000&&frames.length){
   const sorted=[...frames].sort((a,b)=>a-b),pct=(p:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))];
   onStats({backend:renderer.backend?.isWebGPUBackend?'WebGPU':backend==='webgpu'?'WebGL fallback':'WebGL2',initMs,frames:frames.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),calls:backend==='webgpu'?renderer.info?.render?.drawCalls:renderer.info?.render?.calls,triangles:renderer.info?.render?.triangles});
   frames=[];reportAt=now;
  }
  frame=requestAnimationFrame(render);
 };
 frame=requestAnimationFrame(render);
 const setCamera=(scale:'world'|'settlement'|'ground')=>{
  const v=scale==='world'?[10,-13,15]:scale==='settlement'?[4,-6,6]:[3,-5,2.5];
  camera.position.set(v[0]!,v[1]!,v[2]!);controls.target.set(0,0,0);camera.zoom=scale==='world'?1:scale==='settlement'?2:3;camera.updateProjectionMatrix();controls.update();
 };
 const setLight=(light:string,weather:string)=>{
  rain.visible=weather!=='clear';
  sun.color.set(light==='night'?'#a6baff':light==='golden'?'#ffb66b':'#fff1d1');
  sun.intensity=(light==='night'?.35:2.1)*(weather==='clear'?1:.65);
  ambient.intensity=light==='night'?.5:1.5;scene.background=new THREE.Color(light==='night'?'#24364d':weather==='clear'?'#88b9c9':'#6c8795');
 };
 return {setCamera,setLight,dispose(){alive=false;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();
 }};
}
