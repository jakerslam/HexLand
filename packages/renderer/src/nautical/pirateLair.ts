import * as THREE from 'three';
import {createPirateCharacter} from '../characters/preview';
import {characterAsset,characterPresentationScale} from '@hexlands/content';
import type {GameState} from '@hexlands/engine';
import {terrainSurfaceHeight,type TerrainPlacementOptions} from '../terrain/terrainPlacement';

/** A coastal landmark. Building on its node replaces the landmark visually. */
export function createPirateLair(state:GameState,options:TerrainPlacementOptions){
 const node=state.world.nodes[state.expansion?.pirateFortressNodeId??''];if(!node)return undefined;
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const geo=<T extends THREE.BufferGeometry>(g:T)=>{geometries.push(g);return g;};
 const mat=(color:string)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.9});materials.push(m);return m;};
 const stone=mat('#69574d'),roof=mat('#88443a'),trim=mat('#c5a15e');
 const base=geo(new THREE.CylinderGeometry(.23,.29,.12,8)),tower=geo(new THREE.CylinderGeometry(.1,.13,.3,7)),cap=geo(new THREE.ConeGeometry(.15,.16,7));
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const mesh=new THREE.Mesh(g,m);mesh.rotation.x=Math.PI/2;mesh.position.set(x,y,z);mesh.castShadow=true;group.add(mesh);};
 add(base,stone,0,0,.06);
 for(const [x,y] of [[-.12,0],[.12,0],[0,.12]]){add(tower,stone,x!,y!,.24);add(cap,roof,x!,y!,.46);}
 add(geo(new THREE.BoxGeometry(.035,.035,.23)),trim,0,.12,.56);
 const flag=new THREE.Mesh(geo(new THREE.BoxGeometry(.15,.025,.09)),roof);flag.position.set(.07,.12,.63);group.add(flag);
 const captain=createPirateCharacter('pirate-captain'),crew=createPirateCharacter('pirate-crew');
 for(const [actor,id,x,y] of [[captain,'pirate-captain',.29,-.13],[crew,'pirate-crew',-.28,-.12]] as const){
  actor.group.position.set(x,y,.025);
  actor.group.scale.setScalar(.13*characterPresentationScale(characterAsset(id),'strategic'));group.add(actor.group);
 }
 group.position.set(node.x,node.y,terrainSurfaceHeight(state.world,node.x,node.y,node.adjacentTileIds,state.structures,options));
 const sync=(next:GameState)=>{group.visible=!next.structures[node.id];};sync(state);
 return {group,sync,update(dt:number,paused:boolean){if(group.visible){captain.update(dt,paused);crew.update(dt,paused);}},dispose(){captain.dispose();crew.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
