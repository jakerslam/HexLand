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

/** Small batched surface rings for occasional aquatic activity. */
export function createSmallWaterRipples(scene:THREE.Scene,capacity:number){
 const geometry=new THREE.RingGeometry(.94,1,32);
 const material=new THREE.MeshBasicMaterial({color:'#d2e8db',transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
 const mesh=new THREE.InstancedMesh(geometry,material,capacity);
 mesh.name='Small water ripples';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=3;mesh.count=0;scene.add(mesh);
 const dummy=new THREE.Object3D();
 return {
  update(points:readonly {x:number;y:number;z:number;phase:number}[],time:number,enabled:boolean){
   let count=0;
   if(enabled)for(const p of points){
    const age=(time+p.phase)%13;if(age>2.2||count+2>capacity)continue;
    for(let i=0;i<2;i++){
     const t=(age-i*.28)/1.92;if(t<=0||t>=1)continue;
     const r=(.025+t*.19)*Math.sin(Math.PI*Math.min(1,t*1.15));
     dummy.position.set(p.x,p.y,p.z+.012);dummy.scale.set(Math.max(.001,r),Math.max(.001,r*.76),1);
     dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);
    }
   }
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
  },
  dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}
 };
}
