import * as THREE from 'three';
import {analyzeMaritimeGeography,type WorldGraph} from '@hexlands/world';

/** Follow the same sea/coast connections used by the maritime rules. */
export function shipTransferPath(world:WorldGraph,fromId:string,toId:string):THREE.CatmullRomCurve3|null{
 const types=analyzeMaritimeGeography(world).connectionTypes;
 const usable=(id:string)=>types[id]==='sea'||types[id]==='coast';
 if(!usable(fromId)||!usable(toId))return null;
 const byNode=new Map<string,string[]>();
 for(const [id,edge] of Object.entries(world.connections)){
  if(!usable(id))continue;
  for(const node of [edge.fromNodeId,edge.toNodeId]){const list=byNode.get(node)??[];list.push(id);byNode.set(node,list);}
 }
 const previous=new Map<string,{id:string;node:string}>(),seen=new Set([fromId]),queue=[fromId];
 while(queue.length&&!seen.has(toId)){
  const id=queue.shift()!,edge=world.connections[id];if(!edge)continue;
  for(const node of [edge.fromNodeId,edge.toNodeId])for(const next of byNode.get(node)??[]){
   if(seen.has(next))continue;seen.add(next);previous.set(next,{id,node});queue.push(next);
  }
 }
 if(!seen.has(toId))return null;
 const steps:{id:string;node:string}[]=[];
 for(let id=toId;id!==fromId;){const step=previous.get(id);if(!step)return null;steps.unshift({id,node:step.node});id=step.id;}
 const midpoint=(id:string)=>{const edge=world.connections[id]!,a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;return new THREE.Vector3((a.x+b.x)/2,(a.y+b.y)/2,-.16);};
 const points=[midpoint(fromId)];
 for(const step of steps){const node=world.nodes[step.node]!;points.push(new THREE.Vector3(node.x,node.y,-.16),midpoint(step.id));}
 return points.length>1?new THREE.CatmullRomCurve3(points,false,'centripetal'):null;
}

export function sampleShipTransfer(path:THREE.CatmullRomCurve3,progress:number,startRotation:number,endRotation:number){
 const t=THREE.MathUtils.clamp(progress,0,1),p=t*t*(3-2*t),position=path.getPointAt(p),tangent=path.getTangentAt(p);
 const travel=Math.atan2(tangent.y,tangent.x)-Math.PI/2;
 const mixAngle=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
 let rotation=mixAngle(startRotation,travel,THREE.MathUtils.smoothstep(t,0,.18));
 rotation=mixAngle(rotation,endRotation,THREE.MathUtils.smoothstep(t,.82,1));
 return {position,rotation};
}
