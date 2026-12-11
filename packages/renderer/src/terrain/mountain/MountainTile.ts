import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {composeMountain} from './mountainComposition';
import {createMountainBoulderGeometry,createMountainGeometry} from './mountainModels';
import {MOUNTAIN_PALETTE} from './mountainPalette';

export interface MountainRenderOptions{peakScale?:number;snowCoverage?:number;detailDensity?:number;showInfrastructure?:boolean}
export interface MountainLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];peakCount:number;boulderCount:number}

export function createMountainLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:MountainRenderOptions={}):MountainLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],peakGeometryData:THREE.BufferGeometry[]=[],boulders:{x:number;y:number;size:number;rotation:number;color:string}[]=[],shownRoads=options.showInfrastructure===false?{}:roads,shownStructures=options.showInfrastructure===false?{}:structures;let peakCount=0;
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='mountain'){
  const composition=composeMountain(world,tile,{peakScale:options.peakScale,snowCoverage:options.snowCoverage,detailDensity:options.detailDensity,roads:shownRoads,structures:shownStructures}),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
  if(composition.peaks.length){const peaks=composition.peaks.map(peak=>({...peak,x:peak.x+center.x,y:peak.y+center.y}));peakGeometryData.push(createMountainGeometry(peaks,(world.seed^tile.id.length*0x45d9f3b)>>>0,options.snowCoverage??.68));peakCount+=composition.peaks.length;}
  for(const rock of composition.boulders)boulders.push({...rock,x:rock.x+center.x,y:rock.y+center.y});
 }
 const rockGeometry=mergeGeometries(peakGeometryData);if(rockGeometry){geometries.push(rockGeometry);const rockMaterial=new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:true});materials.push(rockMaterial);const mountain=new THREE.Mesh(rockGeometry,rockMaterial);mountain.castShadow=true;mountain.receiveShadow=true;group.add(mountain);for(const geometry of peakGeometryData)geometry.dispose();}
 if(boulders.length){const geometry=createMountainBoulderGeometry(),material=new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,boulders.length),dummy=new THREE.Object3D();geometries.push(geometry);mesh.castShadow=true;for(const [index,rock] of boulders.entries()){dummy.position.set(rock.x,rock.y,rock.size*.42);dummy.rotation.set((index%3)*.17,(index%4)*.13,rock.rotation);dummy.scale.set(rock.size*1.3,rock.size,.65*rock.size);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,new THREE.Color(rock.color));}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 if(options.showInfrastructure!==false){
  const clearingGeometry=new THREE.CircleGeometry(.5,24),clearingMaterial=new THREE.MeshBasicMaterial({color:MOUNTAIN_PALETTE.clearing,depthWrite:false});geometries.push(clearingGeometry);materials.push(clearingMaterial);
  for(const structure of Object.values(structures)){const node=world.nodes[structure.nodeId];if(!node||!node.adjacentTileIds.some(tileId=>world.tiles[tileId]?.terrainId==='mountain'))continue;const clearing=new THREE.Mesh(clearingGeometry,clearingMaterial);clearing.position.set(node.x,node.y,.045);group.add(clearing);}
 }
 return{group,geometries,materials,peakCount,boulderCount:boulders.length};
}

function mergeGeometries(geometries:THREE.BufferGeometry[]){
 if(!geometries.length)return null;
 const positions:number[]=[],colors:number[]=[];for(const geometry of geometries){const position=geometry.getAttribute('position'),color=geometry.getAttribute('color');for(let index=0;index<position.count;index++){positions.push(position.getX(index),position.getY(index),position.getZ(index));colors.push(color.getX(index),color.getY(index),color.getZ(index));}}
 const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));merged.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));merged.computeVertexNormals();merged.computeBoundingSphere();return merged;
}
