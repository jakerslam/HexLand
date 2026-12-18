import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';

export function createFishingPresentation(scene:THREE.Scene,state:GameState){
 const group=new THREE.Group();group.name='Coastal fishing grounds';scene.add(group);
 const water=new THREE.MeshStandardMaterial({color:'#4e9cac',roughness:.55});
 const rim=new THREE.MeshStandardMaterial({color:'#92b5ae',roughness:.85});
 const fish=new THREE.MeshStandardMaterial({color:'#e5bd63',roughness:.7});
 const oval=new THREE.CircleGeometry(1,24),ring=new THREE.RingGeometry(.90,1,24),body=new THREE.SphereGeometry(1,8,5),tail=new THREE.ConeGeometry(1,1,3);
 const textures:THREE.CanvasTexture[]=[],labelMaterials:THREE.MeshBasicMaterial[]=[];
 for(const ground of state.fishing!.grounds){
  const site=new THREE.Group(),angle=Math.atan2(ground.y,ground.x);
  site.position.set(ground.x,ground.y,.025);site.rotation.z=angle+Math.PI/2;
  const patch=new THREE.Mesh(oval,water);patch.scale.set(.47,.20,1);
  const border=new THREE.Mesh(ring,rim);border.scale.set(.47,.20,1);border.position.z=.003;site.add(patch,border);
  for(let i=0;i<3;i++){
   const f=new THREE.Mesh(body,fish);f.scale.set(.077,.032,.018);f.position.set((i-1)*.22,.025,.024);
   const fin=new THREE.Mesh(tail,fish);fin.rotation.z=Math.PI/2;fin.rotation.x=Math.PI/2;fin.scale.set(.035,.055,.02);fin.position.set((i-1)*.22-.075,.025,.025);site.add(f,fin);
  }
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');
  if(ctx){
   ctx.fillStyle='#f3dfac';ctx.beginPath();ctx.arc(32,32,28,0,Math.PI*2);ctx.fill();ctx.fillStyle=ground.number===6||ground.number===8?'#b44932':'#51412e';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(ground.number),32,33);
   const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
   const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});labelMaterials.push(mat);
   const label=new THREE.Mesh(oval,mat);label.scale.setScalar(.115);label.position.set(0,-.13,.04);site.add(label);
  }
  group.add(site);
 }
 return {dispose(){scene.remove(group);[oval,ring,body,tail].forEach(g=>g.dispose());[water,rim,fish,...labelMaterials].forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
