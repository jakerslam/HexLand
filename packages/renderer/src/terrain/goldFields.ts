import * as THREE from 'three';
import {axialToWorld,sampleTerrainHeight,seededRandom,type WorldGraph} from '@hexlands/world';

/** Stylized rocky waterfall and gold-bearing outcrops on a special land hex. */
export function createGoldFields(world:WorldGraph){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const geo=<T extends THREE.BufferGeometry>(g:T)=>{geometries.push(g);return g;};
 const mat=(color:string,extra:THREE.MeshStandardMaterialParameters={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.86,flatShading:true,...extra});materials.push(m);return m;};
 const rock=[mat('#77664b'),mat('#95815c'),mat('#635c4c')],gold=mat('#d5a539',{metalness:.18,roughness:.59}),water=mat('#69c3d0',{roughness:.32,side:THREE.DoubleSide}),foam=mat('#d2f0e5');
 const stone=geo(new THREE.IcosahedronGeometry(1,0)),pool=geo(new THREE.CircleGeometry(1,18));
 const glints:{mesh:THREE.Mesh;curve:THREE.CatmullRomCurve3;phase:number}[]=[];
 const sparkles:{mesh:THREE.Mesh;phase:number;size:number}[]=[];
 const fieldMaterial=mat('#ffffff',{vertexColors:true,roughness:.94});
 const sparkleMaterial=new THREE.MeshBasicMaterial({color:'#fff1a6',transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 materials.push(sparkleMaterial);
 // A four-point glint lying across the mineral surface.
 const star=geo(new THREE.BufferGeometry()),starPoints:number[]=[];
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,b=(i+1)*Math.PI/4,ra=i%2?.19:1,rb=(i+1)%2?.19:1;
  starPoints.push(0,0,0,Math.cos(a)*ra,Math.sin(a)*ra,0,Math.cos(b)*rb,Math.sin(b)*rb,0);
 }
 star.setAttribute('position',new THREE.Float32BufferAttribute(starPoints,3));
 for(const tile of Object.values(world.tiles)){
  if(!tile.goldField)continue;
  const center=axialToWorld(tile.q,tile.r),random=seededRandom(world.seed^Math.imul(tile.q+13,731)^Math.imul(tile.r+17,127));
  const root=new THREE.Group();root.position.set(center.x,center.y,sampleTerrainHeight(world,center.x,center.y)+.025);group.add(root);
  // Tessellate the whole hex into a shallow, irregular mineral landscape.
  const positions:number[]=[],colors:number[]=[],fieldIndices:number[]=[],rings=18,segments=72;
  const low=new THREE.Color('#a77b36'),mid=new THREE.Color('#cc9e4a'),high=new THREE.Color('#e6c36b');
  for(let ring=0;ring<=rings;ring++)for(let j=0;j<segments;j++){
   const side=Math.floor(j/12),t=(j%12)/12,a=side*Math.PI/3,b=(side+1)*Math.PI/3;
   const radius=ring/rings,x=(Math.cos(a)*(1-t)+Math.cos(b)*t)*radius,y=(Math.sin(a)*(1-t)+Math.sin(b)*t)*radius;
   const edge=Math.min(1,(1-radius)*5),ridge=.5+.5*Math.sin(x*8+y*4+Math.sin(y*5)*1.5);
   const height=edge*(.025+.075*ridge+.025*Math.sin(y*10-x*3)**2);
   const z=sampleTerrainHeight(world,center.x+x,center.y+y)-root.position.z+.012+height;
   positions.push(x,y,z);
   const c=low.clone().lerp(mid,.35+ridge*.6).lerp(high,edge*ridge*.29);
   colors.push(c.r,c.g,c.b);
   if(ring>0){const n=ring*segments+j,m=ring*segments+(j+1)%segments;fieldIndices.push(n,m,n-segments,m,m-segments,n-segments);}
  }
  const field=geo(new THREE.BufferGeometry());
  field.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));field.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));field.setIndex(fieldIndices);field.computeVertexNormals();
  const ground=new THREE.Mesh(field,fieldMaterial);ground.receiveShadow=true;root.add(ground);
  const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=m!==water&&m!==foam;mesh.receiveShadow=true;root.add(mesh);return mesh;
  };
  // A low crescent of mossy cliffs frames the falls.
  for(let i=0;i<17;i++){
   const a=-.12+Math.PI*i/16,x=Math.cos(a)*(.43+random()*.12),y=Math.sin(a)*(.43+random()*.12);
   const h=.12+Math.sin(a)*.28+random()*.09;
   const mesh=add(stone,rock[i%3]!,x,y,h*.47,.14+random()*.10,.13+random()*.10,h);
   mesh.rotation.z=random()*Math.PI;
   if(i%2===0)for(let j=0;j<2;j++){
    const nugget=add(stone,gold,x+(random()-.5)*.12,y+(random()-.5)*.12,h*1.18,.035+random()*.025,.04,.035+random()*.04);
    nugget.rotation.z=random()*Math.PI;
    if(j===0){
     const glint=new THREE.Mesh(star,sparkleMaterial);
     glint.position.copy(nugget.position);glint.position.z+=.055;root.add(glint);
     sparkles.push({mesh:glint,phase:random()*Math.PI*2,size:.055+random()*.045});
    }
   }
  }
  const basin=add(pool,water,0,-.29,.045,.28,.35,1);basin.rotation.z=.18;
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.44,.48),new THREE.Vector3(.03,.31,.46),new THREE.Vector3(.02,.23,.24),new THREE.Vector3(-.04,.10,.09),new THREE.Vector3(0,-.28,.055)]);
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=24;i++){
   const t=i/24,p=curve.getPoint(t),width=.07+.045*t;
   vertices.push(p.x-width,p.y,p.z,p.x+width,p.y,p.z);
   if(i<24){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}
  }
  const ribbon=geo(new THREE.BufferGeometry());ribbon.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));ribbon.setIndex(indices);ribbon.computeVertexNormals();add(ribbon,water,0,0,0,1,1,1);
  for(let i=0;i<6;i++){const mesh=add(stone,foam,0,0,0,.015,.025,.012);glints.push({mesh,curve,phase:i/6});}
  for(let i=0;i<8;i++){const a=random()*Math.PI*2,x=Math.cos(a)*(.54+random()*.13),y=Math.sin(a)*(.52+random()*.12);add(stone,i%3===0?gold:rock[i%3]!,x,y,.045,.045+random()*.04,.055,.04+random()*.05);}
 }
 const update=(time:number)=>{
  for(const {mesh,curve,phase} of glints){mesh.position.copy(curve.getPoint((time*.24+phase)%1));mesh.position.z+=.014;}
  for(const {mesh,phase,size} of sparkles){
   const pulse=Math.pow(Math.max(0,Math.sin(time*1.9+phase)),9);
   mesh.scale.setScalar(size*pulse);mesh.visible=pulse>.025;mesh.rotation.z=phase+time*.15;
  }
 };
 return {group,update,dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
