import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {MAX_DRIFTING_CLOUDS,MIN_RAIN_CLOUD_ALTITUDE,packRainClouds,type RainCloud} from './rainCloudData';

/** One batched draw, with stable particle slots beneath each moving cloud. */
export function createRain(scene:THREE.Scene,world:WorldGraph,field?:{texture:THREE.DataTexture;bounds:THREE.Vector4},clouds:readonly RainCloud[]=[]){
 const tiles=Object.values(world.tiles),xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,minY=Math.min(...ys)-3,width=Math.max(...xs)-minX+3,height=Math.max(...ys)-minY+3;
 const random=seededRandom(world.seed^0x581a7),cloudCount=Math.min(clouds.length,MAX_DRIFTING_CLOUDS),perCloud=32,count=cloudCount*perCloud;
 const positions=new Float32Array(count*6),seeds=new Float32Array(count*2),tips=new Float32Array(count*2),assignments=new Float32Array(count*4);
 for(let i=0;i<count;i++){
  const cloudIndex=Math.floor(i/perCloud),rank=(i%perCloud+.5)/perCloud;
  const angle=random()*Math.PI*2,r=Math.sqrt(random()),x=Math.cos(angle)*r,y=Math.sin(angle)*r,z=random(),speed=.75+random()*.5;
  for(let j=0;j<2;j++){
   positions.set([x,y,z],i*6+j*3);seeds[i*2+j]=speed;tips[i*2+j]=j;
   assignments[i*4+j*2]=cloudIndex;assignments[i*4+j*2+1]=rank;
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('speedSeed',new THREE.BufferAttribute(seeds,1));
 geometry.setAttribute('tip',new THREE.BufferAttribute(tips,1));
 geometry.setAttribute('cloudSlot',new THREE.BufferAttribute(assignments,2));
 const data=new Float32Array(MAX_DRIFTING_CLOUDS*8);
 const initial=packRainClouds(data,clouds);
 let disabled=false;
 const cloudTexture=new THREE.DataTexture(data,MAX_DRIFTING_CLOUDS,2,THREE.RGBAFormat,THREE.FloatType);
 cloudTexture.magFilter=THREE.NearestFilter;cloudTexture.minFilter=THREE.NearestFilter;
 cloudTexture.needsUpdate=true;
 const material=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0},uWind:{value:new THREE.Vector2()},uRain:{value:0},
   uCloudData:{value:cloudTexture},uCloudCount:{value:initial.count},uActiveCloudCount:{value:initial.active},
   uField:{value:field?.texture??null},uFieldBounds:{value:field?.bounds??new THREE.Vector4(minX,minY,width,height)},uUseField:{value:field?1:0}},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float speedSeed,tip;
   attribute vec2 cloudSlot;
   uniform float uTime,uRain,uUseField,uCloudCount,uActiveCloudCount;
   uniform sampler2D uCloudData,uField;
   uniform vec4 uFieldBounds;
   uniform vec2 uWind;
   varying float alpha,snow;
   void main(){
    alpha=0.0;snow=0.0;
    if(uActiveCloudCount<.5 || cloudSlot.x>=uCloudCount){
     gl_Position=vec4(2.0,2.0,2.0,1.0);return;
    }
    // A nearest-filtered texture avoids dynamic indexing of uniform arrays.
    float slot=(cloudSlot.x+.5)/${MAX_DRIFTING_CLOUDS}.0;
    vec4 cloud=texture2D(uCloudData,vec2(slot,.25));
    vec4 footprint=texture2D(uCloudData,vec2(slot,.75));
    if(footprint.z<.5 || cloud.w<=.001){
     gl_Position=vec4(2.0,2.0,2.0,1.0);return;
    }
    float altitude=max(${MIN_RAIN_CLOUD_ALTITUDE},cloud.z);
    vec2 origin=cloud.xy+position.xy*footprint.xy;
    vec2 uv=clamp((origin-uFieldBounds.xy)/uFieldBounds.zw,0.0,1.0);
    vec4 field=texture2D(uField,uv);
    snow=uUseField>.5?field.a:0.0;
    float snowMix=smoothstep(.01,.15,snow);
    float speed=(.75+speedSeed*.3)*mix(1.0,.24,snowMix);
    float z=mod(position.z*altitude-uTime*5.0*speed,altitude);
    vec2 drift=vec2(sin(uTime*.8+position.z*23.0),cos(uTime*.6+position.x*19.0))*.12*snowMix;
    // Every rain streak follows the same world-space fall direction.
    const float fallDrift=.32;
    vec2 xy=origin+uWind*(altitude-z)*fallDrift+drift;
    vec3 p=vec3(xy,z);
    if(tip>.5)p+=vec3(-uWind*fallDrift,1.0)*(.19*speed)*mix(1.0,.5,snowMix);
    float localRain=cloud.w;
    float assigned=smoothstep(cloudSlot.y-.12,cloudSlot.y+.12,localRain);
    alpha=assigned*localRain*mix(.36,.8,snowMix)*smoothstep(0.0,.12,z)*(1.0-smoothstep(altitude-.18,altitude,z));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`varying float alpha,snow;void main(){gl_FragColor=vec4(mix(vec3(.72,.83,.91),vec3(.97,.98,1.0),smoothstep(.01,.15,snow)),alpha);}`
 });
 const lines=new THREE.LineSegments(geometry,material);lines.name='WeatherRain';lines.frustumCulled=false;lines.raycast=()=>{};lines.renderOrder=24;lines.visible=false;scene.add(lines);
 return {disable(){disabled=true;lines.visible=false;},update(time:number,rain:number,wind:number,strength:number){
  if(!disabled)packRainClouds(data,clouds,initial);
  lines.visible=!disabled&&initial.active>0;
  material.uniforms.uCloudCount!.value=initial.count;material.uniforms.uActiveCloudCount!.value=initial.active;
  if(lines.visible)cloudTexture.needsUpdate=true;
  material.uniforms.uTime!.value=time;material.uniforms.uRain!.value=rain;
  (material.uniforms.uWind!.value as THREE.Vector2).set(Math.cos(wind)*strength,Math.sin(wind)*strength);
 },dispose(){lines.removeFromParent();geometry.dispose();material.dispose();cloudTexture.dispose();}};
}
