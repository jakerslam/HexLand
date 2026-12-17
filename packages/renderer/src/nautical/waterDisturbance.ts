import * as THREE from 'three';

/** Surface disturbance for sinking hulls and floating objects entering water. */
export function createWaterDisturbances(){
 const ringGeometry=new THREE.RingGeometry(.90,1,48);
 const dropGeometry=new THREE.SphereGeometry(1,7,5);
 const dropsMaterial=new THREE.MeshStandardMaterial({color:'#c7e4e4',roughness:.28});
 type Effect={group:THREE.Group;rings:THREE.Mesh[];drops:THREE.Mesh[];foam:THREE.MeshBasicMaterial};
 const active=new Set<Effect>();
 function spawn():Effect{
  const group=new THREE.Group(),foam=new THREE.MeshBasicMaterial({color:'#d8eeea',transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide});
  const rings=Array.from({length:3},()=>new THREE.Mesh(ringGeometry,foam));
  const drops=Array.from({length:12},()=>new THREE.Mesh(dropGeometry,dropsMaterial));
  group.add(...rings,...drops);const effect={group,rings,drops,foam};active.add(effect);return effect;
 }
 function update(effect:Effect,age:number){
  const t=Math.max(0,Math.min(1,age/2.4));effect.group.visible=age>=0&&t<1;
  effect.foam.opacity=.62*(1-t);
  for(const [i,ring] of effect.rings.entries()){
   const p=THREE.MathUtils.clamp(t-i*.12,0,1);
   const r=.07+p*(.65+i*.12);
   ring.visible=p>0;ring.scale.set(r,r*(.78+i*.06),1);ring.position.z=.012+i*.002;
  }
  for(const [i,drop] of effect.drops.entries()){
   const p=Math.min(1,t*3),a=i*2.399,r=p*(.13+(i%4)*.055),z=Math.sin(p*Math.PI)*(.12+(i%3)*.065);
   drop.visible=p>0&&p<1;drop.position.set(Math.cos(a)*r,Math.sin(a)*r,z+.015);
   drop.scale.set(.018*(1-p),.018*(1-p),.065*(1-p));
  }
 }
 function release(effect:Effect){if(!active.delete(effect))return;effect.group.removeFromParent();effect.group.clear();effect.foam.dispose();}
 function dispose(){for(const effect of active)release(effect);ringGeometry.dispose();dropGeometry.dispose();dropsMaterial.dispose();}
 return {spawn,update,release,dispose};
}
