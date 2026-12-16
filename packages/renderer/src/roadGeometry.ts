import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {roadNodeHeight,roadSurfaceHeight,type TerrainPlacementOptions} from './terrain/terrainPlacement';
import {ROAD_ART} from './visualConfiguration';

export function distanceToSegment(px:number,py:number,ax:number,ay:number,bx:number,by:number){
 const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/length)):0;
 return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}

export function roadElevation(world:WorldGraph,connectionId:string,structures:Record<string,Structure>={},placementOptions:TerrainPlacementOptions={}){return roadSurfaceHeight(world,connectionId,.5,structures,placementOptions);}

export function createRoadGeometry(world:WorldGraph,roads:Record<string,Road>,players:{id:string;color:string}[],width:number=ROAD_ART.width,structures:Record<string,Structure>={},placementOptions:TerrainPlacementOptions={}){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],half=width/2,junctions=new Map<string,{x:number;y:number;z:number;degree:number}>();
 const pushTriangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color)=>{for(const point of [a,b,c]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);uvs.push(point.x*4.2,point.y*4.2);}};
 const pushQuad=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,color:THREE.Color)=>{pushTriangle(a,b,c,color);pushTriangle(a,c,d,color);};
 const tint=(color:THREE.Color,factor:number)=>color.clone().multiplyScalar(factor);
 for(const road of Object.values(roads)){
  const connection=world.connections[road.connectionId];if(!connection)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)continue;
  const nx=-dy/length,ny=dx/length,ownerColor=new THREE.Color(players.find(player=>player.id===road.ownerId)?.color??'#66513a');
  let hash=2166136261;for(const character of connection.id)hash=Math.imul(hash^character.charCodeAt(0),16777619);const random=()=>{hash=(hash+0x6d2b79f5)|0;let value=hash;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return((value^(value>>>14))>>>0)/4294967296;};
  const trim=(nodeId:string)=>structures[nodeId]?.level===2?.2:structures[nodeId]?.level===1?.135:0,trimStart=Math.min(length*.28,trim(connection.fromNodeId)),trimEnd=Math.min(length*.28,trim(connection.toNodeId));
  const stations=Array.from({length:7},(_,index)=>{const t=trimStart/length+(1-(trimStart+trimEnd)/length)*index/6,edgeWarp=(random()-.5)*.01;return{x:a.x+dx*t+nx*edgeWarp,y:a.y+dy*t+ny*edgeWarp,half:half+(random()-.5)*.008,z:roadSurfaceHeight(world,connection.id,t,structures,placementOptions)+ROAD_ART.surfaceLift};});
  const dirt=new THREE.Color('#d0a168'),track=new THREE.Color('#8c6240'),railWidth=ROAD_ART.railWidth;
  for(let index=0;index<stations.length-1;index++){
   const from=stations[index],to=stations[index+1],innerFrom=from.half-railWidth*1.6,innerTo=to.half-railWidth*1.6,points=(station:{x:number;y:number;half:number;z:number},offset:number)=>new THREE.Vector3(station.x+nx*offset,station.y+ny*offset,station.z);
   pushQuad(points(from,innerFrom),points(from,-innerFrom),points(to,-innerTo),points(to,innerTo),tint(dirt,.96+random()*.09));
   for(const side of [-1,1]){
    const railOuterFrom=side*(from.half-railWidth*.35),railInnerFrom=side*(from.half-railWidth*1.35),railOuterTo=side*(to.half-railWidth*.35),railInnerTo=side*(to.half-railWidth*1.35);
    pushQuad(points(from,railOuterFrom),points(from,railInnerFrom),points(to,railInnerTo),points(to,railOuterTo),tint(ownerColor,1));
    const trackOuterFrom=side*.034,trackInnerFrom=side*.022,trackOuterTo=side*.034,trackInnerTo=side*.022;
    pushQuad(points(from,trackOuterFrom),points(from,trackInnerFrom),points(to,trackInnerTo),points(to,trackOuterTo),tint(track,.88+random()*.15));
   }
  }
 for(const nodeId of [connection.fromNodeId,connection.toNodeId]){if(structures[nodeId])continue;const point=world.nodes[nodeId],z=roadNodeHeight(world,nodeId,structures,placementOptions)+ROAD_ART.surfaceLift,entry=junctions.get(nodeId)??{x:point.x,y:point.y,z,degree:0};entry.z=Math.max(entry.z,z);entry.degree++;junctions.set(nodeId,entry);}
 }
 // Round only simple bends. Three-way junctions keep their crisp, angular join.
 for(const junction of junctions.values())if(junction.degree===2){const center=new THREE.Vector3(junction.x,junction.y,junction.z),radius=half*1.32,color=new THREE.Color('#bd8d59'),segments=32;for(let index=0;index<segments;index++){const a=new THREE.Vector3(junction.x+Math.cos(index/segments*Math.PI*2)*radius,junction.y+Math.sin(index/segments*Math.PI*2)*radius,junction.z),b=new THREE.Vector3(junction.x+Math.cos((index+1)/segments*Math.PI*2)*radius,junction.y+Math.sin((index+1)/segments*Math.PI*2)*radius,junction.z);pushTriangle(center,a,b,color);}}
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
