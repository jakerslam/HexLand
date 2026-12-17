import * as THREE from 'three';

/** Small, bounded cosmetic effects for an already resolved destruction. */
export function createCombustionEffects(){
 const geometry=new THREE.IcosahedronGeometry(1,1);
 const flame=new THREE.MeshStandardMaterial({color:'#ffad39',emissive:'#d34b0a',emissiveIntensity:.8,flatShading:true});
 const smoke=new THREE.MeshStandardMaterial({color:'#75695d',transparent:true,opacity:.35,depthWrite:false,flatShading:true});
 type Effect={group:THREE.Group;flames:THREE.Mesh[];puffs:THREE.Mesh[];age:number};
 const active=new Set<Effect>();
 function spawn():Effect{
  const group=new THREE.Group();
  const flames=Array.from({length:3},()=>new THREE.Mesh(geometry,flame));
  const puffs=Array.from({length:6},()=>new THREE.Mesh(geometry,smoke));
  group.add(...flames,...puffs);
  const effect={group,flames,puffs,age:0};active.add(effect);return effect;
 }
 function update(effect:ReturnType<typeof spawn>,age:number,wind:number){
  effect.age=age;
  const life=Math.max(0,1-age/3.2);
  for(const [i,mesh] of effect.flames.entries()){
   const flicker=.8+.2*Math.sin(age*19+i*2),size=life*flicker;
   mesh.visible=age<2;
   mesh.position.set(Math.cos(i*2.1)*.045,Math.sin(i*2.1)*.045,.06+size*.06);
   mesh.scale.set(.055*size,.055*size,.16*size);
  }
  for(const [i,mesh] of effect.puffs.entries()){
   const t=Math.min(1,age/3.2),rise=Math.max(0,t-i*.055),size=rise*life;
   mesh.position.set(Math.cos(wind)*rise*.5+Math.sin(i*2.4)*rise*.12,Math.sin(wind)*rise*.5,.15+rise*.8);
   mesh.scale.setScalar(Math.max(.001,size*.38));
  }
 }
 function release(effect:ReturnType<typeof spawn>){active.delete(effect);effect.group.removeFromParent();effect.group.clear();}
 function dispose(){for(const effect of active)release(effect);geometry.dispose();flame.dispose();smoke.dispose();}
 return {spawn,update,release,dispose};
}
