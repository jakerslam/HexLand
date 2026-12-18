import * as THREE from 'three';
import {axialToWorld,sampleTerrainHeight,type WorldGraph} from '@hexlands/world';

/** A single instanced layer of soft, wind-driven dust over exposed desert. */
export function createDesertDust(world:WorldGraph,hidden:ReadonlySet<string>=new Set()){
 const positions:{position:THREE.Vector3;tileId:string}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='desert')continue;
  let seed=(world.seed^Math.imul(tile.q+41,73856093)^Math.imul(tile.r+73,19349663))>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const center=axialToWorld(tile.q,tile.r);
  for(let i=0;i<16;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*.66,x=center.x+Math.cos(a)*r,y=center.y+Math.sin(a)*r;
   positions.push({position:new THREE.Vector3(x,y,sampleTerrainHeight(world,x,y)+.045+random()*.08),tileId:tile.id});
  }
 }
 const geometry=new THREE.PlaneGeometry(1,1);
 const uniforms={uTime:{value:0},uWind:{value:new THREE.Vector2(1,0)},uStrength:{value:1}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`
   uniform float uTime,uStrength; uniform vec2 uWind;
   varying vec2 vUv; varying float vAlpha;
   void main(){
    float seed=fract(sin(dot(instanceMatrix[3].xy,vec2(41.17,19.31)))*4375.31);
    float t=fract(uTime*(.10+seed*.05)+seed);
    vAlpha=sin(t*3.14159265)*min(uStrength,1.5)*.23*step(.001,length(instanceMatrix[0].xyz));
    vec3 p=instanceMatrix[3].xyz;
    p.xy+=uWind*(t-.5)*(.65+seed*.35)*min(uStrength,1.5);
    p.z+=sin(t*3.14159265)*(.04+seed*.07);
    vec2 side=vec2(-uWind.y,uWind.x);
    p.xy+=uWind*position.x*(.20+seed*.20)+side*position.y*(.08+seed*.07);
    vUv=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`
   varying vec2 vUv; varying float vAlpha;
   void main(){
    vec2 p=vUv*2.0-1.0;
    float a=1.0-smoothstep(.1,1.0,length(p));
    gl_FragColor=vec4(.77,.57,.32,a*a*vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new THREE.InstancedMesh(geometry,material,positions.length),matrix=new THREE.Matrix4();
 mesh.name='DesertWindDust';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=3;
 let hiddenKey:string|undefined;
 const setHidden=(concealed:ReadonlySet<string>)=>{
  const key=[...concealed].sort().join("|");if(key===hiddenKey)return;hiddenKey=key;
  positions.forEach(({position:p,tileId},i)=>{
   matrix.makeTranslation(p.x,p.y,p.z);
   if(concealed.has(tileId))matrix.scale(new THREE.Vector3(0,0,0));
   mesh.setMatrixAt(i,matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
 };
 setHidden(hidden);
 return {mesh,setHidden,update(time:number,wind:number,strength:number){uniforms.uTime.value=time;uniforms.uWind.value.set(Math.cos(wind),Math.sin(wind));uniforms.uStrength.value=Math.max(0,strength)/.72;},dispose(){mesh.dispose();geometry.dispose();material.dispose();}};
}
