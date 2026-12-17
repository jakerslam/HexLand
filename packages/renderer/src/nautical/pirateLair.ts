import * as THREE from 'three';
import {characterAsset,characterPresentationScale} from '@hexlands/content';
import type {GameState} from '@hexlands/engine';
import {terrainSurfaceHeight,type TerrainPlacementOptions} from '../terrain/terrainPlacement';
import {loadSeafarersAsset} from '../architecture/seafarersAssets';
import {createPirateCharacter} from '../characters/preview';

/** The ordinary pirate base is replaced by the scenario fortresses in naval games. */
export function pirateLairNode(state:GameState){
 if(state.naval)return undefined;
 return state.world.nodes[state.expansion?.pirateFortressNodeId??''];
}

/** Display the authored pirate fortress at its authoritative coastal node. */
export function createPirateLair(state:GameState,options:TerrainPlacementOptions){
 const node=pirateLairNode(state);if(!node)return undefined;
 const group=new THREE.Group();group.name='PirateBase';
 let disposed=false;
 // The cached GLB is shared with the naval fortress renderer.
 void loadSeafarersAsset('fortress').then(model=>{
  if(disposed)return;
  model.name='AuthoredPirateFortress';
  model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  group.add(model);
 }).catch(()=>{group.userData.loadFailed=true;});
 const captain=createPirateCharacter('pirate-captain'),crew=createPirateCharacter('pirate-crew');
 for(const [actor,id,x,y] of [[captain,'pirate-captain',.37,-.18],[crew,'pirate-crew',-.36,-.16]] as const){
  actor.group.position.set(x,y,.025);
  actor.group.scale.setScalar(.13*characterPresentationScale(characterAsset(id),'strategic'));group.add(actor.group);
 }
 group.position.set(node.x,node.y,terrainSurfaceHeight(state.world,node.x,node.y,node.adjacentTileIds,state.structures,options));
 const sync=(next:GameState)=>{group.visible=!next.structures[node.id];};sync(state);
 return {group,sync,update(dt:number,paused:boolean){if(group.visible){captain.update(dt,paused);crew.update(dt,paused);}},dispose(){disposed=true;captain.dispose();crew.dispose();group.clear();}};
}
