import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {loadSeafarersAsset} from './seafarersAssets';

/** Presentation landmarks occupy an existing owned settlement visually.
 * The authoritative wonder rules do not require an additional map site. */
export function createWonderLandmarks(){
 const group=new THREE.Group(),entries=new Map<string,{signature:string;model:THREE.Group;dispose:()=>void}>();
 let disposed=false;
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

  const active=new Set<string>();
  if(visible)for(const [id,wonder] of Object.entries(state.expansion?.wonders??{})){
   const nodeId=wonder.nodeId??Object.values(state.structures).filter(s=>s.ownerId===wonder.ownerId).map(s=>s.nodeId).sort()[0];
   const node=nodeId&&state.world.nodes[nodeId];if(!node)continue;
   const owner=state.players.find(p=>p.id===wonder.ownerId)?.color??'#376db6',signature=`${wonder.level}:${owner}:${nodeId}`;
   active.add(id);let entry=entries.get(id);
   if(entry?.signature!==signature){
    if(entry){group.remove(entry.model);entry.dispose();}
    const next=make(id,wonder.level,owner);next.model.position.set(node.x+.22,node.y+.18,heightAt(node.id));group.add(next.model);
    entry={signature,...next};entries.set(id,entry);
    const expected=entry;
    void loadSeafarersAsset(id+'-'+wonder.level).then(asset=>{
     if(disposed||entries.get(id)!==expected)return;
     asset.scale.multiplyScalar(1.05);expected.model.add(asset);
     // Hide the temporary procedural fallback after the authored model loads.
     for(const child of expected.model.children)if(child!==asset)child.visible=false;
    }).catch(()=>{});
   }
   // Keep the underlying settlement visible beside its monument.
  }
  for(const [id,entry] of entries)if(!active.has(id)){group.remove(entry.model);entry.dispose();entries.delete(id);}
 };
 return {group,sync,dispose(){disposed=true;for(const entry of entries.values())entry.dispose();entries.clear();}};
}
