import * as THREE from 'three';
import {cloudTexture} from '../atmosphere/driftingClouds';
import {axialToWorld,generateElevation,sampleTerrainHeight,type WorldGraph,type HexTile} from '@hexlands/world';

/** Presentation-only terrain keeps its shape under the drifting fog. The
 * simulation retains its concealed map until a route discovers each tile. */
export function fogPresentationWorld(world:WorldGraph,fog:Record<string,HexTile>|undefined){
 if(!fog||!Object.keys(fog).length)return world;
 const visible=structuredClone(world);
 for(const [id,tile] of Object.entries(fog)){
  visible.tiles[id]={id,q:tile.q,r:tile.r,terrainId:tile.terrainId,deposits:[]};
 }
 visible.elevation=generateElevation(visible,world.elevation?.config);
 return visible;
}

/** Soft, overlapping smoke-texture puffs with no hex-shaped boundary. */
export function createFogIslandsCover(world:WorldGraph,tiles:Record<string,HexTile>,texture:THREE.Texture){
 const geometry=new THREE.PlaneGeometry(1,1);
 const textures=[texture,cloudTexture(47),cloudTexture(89)];
 const materials=textures.map(map=>new THREE.MeshBasicMaterial({map,color:'#f0f3ee',transparent:true,opacity:.93,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,forceSinglePass:true}));
 const group=new THREE.Group();group.name='Drifting exploration fog';
 type Puff={x:number;y:number;z:number;phase:number;rotation:number;sx:number;sy:number};
 const layers=new Map<number,Puff[]>();
 const add=(order:number,puff:Puff)=>{const layer=layers.get(order)??[];layer.push(puff);layers.set(order,layer);};
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r),seed=tile.q*17+tile.r*31;
  for(let i=0;i<5;i++){
   const angle=seed+i*Math.PI*2/5,x=center.x+Math.cos(angle)*.25,y=center.y+Math.sin(angle)*.25;
   add(5+i,{x,y,z:sampleTerrainHeight(world,x,y)+.24+i*.025,phase:angle,rotation:angle*.15,sx:1.75,sy:1.52});
  }
  for(let i=0;i<6;i++){
   const angle=(i+.5)*Math.PI/3,x=center.x+Math.cos(angle)*.66,y=center.y+Math.sin(angle)*.66;
   add(9,{x,y,z:sampleTerrainHeight(world,x,y)+.27,phase:angle+seed,rotation:angle+Math.PI/2,sx:1.05,sy:.72});
  }
 }
 // Bridge shared edges so adjacent fog patches merge across the hex seam.
 const fogIds=new Set(Object.keys(tiles));
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r);
  for(const [dq,dr] of [[1,0],[0,1],[1,-1]] as const){
   const neighborId=`${tile.q+dq},${tile.r+dr}`;
   if(!fogIds.has(neighborId))continue;
   const neighbor=axialToWorld(tile.q+dq,tile.r+dr),mx=(center.x+neighbor.x)/2,my=(center.y+neighbor.y)/2;
   const angle=Math.atan2(neighbor.y-center.y,neighbor.x-center.x),tx=-Math.sin(angle),ty=Math.cos(angle);
   for(const offset of [-.42,0,.42]){
    const x=mx+tx*offset,y=my+ty*offset;
    add(10,{x,y,z:sampleTerrainHeight(world,x,y)+.32,phase:angle+offset,rotation:angle+Math.PI/2,sx:1.02,sy:.82});
   }
  }
 }
 const batches=[...layers].sort(([a],[b])=>a-b).map(([order,puffs])=>{
  const mesh=new THREE.InstancedMesh(geometry,materials[order%materials.length]!,puffs.length);
  mesh.renderOrder=order;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.raycast=()=>{};group.add(mesh);return {mesh,puffs};
 });
 const dummy=new THREE.Object3D();
 const update=(time:number,wind=0)=>{
  const dx=Math.cos(wind),dy=Math.sin(wind);
  for(const {mesh,puffs} of batches){
   for(const [index,puff] of puffs.entries()){
    const drift=Math.sin(time*.19+puff.phase)*.13;
    dummy.position.set(puff.x+dx*drift,puff.y+dy*drift,puff.z+Math.sin(time*.24+puff.phase)*.025);
    dummy.rotation.set(0,0,puff.rotation);dummy.scale.set(puff.sx,puff.sy,1);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
 update(0);
 return {group,update,setOpacity:(opacity:number)=>{for(const material of materials)material.opacity=.93*opacity;},dispose(){for(const {mesh} of batches)mesh.dispose();geometry.dispose();for(const material of materials)material.dispose();for(const map of textures)map.dispose();}};
}

/** Animate only the newly exposed resource art, including merged terrain relief
 * and instanced vegetation. Restore cached geometry on interruption. */
export function createResourceRise(groups:THREE.Object3D[],tiles:Record<string,HexTile>){
 const ids=new Set(Object.keys(tiles)),matrix=new THREE.Matrix4(),point=new THREE.Vector3();
 const updates:((height:number)=>void)[]=[];
 function isRevealed(x:number,y:number){
  const q=x/1.5,r=y/Math.sqrt(3)-q/2,s=-q-r;
  let rq=Math.round(q),rr=Math.round(r),rs=Math.round(s);
  const dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);
  if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;
  return ids.has(`${rq},${rr}`);
 }
 for(const group of groups){
  group.updateMatrixWorld(true);
  group.traverse(object=>{
   if(!(object instanceof THREE.Mesh))return;
   if(object instanceof THREE.InstancedMesh){
    const instances:{index:number;z:number}[]=[];
    for(let i=0;i<object.count;i++){
     object.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld);
     if(isRevealed(point.x,point.y))instances.push({index:i,z:matrix.elements[14]!});
    }
    if(instances.length)updates.push(height=>{
     for(const item of instances){object.getMatrixAt(item.index,matrix);matrix.elements[14]=item.z-height;object.setMatrixAt(item.index,matrix);}
     object.instanceMatrix.needsUpdate=true;object.frustumCulled=false;
    });
   }else{
    const position=object.geometry.getAttribute('position');if(!position)return;
    const inverse=object.matrixWorld.clone().invert(),localOrigin=new THREE.Vector3().applyMatrix4(inverse),localDown=new THREE.Vector3(0,0,1).applyMatrix4(inverse).sub(localOrigin);
    const vertices:{index:number;x:number;y:number;z:number}[]=[];
    for(let i=0;i<position.count;i++){
     point.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld);
     if(isRevealed(point.x,point.y))vertices.push({index:i,x:position.getX(i),y:position.getY(i),z:position.getZ(i)});
    }
    if(vertices.length)updates.push(height=>{
     for(const v of vertices)position.setXYZ(v.index,v.x-localDown.x*height,v.y-localDown.y*height,v.z-localDown.z*height);
     position.needsUpdate=true;object.frustumCulled=false;
    });
   }
  });
 }
 return {update(progress:number){
  const t=Math.max(0,Math.min(1,progress)),height=.72*(1-t)**3;
  for(const update of updates)update(height);
 },restore(){for(const update of updates)update(0);}};
}
