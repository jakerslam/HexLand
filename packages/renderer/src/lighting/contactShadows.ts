import * as THREE from 'three';

/** Soft, world-space contact shading. Vertex alpha fades the edge without a texture. */
export function createContactShadowResources(color:THREE.ColorRepresentation='#30291e',opacity=.38){
 const positions:number[]=[0,0,0],colors:number[]=[1,1,1,1],indices:number[]=[];
 const segments=24,rings=[{radius:.32,alpha:.94},{radius:.58,alpha:.67},{radius:.8,alpha:.28},{radius:1,alpha:0}];
 for(const ring of rings)for(let i=0;i<segments;i++){
  const angle=i/segments*Math.PI*2;
  positions.push(Math.cos(angle)*ring.radius,Math.sin(angle)*ring.radius,0);
  colors.push(1,1,1,ring.alpha);
 }
 for(let i=0;i<segments;i++)indices.push(0,1+i,1+(i+1)%segments);
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){
  const a=1+r*segments+i,b=1+r*segments+(i+1)%segments,c=b+segments,d=a+segments;
  indices.push(a,d,c,a,c,b);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const material=new THREE.MeshBasicMaterial({color,vertexColors:true,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 return {geometry,material};
}

export function buildingContactShadow(resources:ReturnType<typeof createContactShadowResources>,bounds:THREE.Box3){
 const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const shadow=new THREE.Mesh(resources.geometry,resources.material);
 shadow.name='BuildingContactShadow';shadow.userData.sharedContactShadow=true;shadow.raycast=()=>{};
 shadow.position.set(center.x,center.y,.012);
 shadow.scale.set(Math.max(.08,size.x*.68),Math.max(.08,size.y*.68),1);
 shadow.renderOrder=1;
 return shadow;
}
