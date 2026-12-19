import * as THREE from 'three';
import {ROOF_EAVES} from '../terrain/buildings/roofEaves';

/** Batched, cosmetic rain drips from authored roof eaves. Board coordinates are Z-up. */
export function createRoofRunoff(scene:THREE.Scene){
 const geometry=new THREE.BufferGeometry();
 const material=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},wind:{value:new THREE.Vector2()}},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float phase,fall,wet,tip;
   uniform float time;
   uniform vec2 wind;
   varying float alpha;
   void main(){
    float cycle=fract(time*(1.1+phase*.7)+phase*19.7);
    float drop=cycle*cycle;
    vec3 p=position;
    p.z-=drop*fall;
    p.xy+=drop*fall*wind*.10;
    if(tip>.5)p.z+=min(.045,fall*.22)*cycle;
    alpha=wet*smoothstep(0.,.12,cycle)*(1.-smoothstep(.83,1.,cycle))*.62;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.70,.81,.86,alpha);}`
 });
 const lines=new THREE.LineSegments(geometry,material);
 lines.name='RoofRunoff';lines.frustumCulled=false;lines.raycast=()=>{};lines.visible=false;scene.add(lines);
 let entries:{object:THREE.Object3D;start:number;count:number;strength:number}[]=[];
 let wet=new Float32Array(0),lastSample=-Infinity;
 let previous:readonly {object:THREE.Object3D;level:1|2}[]=[];
 let targets:number[]=[];
 return {
  sync(buildings:readonly {object:THREE.Object3D;level:1|2}[]){
   if(buildings.length===previous.length&&buildings.every((b,i)=>b.object===previous[i]?.object&&b.level===previous[i]?.level))return;
   previous=buildings.slice();lastSample=-Infinity;targets=[];
   const positions:number[]=[],phases:number[]=[],falls:number[]=[],tips:number[]=[];
   const point=new THREE.Vector3();
   entries=[];
   for(const {object,level} of buildings){
    object.updateMatrixWorld(true);
    const start=phases.length;
    const eaves=ROOF_EAVES[level===1?'village':'city'];
    for(let i=0;i<eaves.length;i++){
     const e=eaves[i]!;
     point.set(e[0],e[1],e[2]).applyMatrix4(object.matrixWorld);
     const fall=Math.max(.08,(point.z-object.position.z)*.92);
     // Two staggered drops per eave keep the effect legible without individual objects.
     for(let j=0;j<2;j++)for(let tip=0;tip<2;tip++){
      positions.push(point.x,point.y,point.z);
      phases.push(((i*37+j*53+Math.abs(object.position.x*17+object.position.y*11))%101)/101);
      falls.push(fall);tips.push(tip);
     }
    }
    entries.push({object,start,count:phases.length-start,strength:0});
   }
   geometry.dispose();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setAttribute('phase',new THREE.Float32BufferAttribute(phases,1));
   geometry.setAttribute('fall',new THREE.Float32BufferAttribute(falls,1));
   geometry.setAttribute('tip',new THREE.Float32BufferAttribute(tips,1));
   wet=new Float32Array(phases.length);
   geometry.setAttribute('wet',new THREE.BufferAttribute(wet,1));
  },
  update(time:number,delta:number,wind:number,sample:(x:number,y:number)=>number,motion:boolean){
   material.uniforms.time!.value=motion?time:0;
   material.uniforms.wind!.value.set(Math.cos(wind),Math.sin(wind));
   if(!motion||time<lastSample||time-lastSample>=.35){
    targets=entries.map(entry=>motion?Math.max(0,Math.min(1,sample(entry.object.position.x,entry.object.position.y))):0);
    lastSample=time;
   }
   const blend=1-Math.exp(-Math.max(0,delta)*2);
   let active=false;
   for(let i=0;i<entries.length;i++){
    const entry=entries[i]!;
    const target=motion?(targets[i]??0):0;
    entry.strength+=(target-entry.strength)*blend;
    const strength=entry.strength<.015?0:entry.strength;
    wet.fill(strength,entry.start,entry.start+entry.count);
    if(strength>0)active=true;
   }
   const attribute=geometry.getAttribute('wet');
   if(attribute)attribute.needsUpdate=true;
   lines.visible=motion&&active;
  },
  dispose(){scene.remove(lines);geometry.dispose();material.dispose();entries=[];}
 };
}
