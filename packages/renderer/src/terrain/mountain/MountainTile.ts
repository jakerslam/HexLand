import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {composeMountain} from './mountainComposition';
import {createMountainBoulderGeometry,createMountainGeometry} from './mountainModels';
import {distanceToSegment} from '../../roadGeometry';

export interface MountainRenderOptions{peakScale?:number;snowCoverage?:number;detailDensity?:number;showInfrastructure?:boolean}
export interface MountainLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];peakCount:number;boulderCount:number}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};

export function createMountainLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:MountainRenderOptions={}):MountainLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],peakGeometryData:THREE.BufferGeometry[]=[],fadedPeakGeometryData:THREE.BufferGeometry[]=[],boulders:{x:number;y:number;size:number;rotation:number;color:string}[]=[],fadedBoulders:{x:number;y:number;size:number;rotation:number;color:string}[]=[],shownRoads=options.showInfrastructure===false?{}:roads,shownStructures=options.showInfrastructure===false?{}:structures,roadSegments=Object.values(shownRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);let peakCount=0;
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='mountain'){
  const composition=composeMountain(world,tile,{peakScale:options.peakScale,snowCoverage:options.snowCoverage,detailDensity:options.detailDensity,roads:shownRoads,structures:shownStructures}),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
  if(composition.peaks.length){const peaks=composition.peaks.map(peak=>({...peak,x:peak.x+center.x,y:peak.y+center.y})),geometry=createMountainGeometry(peaks,(world.seed^tile.id.length*0x45d9f3b)>>>0,options.snowCoverage??.68),faded=peaks.map(peak=>roadSegments.some(({a,b})=>distanceToSegment(peak.x,peak.y,a.x,a.y,b.x,b.y)<peak.radius+.08)),[solidGeometry,fadedGeometry]=partitionPeakGeometry(geometry,faded);if(solidGeometry)peakGeometryData.push(solidGeometry);if(fadedGeometry)fadedPeakGeometryData.push(fadedGeometry);geometry.dispose();peakCount+=composition.peaks.length;}
  for(const rock of composition.boulders){const placed={...rock,x:rock.x+center.x,y:rock.y+center.y};(roadSegments.some(({a,b})=>distanceToSegment(placed.x,placed.y,a.x,a.y,b.x,b.y)<.08+placed.size*1.3)?fadedBoulders:boulders).push(placed);}
 }
 const rockGeometry=mergeGeometries(peakGeometryData);if(rockGeometry){geometries.push(rockGeometry);const rockMaterial=new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:true});materials.push(rockMaterial);const mountain=new THREE.Mesh(rockGeometry,rockMaterial);mountain.castShadow=true;mountain.receiveShadow=true;group.add(mountain);for(const geometry of peakGeometryData)geometry.dispose();}
 const fadedGeometry=mergeGeometries(fadedPeakGeometryData);if(fadedGeometry){geometries.push(fadedGeometry);const fadeMaterial=new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:true,transparent:true,opacity:.3,depthWrite:false});materials.push(fadeMaterial);const mountain=new THREE.Mesh(fadedGeometry,fadeMaterial);mountain.castShadow=false;mountain.receiveShadow=false;group.add(mountain);for(const geometry of fadedPeakGeometryData)geometry.dispose();}
 if(boulders.length||fadedBoulders.length){const geometry=createMountainBoulderGeometry();geometries.push(geometry);const addBoulders=(items:typeof boulders,fade:boolean)=>{if(!items.length)return;const material=new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:fade,opacity:fade?.3:1,depthWrite:!fade});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=!fade;for(const [index,rock] of items.entries()){dummy.position.set(rock.x,rock.y,rock.size*.42);dummy.rotation.set((index%3)*.17,(index%4)*.13,rock.rotation);dummy.scale.set(rock.size*1.3,rock.size,.65*rock.size);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,new THREE.Color(rock.color));}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);};addBoulders(boulders,false);addBoulders(fadedBoulders,true);}
 return{group,geometries,materials,peakCount,boulderCount:boulders.length};
}

function mergeGeometries(geometries:THREE.BufferGeometry[]){
 if(!geometries.length)return null;
 const positions:number[]=[],colors:number[]=[];for(const geometry of geometries){const position=geometry.getAttribute('position'),color=geometry.getAttribute('color');for(let index=0;index<position.count;index++){positions.push(position.getX(index),position.getY(index),position.getZ(index));colors.push(color.getX(index),color.getY(index),color.getZ(index));}}
 const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));merged.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));merged.computeVertexNormals();merged.computeBoundingSphere();return merged;
}

function partitionPeakGeometry(geometry:THREE.BufferGeometry,fadedPeaks:boolean[]):[THREE.BufferGeometry|null,THREE.BufferGeometry|null]{
 const position=geometry.getAttribute('position'),color=geometry.getAttribute('color'),groups:[number[],number[]]=[[],[]],vertexCountPerPeak=147;
 for(let peak=0;peak<fadedPeaks.length;peak++){const target=groups[fadedPeaks[peak]?1:0];for(let vertex=peak*vertexCountPerPeak;vertex<Math.min((peak+1)*vertexCountPerPeak,position.count);vertex++){target.push(position.getX(vertex),position.getY(vertex),position.getZ(vertex),color.getX(vertex),color.getY(vertex),color.getZ(vertex));}}
 const makeGeometry=(values:number[])=>{if(!values.length)return null;const positions:number[]=[],colors:number[]=[];for(let index=0;index<values.length;index+=6){positions.push(values[index],values[index+1],values[index+2]);colors.push(values[index+3],values[index+4],values[index+5]);}const result=new THREE.BufferGeometry();result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));result.computeVertexNormals();result.computeBoundingSphere();return result;};
 return[makeGeometry(groups[0]),makeGeometry(groups[1])];
}
