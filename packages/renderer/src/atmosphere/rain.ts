import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {MAX_DRIFTING_CLOUDS} from './driftingClouds';

/** World-space streaks wrap above the board and never participate in picking. */
export function createRain(scene:THREE.Scene,world:WorldGraph,field?:{texture:THREE.DataTexture;bounds:THREE.Vector4},clouds?:THREE.Vector4[]){
 const tiles=Object.values(world.tiles),xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,minY=Math.min(...ys)-3,width=Math.max(...xs)-minX+3,height=Math.max(...ys)-minY+3;
 const random=seededRandom(world.seed^0x581a7),count=650;
 const positions=new Float32Array(count*6),seeds=new Float32Array(count*2),indices=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const angle=random()*Math.PI*2,r=Math.sqrt(random()),x=Math.cos(angle)*r*1.05,y=Math.sin(angle)*r*.48,z=random(),speed=.75+random()*.5;
  for(let j=0;j<2;j++){positions.set([x,y,z],i*6+j*3);seeds[i*2+j]=speed*(j?1:0);indices[i*2+j]=i%Math.max(1,clouds?.length??1);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('tail',new THREE.BufferAttribute(seeds,1));
 geometry.setAttribute('cloudIndex',new THREE.BufferAttribute(indices,1));
 const material=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0},uWind:{value:new THREE.Vector2()},uBounds:{value:new THREE.Vector4(minX,minY,width,height)},uRain:{value:0},
   uClouds:{value:clouds??Array.from({length:MAX_DRIFTING_CLOUDS},()=>new THREE.Vector4())},
   uField:{value:field?.texture??null},uFieldBounds:{value:field?.bounds??new THREE.Vector4(minX,minY,width,height)},uUseField:{value:field?1:0}},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float tail, cloudIndex;
   uniform float uTime, uRain, uUseField;
   uniform sampler2D uField;
   uniform vec4 uFieldBounds;
   uniform vec2 uWind;
   uniform vec4 uBounds;
   uniform vec4 uClouds[${MAX_DRIFTING_CLOUDS}];
   varying float alpha, snow;
   void main(){
    vec4 cloud=uClouds[int(cloudIndex)];
    vec2 origin=cloud.xy+position.xy;
    vec4 initial=texture2D(uField,clamp((origin-uFieldBounds.xy)/uFieldBounds.zw,0.0,1.0));
    snow=uUseField>.5?initial.a:0.0;
    float snowMix=smoothstep(.01,.15,snow);
    float speed=(.75+tail*.3)*mix(1.0,.24,snowMix);
    float z=mod(position.z*cloud.z-uTime*5.0*speed,cloud.z);
    vec2 drift=vec2(sin(uTime*.8+position.z*23.0),cos(uTime*.6+position.x*19.0))*.28*snowMix;
    vec2 xy=origin+uWind*(cloud.z-z)*.18+drift;
    vec3 p=vec3(xy,z);
    if(tail>0.0)p+=vec3(uWind*.045,.19)*speed*mix(1.0,.5,snowMix);
    vec4 local=texture2D(uField,clamp((xy-uFieldBounds.xy)/uFieldBounds.zw,0.0,1.0));
    float localRain=uUseField>.5?local.r+local.a:uRain;
    alpha=localRain*cloud.w*mix(.36,.8,snowMix)*smoothstep(0.0,.12,z)*(1.0-smoothstep(cloud.z-.18,cloud.z,z));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`varying float alpha, snow;void main(){gl_FragColor=vec4(mix(vec3(.72,.83,.91),vec3(.97,.98,1.0),smoothstep(.01,.15,snow)),alpha);}`
 });
 const lines=new THREE.LineSegments(geometry,material);lines.name='WeatherRain';lines.frustumCulled=false;lines.raycast=()=>{};lines.renderOrder=24;scene.add(lines);
 return {update(time:number,rain:number,wind:number,strength:number){
  lines.visible=rain>.01;material.uniforms.uTime!.value=time;material.uniforms.uRain!.value=rain;
  (material.uniforms.uWind!.value as THREE.Vector2).set(Math.cos(wind)*strength,Math.sin(wind)*strength);
 },dispose(){lines.removeFromParent();geometry.dispose();material.dispose();}};
}
