import * as THREE from 'three';
import {sampleTerrainHeight,sampleTerrainNormal,sampleTerrainSlope,getDownhillDirection,type WorldGraph} from '@hexlands/world';

/** Tessellated coastal outline, sampled from the same world field as placement. */
export function terrainTileGeometry(world:WorldGraph,tileId:string,shape:THREE.Shape){
 const tile=world.tiles[tileId]!,cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 const boundary=shape.getPoints().slice();
 if(boundary.length>1&&boundary[0]!.distanceTo(boundary[boundary.length-1]!)<1e-6)boundary.pop();
 const positions:number[]=[],normals:number[]=[],uvs:number[]=[],indices:number[]=[],rings=8,n=boundary.length;
 const add=(x:number,y:number)=>{
  const wx=x+cx,wy=y+cy,z=sampleTerrainHeight(world,wx,wy),normal=sampleTerrainNormal(world,wx,wy);
  positions.push(x,y,z);normals.push(normal.x,normal.y,normal.z);uvs.push(x,y);
 };
 add(0,0);
 for(let r=1;r<=rings;r++)for(const p of boundary)add(p.x*r/rings,p.y*r/rings);
 for(let i=0;i<n;i++)indices.push(0,1+i,1+(i+1)%n);
 for(let r=0;r<rings-1;r++)for(let i=0;i<n;i++){const a=1+r*n+i,b=1+r*n+(i+1)%n;indices.push(a,a+n,b+n,a,b+n,b);}
 const geometry=new THREE.BufferGeometry();geometry.setIndex(indices);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));return geometry;
}

/** Raise authored micro-relief onto the geographic surface, retaining its local detail. */
export function conformTerrainRelief(world:WorldGraph,group:THREE.Group,owned:THREE.BufferGeometry[]){
 group.updateMatrixWorld(true);
 const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
 group.traverse(object=>{
  if(!(object instanceof THREE.Mesh)||object instanceof THREE.InstancedMesh)return;
  const source=object.geometry;if(!source.getAttribute('position'))return;
  const geometry=source.clone(),positions=geometry.getAttribute('position');
  inverse.copy(object.matrixWorld).invert();
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
   point.z+=sampleTerrainHeight(world,point.x,point.y);
   point.applyMatrix4(inverse);positions.setXYZ(i,point.x,point.y,point.z);
  }
  positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  object.geometry=geometry;owned.push(geometry);
 });
}

export type TerrainDiagnostic='elevation'|'slope'|'triangles'|'water-depth'|'contours'|'normals'|'vertices';
export function createTerrainDiagnostic(world:WorldGraph,mode:TerrainDiagnostic,contourInterval=.1){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
 materials.push(material);
 const low=new THREE.Color('#3179ba'),mid=new THREE.Color('#7dbe6a'),high=new THREE.Color('#d27942');
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId==='lake'&&mode!=='water-depth')continue;
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2),shape=new THREE.Shape();
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}shape.closePath();
  const geometry=terrainTileGeometry(world,tile.id,shape),pos=geometry.getAttribute('position'),colors:number[]=[];
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)+cx,y=pos.getY(i)+cy,z=pos.getZ(i);
   const value=mode==='slope'?Math.min(1,sampleTerrainSlope(world,x,y).gradient):mode==='water-depth'?Math.min(1,Math.max(0,-z/.42)):Math.min(1,Math.max(0,z/.56));
   const color=value<.5?low.clone().lerp(mid,value*2):mid.clone().lerp(high,(value-.5)*2);
   colors.push(color.r,color.g,color.b);pos.setZ(i,z+.022);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometries.push(geometry);
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(cx,cy,0);mesh.renderOrder=6;mesh.raycast=()=>{};if(!['contours','normals','vertices'].includes(mode))group.add(mesh);
  if(mode==='contours'){
   const interval=Number.isFinite(contourInterval)?Math.max(.025,contourInterval):.1,points:THREE.Vector3[]=[],index=geometry.getIndex()!;
   for(let i=0;i<index.count;i+=3){
    const vertices=[0,1,2].map(k=>new THREE.Vector3(pos.getX(index.getX(i+k)),pos.getY(index.getX(i+k)),pos.getZ(index.getX(i+k))-.022));
    const min=Math.min(...vertices.map(v=>v.z)),max=Math.max(...vertices.map(v=>v.z));
    for(let level=Math.ceil(min/interval)*interval;level<max;level+=interval){
     const hits:THREE.Vector3[]=[];
     for(let k=0;k<3;k++){const a=vertices[k]!,b=vertices[(k+1)%3]!;if((a.z<=level&&b.z>level)||(b.z<=level&&a.z>level)){const p=a.clone().lerp(b,(level-a.z)/(b.z-a.z));p.z+=.035;hits.push(p);}}
     if(hits.length===2)points.push(...hits);
    }
   }
   const lineGeometry=new THREE.BufferGeometry().setFromPoints(points),ink=new THREE.LineBasicMaterial({color:'#f5df9d',depthTest:false});
   geometries.push(lineGeometry);materials.push(ink);const line=new THREE.LineSegments(lineGeometry,ink);line.position.set(cx,cy,0);line.renderOrder=8;group.add(line);
  }
  if(mode==='normals'||mode==='vertices'){
   const points:THREE.Vector3[]=[];
   if(mode==='normals'){
    const d=sampleTerrainNormal(world,cx,cy),z=sampleTerrainHeight(world,cx,cy);
    points.push(new THREE.Vector3(cx,cy,z+.04),new THREE.Vector3(cx+d.x*.5,cy+d.y*.5,z+d.z*.5+.04));
   }else{
    for(const node of Object.values(world.nodes))if(node.type==='vertex'&&node.adjacentTileIds[0]===tile.id){
     const z=sampleTerrainHeight(world,node.x,node.y)+.04;
     points.push(new THREE.Vector3(node.x-.06,node.y,z),new THREE.Vector3(node.x+.06,node.y,z),new THREE.Vector3(node.x,node.y-.06,z),new THREE.Vector3(node.x,node.y+.06,z));
    }
   }
   const lines=new THREE.BufferGeometry().setFromPoints(points),ink=new THREE.LineBasicMaterial({color:'#fff4b3',depthTest:false});
   geometries.push(lines);materials.push(ink);const line=new THREE.LineSegments(lines,ink);line.renderOrder=8;group.add(line);
  }
  if(mode==='slope'){
   const d=getDownhillDirection(world,cx,cy),length=Math.hypot(d.x,d.y);
   if(length>0){
    const tip={x:cx+d.x*.34,y:cy+d.y*.34},base={x:cx-d.x*.26,y:cy-d.y*.26};
    const at=(x:number,y:number)=>new THREE.Vector3(x,y,sampleTerrainHeight(world,x,y)+.055);
    const arrow=new THREE.BufferGeometry().setFromPoints([at(base.x,base.y),at(tip.x,tip.y),at(tip.x,tip.y),at(tip.x-d.x*.15-d.y*.1,tip.y-d.y*.15+d.x*.1),at(tip.x,tip.y),at(tip.x-d.x*.15+d.y*.1,tip.y-d.y*.15-d.x*.1)]);
    const ink=new THREE.LineBasicMaterial({color:'#fff4b3',depthTest:false});geometries.push(arrow);materials.push(ink);
    const lines=new THREE.LineSegments(arrow,ink);lines.renderOrder=8;group.add(lines);
   }
  }
  if(mode==='triangles'){
   const lines=new THREE.WireframeGeometry(geometry),lineMat=new THREE.LineBasicMaterial({color:'#fff4b3',transparent:true,opacity:.55,depthTest:false});
   geometries.push(lines);materials.push(lineMat);const line=new THREE.LineSegments(lines,lineMat);line.position.copy(mesh.position);line.renderOrder=7;group.add(line);
  }
 }
 return {group,geometries,materials};
}
