import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {logicalTerrainAt,sampleTerrainHeight} from '@hexlands/world';
import {createTownsperson} from './townsperson';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';

type Resident={group:THREE.Group;key:string;nodeId:string;phase:number;height:number;lastHeightAt:number};
const hash=(text:string)=>{let h=2166136261;for(const char of text)h=Math.imul(h^char.charCodeAt(0),16777619);return h>>>0;};

/** Bounded, camera-local decorative activity. It never changes game state. */
export function createSettlementActivity(scene:THREE.Scene){
 const template=createTownsperson('#ad7850'),pool:Resident[]=[];
 const create=()=>{
  const group=template.clone(true);group.visible=false;scene.add(group);
  const resident={group,key:'',nodeId:'',phase:0,height:0,lastHeightAt:-Infinity};pool.push(resident);return resident;
 };
 let lastSelection=-Infinity,lastState:GameState|undefined,lastX=Infinity,lastY=Infinity,lastLimit=-1;
 const update=(state:GameState,now:number,cameraX:number,cameraY:number,zoom:number,quality:string|undefined)=>{
  const limit=zoom<.55?0:zoom<1.15?3:quality==='low'?3:quality==='medium'?6:12;
  if(state!==lastState||limit!==lastLimit||now-lastSelection>.6&&Math.hypot(cameraX-lastX,cameraY-lastY)>.7){
   lastState=state;lastSelection=now;lastX=cameraX;lastY=cameraY;lastLimit=limit;
   const candidates=Object.values(state.structures).flatMap(structure=>{
    const node=state.world.nodes[structure.nodeId];if(!node)return [];
    return Array.from({length:structure.level===2?2:1},(_,slot)=>({
     key:structure.nodeId+':'+slot,nodeId:node.id,distance:Math.hypot(node.x-cameraX,node.y-cameraY),
    }));
   }).sort((a,b)=>a.distance-b.distance||a.key.localeCompare(b.key)).slice(0,limit);
   // Retain existing assignments when possible so camera movement does not
   // reset an actor's phase or move an unrelated resident.
   const wanted=new Set(candidates.map(c=>c.key));
   for(const resident of pool)if(!wanted.has(resident.key)){resident.key='';resident.group.visible=false;}
   for(const candidate of candidates){
    if(pool.some(r=>r.key===candidate.key))continue;
    const resident=pool.find(r=>!r.key)??create();
    resident.key=candidate.key;resident.nodeId=candidate.nodeId;resident.phase=hash(candidate.key)/4294967296*12;resident.lastHeightAt=-Infinity;
   }
  }
  for(const resident of pool){
   const node=state.world.nodes[resident.nodeId];if(!resident.key||!node||!limit){resident.group.visible=false;continue;}
   const cycle=(now*.45+resident.phase)%6;
   const travel=Math.min(1,cycle/3.8),ease=travel*travel*(3-2*travel);
   // Travel out and back over a small arc outside the building footprint.
   const direction=resident.phase% (Math.PI*2),arc=direction+Math.sin(ease*Math.PI)*.9;
   const radius=state.structures[node.id]?.level===2?.61:.47,x=node.x+Math.cos(arc)*radius,y=node.y+Math.sin(arc)*radius;
   const tangent=arc+Math.PI/2-Math.PI*THREE.MathUtils.smoothstep(ease,.42,.58);
   if(now-resident.lastHeightAt>.15){
    const tile=logicalTerrainAt(state.world,x,y);
    resident.height=tile?terrainSurfaceHeight(state.world,x,y,[tile.id]):sampleTerrainHeight(state.world,x,y);
    resident.lastHeightAt=now;
   }
   const step=cycle<3.8?Math.abs(Math.sin(now*10+resident.phase))*.004:0;
   resident.group.visible=true;resident.group.position.set(x,y,resident.height+.018+step);resident.group.rotation.z=tangent;
  }
 };
 const dispose=()=>{
  for(const resident of pool)scene.remove(resident.group);
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  template.traverse(object=>{if(object instanceof THREE.Mesh){geometries.add(object.geometry);for(const m of Array.isArray(object.material)?object.material:[object.material])materials.add(m);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 };
 return {update,dispose};
}
