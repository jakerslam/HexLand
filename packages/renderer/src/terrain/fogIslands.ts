import * as THREE from 'three';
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
 const material=new THREE.MeshBasicMaterial({map:texture,color:'#f0f3ee',transparent:true,opacity:.93,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const group=new THREE.Group();group.name='Drifting exploration fog';
 const puffs:{mesh:THREE.Mesh;baseX:number;baseY:number;baseZ:number;phase:number;scale:number}[]=[];
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r),seed=tile.q*17+tile.r*31;
  for(let i=0;i<5;i++){
   const angle=seed+i*Math.PI*2/5,x=center.x+Math.cos(angle)*.25,y=center.y+Math.sin(angle)*.25;
   const z=sampleTerrainHeight(world,x,y)+.24+i*.025,mesh=new THREE.Mesh(geometry,material);
   mesh.position.set(x,y,z);mesh.rotation.z=angle*.15;mesh.scale.set(1.75,1.52,1);mesh.renderOrder=5+i;
   group.add(mesh);puffs.push({mesh,baseX:x,baseY:y,baseZ:z,phase:angle,scale:1.95});
  }
  // Extend the cover toward each side of the hex, with soft cloud edges.
  for(let i=0;i<6;i++){
   const angle=(i+.5)*Math.PI/3,x=center.x+Math.cos(angle)*.66,y=center.y+Math.sin(angle)*.66;
   const z=sampleTerrainHeight(world,x,y)+.27,mesh=new THREE.Mesh(geometry,material);
   mesh.position.set(x,y,z);mesh.rotation.z=angle+Math.PI/2;
   mesh.scale.set(1.05,.72,1);mesh.renderOrder=9;
   group.add(mesh);puffs.push({mesh,baseX:x,baseY:y,baseZ:z,phase:angle+seed,scale:1.05});
  }
 }
 // Bridge shared edges so adjacent fog patches merge across the hex seam.
 const fogIds=new Set(Object.keys(tiles));
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r);
  for(const [dq,dr] of [[1,0],[0,1],[1,-1]] as const){
   const neighborId=`${tile.q+dq},${tile.r+dr}`;
   if(!fogIds.has(neighborId))continue;
   const neighbor=axialToWorld(tile.q+dq,tile.r+dr);
   const mx=(center.x+neighbor.x)/2,my=(center.y+neighbor.y)/2;
   const angle=Math.atan2(neighbor.y-center.y,neighbor.x-center.x);
   const tx=-Math.sin(angle),ty=Math.cos(angle);
   for(const offset of [-.42,0,.42]){
    const x=mx+tx*offset,y=my+ty*offset,z=sampleTerrainHeight(world,x,y)+.32;
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.rotation.z=angle+Math.PI/2;
    mesh.scale.set(1.02,.82,1);mesh.renderOrder=10;
    group.add(mesh);puffs.push({mesh,baseX:x,baseY:y,baseZ:z,phase:angle+offset,scale:1.02});
   }
  }
 }
 const update=(time:number,wind=0)=>{for(const puff of puffs){
  const drift=Math.sin(time*.19+puff.phase)*.13;
  puff.mesh.position.set(puff.baseX+Math.cos(wind)*drift,puff.baseY+Math.sin(wind)*drift,puff.baseZ+Math.sin(time*.24+puff.phase)*.025);
 }};
 return {group,update,setOpacity:(opacity:number)=>{material.opacity=.93*opacity;},dispose(){geometry.dispose();material.dispose();texture.dispose();}};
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
