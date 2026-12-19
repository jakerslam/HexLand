import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sampleTerrainHeight,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {distanceToSegment} from '../../roadGeometry';
import {mountainSurfaceHeight} from './mountainModels';
import type {MountainComposition} from './mountainComposition';

export type MineEntranceSite={x:number;y:number;z:number;angle:number;trackGrade:number};
/** Find a low, outward-facing slope for a decorative mine portal. */
export function mineEntranceSite(world:WorldGraph,tile:HexTile,composition:MountainComposition,
 structures:Record<string,Structure>,roads:Record<string,Road>):MineEntranceSite|undefined{
 const center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
 const footprints=buildingFootprintsForTile(world,tile,structures);
 const paths=Object.values(roads).flatMap(road=>{
  const edge=world.connections[road.connectionId];if(!edge?.adjacentTileIds.includes(tile.id))return [];
  const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];return a&&b?[[a,b] as const]:[];
 });
 const random=seededRandom(composition.seed^0x7612ab),height=(x:number,y:number)=>world.geology?.enabled===false?mountainSurfaceHeight(x,y,composition.peaks,composition.seed):sampleTerrainHeight(world,center.x+x,center.y+y);
 let best:MineEntranceSite|undefined,bestScore=-Infinity;
 for(let i=0;i<90;i++){
  const angle=random()*Math.PI*2,radius=.42+random()*.39,x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
  if(Math.sqrt(3)*Math.abs(x)+Math.abs(y)>Math.sqrt(3)*.88)continue;
  const z=height(x,y);if(z<.07||z>.34)continue;
  const dx=(height(x+.025,y)-height(x-.025,y))/.05,dy=(height(x,y+.025)-height(x,y-.025))/.05;
  const slope=Math.hypot(dx,dy);if(slope<.48||slope>4)continue;
  const wx=center.x+x,wy=center.y+y;
  if(overlapsBuildingFootprint(footprints,wx,wy,.23)||paths.some(([a,b])=>distanceToSegment(wx,wy,a.x,a.y,b.x,b.y)<.24))continue;
  // Favor the southern face, which is visible from the default camera.
  const score=Math.min(slope,1.5)-Math.abs(z-.19)*2-y*.24+random()*.1;
  if(score>bestScore){bestScore=score;const angle=Math.atan2(-dy,-dx)-Math.PI/2,downX=-dx/slope,downY=-dy/slope;
   const base=Math.max(z,sampleTerrainHeight(world,wx,wy));
   const endX=x+downX*.18,endY=y+downY*.18;
   const end=Math.max(height(endX,endY),sampleTerrainHeight(world,center.x+endX,center.y+endY));
   best={x:wx,y:wy,z:world.geology?.enabled===false?base:.025,angle,trackGrade:Math.max(-2,Math.min(0,(end-base)/.18))};}
 }
 return best;
}

/** A shared timber-and-stone portal, facing local +Y. */
export function createMinePortalGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 const add=(g:THREE.BufferGeometry,color:string,x:number,y:number,z:number)=>{
  if(g.index){const copy=g.toNonIndexed();g.dispose();g=copy;}
  g.deleteAttribute('uv');g.translate(x,y,z);
  const c=new THREE.Color(color),n=g.getAttribute('position').count,data=new Float32Array(n*3);
  for(let i=0;i<n;i++){data[i*3]=c.r;data[i*3+1]=c.g;data[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(data,3));parts.push(g);
 };
 const beam=(a:THREE.Vector3,b:THREE.Vector3,width:number,color:string)=>{
  const d=b.clone().sub(a),g=new THREE.BoxGeometry(width,d.length(),width);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  const m=a.clone().add(b).multiplyScalar(.5);add(g,color,m.x,m.y,m.z);
 };
 // Dark recessed opening and a curved line of stone voussoirs.
 add(new THREE.BoxGeometry(.16,.018,.115),'#302921',0,0,.057);
 for(let i=0;i<7;i++){
  const a=Math.PI*i/6,g=new THREE.BoxGeometry(.038,.04,.035);
  g.rotateY(Math.PI/2-a);
  add(g,i%2?'#8b8070':'#a19581',Math.cos(a)*.092,0,.105+Math.sin(a)*.05);
 }
 for(const side of [-1,1]){
  beam(new THREE.Vector3(side*.078,.024,0),new THREE.Vector3(side*.078,.024,.124),.018,'#765335');
  beam(new THREE.Vector3(side*.078,.025,.083),new THREE.Vector3(side*.045,.025,.12),.01,'#9a7047');
 }
 beam(new THREE.Vector3(-.095,.025,.123),new THREE.Vector3(.095,.025,.123),.022,'#8d633c');
 const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return result;
}

/** Track sleepers and rails are sheared to the downhill grade at each portal. */
export function createMineTrackGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 const add=(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:string)=>{
  const g=new THREE.BoxGeometry(sx,sy,sz).toNonIndexed();g.deleteAttribute('uv');g.translate(x,y,z);
  const c=new THREE.Color(color),n=g.getAttribute('position').count,values=new Float32Array(n*3);
  for(let i=0;i<n;i++)values.set([c.r,c.g,c.b],i*3);
  g.setAttribute('color',new THREE.BufferAttribute(values,3));parts.push(g);
 };
 for(const side of [-1,1])add(side*.034,.09,.012,.009,.18,.009,'#766657');
 for(let i=0;i<5;i++)add(0,.018+i*.037,.005,.11,.012,.008,'#805b3b');
 const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return result;
}
