import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,seededRandom,type WorldGraph,type GraphicsPreset} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from './buildingFootprint';
import {terrainSurfaceHeight} from './terrainPlacement';

type DetailKind='woodland'|'meadow'|'dry'|'field';
export type LandscapeDetail={id:string;tileId:string;kind:DetailKind;x:number;y:number;angle:number;scale:number;tint:number};

/** Clustered colonies, independently seeded per tile and stable across updates. */
export function landscapeDetailPlacements(world:WorldGraph,structures:Record<string,Structure>={},roads:Record<string,Road>={}):LandscapeDetail[]{
 const result:LandscapeDetail[]=[];
 for(const tile of Object.values(world.tiles)){
  const kind:DetailKind|undefined=tile.terrainId==='forest'?'woodland':tile.terrainId==='pasture'?'meadow':tile.terrainId==='desert'?'dry':tile.terrainId==='farmland'?'field':undefined;
  if(!kind||tile.goldField)continue;
  let hash=world.seed^2166136261;for(const c of tile.id)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const random=seededRandom(hash>>>0),center=axialToWorld(tile.q,tile.r),footprints=buildingFootprintsForTile(world,tile,structures);
  const paths=Object.values(roads).flatMap(road=>{
   const edge=world.connections[road.connectionId];if(!edge?.adjacentTileIds.includes(tile.id))return [];
   const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];return a&&b?[[a,b] as const]:[];
  });
  const nearRoad=(x:number,y:number)=>paths.some(([a,b])=>{
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<.13;
  });
  const colonies=kind==='woodland'?3:kind==='meadow'?2:1;
  for(let colony=0;colony<colonies;colony++){
   const angle=random()*Math.PI*2,r=.18+random()*.45,cx=Math.cos(angle)*r,cy=Math.sin(angle)*r*.85;
   for(let i=0;i<3;i++){
    const lx=cx+(random()-.5)*.24,ly=cy+(random()-.5)*.22,x=center.x+lx,y=center.y+ly;
    const rotation=random()*Math.PI*2,scale=.72+random()*.5,tint=.82+random()*.18;
    if(Math.sqrt(3)*Math.abs(lx)+Math.abs(ly)>Math.sqrt(3)*.88||Math.abs(ly)>.75||overlapsBuildingFootprint(footprints,x,y,.10)||nearRoad(x,y))continue;
    result.push({id:tile.id+':'+colony+':'+i,tileId:tile.id,kind,x,y,angle:rotation,scale,tint});
   }
  }
 }
 return result;
}

function detailGeometry(kind:DetailKind){
 const parts:THREE.BufferGeometry[]=[];
 const add=(geometry:THREE.BufferGeometry,color:string,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry; if(g!==geometry)geometry.dispose();
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  const c=new THREE.Color(color),n=g.getAttribute('position').count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++){colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(g);
 };
 const cylinder=(top:number,bottom:number,height:number,sides:number)=>new THREE.CylinderGeometry(top,bottom,height,sides).rotateX(Math.PI/2);
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>{
  const g=new THREE.IcosahedronGeometry(1,0);g.scale(a,b,c);add(g,color,x,y,z);
 };
 if(kind==='woodland'){
  // A small fallen bough and bracket mushrooms.
  add(cylinder(.018,.025,.17,7), '#715239',0,0,.027,0,Math.PI/2);
  add(cylinder(.008,.013,.08,5),'#866548',.018,.025,.04,.85,0);
  oval(-.045,0,.04,.016,.025,.013,'#667746');
  for(const [x,y] of [[.02,-.045],[.048,-.038]]){
   add(cylinder(.004,.005,.022,5),'#d3bd91',x!,y!,.012);
   add(new THREE.SphereGeometry(.015,7,4,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),'#b77b43',x!,y!,.022);
  }
 }else if(kind==='meadow'){
  for(let i=0;i<5;i++){
   const a=i*2.4,x=Math.cos(a)*.034,y=Math.sin(a)*.034;
   oval(x,y,.012,.014,.009,.012,'#81a743');
   if(i%2===0){add(cylinder(.002,.002,.025,4),'#718d39',x,y,.025);oval(x,y,.04,.011,.011,.007,i===2?'#e3c76b':'#e9dbaf');}
  }
 }else if(kind==='dry'){
  oval(0,0,.008,.035,.027,.014,'#a38760');
  for(let i=0;i<4;i++){const a=i*1.57;add(cylinder(.002,.004,.04,4),'#a59557',Math.cos(a)*.009,Math.sin(a)*.009,.023,Math.sin(a)*.5,Math.cos(a)*.5);}
 }else{
  oval(0,0,.012,.026,.019,.018,'#95846c');oval(.035,.018,.008,.018,.013,.012,'#b09a77');
 }
 const merged=mergeGeometries(parts)!;for(const g of parts)g.dispose();return merged;
}

export function createLandscapeDetails(world:WorldGraph,hidden:ReadonlySet<string>,structures:Record<string,Structure>,roads:Record<string,Road>){
 const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
 const kinds:DetailKind[]=['woodland','meadow','dry','field'],geometries=Object.fromEntries(kinds.map(k=>[k,detailGeometry(k)])) as Record<DetailKind,THREE.BufferGeometry>;
 let concealed=hidden,meshes:THREE.InstancedMesh[]=[],quality:GraphicsPreset='high';
 const applyQuality=()=>{
  const fraction=quality==='low'?.45:quality==='medium'?.75:1;
  for(const mesh of meshes)mesh.count=Math.ceil(Number(mesh.userData.fullCount)*fraction);
 };
 const rebuild=(nextStructures:Record<string,Structure>,nextRoads:Record<string,Road>)=>{
  for(const mesh of meshes){mesh.removeFromParent();mesh.dispose();}meshes=[];
  const points=landscapeDetailPlacements(world,nextStructures,nextRoads).filter(p=>!concealed.has(p.tileId)),dummy=new THREE.Object3D(),color=new THREE.Color();
  for(const kind of kinds){
   const selected=points.filter(p=>p.kind===kind).sort((a,b)=>a.tint-b.tint);if(!selected.length)continue;
   const mesh=new THREE.InstancedMesh(geometries[kind],material,selected.length);mesh.name='Landscape details: '+kind;mesh.raycast=()=>{};mesh.receiveShadow=true;
   mesh.userData.fullCount=selected.length;
   selected.forEach((p,i)=>{
    dummy.position.set(p.x,p.y,terrainSurfaceHeight(world,p.x,p.y,[p.tileId])+.004);
    dummy.rotation.set(0,0,p.angle);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    color.setRGB(p.tint,p.tint,p.tint);mesh.setColorAt(i,color);
   });
   group.add(mesh);meshes.push(mesh);
  }
  applyQuality();
 };
 rebuild(structures,roads);
 return {group,rebuild,setQuality(next:GraphicsPreset|undefined){const value=next??'high';if(value!==quality){quality=value;applyQuality();}},setHidden(next:ReadonlySet<string>,s:Record<string,Structure>,r:Record<string,Road>){if([...next].sort().join()!==[...concealed].sort().join()){concealed=next;rebuild(s,r);}},dispose(){group.removeFromParent();for(const mesh of meshes)mesh.dispose();for(const geometry of Object.values(geometries))geometry.dispose();material.dispose();}};
}
