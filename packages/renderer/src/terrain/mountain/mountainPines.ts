import * as THREE from 'three';
import {axialToWorld,sampleTerrainHeight,sampleTerrainSlope,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {distanceToSegment} from '../../roadGeometry';
import {createWoodlandTree} from '../forest/woodlandModels';
import {mountainSurfaceHeight} from './mountainModels';
import type {MountainComposition} from './mountainComposition';

export type MountainPine={x:number;y:number;z:number;scale:number;rotation:number;tint:number};

/** Sparse, seeded clusters on the low foothills, clear of roads and buildings. */
export function mountainPineSites(world:WorldGraph,tile:HexTile,composition:MountainComposition,
 roads:Record<string,Road>,structures:Record<string,Structure>,mine?:{x:number;y:number}):MountainPine[]{
 const center=axialToWorld(tile.q,tile.r),random=seededRandom(composition.seed^0x51c783a),buildings=buildingFootprintsForTile(world,tile,structures);
 const continuous=!!(world.geology?.enabled&&world.geology.mode==='continuous');
 const height=(x:number,y:number)=>sampleTerrainHeight(world,x,y)+(continuous?0:mountainSurfaceHeight(x-center.x,y-center.y,composition.peaks,composition.seed));
 const candidates:{x:number;y:number;z:number;slope:number;order:number}[]=[];
 for(let i=0;i<220;i++){
  const dx=(random()*2-1)*.91,dy=(random()*2-1)*.79;
  if(Math.sqrt(3)*Math.abs(dx)+Math.abs(dy)>Math.sqrt(3)*.92)continue;
  const x=center.x+dx,y=center.y+dy,z=height(x,y),e=.025;
  const slope=continuous?sampleTerrainSlope(world,x,y,e).gradient:Math.hypot(height(x+e,y)-height(x-e,y),height(x,y+e)-height(x,y-e))/(2*e);
  candidates.push({x,y,z,slope,order:random()});
 }
 if(!candidates.length)return[];
 const sorted=candidates.map(c=>c.z).sort((a,b)=>a-b),low=sorted[0]!,ceiling=low+(sorted[Math.floor(sorted.length*.9)]!-low)*.34;
 const eligible=candidates.filter(c=>c.z<=ceiling&&c.slope<1.25&&!overlapsBuildingFootprint(buildings,c.x,c.y,.12)
  &&(!mine||Math.hypot(c.x-mine.x,c.y-mine.y)>.34)
  &&!Object.values(roads).some(road=>{const edge=world.connections[road.connectionId];if(!edge)return false;const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];return !!a&&!!b&&distanceToSegment(c.x,c.y,a.x,a.y,b.x,b.y)<.18;}));
 eligible.sort((a,b)=>a.order-b.order);
 const sites:MountainPine[]=[];
 for(const c of eligible){
  if(sites.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<.10))continue;
  sites.push({x:c.x,y:c.y,z:c.z,scale:.29+random()*.22,rotation:random()*Math.PI*2,tint:.85+random()*.22});
  if(sites.length>=18+Math.floor(composition.seed%5))break;
 }
 return sites;
}

export function createMountainPines(sites:readonly MountainPine[]){
 if(!sites.length)return null;
 // The same young pine geometry used by forests, at a smaller foothill scale.
 const geometry=createWoodlandTree('pine','young','distance');
 const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const mesh=new THREE.InstancedMesh(geometry,material,sites.length),dummy=new THREE.Object3D();
 sites.forEach((site,i)=>{
  dummy.position.set(site.x,site.y,site.z+.008);dummy.rotation.z=site.rotation;dummy.scale.setScalar(site.scale);dummy.updateMatrix();
  mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color().setScalar(site.tint));
 });
 mesh.name='Foothill pines';mesh.castShadow=true;mesh.receiveShadow=true;mesh.raycast=()=>{};
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 return{mesh,geometry,material};
}
