import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {logicalTerrainAt,sampleTerrainHeight} from '@hexlands/world';
import {createTownspersonInstances} from './townspersonInstances';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';

type Resident={group:THREE.Group;key:string;nodeId:string;phase:number;height:number;lastHeightAt:number};
const hash=(text:string)=>{let h=2166136261;for(const char of text)h=Math.imul(h^char.charCodeAt(0),16777619);return h>>>0;};

/** Bounded, camera-local decorative activity. It never changes game state. */
export function createSettlementActivity(scene:THREE.Scene){
 const batch=createTownspersonInstances(scene,['#ad7850'],12),pool:Resident[]=[];
 const create=()=>{
  const group=batch.create(0);group.visible=false;
  const resident={group,key:'',nodeId:'',phase:0,height:0,lastHeightAt:-Infinity};pool.push(resident);return resident;
 };
 let roadExits=new Map<string,{x:number;y:number}[]>();
 let lastSelection=-Infinity,lastState:GameState|undefined,lastX=Infinity,lastY=Infinity,lastLimit=-1;
 const update=(state:GameState,now:number,cameraX:number,cameraY:number,zoom:number,quality:string|undefined)=>{
  const limit=zoom<.55?0:zoom<1.15?3:quality==='low'?3:quality==='medium'?6:12;
  if(state!==lastState||limit!==lastLimit||now-lastSelection>.6&&Math.hypot(cameraX-lastX,cameraY-lastY)>.7){
   if(state!==lastState){
    roadExits=new Map();
    for(const road of Object.values(state.roads)){
     const edge=state.world.connections[road.connectionId];if(!edge)continue;
     for(const [from,to] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
      const node=state.world.nodes[to!];if(!node)continue;
      const exits=roadExits.get(from!)??[];exits.push({x:node.x,y:node.y});roadExits.set(from!,exits);
     }
    }
   }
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
   const radius=state.structures[node.id]?.level===2?.61:.47;
   let x=node.x+Math.cos(arc)*radius,y=node.y+Math.sin(arc)*radius;
   let tangent=arc+Math.PI/2-Math.PI*THREE.MathUtils.smoothstep(ease,.42,.58);
   const exits=roadExits.get(node.id);
   if(exits?.length){
    const exit=exits[Math.floor(resident.phase*13)%exits.length]!;
    const dx=exit.x-node.x,dy=exit.y-node.y,length=Math.hypot(dx,dy)||1;
    const ux=dx/length,uy=dy/length,along=.27+Math.sin(travel*Math.PI)*Math.min(.43,length*.48);
    x=node.x+ux*along-uy*.12;y=node.y+uy*along+ux*.12;
    tangent=Math.atan2(uy,ux)+Math.PI*THREE.MathUtils.smoothstep(travel,.46,.54);
   }
   if(now-resident.lastHeightAt>.15){
    const tile=logicalTerrainAt(state.world,x,y);
    resident.height=tile?terrainSurfaceHeight(state.world,x,y,[tile.id]):sampleTerrainHeight(state.world,x,y);
    resident.lastHeightAt=now;
   }
   const step=cycle<3.8?Math.abs(Math.sin(now*10+resident.phase))*.004:0;
   resident.group.visible=true;resident.group.position.set(x,y,resident.height+.018+step);resident.group.rotation.z=tangent;
  }
  batch.update();
 };
 const dispose=()=>{
  batch.dispose();
 };
 const subjects=()=>pool.filter(r=>r.key&&r.group.visible).map(r=>({
  id:'resident:'+r.key,label:'Settlement resident',x:r.group.position.x,y:r.group.position.y
 }));
 return {update,dispose,subjects};
}
