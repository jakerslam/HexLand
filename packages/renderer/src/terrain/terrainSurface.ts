import * as THREE from 'three';
import {sampleTerrainHeight,sampleBaseTerrainHeight,sampleLayeredRelief,sampleGeologicalRelief,sampleTerrainNormal,sampleTerrainSlope,getDownhillDirection,sampleTerrainInfluences,sampleVegetationSuitability,sampleGeologicalExposure,dominantVisualTerrain,logicalTerrainAt,TERRAIN_TRANSITION_PRESETS,type TerrainId,type TerrainTransitionSettings,type WorldGraph} from '@hexlands/world';

/** Tessellated coastal outline, sampled from the same world field as placement. */
export function terrainTileGeometry(world:WorldGraph,tileId:string,shape:THREE.Shape){
 const tile=world.tiles[tileId]!,cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 let boundary=shape.getPoints().slice();
 if(boundary.length>1&&boundary[0]!.distanceTo(boundary[boundary.length-1]!)<1e-6)boundary.pop();
 boundary=boundary.flatMap((p,i)=>{const next=boundary[(i+1)%boundary.length]!,steps=Math.max(1,Math.ceil(p.distanceTo(next)/.15));return Array.from({length:steps},(_,j)=>p.clone().lerp(next,j/steps));});
 const positions:number[]=[],normals:number[]=[],uvs:number[]=[],indices:number[]=[],rings=world.geology?.enabled&&world.geology.mode==='continuous'&&(tile.terrainId==='mountain'||tile.terrainId==='clay')?18:8,n=boundary.length;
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
export function conformTerrainRelief(world:WorldGraph,group:THREE.Group,owned:THREE.BufferGeometry[],pigmentAt?:(x:number,y:number)=>{r:number;g:number;b:number},reliefType?:TerrainId,blendWidth=.3){
 group.updateMatrixWorld(true);
 const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
 const margins=new Map<string,{x:number;y:number;nx:number;ny:number}[]>();
 if(pigmentAt&&reliefType)for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!==reliefType)continue;
  const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),sides=[];
  for(let i=0;i<6;i++){
   const angle=(i+.5)*Math.PI/3,nx=Math.cos(angle),ny=Math.sin(angle);
   if(logicalTerrainAt(world,x+nx*1.75,y+ny*1.75)?.terrainId!==reliefType)sides.push({x,y,nx,ny});
  }
  margins.set(tile.id,sides);
 }
 group.traverse(object=>{
  if(!(object instanceof THREE.Mesh)||object instanceof THREE.InstancedMesh)return;
  const source=object.geometry;if(!source.getAttribute('position'))return;
  const geometry=source.clone(),positions=geometry.getAttribute('position');
  inverse.copy(object.matrixWorld).invert();
  const colors=geometry.getAttribute('color');
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
   // Bury the outer skirt where this relief meets a different region. The
   // shared ground stays visible and the exposed rock ends in a soft apron.
   if(margins.size){
    const tile=logicalTerrainAt(world,point.x,point.y),sides=tile&&margins.get(tile.id);
    if(sides?.length){
     let distance=Infinity;
     for(const side of sides)distance=Math.min(distance,Math.sqrt(3)/2-(point.x-side.x)*side.nx-(point.y-side.y)*side.ny);
     const width=Math.max(.04,blendWidth*(.9+.1*Math.sin(point.x*4+point.y*3)));
     const fade=THREE.MathUtils.smoothstep(distance,0,width);
     point.z=point.z*fade-.035*(1-fade);
    }
   }
   if(colors&&pigmentAt&&point.z<.3){
    const pigment=pigmentAt(point.x,point.y),t=THREE.MathUtils.smoothstep(point.z,.035,.3);
    colors.setXYZ(i,THREE.MathUtils.lerp(pigment.r,colors.getX(i),t),THREE.MathUtils.lerp(pigment.g,colors.getY(i),t),THREE.MathUtils.lerp(pigment.b,colors.getZ(i),t));
   }
   const saddle=sampleGeologicalRelief(world,point.x,point.y);
   const ground=sampleBaseTerrainHeight(world,point.x,point.y)+sampleLayeredRelief(world,point.x,point.y);
   // Union the detailed surface with the saddle. The original peak geometry
   // stays untouched wherever it rises above the connecting ground.
   const fill=Math.max(0,saddle+.012-point.z);
   if(colors&&saddle>0&&fill>0){
    // Carry fine sediment and exposed stone variation across the new infill.
    const amount=THREE.MathUtils.smoothstep(fill,0,.07);
    const strata=Math.sin(saddle*37+point.x*2.3-point.y*1.7);
    const grain=Math.sin(point.x*29+point.y*19)*Math.sin(point.y*23-point.x*11);
    const tone=1+amount*(strata*(reliefType==='clay'?.14:.09)+grain*.11);
    colors.setXYZ(i,colors.getX(i)*tone,colors.getY(i)*tone,colors.getZ(i)*tone);
   }
   point.z=saddle>0?Math.max(point.z,saddle+.012)+ground:point.z+ground;
   point.applyMatrix4(inverse);positions.setXYZ(i,point.x,point.y,point.z);
  }
  positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  object.geometry=geometry;owned.push(geometry);
 });
}

export type TerrainDiagnostic='elevation'|'slope'|'triangles'|'water-depth'|'contours'|'normals'|'vertices'|'influence'|'vegetation'|'geology';
export function createTerrainDiagnostic(world:WorldGraph,mode:TerrainDiagnostic,contourInterval=.1,transitions:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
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
   const value=mode==='slope'?Math.min(1,sampleTerrainSlope(world,x,y).gradient):mode==='water-depth'?Math.min(1,Math.max(0,-z/.42)):mode==='vegetation'?sampleVegetationSuitability(world,x,y,transitions):mode==='geology'?sampleGeologicalExposure(world,x,y,transitions):Math.min(1,Math.max(0,z/.56));
   const visual=mode==='influence'?dominantVisualTerrain(sampleTerrainInfluences(world,x,y,transitions)):null;
   const color=visual?new THREE.Color(({forest:'#39754b',farmland:'#d8af48',pasture:'#91b957',clay:'#b86639',mountain:'#818c9c',desert:'#dbbf86',lake:'#428fb7'})[visual]):value<.5?low.clone().lerp(mid,value*2):mid.clone().lerp(high,(value-.5)*2);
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
