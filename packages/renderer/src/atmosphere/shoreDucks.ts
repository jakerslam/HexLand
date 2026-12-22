import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import {tileAtVegetationPoint} from '../terrain/forest/vegetationPlacement';
import {overlapsConcealedTile} from '../terrain/concealedDetails';
import {isNavigablePoint,type NavigableWater} from '../nautical/navigation';
import {riverCourseCurve} from '../riverPresentation';
import {PORT_DOCK} from '../nautical/portDock';

function duckGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>{
  const g=new THREE.SphereGeometry(1,10,7).toNonIndexed().scale(a,b,c).translate(x,y,z);
  g.deleteAttribute('uv');
  const count=g.getAttribute('position').count,tint=new THREE.Color(color),colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)tint.toArray(colors,i*3);
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(g);
 };
 oval(0,0,.028,.086,.041,.039,'#a48560');
 oval(-.067,0,.04,.031,.026,.019,'#765d43');
 for(const side of [-1,1]){
  oval(-.018,side*.029,.039,.059,.014,.025,'#80684b');
  oval(-.028,side*.039,.042,.032,.005,.014,'#b59b72');
 }
 oval(.045,0,.058,.024,.023,.031,'#c1a77b');
 oval(.062,0,.082,.032,.026,.028,'#557d60');
 oval(.09,0,.075,.024,.015,.008,'#d2a34c');
 for(const side of [-1,1])oval(.077,side*.022,.088,.006,.004,.006,'#29261e');
 const geometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return geometry;
}

export type ShoreDuck={x:number;y:number;heading:number;phase:number;size:number;range:number;riverTileId?:string};
/** Habitat is separate from navigation clearance. Open ocean is ineligible. */
export function lakeDuckHabitat(world:WorldGraph,x:number,y:number){
 // Maritime boards reuse the lake terrain ID for the ocean.
 return !world.oceanTiles&&tileAtVegetationPoint(world,x,y)?.terrainId==='lake';
}

/** Check the whole swimming segment, including the duck's footprint. */
export function eligibleLakePath(world:WorldGraph,water:NavigableWater,x:number,y:number,heading:number,range:number,hidden?:Record<string,HexTile>){
 for(let i=-4;i<=4;i++){
  const px=x+Math.cos(heading)*range*i/4,py=y+Math.sin(heading)*range*i/4;
  if(!lakeDuckHabitat(world,px,py)||!isNavigablePoint(water,{x:px,y:py},.10)||overlapsConcealedTile(px,py,hidden,.2))return false;
 }
 return true;
}

export function shoreDuckSites(world:WorldGraph,water:NavigableWater,hidden?:Record<string,HexTile>,courses:readonly (readonly string[])[]=[],riverHeight?:(x:number,y:number,tileId:string)=>number){
 const random=seededRandom(world.seed^0x4d28a137),sites:ShoreDuck[]=[];
 for(const tile of Object.values(world.tiles)){
  if(world.oceanTiles||tile.terrainId!=='lake')continue;
  const center=axialToWorld(tile.q,tile.r),heading=random()*Math.PI*2;
  for(let j=-1;j<=1;j++){
   const x=center.x+Math.cos(heading)*j*.22,y=center.y+Math.sin(heading)*j*.22;
   if(!eligibleLakePath(world,water,x,y,heading,.12,hidden))continue;
   sites.push({x,y,heading,range:.12,phase:random()*Math.PI*2,size:.75*(.83+random()*.23)});
   if(sites.length>=36)return sites;
  }
 }
 if(!riverHeight)return sites;
 for(const course of courses){
  if(course.length<2)continue;
  const curve=riverCourseCurve(world,course);
  const nearestTile=(x:number,y:number)=>course.reduce((best,id)=>{
   const a=world.tiles[best]!,b=world.tiles[id]!,pa=axialToWorld(a.q,a.r),pb=axialToWorld(b.q,b.r);
   return Math.hypot(pb.x-x,pb.y-y)<Math.hypot(pa.x-x,pa.y-y)?id:best;
  },course[0]!);
  for(const t of [.24,.58]){
   // Reject steep reaches where the rendered river forms rapids or cascades.
   const a=curve.getPoint(t-.045),b=curve.getPoint(t+.045);
   const slope=Math.abs(riverHeight(a.x,a.y,nearestTile(a.x,a.y))-riverHeight(b.x,b.y,nearestTile(b.x,b.y)))/Math.max(.001,a.distanceTo(b));
   if(slope>.065)continue;
   for(let j=-1;j<=1;j++){
    const at=t+j*.025,p=curve.getPoint(at),d=curve.getTangent(at);
    if(overlapsConcealedTile(p.x,p.y,hidden,.35))continue;
    sites.push({x:p.x,y:p.y,heading:Math.atan2(d.y,d.x),range:.015,phase:random()*Math.PI*2,size:.75*(.83+random()*.23),riverTileId:nearestTile(p.x,p.y)});
    if(sites.length>=48)return sites;
   }
  }
 }
 return sites;
}

export function createShoreDucks(world:WorldGraph,water:NavigableWater,hidden?:Record<string,HexTile>,
 courses:readonly (readonly string[])[]=[],riverHeight?:(x:number,y:number,tileId:string)=>number){
 const sites=shoreDuckSites(world,water,hidden,riverHeight?courses:[],riverHeight),geometry=duckGeometry();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
 const mesh=new THREE.InstancedMesh(geometry,material,sites.length),dummy=new THREE.Object3D();
 mesh.name='Shore ducks';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.receiveShadow=true;
 let last=-Infinity;
 const update=(time:number,motion:boolean,wave:(x:number,y:number)=>number,quality=1)=>{
  const t=motion?time:0;
  if(t>=last&&t-last<1/15&&quality===mesh.userData.quality)return;
  last=t;mesh.userData.quality=quality;mesh.count=Math.ceil(sites.length*Math.max(0,Math.min(1,quality)));
  for(let i=0;i<mesh.count;i++){
   const s=sites[i]!,phase=t*.22+s.phase,dx=Math.cos(s.heading)*Math.sin(phase)*s.range,dy=Math.sin(s.heading)*Math.sin(phase)*s.range;
   const x=s.x+dx,y=s.y+dy;
   const heading=s.heading+Math.PI*THREE.MathUtils.smoothstep(Math.cos(phase),-.12,.12);
   dummy.position.set(x,y,s.riverTileId&&riverHeight?riverHeight(x,y,s.riverTileId)+.051:PORT_DOCK.waterline+wave(x,y)+.004);
   dummy.rotation.set(motion?Math.sin(t*2+s.phase)*.035:0,0,heading,'ZYX');dummy.scale.setScalar(s.size);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 };
 return {mesh,update,dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
