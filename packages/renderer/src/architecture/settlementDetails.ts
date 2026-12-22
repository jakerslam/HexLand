import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {GameState} from '@hexlands/engine';
import {logicalTerrainAt,sampleTerrainHeight} from '@hexlands/world';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';
import {settlementApproaches} from './settlementApproaches';

function hash(value:string){let h=2166136261;for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function box(x:number,y:number,z:number,a:number,b:number,c:number){
 return new THREE.BoxGeometry(a,b,c).translate(x,y,z);
}
function barrelPart(radius:number,height:number,z:number){
 return new THREE.CylinderGeometry(radius*.9,radius,height,10).rotateX(Math.PI/2).translate(0,0,z);
}
type VillageProp='crate'|'barrel'|'bench'|'market-stall'|'cart'|'well'|'wooden-fence';
const propRequests=new Map<VillageProp,Promise<THREE.BufferGeometry>>();

function importedProp(name:VillageProp){
 let request=propRequests.get(name);
 if(!request){
  request=new GLTFLoader().loadAsync(`/assets/buildings/quaternius/${name}.glb`).then(({scene})=>{
   scene.updateMatrixWorld(true);
   const parts:THREE.BufferGeometry[]=[];
   scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh)||!(object.material instanceof THREE.MeshStandardMaterial))return;
    const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    for(const attribute of Object.keys(geometry.attributes))if(attribute!=='position'&&attribute!=='normal')geometry.deleteAttribute(attribute);
    if(!geometry.hasAttribute('normal'))geometry.computeVertexNormals();
    geometry.applyMatrix4(object.matrixWorld).rotateX(Math.PI/2);
    const color=object.material.color;
    const values=new Float32Array(geometry.getAttribute('position').count*3);
    for(let i=0;i<values.length;i+=3){values[i]=color.r;values[i+1]=color.g;values[i+2]=color.b;}
    geometry.setAttribute('color',new THREE.BufferAttribute(values,3));parts.push(geometry);
   });
   const geometry=mergeGeometries(parts);
   parts.forEach(part=>part.dispose());
   scene.traverse(object=>{if(object instanceof THREE.Mesh){
    object.geometry.dispose();
    for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();
   }});
   if(!geometry)throw new Error(`No compatible geometry for village prop ${name}`);
   return geometry;
  }).catch(error=>{propRequests.delete(name);throw error;});
  propRequests.set(name,request);
 }
 return request;
}

function fitProp(source:THREE.BufferGeometry,fallback:THREE.BufferGeometry){
 source.computeBoundingBox();fallback.computeBoundingBox();
 const original=source.boundingBox!,target=fallback.boundingBox!;
 const center=original.getCenter(new THREE.Vector3());
 const size=original.getSize(new THREE.Vector3()),available=target.getSize(new THREE.Vector3());
 // Match the footprint reserved by the existing road and building clearances.
 const scale=Math.min(available.x/size.x,available.y/size.y,available.z*1.16/size.z);
 return source.clone().translate(-center.x,-center.y,-original.min.z).scale(scale,scale,scale);
}

/** Deterministic, non-interactive props placed clear of roads and neighboring buildings. */
export function createSettlementDetails(scene:THREE.Scene){
 const wood=mergeGeometries([
  box(0,0,.055,.11,.11,.11),
  ...[-.045,0,.045].map(x=>box(x,-.058,.055,.032,.012,.095)),
  ...[-.047,.047].map(z=>box(0,-.067,.055+z,.12,.015,.014))
 ])!;
 const barrel=mergeGeometries([barrelPart(.047,.035,.018),barrelPart(.055,.055,.06),barrelPart(.047,.035,.105)])!;
 const rings=mergeGeometries([barrelPart(.054,.009,.04),barrelPart(.054,.009,.085)])!;
 const painted=(geometry:THREE.BufferGeometry,color:string)=>{
  if(geometry.index)geometry=geometry.toNonIndexed();
  const c=new THREE.Color(color),count=geometry.getAttribute('position').count;
  const values=new Float32Array(count*3);
  for(let i=0;i<count;i++){values[i*3]=c.r;values[i*3+1]=c.g;values[i*3+2]=c.b;}
  geometry.setAttribute('color',new THREE.BufferAttribute(values,3));return geometry;
 };
 const bench=mergeGeometries([
  ...[-.12,.12].map(x=>painted(box(x,0,.045,.035,.065,.09),'#84623c')),
  ...[-.035,.035].map(y=>painted(box(0,y,.10,.32,.06,.025),'#b58b53'))
 ])!;
 const planter=mergeGeometries([
  painted(box(0,0,.035,.23,.09,.07),'#84623c'),
  ...Array.from({length:5},(_,i)=>painted(new THREE.IcosahedronGeometry(.027,0).translate(-.085+i*.043,0,.09),'#648142')),
  ...Array.from({length:5},(_,i)=>painted(new THREE.IcosahedronGeometry(.014,0).translate(-.085+i*.043,0,.12+Math.sin(i*2)*.008),'#d5a456'))
 ])!;
 // Lightweight counterparts of the editable settlement prop collections.
 const timber='#84623c',fresh='#b58b53',canvas='#c1a97d',foliage='#648142';
 const cylinder=(x:number,y:number,z:number,r:number,h:number,color:string,lying=false)=>{
  const g=new THREE.CylinderGeometry(r,r*.94,h,8).rotateX(Math.PI/2);
  if(lying)g.rotateY(Math.PI/2);
  return painted(g.translate(x,y,z),color);
 };
 const extra=[
  mergeGeometries([...[0,1,2,3,4,5].map((_,i)=>{
   const row=i<3?0:i<5?1:2,col=i-[0,3,5][row]!;
   return cylinder((col-(2-row)/2)*.042,0,.021+row*.036,.021,.15,timber,true);
  })])!,
  mergeGeometries([
   ...[-.13,.13].flatMap(x=>[-.07,.07].map(y=>painted(box(x,y,.12,.016,.016,.24),timber))),
   painted(box(0,0,.10,.30,.16,.022),fresh),painted(box(0,0,.245,.34,.20,.018),canvas)
  ])!,
  mergeGeometries([
   painted(box(0,0,.017,.22,.16,.034),timber),
   ...Array.from({length:6},(_,i)=>painted(new THREE.IcosahedronGeometry(.027,0).translate((i%3-1)*.065,(Math.floor(i/3)-.5)*.075,.05),foliage))
  ])!,
  mergeGeometries([painted(box(0,0,.10,.018,.018,.20),timber),
   painted(box(0,0,.20,.042,.042,.05),'#b9985c'),painted(box(0,0,.23,.055,.055,.012),'#51473a')])!
 ];
 // Small, function-specific yards share the same palette and one instance
 // batch per prop. These are the runtime counterparts of the source library.
 const join=(parts:THREE.BufferGeometry[])=>{const result=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return result;};
 const rounded=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>
  painted(new THREE.SphereGeometry(1,8,5).scale(a,b,c).translate(x,y,z),color);
 const fence=(stone:boolean)=>join(stone?
  Array.from({length:8},(_,i)=>painted(box((i%4-1.5)*.075,0,.023+Math.floor(i/4)*.044,.071,.054,.041),i%3?'#938775':'#a99b83')):
  [...[-.13,0,.13].map(x=>painted(box(x,0,.085,.018,.018,.17),timber)),
   ...[.05,.12].map(z=>painted(box(0,0,z,.29,.014,.023),fresh))]);
 const wheel=(x:number,y:number)=>painted(new THREE.TorusGeometry(.041,.008,5,10).rotateX(Math.PI/2).translate(x,y,.045),timber);
 const cart=join([
  painted(box(0,0,.092,.19,.13,.035),fresh),
  ...[-.061,.061].map(y=>painted(box(0,y,.123,.20,.012,.061),timber)),
  ...[-.04,.04].map(y=>painted(box(.13,y,.085,.16,.013,.014),timber)),
  wheel(-.02,-.08),wheel(-.02,.08)
 ]);
 const well=join([
  painted(new THREE.CylinderGeometry(.085,.10,.082,10,1,true).rotateX(Math.PI/2).translate(0,0,.041),'#9c9079'),
  painted(new THREE.TorusGeometry(.086,.012,5,12).translate(0,0,.083),'#b5a78d'),
  cylinder(0,0,.025,.075,.008,'#486d70'),
  ...[-.09,.09].map(x=>painted(box(x,0,.15,.017,.02,.23),timber)),
  painted(box(0,0,.26,.24,.10,.028),fresh)
 ]);
 const trough=join([
  ...[-.075,.075].map(x=>painted(box(x,0,.025,.03,.09,.05),timber)),
  painted(box(0,0,.055,.22,.09,.028),fresh),
  ...[-.045,.045].map(y=>painted(box(0,y,.077,.23,.014,.046),timber)),
  painted(box(0,0,.079,.20,.073,.006),'#638c8a')
 ]);
 const hay=join([
  rounded(0,0,.055,.091,.061,.058,'#b49a53'),
  ...[-.046,.046].map(x=>painted(new THREE.TorusGeometry(.05,.005,4,10).rotateY(Math.PI/2).translate(x,0,.055),'#79613a'))
 ]);
 const sacks=join([
  ...[-.046,.046].flatMap((x,i)=>[
   rounded(x,0,.05+i*.009,.044,.039,.052,'#ae946a'),
   cylinder(x,0,.098+i*.009,.018,.014,timber)
  ])
 ]);
 const basket=join([
  painted(new THREE.CylinderGeometry(.057,.042,.063,10,1,true).rotateX(Math.PI/2).translate(0,0,.033),'#9e7947'),
  painted(new THREE.TorusGeometry(.056,.007,4,10).translate(0,0,.064),fresh),
  painted(new THREE.TorusGeometry(.04,.004,4,10).rotateY(Math.PI/2).translate(0,0,.065),timber)
 ]);
 const ceramics=join([
  ...[-.034,.038].flatMap((x,i)=>[
   rounded(x,0,.035,.029,.029,.036,i?'#a87955':'#b48b64'),
   cylinder(x,0,.065,.014,.022,'#ae805b')
  ])
 ]);
 const clothesline=join([
  ...[-.15,.15].map(x=>painted(box(x,0,.105,.014,.014,.21),timber)),
  painted(box(0,0,.20,.30,.006,.006),'#91764f'),
  ...[-.09,0,.09].map((x,i)=>painted(box(x,0,.151,.062,.008,.091),['#c3af86','#a77756','#929b72'][i]!))
 ]);
 const sign=join([painted(box(0,0,.078,.016,.016,.156),timber),painted(box(0,0,.145,.095,.02,.052),fresh)]);
 const toolRack=join([
  ...[-.085,.085].map(x=>painted(box(x,0,.075,.018,.024,.15),timber)),
  painted(box(0,0,.12,.20,.018,.023),fresh),
  ...[-.05,0,.05].flatMap((x,i)=>[painted(box(x,-.012,.086,.009,.009,.13),timber),
   painted(box(x,-.012,.148,.035,.018,.02),i?'#65635a':'#77736a')])
 ]);
 extra.push(cart,well,trough,hay,sacks,basket,ceramics,clothesline,sign,toolRack,fence(false),fence(true));
 const materials=[new THREE.MeshStandardMaterial({color:'#a17849',roughness:.9}),new THREE.MeshStandardMaterial({color:'#84623c',roughness:.88}),new THREE.MeshStandardMaterial({color:'#52483b',roughness:.65,metalness:.25})];
 materials.push(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));
 const extraMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});materials.push(extraMaterial);
 const meshes=[wood,barrel,rings,bench,planter,...extra].map((geometry,i)=>{
  const mesh=new THREE.InstancedMesh(geometry,i<5?materials[i]!:extraMaterial,256);
  mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.raycast=()=>{};scene.add(mesh);return mesh;
 });
 const replacements:readonly [VillageProp,number][]=[
  ['crate',0],['barrel',1],['bench',3],['market-stall',6],['cart',9],['well',10],['wooden-fence',19],
 ];
 const importsStarted=new Set<VillageProp>();
 let disposed=false;
 function loadPlacedProps(){
  if(typeof window==='undefined')return;
  for(const [name,slot] of replacements){
   const mesh=meshes[slot]!;
   if(mesh.count===0||importsStarted.has(name))continue;
   importsStarted.add(name);
   void importedProp(name).then(source=>{
    if(disposed)return;
    const previous=mesh.geometry;
    mesh.geometry=fitProp(source,previous);
    mesh.material=extraMaterial;
    mesh.name=`Quaternius village prop: ${name}`;
    previous.dispose();
    if(name==='barrel')meshes[2]!.visible=false;
   }).catch(error=>console.warn(`Village prop ${name} could not be loaded.`,error));
  }
 }
 const dummy=new THREE.Object3D();
 const sync=(state:GameState)=>{
  const structures=Object.values(state.structures),roadIds=Object.keys(state.roads),roads=roadIds.map(id=>state.world.connections[id]).filter(Boolean);
  let crates=0,barrels=0,benches=0,planters=0;
  const extraCounts=extra.map(()=>0);
  const place=(mesh:THREE.InstancedMesh,index:number,x:number,y:number,z:number,angle:number)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,0,angle);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  };
  for(const structure of structures){
   const node=state.world.nodes[structure.nodeId];if(!node)continue;
   const approachClear=settlementApproaches(state.world,node.id,roadIds);
   const seed=hash(node.id),radius=structure.level===2?.57:.44;
   for(let attempt=0;attempt<6;attempt++){
    const angle=(seed/4294967296+attempt/6)*Math.PI*2;
    const x=node.x+Math.cos(angle)*radius,y=node.y+Math.sin(angle)*radius;
    if(!approachClear(x,y))continue;
    if(structures.some(s=>s!==structure&&Math.hypot((state.world.nodes[s.nodeId]?.x??Infinity)-x,(state.world.nodes[s.nodeId]?.y??Infinity)-y)<.48))continue;
    if(roads.some(road=>{
     if(!road)return false;
     const a=state.world.nodes[road.fromNodeId],b=state.world.nodes[road.toNodeId];if(!a||!b)return false;
     const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
     return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<.18;
    }))continue;
    const tile=logicalTerrainAt(state.world,x,y);
    if(!tile||tile.terrainId==='lake'||state.expansion?.fogTiles?.[tile.id])continue;
    const z=tile?terrainSurfaceHeight(state.world,x,y,[tile.id]):sampleTerrainHeight(state.world,x,y);
    if((structure.level===2||seed%3===0)&&crates<256)place(meshes[0]!,crates++,x,y,z+.012,angle);
    if(structure.level===2&&barrels<256){
     const bx=x+Math.cos(angle+Math.PI/2)*.13,by=y+Math.sin(angle+Math.PI/2)*.13;
     if(approachClear(bx,by,.28)){
      place(meshes[1]!,barrels,bx,by,z+.012,angle);place(meshes[2]!,barrels++,bx,by,z+.012,angle);
     }
    }
    if(structure.level===2){
     const px=node.x+Math.cos(angle+.48)*radius,py=node.y+Math.sin(angle+.48)*radius;
     const clear=approachClear(px,py)&&!structures.some(s=>s!==structure&&Math.hypot((state.world.nodes[s.nodeId]?.x??Infinity)-px,(state.world.nodes[s.nodeId]?.y??Infinity)-py)<.48)&&!roads.some(road=>{
      if(!road)return false;
      const a=state.world.nodes[road.fromNodeId],b=state.world.nodes[road.toNodeId];if(!a||!b)return false;
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)<.18;
     });
     const ptile=logicalTerrainAt(state.world,px,py);
     const pz=(ptile?terrainSurfaceHeight(state.world,px,py,[ptile.id]):sampleTerrainHeight(state.world,px,py))+.012;
     if(clear&&seed%2&&benches<256)place(meshes[3]!,benches++,px,py,pz,angle);
     else if(clear&&planters<256)place(meshes[4]!,planters++,px,py,pz,angle);
    }
    if(structure.level===2||seed%3===0){
     // Reserve a separate position for a developed settlement's working yard.
     const ex=node.x+Math.cos(angle-.68)*radius,ey=node.y+Math.sin(angle-.68)*radius;
     const clearExtra=approachClear(ex,ey,.3)&&!structures.some(s=>s!==structure&&Math.hypot((state.world.nodes[s.nodeId]?.x??Infinity)-ex,(state.world.nodes[s.nodeId]?.y??Infinity)-ey)<.48)&&!roads.some(road=>{
      if(!road)return false;const a=state.world.nodes[road.fromNodeId],b=state.world.nodes[road.toNodeId];if(!a||!b)return false;
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((ex-a.x)*dx+(ey-a.y)*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(ex-a.x-t*dx,ey-a.y-t*dy)<.19;
     });
     const etile=logicalTerrainAt(state.world,ex,ey);
     if(clearExtra&&etile&&etile.terrainId!=='lake'&&!state.expansion?.fogTiles?.[etile.id]){
      const terrain=tile.terrainId;
      const choices=terrain==='farmland'?[0,4,7,8,9,13]:terrain==='pasture'?[6,8,10,14,15]:
       terrain==='forest'?[0,9,13,14,15]:[1,2,3,5,10,11,12,15];
      const kind=choices[seed%choices.length]!,count=extraCounts[kind]!;
      if(count<256){place(meshes[5+kind]!,count,ex,ey,terrainSurfaceHeight(state.world,ex,ey,[etile.id])+.012,angle);extraCounts[kind]=count+1;}
     }
    }
    break;
   }
  }
  [crates,barrels,barrels,benches,planters].forEach((count,i)=>{meshes[i]!.count=count;meshes[i]!.instanceMatrix.needsUpdate=true;});
  extraCounts.forEach((count,i)=>{meshes[i+5]!.count=count;meshes[i+5]!.instanceMatrix.needsUpdate=true;});
  loadPlacedProps();
 };
 return {sync,dispose(){disposed=true;for(const mesh of meshes){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();}for(const material of materials)material.dispose();}};
}
