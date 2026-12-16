import * as THREE from 'three';
import {sampleTerrainHeight,type WorldGraph} from '@hexlands/world';
import {PORT_DOCK,type portBerth} from './portDock';

// Deck edge measured on the scaled GLB near its landward end. The outer
// bounding box includes posts and is wider than the walking surface.
export const DOCK_LANDING={landwardInset:.06,top:.096} as const;

export function createWalkwayResources(){
 const post=new THREE.CylinderGeometry(1,1,1,7);
 const extensionBoard=new THREE.BoxGeometry(.18,.04,.025);
 const wood=new THREE.MeshStandardMaterial({color:new THREE.Color(.48,.25,.095),roughness:.92});
 const timber=new THREE.MeshStandardMaterial({color:new THREE.Color(.25,.115,.045),roughness:.95});
 const surfaces=new Set<THREE.BufferGeometry>();
 const release=(group:THREE.Group)=>{const geometry=group.userData.walkwaySurface as THREE.BufferGeometry|undefined;if(geometry&&surfaces.delete(geometry))geometry.dispose();};
 return {post,extensionBoard,wood,timber,surfaces,release,dispose:()=>{for(const geometry of surfaces)geometry.dispose();surfaces.clear();post.dispose();extensionBoard.dispose();wood.dispose();timber.dispose();}};
}
export type WalkwayResources=ReturnType<typeof createWalkwayResources>;

/** Fill the source asset's exposed rails and extend its deck three boards inland. */
export function createDockExtension(resources:WalkwayResources){
 const group=new THREE.Group();
 // The GLB's posts end at -.25, but its walking surface ends at -.18.
 // Two boards cover those exposed rails, followed by three extension boards.
 const boards=new THREE.InstancedMesh(resources.extensionBoard,resources.wood,5),dummy=new THREE.Object3D();
 for(let i=0;i<5;i++){
  dummy.position.set(0,-.178-(i+.5)*.04,DOCK_LANDING.top-.0125);
  dummy.updateMatrix();boards.setMatrixAt(i,dummy.matrix);
 }
 boards.castShadow=true;boards.receiveShadow=true;group.add(boards);
 return group;
}

/** Follow the shore vertically while keeping a straight, constant-width route. */
export function createPortWalkway(world:WorldGraph,node:{x:number;y:number},berth:ReturnType<typeof portBerth>,resources:WalkwayResources,groundAt:(x:number,y:number)=>number=(x,y)=>sampleTerrainHeight(world,x,y)){
 const group=new THREE.Group();group.position.set(node.x,node.y,0);
 const out=berth.outward,along=-PORT_DOCK.length/2+DOCK_LANDING.landwardInset;
 const end={x:berth.dock.x+out.x*along,y:berth.dock.y+out.y*along};
 const dx=end.x-node.x,dy=end.y-node.y,length=Math.hypot(dx,dy);
 if(length<.04)return group;
 const normal={x:-dy/length,y:dx/length};
 const startZ=groundAt(node.x,node.y)+.04;
 const endZ=PORT_DOCK.waterline+DOCK_LANDING.top-.0125;
 const heights=new Map<number,number>();
 const height=(t:number)=>{
  const cached=heights.get(t);if(cached!==undefined)return cached;
  let z=startZ+(endZ-startZ)*t;
  // Sample the full plank width, including the sand overlay. Local bumps
  // raise only the nearby planks, never the settlement end of the walkway.
  if(t<1)for(const offset of [-.09,-.045,0,.045,.09])z=Math.max(z,groundAt(node.x+dx*t+normal.x*offset,node.y+dy*t+normal.y*offset)+.0275);
  heights.set(t,z);return z;
 };
 const section=(t:number,sideOfPlank:number,zOffset:number):[number,number,number]=>{
  const wx=normal.x*.09;
  const wy=normal.y*.09;
  return [dx*t+wx*sideOfPlank,dy*t+wy*sideOfPlank,height(t)+zOffset];
 };
 const positions:number[]=[],count=Math.max(2,Math.ceil(length/.04));
 const face=(a:number[],b:number[],c:number[],d:number[])=>{for(const v of [a,b,c,a,c,d])positions.push(...v);};
 for(let i=0;i<count;i++){
  const t0=i/count,t1=i===count-1?1:(i+.94)/count;
  const a=section(t0,-1,.0125),b=section(t1,-1,.0125),c=section(t1,1,.0125),d=section(t0,1,.0125);
  const e=section(t0,-1,-.0125),f=section(t1,-1,-.0125),g=section(t1,1,-.0125),h=section(t0,1,-.0125);
  face(a,b,c,d);face(h,g,f,e);face(e,f,b,a);face(f,g,c,b);face(g,h,d,c);face(h,e,a,d);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
 resources.surfaces.add(geometry);group.userData.walkwaySurface=geometry;
 const planks=new THREE.Mesh(geometry,resources.wood),posts=new THREE.InstancedMesh(resources.post,resources.timber,4),dummy=new THREE.Object3D();
 planks.castShadow=true;planks.receiveShadow=true;posts.castShadow=true;
 let index=0;
 for(const t of [.18,.82])for(const sideOfPlank of [-1,1]){
  const p=section(t,sideOfPlank*.7,-.0125),top=p[2],bottom=Math.min(top-.07,PORT_DOCK.waterline-.12);
  dummy.position.set(p[0],p[1],(top+bottom)/2);dummy.rotation.set(Math.PI/2,0,0);
  dummy.scale.set(.016,top-bottom,.016);dummy.updateMatrix();posts.setMatrixAt(index++,dummy.matrix);
 }
 posts.instanceMatrix.needsUpdate=true;posts.computeBoundingSphere();group.add(planks,posts);
 return group;
}
