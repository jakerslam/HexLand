import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {coastlineForWorld} from '../terrain/transitions/coastline';
import {overlapsConcealedTile} from '../terrain/concealedDetails';
import type {HexTile} from '@hexlands/world';

type CoastalSite={x:number;y:number;z:number;scale:number;angle:number;rocky:boolean};
/** Sample the same contour as the beach and water, using visible terrain only. */
export function coastalDetailSites(world:WorldGraph):CoastalSite[]{
 const result:CoastalSite[]=[];
 for(const section of coastlineForWorld(world).sections){
  const a=section[0],b=section.at(-1);if(!a||!b)continue;
  const length=Math.hypot(b.x-a.x,b.y-a.y);
  // Curved corner samples overlap the adjoining edge sections.
  if(length<.35)continue;
  const tile=world.tiles[a.tileIds[0]];if(!tile)continue;
  const rocky=tile.terrainId==='mountain'||tile.terrainId==='clay';
  const random=seededRandom((world.seed^Math.imul(Math.round(a.x*100),73856093)^Math.imul(Math.round(a.y*100),19349663))>>>0);
  const exposure=.65+.35*Math.sin(a.x*1.7+a.y*2.3+world.seed%19);
  if(random()>(rocky?.64:.25)*exposure)continue;
  const t=.18+random()*.64,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,n=a.normal;
  const count=rocky?2+Math.floor(random()*4):2+Math.floor(random()*2);
  for(let i=0;i<count;i++){
   const outward=(.08+random()*(rocky?.62:.28))*.5,side=(random()-.5)*.32;
   result.push({x:x+n.x*outward-n.y*side,y:y+n.y*outward+n.x*side,
    z:-.18-(.03+random()*.17)*.75,scale:((rocky?.65:.32)+random()*(rocky?1.15:.38))*.75,angle:random()*Math.PI*2,rocky});
  }
 }
 return result;
}

export function createCoastalDetails(world:WorldGraph,concealed?:Record<string,HexTile>){
 const sites=coastalDetailSites(world).filter(site=>!overlapsConcealedTile(site.x,site.y,concealed,.2*site.scale)),group=new THREE.Group();
 group.name='Shoreline stones and driftwood';
 const stoneGeometry=new THREE.IcosahedronGeometry(1,1);
 stoneGeometry.scale(.095,.073,.13);
 const stoneMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.84,flatShading:true});
 const stones=new THREE.InstancedMesh(stoneGeometry,stoneMaterial,sites.length),dummy=new THREE.Object3D(),color=new THREE.Color();
 stones.raycast=()=>{};stones.receiveShadow=true;
 sites.forEach((site,i)=>{
  dummy.position.set(site.x,site.y,site.z);dummy.rotation.set(0,0,site.angle);dummy.scale.setScalar(site.scale);dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix);
  color.set(site.rocky?(i%2?'#7c8278':'#96927d'):'#b8a77f');stones.setColorAt(i,color);
 });
 group.add(stones);
 const floats=sites.filter((_,i)=>i%29===0).map((s,i)=>({x:s.x+Math.cos(s.angle)*.3,y:s.y+Math.sin(s.angle)*.3,angle:s.angle,phase:i*1.7}));
 const driftGeometry=new THREE.CylinderGeometry(.014,.022,.19,7).rotateZ(Math.PI/2);
 const driftMaterial=new THREE.MeshStandardMaterial({color:'#79634a',roughness:.95});
 const drift=new THREE.InstancedMesh(driftGeometry,driftMaterial,floats.length);drift.raycast=()=>{};drift.frustumCulled=false;group.add(drift);
 let last=-Infinity;
 const update=(time:number,height:(x:number,y:number,t:number)=>number)=>{
  if(time>=last&&time-last<1/20)return;last=time;
  floats.forEach((f,i)=>{
   dummy.position.set(f.x,f.y,-.18+height(f.x,f.y,time)+.012);
   dummy.rotation.set(0,Math.sin(time*.6+f.phase)*.05,f.angle+Math.sin(time*.3+f.phase)*.035);
   dummy.scale.setScalar(1);dummy.updateMatrix();drift.setMatrixAt(i,dummy.matrix);
  });drift.instanceMatrix.needsUpdate=true;
 };
 return {group,update,dispose(){group.removeFromParent();stones.dispose();drift.dispose();stoneGeometry.dispose();driftGeometry.dispose();stoneMaterial.dispose();driftMaterial.dispose();}};
}
