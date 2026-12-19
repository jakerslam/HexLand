import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';
import type {GameState} from '@hexlands/engine';
import {PORT_DOCK,portBerth} from '../nautical/portDock';

/** A single soft, animated water-contact layer for the actual visible docks. */
export function createPierWater(scene:THREE.Scene,world:WorldGraph){
 const capacity=32,geometry=new THREE.PlaneGeometry(.64,.96);
 const uniforms={uTime:{value:0},uWind:{value:new THREE.Vector2(1,0)}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`
   varying vec2 vUv;varying vec2 vWorld;
   void main(){
    vUv=uv;
    vec4 p=instanceMatrix*vec4(position,1.0);vWorld=p.xy;
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
  fragmentShader:`
   uniform float uTime;uniform vec2 uWind;varying vec2 vUv;varying vec2 vWorld;
   void main(){
    vec2 p=(vUv-.5)*vec2(.64,.96);
    // Signed distance from the dock footprint. The shoreward end is masked.
    vec2 q=abs(p)-vec2(.085,.25);
    float d=length(max(q,0.0))+min(max(q.x,q.y),0.0);
    float edge=smoothstep(-.018,.018,d)*(1.0-smoothstep(.02,.19,d));
    float shore=smoothstep(-.31,-.18,p.y);
    float wave=sin(d*92.0-uTime*1.7+sin(dot(vWorld,uWind)*13.0)*1.8);
    float patches=.5+.25*sin(dot(vWorld,vec2(21.0,13.0))+uTime*.3)
      +.25*sin(dot(vWorld,vec2(-14.0,28.0))-uTime*.4);
    float glint=smoothstep(.62,.97,wave)*smoothstep(.18,.78,patches);
    float alpha=edge*shore*(.025+glint*.12);
    gl_FragColor=vec4(mix(vec3(.11,.26,.28),vec3(.66,.83,.76),glint),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new THREE.InstancedMesh(geometry,material,capacity);
 mesh.name='Water around docks';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=-1;scene.add(mesh);
 const dummy=new THREE.Object3D();
 let sites:{x:number;y:number;rotation:number}[]=[],key='';
 const sync=(ports:GameState['ports'],hidden:ReadonlySet<string>)=>{
  const next=ports.flatMap(port=>{
   const edge=world.connections[port.connectionId],a=edge&&world.nodes[edge.fromNodeId],b=edge&&world.nodes[edge.toNodeId];
   const tile=edge?.adjacentTileIds.map(id=>world.tiles[id]).find(t=>t&&t.terrainId!=='lake'&&!hidden.has(t.id));
   if(!a||!b||!tile)return [];
   const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},0);
   return [{x:berth.dock.x+berth.outward.x*.035,y:berth.dock.y+berth.outward.y*.035,rotation:berth.dockRotation}];
  }).slice(0,capacity);
  const nextKey=JSON.stringify(next);if(nextKey===key)return;key=nextKey;sites=next;
  mesh.count=sites.length;mesh.visible=sites.length>0;
 };
 const update=(time:number,wind:number,height:(x:number,y:number,time:number)=>number)=>{
  if(!sites.length)return;
  uniforms.uTime.value=time;uniforms.uWind.value.set(Math.cos(wind),Math.sin(wind));
  sites.forEach((site,i)=>{
   dummy.position.set(site.x,site.y,PORT_DOCK.waterline+.018+height(site.x,site.y,time));
   dummy.rotation.set(0,0,site.rotation);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });mesh.instanceMatrix.needsUpdate=true;
 };
 return {sync,update,dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
