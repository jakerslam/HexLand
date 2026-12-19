import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sampleTerrainHeight,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {distanceToSegment} from '../../roadGeometry';
import {clayHeightAt,clayReliefForTile,clayTileSeed} from './clayComposition';

export type BrickworksSite={x:number;y:number;z:number;angle:number};
/** Place a small kiln on a stable part of the existing clay surface. */
export function brickworksSite(world:WorldGraph,tile:HexTile,structures:Record<string,Structure>,roads:Record<string,Road>,relief=1):BrickworksSite|undefined{
 const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2),seed=clayTileSeed(world,tile),scale=clayReliefForTile(tile,relief);
 const random=seededRandom(seed^0x48bb2),footprints=buildingFootprintsForTile(world,tile,structures);
 const paths=Object.values(roads).flatMap(road=>{
  const e=world.connections[road.connectionId];if(!e?.adjacentTileIds.includes(tile.id))return [];
  const a=world.nodes[e.fromNodeId],b=world.nodes[e.toNodeId];return a&&b?[[a,b] as const]:[];
 });
 const h=(x:number,y:number)=>world.geology?.enabled===false?Math.max(clayHeightAt(x,y,seed,scale),sampleTerrainHeight(world,cx+x,cy+y)):sampleTerrainHeight(world,cx+x,cy+y);
 let best:BrickworksSite|undefined,score=-Infinity;
 for(let i=0;i<60;i++){
  const x=(random()-.5)*.95,y=-.32-random()*.38,wx=cx+x,wy=cy+y;
  if(Math.sqrt(3)*Math.abs(x)+Math.abs(y)>Math.sqrt(3)*.84)continue;
  if(overlapsBuildingFootprint(footprints,wx,wy,.22)||paths.some(([a,b])=>distanceToSegment(wx,wy,a.x,a.y,b.x,b.y)<.25))continue;
  const z=h(x,y),slope=Math.max(Math.abs(h(x+.05,y)-h(x-.05,y)),Math.abs(h(x,y+.05)-h(x,y-.05)))/.1;
  const value=-slope-Math.abs(x)*.2+random()*.05;
  if(slope<.6&&value>score){score=value;best={x:wx,y:wy,z:z+.006,angle:(random()-.5)*.3};}
 }
 return best;
}

/** Brick courses, vaulted firing mouth, chimney and drying stacks. */
export function createBrickworksGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 const add=(g:THREE.BufferGeometry,color:string,x:number,y:number,z:number,angle=0)=>{
  if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}
  g.deleteAttribute('uv');g.rotateZ(angle);g.translate(x,y,z);
  const c=new THREE.Color(color),count=g.getAttribute('position').count,data=new Float32Array(count*3);
  for(let i=0;i<count;i++)data.set([c.r,c.g,c.b],i*3);
  g.setAttribute('color',new THREE.BufferAttribute(data,3));parts.push(g);
 };
 const colors=['#ad6040','#bd6d47','#ca8055','#a75d40'];
 // Ring courses leave a low arched opening facing the working yard.
 for(let row=0;row<8;row++){
  const radius=.09*(1-.75*(row/7)**2),n=12;
  for(let i=0;i<n;i++){
   const a=(i+(row%2)*.5)*Math.PI*2/n;
   const front=Math.sin(a)<-.86;
   if(front&&row<3||front&&row===3&&Math.abs(Math.cos(a))<.18)continue;
   add(new THREE.BoxGeometry(.049*(radius/.09),.022,.025),colors[(i+row*3)%colors.length]!,
    Math.cos(a)*radius,Math.sin(a)*radius,.014+row*.024,a+Math.PI/2);
  }
 }
 add(new THREE.BoxGeometry(.10,.012,.078),'#493229',0,-.044,.041);
 for(let i=0;i<5;i++){
  const a=i*Math.PI/4;
  add(new THREE.BoxGeometry(.025,.027,.026),colors[i%4]!,.054*Math.cos(a),-.080,.065+.032*Math.sin(a));
 }
 for(let row=0;row<5;row++)add(new THREE.BoxGeometry(.042,.042,.022),colors[(row+1)%4]!,0,.026,.186+row*.021);
 add(new THREE.BoxGeometry(.058,.058,.014),'#89543c',0,.026,.284);
 for(let row=0;row<3;row++)for(let i=0;i<3-row;i++)for(let j=0;j<2;j++){
  add(new THREE.BoxGeometry(.035,.018,.014),colors[(row+i+j)%4]!,.13+i*.036+row*.014,-.04+j*.02,.009+row*.014);
 }
 const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return result;
}
