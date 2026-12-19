import * as THREE from 'three';
import {axialToWorld,type WorldGraph} from '@hexlands/world';

export type ProductionFeedbackEvent={id:number;tileId:string;resource:string;delayMs:number};
const colors:Record<string,string>={wood:'#ab824c',brick:'#c77c52',ore:'#a7b5be',wheat:'#e5c76a',sheep:'#e3dfbd',wool:'#e3dfbd',paper:'#e1d2ae',cloth:'#af8ec0',coin:'#dfb756',gold:'#dfb756'};

/** Short, bounded source accents for public production events. No game state is changed. */
export function createProductionFeedback(scene:THREE.Scene,world:WorldGraph,height:(x:number,y:number,tileId:string)=>number){
 const particlesPerEvent=5,maxEvents=24,capacity=particlesPerEvent*maxEvents;
 const geometry=new THREE.OctahedronGeometry(1,0);
 const material=new THREE.MeshBasicMaterial({transparent:true,opacity:.83,depthWrite:false});
 const mesh=new THREE.InstancedMesh(geometry,material,capacity);
 mesh.name='Resource production accents';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.count=0;scene.add(mesh);
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 const active=new Map<number,{start:number;x:number;y:number;z:number;color:string;phase:number;tileId:string}>();
 let previous:readonly ProductionFeedbackEvent[]|undefined;
 const update=(events:readonly ProductionFeedbackEvent[]|undefined,hidden:ReadonlySet<string>|null,now:number,motion:boolean)=>{
  if(events!==previous){
   previous=events;
   const ids=new Set(events?.map(e=>e.id));
   for(const id of active.keys())if(!ids.has(id))active.delete(id);
   for(const event of events??[]){
    if(active.has(event.id)||active.size>=maxEvents||hidden?.has(event.tileId))continue;
    const tile=world.tiles[event.tileId];if(!tile)continue;
    const {x,y}=axialToWorld(tile.q,tile.r);
    active.set(event.id,{start:now+Math.max(0,event.delayMs),x,y,z:height(x,y,tile.id),color:colors[event.resource]??'#d9c29a',phase:(event.id*2.399963)%6.28318,tileId:tile.id});
   }
  }
  if(!motion||!active.size){mesh.count=0;return;}
  let index=0;
  for(const item of active.values()){
   if(hidden?.has(item.tileId))continue;
   const t=(now-item.start)/1050;if(t<0||t>=1)continue;
   const fade=Math.sin(Math.PI*t)**.8;
   color.set(item.color);
   for(let j=0;j<particlesPerEvent;j++){
    const a=item.phase+j*2.399963,spread=.04+t*.15;
    dummy.position.set(item.x+Math.cos(a)*spread,item.y+Math.sin(a)*spread,item.z+.07+t*.29);
    dummy.rotation.set(a+t*2,a*.6,t*2);
    dummy.scale.set(.014*fade,.014*fade,.026*fade);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,color);index++;
   }
  }
  mesh.count=index;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 };
 return {update,dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
