import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {sampleTerrainHeight} from '@hexlands/world';

/** Decorative trade may use an existing road path between the two players.
 * Absence of a path never prevents a legal trade. */
export function findTradeRoute(state:GameState,from:string,to:string){
 const starts=Object.values(state.structures).filter(s=>s.ownerId===from).map(s=>s.nodeId);
 const goals=new Set(Object.values(state.structures).filter(s=>s.ownerId===to).map(s=>s.nodeId));
 const adjacency=new Map<string,string[]>();
 for(const road of Object.values(state.roads)){
  const edge=state.world.connections[road.connectionId];if(!edge)continue;
  for(const [a,b] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
   const list=adjacency.get(a!)??[];list.push(b!);adjacency.set(a!,list);
  }
 }
 const parent=new Map<string,string|null>(starts.map(id=>[id,null])),queue=[...starts];let goal:string|undefined;
 for(let i=0;i<queue.length;i++){
  const id=queue[i]!;if(goals.has(id)){goal=id;break;}
  for(const next of adjacency.get(id)??[])if(!parent.has(next)){parent.set(next,id);queue.push(next);}
 }
 if(!goal)return null;
 const path:{x:number;y:number}[]=[];
 for(let id:string|null=goal;id;id=parent.get(id)??null){const n=state.world.nodes[id];if(n)path.push({x:n.x,y:n.y});}
 return path.length>1?path.reverse():null;
}
export function createTradeCaravans(scene:THREE.Scene){
 const geometry=new THREE.BoxGeometry(.14,.09,.05),wheelGeometry=new THREE.CylinderGeometry(.035,.035,.014,8);
 const wood=new THREE.MeshStandardMaterial({color:'#946342',roughness:1}),cargoMaterial=new THREE.MeshStandardMaterial({color:'#c3a263',roughness:1});
 type Cart={group:THREE.Group;wheels:THREE.Mesh[];path:{x:number;y:number}[];start:number;length:number;segments:number[]};
 const carts:Cart[]=[];
 const create=()=>{
  const group=new THREE.Group(),body=new THREE.Mesh(geometry,wood),cargo=new THREE.Mesh(geometry,cargoMaterial),wheels:THREE.Mesh[]=[];
  body.position.z=.075;cargo.scale.set(.7,.78,.8);cargo.position.z=.116;group.add(body,cargo);
  for(const x of [-.045,.045])for(const y of [-.05,.05]){
   const wheel=new THREE.Mesh(wheelGeometry,wood);wheel.rotation.x=Math.PI/2;wheel.position.set(x,y,.045);group.add(wheel);wheels.push(wheel);
  }
  scene.add(group);const cart={group,wheels,path:[],start:-Infinity,length:0,segments:[]} as Cart;carts.push(cart);return cart;
 };
 const enqueue=(state:GameState,from:string,to:string,now:number)=>{
  const path=findTradeRoute(state,from,to);if(!path)return;
  const cart=carts.find(c=>!c.group.visible)??(carts.length<3?create():null);if(!cart)return;
  cart.path=path;cart.segments=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i]!.x,p.y-path[i]!.y));
  cart.length=cart.segments.reduce((a,b)=>a+b,0);cart.start=now;cart.group.visible=true;
 };
 const update=(state:GameState,now:number)=>{
  for(const cart of carts){
   if(!cart.group.visible)continue;
   let distance=(now-cart.start)*.55;if(distance>=cart.length){cart.group.visible=false;continue;}
   let index=0;while(index<cart.segments.length-1&&distance>cart.segments[index]!){distance-=cart.segments[index]!;index++;}
   const a=cart.path[index]!,b=cart.path[index+1]!,t=distance/Math.max(.001,cart.segments[index]!);
   const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
   cart.group.position.set(x,y,sampleTerrainHeight(state.world,x,y)+.025);cart.group.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
  }
 };
 const dispose=()=>{for(const c of carts)scene.remove(c.group);geometry.dispose();wheelGeometry.dispose();wood.dispose();cargoMaterial.dispose();};
 return{enqueue,update,dispose};
}
