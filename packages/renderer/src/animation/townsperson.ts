import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';

/** Small renderer-only villager silhouette, authored facing local +X. */
export function createTownsperson(color:string){
 const group=new THREE.Group(),body=new THREE.Mesh(new THREE.CylinderGeometry(.026,.038,.095,6),new THREE.MeshStandardMaterial({color,roughness:.92})),head=new THREE.Mesh(new THREE.SphereGeometry(.031,7,6),new THREE.MeshStandardMaterial({color:'#d3a77b',roughness:.95})),hat=new THREE.Mesh(new THREE.ConeGeometry(.036,.045,6),new THREE.MeshStandardMaterial({color:'#8d5038',roughness:.96})),nose=new THREE.Mesh(new THREE.SphereGeometry(.009,5,4),new THREE.MeshStandardMaterial({color:'#ba8761',roughness:1})),legs=[-1,1].map(side=>new THREE.Mesh(new THREE.CylinderGeometry(.008,.01,.055,5),new THREE.MeshStandardMaterial({color:'#574333',roughness:1})));
 body.rotation.x=Math.PI/2;body.position.z=.078;head.position.z=.15;hat.position.z=.187;nose.position.set(.031,0,.15);group.add(body,head,hat,nose);
 for(const [index,leg] of legs.entries()){leg.rotation.x=Math.PI/2;leg.position.set(0,index===0?-.016:.016,.027);group.add(leg);}
 const contactShadow=new THREE.Mesh(new THREE.CircleGeometry(1,12),new THREE.MeshBasicMaterial({color:'#2d281f',transparent:true,opacity:.28,depthWrite:false,toneMapped:false}));contactShadow.scale.set(.052,.033,1);contactShadow.position.z=-.012;contactShadow.renderOrder=0;group.add(contactShadow);
 group.scale.setScalar(1.44);group.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=false;object.receiveShadow=false;}});return group;
}

/** Finds two same-owner villages joined by that owner's actual road network. */
export function findVillageRoadPath(state:GameState):{x:number;y:number}[]|null{
 const structures=Object.values(state.structures).filter(item=>item.level===1),roads=Object.values(state.roads);
 for(const start of structures){
  const owned=roads.filter(road=>road.ownerId===start.ownerId),adjacency=new Map<string,string[]>();
  for(const road of owned){const connection=state.world.connections[road.connectionId];if(!connection)continue;adjacency.set(connection.fromNodeId,[...(adjacency.get(connection.fromNodeId)??[]),connection.toNodeId]);adjacency.set(connection.toNodeId,[...(adjacency.get(connection.toNodeId)??[]),connection.fromNodeId]);}
  const goals=new Set(structures.filter(item=>item.ownerId===start.ownerId&&item.nodeId!==start.nodeId).map(item=>item.nodeId)),parent=new Map<string,string|null>([[start.nodeId,null]]),queue=[start.nodeId];let goal:string|undefined;
  for(let index=0;index<queue.length&&!goal;index++){const nodeId=queue[index]!;if(goals.has(nodeId)){goal=nodeId;break;}for(const next of adjacency.get(nodeId)??[])if(!parent.has(next)){parent.set(next,nodeId);queue.push(next);}}
  if(!goal)continue;const nodeIds:string[]=[];for(let current:string|null=goal;current;current=parent.get(current)??null)nodeIds.push(current);nodeIds.reverse();const path=nodeIds.map(id=>state.world.nodes[id]).filter((node):node is NonNullable<typeof node>=>!!node).map(node=>({x:node.x,y:node.y}));if(path.length>1)return path;
 }
 return null;
}
