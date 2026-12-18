import * as THREE from 'three';
import {WONDER_SITES,type GameState} from '@hexlands/engine';
import {OFFICIAL_WONDERS} from '@hexlands/content';
import {axialToWorld,sampleTerrainHeight} from '@hexlands/world';
import {MONUMENTS,loadMonument,disposeMonument,animateMonument,type MonumentLod,type MonumentId} from './monumentAssets';

/** Presentation landmarks occupy an existing owned settlement visually.
 * The authoritative wonder rules do not require an additional map site. */
export function createWonderLandmarks(){
 const group=new THREE.Group(),entries=new Map<string,{signature:string;model:THREE.Group;dispose:()=>void;monument?:THREE.Group;lod?:MonumentLod;level?:number;owner?:string;revealAt?:number}>();
 let disposed=false;
 const markers=new THREE.Group(),markerGeometry=new THREE.BoxGeometry(.13,.13,.045);
 const wallMarker=new THREE.MeshStandardMaterial({color:'#b88452',roughness:.85});
 const bridgeMarker=new THREE.MeshStandardMaterial({color:'#a93b89',roughness:.85});
 group.add(markers);
 let markerWorld:GameState['world']|undefined;
 function assetId(id:string){return OFFICIAL_WONDERS.find(w=>w.id===id)?.asset??id;}
 function make(id:string,level:number,owner:string){
  const model=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
  const material=(color:string)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.86,flatShading:true});materials.push(m);return m;};
  const stone=material('#d9c396'),base=material('#897454'),roof=material(owner),gold=material('#d6a64b'),timber=material('#88613e'),glass=material('#76bdc3');
  const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{
   geometries.push(g);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);return mesh;
  };
  const box=(m:THREE.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>add(new THREE.BoxGeometry(a,b,c),m,x,y,z);
  const round=(m:THREE.Material,x:number,y:number,z:number,r:number,top:number,h:number,n=8)=>{
   const mesh=add(new THREE.CylinderGeometry(top,r,h,n),m,x,y,z);mesh.rotation.x=Math.PI/2;return mesh;
  };
  const tower=(x:number,y:number,h:number,r:number)=>{
   round(stone,x,y,.07+h/2,r,r*.88,h);
   round(gold,x,y,.07+h,r*1.04,r*1.04,.025);
   round(roof,x,y,.08+h+r*.55,r*1.22,.01,r*1.1);
  };
  round(base,0,0,.025,.32,.32,.05);
  round(stone,0,0,.055,.29,.29,.025);
  const h=.12+level*.075;
  if(id==='beacon'){
   round(stone,0,0,.07+h/2,.12,.085,h,10);
   round(gold,0,0,.07+h,.15,.15,.035);
   round(glass,0,0,.12+h,.085,.085,.10);
   round(roof,0,0,.21+h,.14,.01,.12);
  }else if(id==='citadel'){
   box(stone,0,0,.07+h*.36,.35,.30,h*.72);
   for(const x of [-.17,.17])for(const y of [-.14,.14])tower(x,y,h*.95,.07);
  }else if(id==='observatory'){
   round(stone,0,0,.07+h*.35,.20,.20,h*.7);
   const dome=add(new THREE.SphereGeometry(.19,12,8,0,Math.PI*2,0,Math.PI/2),roof,0,0,.07+h*.7);
   dome.rotation.x=Math.PI/2;
   round(gold,0,0,.09+h*.7,.20,.20,.025);
  }else if(id==='shipyard'){
   box(stone,0,0,.07+h*.35,.37,.29,h*.7);
   const roofMesh=add(new THREE.CylinderGeometry(.01,.27,.13,4),roof,0,0,.07+h*.7+.06);roofMesh.rotation.x=Math.PI/2;roofMesh.rotation.y=Math.PI/4;
   tower(.19,.08,h*.85,.065);
  }else{
   for(const x of [-.19,.19])tower(x,0,h,.07);
   box(stone,0,0,.07+h*.8,.4,.10,.09);
   box(glass,0,0,.12+h*.8,.38,.04,.025);
  }
  if(level<4){
   for(const x of [-.25,.25])for(const y of [-.20,.20])box(timber,x,y,.08+h*.42,.018,.018,h*.84);
   for(let i=1;i<=level;i++){
    const z=.08+h*.65*i/level;
    for(const y of [-.20,.20])box(timber,0,y,z,.52,.018,.018);
   }
  }
  return {model,dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
 }
 const sync=(state:GameState,buildingAt:(id:string)=>THREE.Object3D|undefined,heightAt:(id:string)=>number,visible=true)=>{

  const showMarkers=visible&&state.expansion?.preset==='officialWonders';
  markers.visible=showMarkers;
  if(showMarkers&&markerWorld!==state.world){
   markerWorld=state.world;markers.clear();
   for(const [ids,material] of [[WONDER_SITES.greatWall,wallMarker],[WONDER_SITES.greatBridge,bridgeMarker]] as const)
    for(const id of ids){const n=state.world.nodes[id];if(!n)continue;
     const marker=new THREE.Mesh(markerGeometry,material);
     marker.position.set(n.x,n.y,heightAt(id)+.035);marker.rotation.z=Math.PI/4;marker.receiveShadow=true;markers.add(marker);
    }
  }
  const active=new Set<string>();
  if(visible)for(const [id,wonder] of Object.entries(state.expansion?.wonders??{})){
   if(wonder.level===0)continue;
   const nodeId=wonder.nodeId??Object.values(state.structures).filter(s=>s.ownerId===wonder.ownerId).map(s=>s.nodeId).sort()[0];
   const node=nodeId&&state.world.nodes[nodeId];if(!node)continue;
   const owner=state.players.find(p=>p.id===wonder.ownerId)?.color??'#376db6',signature=`${wonder.level}:${owner}:${nodeId}`;
   active.add(id);let entry=entries.get(id);
   if(entry?.signature!==signature){
    const previousLevel=entry?.level;
    if(entry){group.remove(entry.model);if(entry.monument)disposeMonument(entry.monument);entry.dispose();}
    const next=make(id,wonder.level,owner);
    const neighbors=node.adjacentTileIds.map(t=>state.world.tiles[t]).filter(t=>!!t);
    const land=neighbors.filter(t=>t.terrainId!=='lake'),water=neighbors.filter(t=>t.terrainId==='lake');
    let dx=0,dy=0;
    for(const tile of land){const p=axialToWorld(tile.q,tile.r);dx+=p.x-node.x;dy+=p.y-node.y;}
    if(Math.hypot(dx,dy)<.001&&water.length){
     for(const tile of water){const p=axialToWorld(tile.q,tile.r);dx-=p.x-node.x;dy-=p.y-node.y;}
    }
    const length=Math.hypot(dx,dy);if(length>.001){dx/=length;dy/=length;}else{dx=.77;dy=.63;}
    // Offset toward land while keeping the entrance facing the coast or approach.
    const x=node.x+dx*.58,y=node.y+dy*.58;
    next.model.position.set(x,y,Math.max(heightAt(node.id),sampleTerrainHeight(state.world,x,y)));
    next.model.rotation.z=Math.atan2(-dy,-dx)+Math.PI/2;
    group.add(next.model);
    entry={signature,...next};entries.set(id,entry);
    const expected=entry;
    const modelId=assetId(id);
    if(modelId in MONUMENTS){
     entry.level=wonder.level;entry.owner=owner;
     void loadMonument(modelId as MonumentId,wonder.level,owner).then(asset=>{
      if(disposed||entries.get(id)!==expected){disposeMonument(asset);return;}
      expected.monument=asset;expected.lod='detail';expected.model.add(asset);
      if(previousLevel!==undefined&&previousLevel<wonder.level)expected.revealAt=performance.now();
      for(const child of expected.model.children)if(child!==asset)child.visible=false;
     }).catch(()=>{});
    }
   }
   // Keep the underlying settlement visible beside its monument.
  }
  for(const [id,entry] of entries)if(!active.has(id)){group.remove(entry.model);if(entry.monument)disposeMonument(entry.monument);entry.dispose();entries.delete(id);}
 };
 const update=(time:number,night:number,zoom:number,paused=false,wind=1)=>{
  for(const [id,entry] of entries){
   if(!entry.monument)continue;
   animateMonument(entry.monument,time,night,wind);
   if(entry.revealAt!==undefined){
    const progress=paused?1:Math.min(1,(performance.now()-entry.revealAt)/750);
    entry.monument.position.z=-.10*(1-THREE.MathUtils.smoothstep(progress,0,1));
    if(progress===1)delete entry.revealAt;
   }
   if(!(assetId(id) in MONUMENTS)||entry.level!==4)continue;
   const lod:MonumentLod=zoom<.65?'distant':zoom>.85?'detail':entry.lod??'detail';
   if(lod===entry.lod)continue;
   entry.lod=lod;
   void loadMonument(assetId(id) as MonumentId,4,entry.owner,lod).then(asset=>{
    if(disposed||entries.get(id)!==entry||entry.lod!==lod){disposeMonument(asset);return;}
    if(entry.monument){entry.model.remove(entry.monument);disposeMonument(entry.monument);}
    entry.monument=asset;entry.model.add(asset);
   }).catch(()=>{if(entry.lod===lod)entry.lod=lod==='detail'?'distant':'detail';});
  }
 };
 return {group,sync,update,dispose(){disposed=true;markerGeometry.dispose();wallMarker.dispose();bridgeMarker.dispose();markers.clear();for(const entry of entries.values()){if(entry.monument)disposeMonument(entry.monument);entry.dispose();}entries.clear();}};
}
