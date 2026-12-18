import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';

/** World-space streaks wrap above the board and never participate in picking. */
export function createRain(scene:THREE.Scene,world:WorldGraph){
 const tiles=Object.values(world.tiles),xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,minY=Math.min(...ys)-3,width=Math.max(...xs)-minX+3,height=Math.max(...ys)-minY+3;
 const random=seededRandom(world.seed^0x581a7),count=650;
 const positions=new Float32Array(count*6),seeds=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const x=random(),y=random(),z=random(),speed=.75+random()*.5;
  for(let j=0;j<2;j++){positions.set([x,y,z],i*6+j*3);seeds[i*2+j]=speed*(j?1:0);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('tail',new THREE.BufferAttribute(seeds,1));
 const material=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0},uWind:{value:new THREE.Vector2()},uBounds:{value:new THREE.Vector4(minX,minY,width,height)},uRain:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float tail;
   uniform float uTime, uRain;
   uniform vec2 uWind;
   uniform vec4 uBounds;
   varying float alpha;
   void main(){
    float speed=.75+tail*.3;
    float z=mod(position.z*8.0-uTime*5.0*speed,8.0);
    vec2 xy=mod(position.xy*uBounds.zw+uWind*(8.0-z)*.35+uWind*uTime*.55,uBounds.zw)+uBounds.xy;
    vec3 p=vec3(xy,z);
    if(tail>0.0)p+=vec3(uWind*.045,.19)*speed;
    alpha=uRain*.42*smoothstep(0.0,.5,z)*(1.0-smoothstep(6.8,8.0,z));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.72,.83,.91,alpha);}`
 });
 const lines=new THREE.LineSegments(geometry,material);lines.name='WeatherRain';lines.frustumCulled=false;lines.raycast=()=>{};lines.renderOrder=24;scene.add(lines);
 return {update(time:number,rain:number,wind:number,strength:number){
  lines.visible=rain>.01;material.uniforms.uTime!.value=time;material.uniforms.uRain!.value=rain;
  (material.uniforms.uWind!.value as THREE.Vector2).set(Math.cos(wind)*strength,Math.sin(wind)*strength);
 },dispose(){lines.removeFromParent();geometry.dispose();material.dispose();}};
}
