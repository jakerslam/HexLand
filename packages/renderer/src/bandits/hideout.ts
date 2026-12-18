import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {axialToWorld,type HexTile,type WorldGraph} from '@hexlands/world';
import {createBanditActor,type BanditAsset} from './actor';

export type HideoutId='forest'|'desert'|'mountain'|'clay'|'farmland'|'pasture'|'gold';
export const HIDEOUTS:readonly HideoutId[]=['forest','desert','mountain','clay','farmland','pasture','gold'];
export const hideoutForTile=(tile:Pick<HexTile,'terrainId'|'goldField'>):HideoutId=>
 tile.goldField?'gold':tile.terrainId==='lake'?'desert':tile.terrainId;
/** Presentation-only site selection. The logical robber remains on its tile. */
export function chooseHideoutSite(world:WorldGraph,tile:HexTile,structures:readonly {nodeId:string}[],roads:readonly {connectionId:string}[]){
 const center=axialToWorld(tile.q,tile.r);
 const candidates=[{x:0,y:0}];
 for(const radius of [.23,.42])for(let i=0;i<12;i++){
  const a=i*Math.PI/6;candidates.push({x:Math.cos(a)*radius,y:Math.sin(a)*radius});
 }
 const nodes=structures.map(s=>world.nodes[s.nodeId]).filter(n=>!!n);
 const segments=roads.flatMap(r=>{
  const c=world.connections[r.connectionId],a=c&&world.nodes[c.fromNodeId],b=c&&world.nodes[c.toNodeId];
  return a&&b?[[a,b] as const]:[];
 });
 const score=(p:{x:number;y:number})=>{
  const x=center.x+p.x,y=center.y+p.y;
  let penalty=Math.hypot(p.x,p.y)*.12;
  for(const n of nodes)penalty+=Math.max(0,.48-Math.hypot(x-n.x,y-n.y))*4;
  for(const [a,b] of segments){
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
   penalty+=Math.max(0,.34-Math.hypot(x-a.x-t*dx,y-a.y-t*dy))*2;
  }
  return penalty;
 };
 let best=candidates[0]!,value=score(best);
 for(const p of candidates){const next=score(p);if(next<value){best=p;value=next;}}
 return {x:center.x+best.x,y:center.y+best.y};
}
/** The permanent town is anchored to the board's original robber site. */
export function banditTownTile(world:WorldGraph){
 return Object.values(world.tiles).find(tile=>tile.terrainId==='desert')??Object.values(world.tiles)[0];
}

/** The boss can travel independently of the permanent town. */
export function chooseBanditBossSite(world:WorldGraph,tile:HexTile,structures:readonly {nodeId:string}[],roads:readonly {connectionId:string}[]){
 const site=chooseHideoutSite(world,tile,structures,roads);
 if(tile.id!==banditTownTile(world)?.id)return site;
 const center=axialToWorld(tile.q,tile.r);
 return {x:center.x+.38,y:center.y-.18};
}
export const hideoutUrl=(id:HideoutId)=>'/assets/hideouts/'+id+'.glb';
export function campActivity(time:number,index:number){
 const t=time+index*2.37,cycle=t%12;
 return {walk:cycle<5?Math.sin(Math.PI*cycle/5):0,turn:Math.sin(t*.8)*.13};
}
export function relocationPhase(elapsed:number,duration:number,reduced=false){
 if(reduced||duration<=0)return {departure:1,arrival:1};
 const t=THREE.MathUtils.clamp(elapsed/duration,0,1);
 return {departure:THREE.MathUtils.smoothstep(t,0,.27),arrival:THREE.MathUtils.smoothstep(t,.68,1)};
}
const sources=new Map<HideoutId,Promise<THREE.Group>>();
function source(id:HideoutId){
 let p=sources.get(id);
 if(!p){
  p=new GLTFLoader().loadAsync(hideoutUrl(id)).then(g=>g.scene).catch(error=>{sources.delete(id);throw error;});
  sources.set(id,p);
 }
 return p;
}
// The finite source cache owns shared GLB geometry and materials for the app lifetime.
export async function loadHideout(id:HideoutId){
 const scene=await source(id),model=scene.clone(true),root=new THREE.Group();
 const axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.add(model);root.add(axis);
 axis.scale.setScalar(.26);
 const actors:THREE.Object3D[]=[],banners:THREE.Object3D[]=[],flames:THREE.Object3D[]=[];
 model.traverse(o=>{
  if(o.name.startsWith('Actor_'))actors.push(o);
  if(o.name==='BannerPivot')banners.push(o);
  if(o.name==='FlamePivot')flames.push(o);
  if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}
 });
 root.updateMatrixWorld(true);
 const patrols=actors.slice(0,3).map((marker,i)=>{
  const origin=root.worldToLocal(marker.getWorldPosition(new THREE.Vector3()));
  marker.visible=false;
  const actor=createBanditActor((['guard','scout','looter'] as BanditAsset[])[i]!,i===2?'sack-partial':null,'right',true);
  actor.group.scale.setScalar(.32);actor.group.position.copy(origin);root.add(actor.group);
  return {actor,origin};
 });
 let previousTime=0,packedAmount=0;
 const parts:{object:THREE.Object3D;position:THREE.Vector3;name:string}[]=[];
 model.traverse(o=>{
  if(o.name.startsWith('Static')||banners.includes(o)||flames.includes(o))
   parts.push({object:o,position:o.position.clone(),name:o.name});
 });
 const smoke=new THREE.Group();
 const pixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);
  const i=(y*64+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=255;
  pixels[i+3]=Math.round(255*Math.max(0,1-d*d)**3);
 }
 const smokeTexture=new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat);
 smokeTexture.needsUpdate=true;smokeTexture.magFilter=THREE.LinearFilter;
 const smokeMats=Array.from({length:6},()=>new THREE.SpriteMaterial({map:smokeTexture,color:'#bcb1a4',transparent:true,depthWrite:false}));
 const puffs=smokeMats.map(m=>{const o=new THREE.Sprite(m);smoke.add(o);return o;});
 root.add(smoke);
 const update=(time:number,wind=1,activity=true,night=0)=>{
  const dt=Math.min(.1,Math.max(0,time-previousTime));previousTime=time;
  for(const [i,patrol] of patrols.entries()){
   const a=campActivity(time,i),g=patrol.actor.group;
   g.visible=packedAmount<.82;
   g.position.copy(patrol.origin);
   if(activity){g.position.x+=Math.sin(time*.65+i*2)*.018*a.walk;g.position.y+=Math.cos(time*.65+i*2)*.009*a.walk;}
   g.rotation.z=a.turn;
   patrol.actor.update(dt,activity&&i!==0&&a.walk>.3,!activity,false,i===0?'Idle':undefined);
  }
  for(const o of banners)o.rotation.y=Math.sin(time*2.1)*.12*wind;
  for(const o of flames){o.scale.set(1+Math.sin(time*9)*.06,1+Math.sin(time*11)*.12,1);}
  puffs.forEach((o,i)=>{
   const t=(time*.20+i/6)%1;
   // Blender fire center (.22,-.18) maps into the board's XY plane.
   o.position.set(.22*.26+t*t*.095*wind,-.18*.26+t*t*.035*wind,.11+t*.42);
   const size=.022+t*.065;o.scale.set(size*2.6,size*2.6,1);
   smokeMats[i]!.opacity=.24*Math.sin(Math.PI*t)*(1+night*.1);
  });
 };
 let lastPacked=-1;
 const setPacked=(amount:number)=>{
  const p=THREE.MathUtils.clamp(amount,0,1);if(p===lastPacked)return;lastPacked=p;
  for(const [i,part] of parts.entries()){
   const stage=THREE.MathUtils.smoothstep(p,0,.75);
   part.object.position.copy(part.position);
   part.object.position.y-=stage*(.5+(i%3)*.12);
   part.object.visible=stage<.98;
  }
  smoke.visible=p<.15;
  packedAmount=p;
  actors.forEach(actor=>{actor.visible=false;});
 };
 return {root,update,setPacked,dispose(){patrols.forEach(p=>p.actor.dispose());smokeTexture.dispose();smokeMats.forEach(m=>m.dispose());}};
}

export function createHideoutPresenter(){
 const group=new THREE.Group();
 const fireLight=new THREE.PointLight('#ff9b43',0,1.1,2);
 fireLight.position.set(.22*.26,-.18*.26,.18);group.add(fireLight);
 let blockedAt=-Infinity;
 let current:Awaited<ReturnType<typeof loadHideout>>|null=null;
 let selected:HideoutId|null=null,revision=0,disposed=false,loadedAt=-Infinity,packed=0;
 const set=(id:HideoutId)=>{
  if(id===selected)return;
  selected=id;const ticket=++revision;
  void loadHideout(id).then(next=>{
   if(disposed||ticket!==revision){next.dispose();return;}
   if(current){group.remove(current.root);current.dispose();}
   current=next;current.setPacked(packed);group.add(next.root);loadedAt=performance.now()/1000;
  }).catch(()=>{ /* Keep the previous visible camp if a load fails. */ });
 };
 return {group,set,setPacked(amount:number){packed=amount;current?.setPacked(amount);},signalBlocked(){blockedAt=performance.now()/1000;},update(time:number,wind:number,paused:boolean,night:number){
  if(!current)return;
  const elapsed=time-blockedAt,block=paused||elapsed<0||elapsed>1.8?0:Math.sin(Math.PI*elapsed/1.8);
  fireLight.intensity=.06+night*.40+block*.65;
  current.update(paused?0:time,wind,!paused,night);
  const reveal=paused?1:THREE.MathUtils.smoothstep(time-loadedAt,0,.55);
  current.root.position.z=-.10*(1-reveal);
 },dispose(){disposed=true;revision++;if(current){group.remove(current.root);current.dispose();current=null;}}};
}

/** A sealed visual prop. It deliberately carries no resource identity. */
export function createBanditCargo(scene:THREE.Scene){
 const group=new THREE.Group(),cloth=new THREE.MeshStandardMaterial({color:'#aa9065',roughness:1});
 const cord=new THREE.MeshStandardMaterial({color:'#62462c',roughness:1});
 const bodyGeometry=new THREE.IcosahedronGeometry(1,1),tieGeometry=new THREE.TorusGeometry(.034,.009,5,9);
 const body=new THREE.Mesh(bodyGeometry,cloth);body.scale.set(.065,.055,.085);
 const tie=new THREE.Mesh(tieGeometry,cord);tie.position.z=.055;group.add(body,tie);
 group.visible=false;scene.add(group);
 let trip:{from:THREE.Vector3;to:THREE.Vector3;start:number}|null=null;
 return {
  start(from:THREE.Vector3,to:THREE.Vector3,now:number){trip={from:from.clone(),to:to.clone(),start:now};},
  update(now:number,paused:boolean){
   if(!trip||paused){group.visible=false;if(paused)trip=null;return;}
   const t=THREE.MathUtils.clamp((now-trip.start-450)/850,0,1);
   group.visible=t>0&&t<1;
   if(group.visible){const e=THREE.MathUtils.smoothstep(t,0,1);group.position.lerpVectors(trip.from,trip.to,e);group.position.z+=Math.sin(t*Math.PI)*.10;group.rotation.z=t*2;}
   if(t>=1)trip=null;
  },
  dispose(){scene.remove(group);bodyGeometry.dispose();tieGeometry.dispose();cloth.dispose();cord.dispose();}
 };
}

/** Short, non-authoritative mounted arrival when a Knight card moves the robber. */
export function createKnightArrival(scene:THREE.Scene){
 const group=new THREE.Group(),axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.scale.setScalar(.105);
 group.add(axis);group.visible=false;scene.add(group);
 let dead=false,loading:Promise<void>|null=null,ready=false;
 const mixers:THREE.AnimationMixer[]=[],models:THREE.Object3D[]=[];
 let trip:{target:THREE.Vector3;start:number;origin?:THREE.Vector3}|null=null;
 const ensure=()=>{
  if(loading)return loading;
  loading=Promise.all(['/assets/cavalry/horse.glb','/assets/cavalry/rider.glb'].map(url=>new GLTFLoader().loadAsync(url).catch(()=>null))).then(assets=>{
   for(const [i,asset] of assets.entries()){
    if(!asset)continue;
    if(dead){disposeModel(asset.scene);continue;}
    const model=asset.scene;models.push(model);axis.add(model);
    const mixer=new THREE.AnimationMixer(model),clip=asset.animations.find(c=>c.name===(i?'Rider_Gallop':'Horse_Gallop'));
    if(clip)mixer.clipAction(clip).play();mixers.push(mixer);
   }
   ready=!dead&&models.length===2;
  });
  return loading;
 };
 void ensure();
 function disposeModel(model:THREE.Object3D){
  const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
  model.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 }
 return {
  start(target:THREE.Vector3,now:number,origin?:THREE.Vector3){trip={target:target.clone(),start:now,origin:origin?.clone()};void ensure();},
  update(now:number,delta:number,paused:boolean){
   if(!trip||paused){group.visible=false;if(paused)trip=null;return;}
   const t=Math.max(0,(now-trip.start)/2400);
   if(t>=1){group.visible=false;trip=null;return;}
   group.visible=ready;
   if(!ready)return;
   for(const m of mixers)m.update(delta);
   const a=THREE.MathUtils.smoothstep(t,0,.5),b=THREE.MathUtils.smoothstep(t,.5,1);
   let dx:number,dy:number;
   if(trip.origin){
    group.position.lerpVectors(trip.origin,trip.target,a*(1-b));
    dx=(trip.target.x-trip.origin.x)*(t<.5?1:-1);dy=(trip.target.y-trip.origin.y)*(t<.5?1:-1);
   }else{
    group.position.copy(trip.target);group.position.x+=-.95*(1-a)-.95*b;group.position.y+=.25*(1-a)-.25*b;
    dx=t<.5?1:-1;dy=-.25;
   }
   group.rotation.z=Math.atan2(dy,dx)+Math.PI/2;
  },
  dispose(){dead=true;trip=null;scene.remove(group);mixers.forEach(m=>{m.stopAllAction();});models.forEach(disposeModel);}
 };
}
