import * as THREE from 'three';

/** Shared, bounded cosmetic fire and smoke for resolved destruction. Z is up. */
export function createCombustionEffects(){
 const size=64,pixels=new Uint8Array(size*size*4);
 const noise=(x:number,y:number)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
 const smoothNoise=(x:number,y:number)=>{
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(noise(ix,iy),noise(ix+1,iy),a),THREE.MathUtils.lerp(noise(ix,iy+1),noise(ix+1,iy+1),a),b);
 };
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1,r=Math.hypot(u,v);
  const grain=smoothNoise(x/13,y/13)*.65+smoothNoise(x/5,y/5)*.35;
  const alpha=Math.max(0,1-r*r)**2*(.48+.52*grain);
  const i=(y*size+x)*4;pixels.set([255,255,255,Math.round(255*alpha)],i);
 }
 const smokeTexture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
 smokeTexture.colorSpace=THREE.SRGBColorSpace;smokeTexture.needsUpdate=true;
 smokeTexture.magFilter=THREE.LinearFilter;smokeTexture.minFilter=THREE.LinearFilter;
 // Curved, tapered tongues retain a silhouette from any camera angle.
 const positions:number[]=[],indices:number[]=[];
 for(let row=0;row<=8;row++)for(let col=0;col<9;col++){
  const t=row/8,angle=col/9*Math.PI*2,r=Math.sin(Math.PI*Math.pow(t,.65))*.48+.008;
  positions.push(Math.cos(angle)*r+t*t*.42,Math.sin(angle)*r,t);
  if(row<8){const a=row*9+col,b=row*9+(col+1)%9;indices.push(a,b,a+9,b,b+9,a+9);}
 }
 const flameGeometry=new THREE.BufferGeometry();
 flameGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));flameGeometry.setIndex(indices);flameGeometry.computeVertexNormals();
 const flame=new THREE.MeshStandardMaterial({color:'#ff9c27',emissive:'#cf4205',emissiveIntensity:1.1,side:THREE.DoubleSide});
 const core=new THREE.MeshStandardMaterial({color:'#ffdf82',emissive:'#ff9c22',emissiveIntensity:1.4});
 const emberGeometry=new THREE.SphereGeometry(1,5,4);
 const emberMaterial=new THREE.MeshBasicMaterial({color:'#ffc36b'});
 type Effect={group:THREE.Group;flames:THREE.Mesh[];puffs:THREE.Sprite[];embers:THREE.Mesh[];smoke:THREE.SpriteMaterial;age:number};
 const active=new Set<Effect>();
 function spawn():Effect{
  const group=new THREE.Group();
  const flames=Array.from({length:4},(_,i)=>new THREE.Mesh(flameGeometry,i===3?core:flame));
  const smoke=new THREE.SpriteMaterial({map:smokeTexture,color:'#75695d',transparent:true,opacity:.65,depthWrite:false});
  const puffs=Array.from({length:9},()=>new THREE.Sprite(smoke));
  const embers=Array.from({length:6},()=>new THREE.Mesh(emberGeometry,emberMaterial));
  group.add(...flames,...puffs,...embers);
  const effect={group,flames,puffs,embers,smoke,age:0};active.add(effect);return effect;
 }
 function update(effect:Effect,age:number,wind:number){
  effect.age=age;
  const life=Math.max(0,1-age/3.2);
  effect.smoke.opacity=.64*life;
  for(const [i,mesh] of effect.flames.entries()){
   const flicker=.82+.18*Math.sin(age*17+i*2.3),s=life*flicker;
   mesh.visible=age<2;
   mesh.position.set(Math.cos(i*2.1)*.035,Math.sin(i*2.1)*.035,.025);
   mesh.scale.set(.085*s,.085*s,(i===3?.13:.21)*s);
   mesh.rotation.z=wind+Math.sin(age*8+i)*.25;
  }
  for(const [i,mesh] of effect.puffs.entries()){
   const t=Math.max(0,Math.min(1,age/3.2-i*.036)),rise=t*t;
   const spread=Math.sin(i*2.4+age*1.5)*t*.14;
   mesh.position.set(Math.cos(wind)*rise*.75+spread,Math.sin(wind)*rise*.75+Math.cos(i*2.4)*t*.1,.12+t*1.05);
   const scale=(.045+t*.44)*Math.min(1,t*12);
   mesh.scale.set(scale,scale*1.12,1);
   mesh.visible=t>0;
  }
  for(const [i,mesh] of effect.embers.entries()){
   const t=(age*.7+i*.163)%1;
   mesh.visible=age<2.2;
   mesh.position.set(Math.cos(wind)*t*.32+Math.sin(i*2.4)*t*.12,Math.sin(wind)*t*.32+Math.cos(i*2.4)*t*.12,.08+t*.65);
   mesh.scale.setScalar(.009*(1-t)*life);
  }
 }
 function release(effect:Effect){if(!active.delete(effect))return;effect.group.removeFromParent();effect.group.clear();effect.smoke.dispose();}
 function dispose(){for(const effect of active)release(effect);flameGeometry.dispose();flame.dispose();core.dispose();emberGeometry.dispose();emberMaterial.dispose();smokeTexture.dispose();}
 return {spawn,update,release,dispose};
}
