import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {loadSeafarersAsset} from './seafarersAssets';

export function createNeutralVillages(){
 const group=new THREE.Group(),models=new Map<string,{object:THREE.Group;dispose:()=>void}>();
 function make(){
  const object=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
  const mat=(color:string)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.92,flatShading:true});materials.push(m);return m;};
  const wall=mat('#e5ce9a'),roof=mat('#a75239'),cloth=mat('#e1ae47'),wood=mat('#795334');
  const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{
   geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;object.add(mesh);return mesh;
  };
  for(const [x,y] of [[-.13,-.04],[.12,-.04],[0,.14]] as const){
   add(new THREE.BoxGeometry(.16,.15,.13),wall,x,y,.065);
   const cap=add(new THREE.ConeGeometry(.15,.12,4),roof,x,y,.18);cap.rotation.x=Math.PI/2;cap.rotation.y=Math.PI/4;
  }
  add(new THREE.BoxGeometry(.025,.025,.28),wood,0,-.21,.14);
  add(new THREE.BoxGeometry(.12,.018,.075),cloth,.06,-.21,.24);
  return {object,dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
 }
 const sync=(state:GameState,heightAt:(id:string)=>number,visible=true)=>{
  const active=new Set<string>();
  if(visible)for(const village of state.expansion?.cloth?.villages??[]){
   if(state.expansion?.fogTiles?.[village.tileId])continue;
   const node=state.world.nodes[village.nodeId];if(!node)continue;
   active.add(node.id);let model=models.get(node.id);
   if(!model){model=make();models.set(node.id,model);group.add(model.object);
    const expected=model;
    void loadSeafarersAsset('village').then(asset=>{
     if(models.get(node.id)!==expected)return;
     for(const child of expected.object.children)child.visible=false;
     expected.object.add(asset);
    }).catch(()=>{});
   }
   model.object.position.set(node.x,node.y,heightAt(node.id));
  }
  for(const [id,model] of models)if(!active.has(id)){group.remove(model.object);model.dispose();models.delete(id);}
 };
 return {group,sync,dispose(){for(const model of models.values())model.dispose();models.clear();}};
}
