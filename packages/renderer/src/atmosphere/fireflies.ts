import * as THREE from 'three';
import {axialToWorld,sampleTerrainHeight,seededRandom,type WorldGraph} from '@hexlands/world';

/** Sparse, cosmetic evening lights. One draw call for the entire board. */
export function createFireflies(world:WorldGraph,hidden:ReadonlySet<string>=new Set()){
 const positions:number[]=[],seeds:number[]=[],tiles:string[]=[];
 for(const tile of Object.values(world.tiles)){
  if(tile.goldField||!['forest','pasture','lake'].includes(tile.terrainId))continue;
  const random=seededRandom((world.seed^Math.imul(tile.q+71,73856093)^Math.imul(tile.r+83,19349663))>>>0);
  if(random()<.38)continue;
  const center=axialToWorld(tile.q,tile.r),angle=random()*Math.PI*2;
  const cx=center.x+Math.cos(angle)*.35,cy=center.y+Math.sin(angle)*.35;
  for(let i=0;i<5;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*.32,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
   positions.push(x,y,sampleTerrainHeight(world,x,y)+.12+random()*.22);
   seeds.push(random());tiles.push(tile.id);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
 const visibility=new THREE.BufferAttribute(new Float32Array(tiles.length),1);
 geometry.setAttribute('visibleTile',visibility);
 const uniforms={uTime:{value:0},uNight:{value:0},uMotion:{value:1},uWind:{value:new THREE.Vector2()}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
   attribute float seed,visibleTile;
   uniform float uTime,uNight,uMotion;uniform vec2 uWind;
   varying float glow;
   void main(){
    float t=uTime,phase=seed*41.0;
    vec3 p=position;
    p.xy+=uMotion*(vec2(sin(t*1.1+phase),cos(t*.83+phase))*.075+uWind*sin(t*.48+phase)*.055);
    p.z+=uMotion*sin(t*1.3+phase)*.035;
    glow=visibleTile*uNight*(.25+.75*pow(.5+.5*sin(t*(1.5+seed)+phase),2.0));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
    gl_PointSize=4.0+seed*3.0;
   }`,
  fragmentShader:`
   varying float glow;
   void main(){
    float d=length(gl_PointCoord-.5)*2.0;
    float core=exp(-d*d*16.0),halo=pow(max(0.0,1.0-d),2.0);
    gl_FragColor=vec4(1.0,.83,.32,glow*(core+halo*.5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const points=new THREE.Points(geometry,material);
 points.name='EveningFireflies';points.frustumCulled=false;points.raycast=()=>{};points.visible=false;points.renderOrder=5;
 let hiddenKey='';
 const setHidden=(concealed:ReadonlySet<string>)=>{
  const key=[...concealed].sort().join('|');if(key===hiddenKey&&visibility.version>0)return;hiddenKey=key;
  tiles.forEach((tile,i)=>visibility.setX(i,concealed.has(tile)?0:1));visibility.needsUpdate=true;
 };
 setHidden(hidden);
 return {points,setHidden,update(time:number,night:number,wind:number,motion:boolean){
  points.visible=night>.02&&tiles.length>0;
  uniforms.uTime.value=time;uniforms.uNight.value=Math.max(0,Math.min(1,night));
  uniforms.uMotion.value=motion?1:0;uniforms.uWind.value.set(Math.cos(wind),Math.sin(wind));
 },dispose(){points.removeFromParent();geometry.dispose();material.dispose();}};
}
